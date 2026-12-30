import { test } from "node:test";
import assert from "node:assert/strict";
import {
  countdownRows,
  daysFrom,
  exactDate,
  hiddenGems,
  recentFrom,
  recentStreamingRows,
  subscriptionProviders,
} from "../src/lib/catalogPremium.js";

const film = (id, release_date, other = {}) => ({
  id,
  title: "Title " + id,
  release_date,
  original_language: "hi",
  vote_average: 8,
  vote_count: 500,
  ...other,
});

test("hidden gems require real release, modest vote count, minimum rating, and language", () => {
  const today = "2026-12-31";
  const rows = [
    film(1, "2026-12-30"),
    film(1, "2026-12-30"),
    film(2, "2027-01-01"),
    film(3, "2026-12-30", { vote_count: 5001 }),
    film(4, "2026-12-30", { vote_count: 99 }),
    film(5, "2026-12-30", { vote_average: 6.9 }),
    film(6, "2026-12-30", { original_language: "en" }),
    film(7, "2026-02-30"),
    film(8, "2026-12-30", { adult: true }),
  ];
  assert.deepEqual(
    hiddenGems(rows, today, "hi").map((m) => m.id),
    [1],
  );
});

test("recent streaming catalog uses original dates, language and media type, excluding future entries", () => {
  const today = "2026-12-31";
  assert.equal(recentFrom(today, 7), "2026-12-25");
  const rows = [
    film(1, "2026-12-25"),
    film(2, "2026-12-24"),
    film(3, today),
    film(4, "2027-01-01"),
    film(5, today, { media_type: "tv" }),
    film(6, today, { original_language: "bn" }),
  ];
  assert.deepEqual(
    recentStreamingRows(rows, "movie", today, 7, "hi").map((m) => m.id),
    [3, 1],
  );
});

test("countdown uses exact dates, excludes today and past, remains correct at year boundary", () => {
  const today = "2026-12-31";
  assert.equal(daysFrom(today, "2027-01-01"), 1);
  assert.equal(exactDate("2027-02-29"), false);
  assert.equal(daysFrom(today, "TBA"), null);
  const rows = [
    film(1, today),
    film(2, "2026-12-30"),
    film(3, "2027-01-01"),
    film(4, "2027-01-07"),
    film(5, "2027-01-08"),
    film(6, "2027-01-02", { media_type: "tv" }),
    film(3, "2027-01-01"),
  ];
  assert.deepEqual(
    countdownRows(rows, "movie", today, 7).map(({ movie, days }) => [
      movie.id,
      days,
    ]),
    [
      [3, 1],
      [4, 7],
    ],
  );
});

test("subscription verification requires actual flatrate listings in the selected region and optional provider", () => {
  const data = {
    "watch/providers": {
      results: {
        IN: {
          flatrate: [{ provider_id: 8, provider_name: "Netflix" }],
          rent: [{ provider_id: 9, provider_name: "Other" }],
        },
        US: { flatrate: [{ provider_id: 12, provider_name: "Provider US" }] },
      },
    },
  };
  assert.deepEqual(subscriptionProviders(data, "IN"), [
    { provider_id: 8, provider_name: "Netflix" },
  ]);
  assert.deepEqual(subscriptionProviders(data, "IN", "9"), []);
  assert.deepEqual(subscriptionProviders(data, "IN", "12"), []);
  assert.deepEqual(subscriptionProviders(data, "GB"), []);
  assert.equal(subscriptionProviders({}, "IN"), null);
});
