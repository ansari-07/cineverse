import test from "node:test";
import assert from "node:assert/strict";
import {
  cinemaDNA,
  cineWrapped,
  recordedDay,
  recapYears,
} from "../src/lib/cinemaTaste.js";

const film = {
  id: 1,
  title: "First",
  media_type: "movie",
  genre_ids: [18, 18, 53],
  original_language: "hi",
};
const series = {
  id: 1,
  title: "Second",
  media_type: "tv",
  genre_ids: [18, 80],
  original_language: "en",
};
const third = {
  id: 3,
  title: "Third",
  media_type: "movie",
  genre_ids: [35],
  original_language: "bn",
};
const row = (table, item, rating, created_at = "2026-12-31T18:30:00Z") => ({
  table,
  item,
  rating,
  created_at,
});

test("Cinema DNA deduplicates cross-table signals and preserves movie versus TV identity", () => {
  const data = cinemaDNA(
    [
      row("watched", film),
      row("favorites", film),
      row("ratings", film, 9),
      row("watched", series),
      row("ratings", series, 4),
      row("watchlist", third),
    ],
    { genres: [18, 18, 28], language: "bn" },
  );
  assert.equal(data.likedCount, 1);
  assert.equal(data.sampleCount, 2);
  assert.equal(data.favoriteCount, 1);
  assert.equal(data.watchedCount, 2);
  assert.equal(data.topGenres.find((g) => g.id === 18).count, 1);
  assert.equal(data.exploredGenres.find((g) => g.id === 18).count, 2);
  assert.deepEqual(data.format, { movie: 1, tv: 1 });
  assert.deepEqual(
    data.preferences.map((g) => g.id),
    [18, 28],
  );
  assert.equal(data.preferredLanguage, "Bengali");
});

test("Cine Wrapped uses India year rollover and existing saved records only", () => {
  const rows = [
    row("watched", film, undefined, "2026-12-31T18:29:59Z"),
    row("watched", series),
    row("ratings", series, 8),
    row("ratings", third, 11),
    row("favorites", third, undefined, null),
    row("collection_items", third),
  ];
  assert.equal(recordedDay(rows[0]), "2026-12-31");
  assert.equal(recordedDay(rows[1]), "2027-01-01");
  assert.equal(recordedDay(rows[4]), null);
  assert.deepEqual(recapYears(rows, Date.parse("2026-12-31T18:30:00Z")), [
    "2027",
    "2026",
  ]);
  const year = cineWrapped(rows, "2027");
  assert.equal(year.watchedCount, 1);
  assert.equal(year.movies, 0);
  assert.equal(year.tv, 1);
  assert.equal(year.favoriteCount, 0);
  assert.equal(year.averageRating, 8);
  assert.equal(year.ratingCount, 1);
  assert.equal(year.monthCounts[0], 1);
  assert.equal(year.undated, 1);
  const all = cineWrapped(rows);
  assert.equal(all.watchedCount, 2);
  assert.equal(all.favoriteCount, 1);
  assert.equal(all.uniqueCount, 3);
  assert.equal(all.ratingCount, 1);
  assert.equal(all.topRated[0].item.title, "Second");
  assert.equal(all.genreCounts[0].label, "Drama");
});

test("Empty library produces no fictitious watched activity or average rating", () => {
  const data = cineWrapped([]);
  assert.equal(data.watchedCount, 0);
  assert.equal(data.averageRating, null);
  assert.equal(data.uniqueCount, 0);
  assert.deepEqual(data.topRated, []);
  assert.deepEqual(cinemaDNA([]).topGenres, []);
});
