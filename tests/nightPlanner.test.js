import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildPlans,
  defaults,
  eligible,
  normalizeFilters,
  readShared,
  planLink,
  timeLabel,
  durationLabel,
} from "../src/lib/nightPlanner.js";
const today = "2026-12-31";
const movie = (id, runtime, more = {}) => ({
  id,
  title: "Film " + id,
  runtime,
  release_date: today,
  original_language: "hi",
  genre_ids: [28],
  vote_average: 7,
  ...more,
});
const options = { today };
test("exact double-feature budget includes intermission and avoids duplicate films", () => {
  const a = movie(1, 100),
    b = movie(2, 125);
  const fits = buildPlans(
    [a, a, b, movie(3, 126)],
    { ...defaults, budget: 240 },
    options,
  );
  assert.equal(fits.length, 1);
  assert.equal(fits[0].total, 240);
  assert.equal(fits[0].spare, 0);
  assert.deepEqual(
    fits[0].films.map((m) => m.id),
    [1, 2],
  );
  assert.equal(
    buildPlans([a, b], { ...defaults, budget: 180 }, options).length,
    0,
  );
});
test("single film ignores intermission; language/genre are strict", () => {
  const f = { ...defaults, budget: 120, count: 1, lang: "hi", genre: "28" };
  assert.deepEqual(
    buildPlans(
      [
        movie(1, 120),
        movie(2, 120, { original_language: "en" }),
        movie(3, 120, { genre_ids: [35] }),
      ],
      f,
      options,
    ).map((x) => x.total),
    [120],
  );
});
test("release cutoff rejects future, unknown, malformed dates, TV, adult and unknown runtime", () => {
  for (const m of [
    movie(1, 100, { release_date: "2027-01-01" }),
    movie(1, 100, { release_date: "" }),
    movie(1, 100, { release_date: "2026-02-30" }),
    movie(1, 100, { media_type: "tv" }),
    movie(1, 100, { adult: true }),
    movie(1, 0),
    movie(1, "100"),
    movie(1, 100.5),
  ])
    assert.equal(eligible(m, defaults, today), false);
  assert.equal(
    eligible(movie(1, 100, { release_date: "2025" }), defaults, today, true),
    true,
  );
  assert.equal(
    eligible(movie(1, 100, { release_date: "2026" }), defaults, today, true),
    false,
  );
});
test("share links preserve exact ordering, time and budget and reject ambiguous values", () => {
  const f = { ...defaults, start: "22:00" };
  const [plan] = buildPlans([movie(2, 125), movie(1, 100)], f, options);
  const params = new URL(planLink(plan, f), "https://example.com").searchParams;
  assert.deepEqual(readShared(params).films, [2, 1]);
  assert.equal(readShared(params).filters.start, "22:00");
  for (const val of [
    "films=1,1&budget=240&break=15&start=20:00",
    "films=1&budget=999&break=15&start=20:00",
    "films=1&films=2&budget=240&break=15&start=20:00",
    "films=1&budget=240&break=15&start=25:00",
    "films=1&budget=240&start=20:00",
  ])
    assert.equal(readShared(new URLSearchParams(val)).invalid, true);
  assert.equal(timeLabel("22:00", 351), "03:51 (+1 day)");
  assert.equal(durationLabel(0), "0m");
  assert.equal(durationLabel(120), "2h");
  assert.equal(normalizeFilters({ budget: 999 }).budget, 300);
});
