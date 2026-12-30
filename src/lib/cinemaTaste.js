import { genres, languages, kind, name } from "./engine.js";
import { indiaDay } from "./releases.js";

export const tasteTables = ["watched", "favorites", "ratings", "watchlist"];

function safeKey(item) {
  if (
    !item ||
    !Number.isSafeInteger(item.id) ||
    item.id <= 0 ||
    typeof name(item) !== "string" ||
    !name(item).trim()
  )
    return null;
  const type = kind(item);
  return ["movie", "tv"].includes(type) ? `${type}:${item.id}` : null;
}

function tableItems(rows, table) {
  return [
    ...new Map(
      rows
        .filter((r) => r.table === table && safeKey(r.item))
        .map((r) => [safeKey(r.item), r]),
    ).values(),
  ];
}

function distinctItems(rows) {
  return [
    ...new Map(
      rows.filter((r) => safeKey(r.item)).map((r) => [safeKey(r.item), r.item]),
    ).values(),
  ];
}

function genreCounts(items) {
  const counts = new Map();
  for (const item of items) {
    const storedGenres = Array.isArray(item.genre_ids)
      ? item.genre_ids
      : Array.isArray(item.genres)
        ? item.genres.filter(Boolean).map((g) => g.id)
        : [];
    for (const id of new Set(
      storedGenres.map(Number).filter((id) => genres[id]),
    )) {
      const data = counts.get(id) || {
        id,
        label: genres[id],
        count: 0,
        movies: 0,
        tv: 0,
      };
      data.count++;
      if (kind(item) === "movie") data.movies++;
      else data.tv++;
      counts.set(id, data);
    }
  }
  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label),
  );
}

function languageCounts(items) {
  const counts = new Map();
  for (const item of items) {
    const code = item.original_language;
    if (typeof code !== "string" || !/^[a-z]{2}$/.test(code)) continue;
    counts.set(code, (counts.get(code) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([code, count]) => ({
      id: code,
      label: languages[code] || code.toUpperCase(),
      count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

const goodRating = (value) =>
  Number.isInteger(value) && value >= 1 && value <= 10;

// Count each distinct title once, even if it is in multiple library sections.
export function cinemaDNA(rows, prefs = {}) {
  const watched = tableItems(rows, "watched");
  const favorites = tableItems(rows, "favorites");
  const highlyRated = tableItems(rows, "ratings").filter(
    (r) => goodRating(r.rating) && r.rating >= 7,
  );
  const liked = distinctItems([...favorites, ...highlyRated]);
  const explored = distinctItems([...watched, ...favorites, ...highlyRated]);
  return {
    likedCount: liked.length,
    sampleCount: explored.length,
    watchedCount: watched.length,
    favoriteCount: favorites.length,
    topGenres: genreCounts(liked),
    exploredGenres: genreCounts(explored),
    topLanguages: languageCounts(explored),
    format: {
      movie: explored.filter((m) => kind(m) === "movie").length,
      tv: explored.filter((m) => kind(m) === "tv").length,
    },
    preferences: [...new Set((prefs.genres || []).map(Number))]
      .filter((id) => genres[id])
      .map((id) => ({ id, label: genres[id] })),
    preferredLanguage: languages[prefs.language] || "",
  };
}

// The database stores when a record was created, not when a film was actually
// seen. India time gives the same year/month cutover as CINEVERSE release tools.
export function recordedDay(row) {
  if (
    typeof row.created_at !== "string" ||
    !/T.*(?:Z|[+-]\d\d(?::?\d\d)?)$/i.test(row.created_at)
  )
    return null;
  const t = Date.parse(row.created_at);
  return Number.isFinite(t) ? indiaDay(t) : null;
}

export function recapYears(rows, now = Date.now()) {
  return [
    ...new Set([
      indiaDay(now).slice(0, 4),
      ...rows
        .filter((r) => tasteTables.includes(r.table) && safeKey(r.item))
        .map((r) => recordedDay(r)?.slice(0, 4))
        .filter(Boolean),
    ]),
  ]
    .sort()
    .reverse();
}

export function cineWrapped(rows, year = "all") {
  const activities = rows.filter(
    (r) => tasteTables.includes(r.table) && safeKey(r.item),
  );
  const scoped =
    year === "all"
      ? activities
      : activities.filter((row) => recordedDay(row)?.startsWith(year + "-"));
  const watched = tableItems(scoped, "watched");
  const ratings = tableItems(scoped, "ratings").filter((r) =>
    goodRating(r.rating),
  );
  const items = watched.map((r) => r.item);
  const monthCounts = Array.from({ length: 12 }, () => 0);
  for (const row of watched) {
    const month = recordedDay(row)?.slice(5, 7);
    if (month) monthCounts[Number(month) - 1]++;
  }
  return {
    watchedCount: watched.length,
    favoriteCount: tableItems(scoped, "favorites").length,
    watchlistCount: tableItems(scoped, "watchlist").length,
    ratingCount: ratings.length,
    uniqueCount: distinctItems(scoped).length,
    averageRating: ratings.length
      ? ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
      : null,
    movies: items.filter((m) => kind(m) === "movie").length,
    tv: items.filter((m) => kind(m) === "tv").length,
    genreCounts: genreCounts(items),
    languageCounts: languageCounts(items),
    topRated: ratings
      .sort(
        (a, b) =>
          b.rating - a.rating || name(a.item).localeCompare(name(b.item)),
      )
      .slice(0, 5),
    monthCounts,
    undated: activities.filter((row) => !recordedDay(row)).length,
  };
}
