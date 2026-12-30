import { date, kind, unique } from "./engine.js";
import { upcomingRows } from "./releases.js";

const DAY_MS = 86400000;

export function exactDate(value) {
  return (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

export function daysFrom(today, target) {
  if (!exactDate(today) || !exactDate(target)) return null;
  return Math.round((Date.parse(target) - Date.parse(today)) / DAY_MS);
}

export function recentFrom(today, days) {
  return new Date(Date.parse(today) - (days - 1) * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

export function hiddenGems(rows, today, lang = "") {
  return unique(
    rows.filter((m) => {
      const d = date(m);
      return (
        Number.isSafeInteger(m.id) &&
        m.id > 0 &&
        kind(m) === "movie" &&
        !m.adult &&
        exactDate(d) &&
        d <= today &&
        (!lang || m.original_language === lang) &&
        Number.isFinite(m.vote_average) &&
        m.vote_average >= 7 &&
        m.vote_average <= 10 &&
        Number.isInteger(m.vote_count) &&
        m.vote_count >= 100 &&
        m.vote_count <= 5000
      );
    }),
  ).sort((a, b) => {
    // Moderate sparse ratings toward the minimum score before ordering.
    const score = (m) =>
      (m.vote_average * m.vote_count + 7 * 300) / (m.vote_count + 300);
    return score(b) - score(a) || a.vote_count - b.vote_count || a.id - b.id;
  });
}

export function recentStreamingRows(rows, type, today, days, language = "") {
  const field = type === "movie" ? "release_date" : "first_air_date";
  const from = recentFrom(today, days);
  return unique(
    rows.filter((m) => {
      const d = m[field];
      return (
        Number.isSafeInteger(m.id) &&
        m.id > 0 &&
        kind(m) === type &&
        !m.adult &&
        exactDate(d) &&
        d >= from &&
        d <= today &&
        (!language || m.original_language === language)
      );
    }),
  ).sort((a, b) => b[field].localeCompare(a[field]) || a.id - b.id);
}

export function countdownRows(rows, type, today, days) {
  return upcomingRows(rows, type, today, days)
    .filter((m) => kind(m) === type && Number.isSafeInteger(m.id) && m.id > 0)
    .map((m) => ({ movie: m, days: daysFrom(today, date(m)) }));
}

// null distinguishes a missing/unverifiable provider payload from a region with no listings.
export function subscriptionProviders(details, region, provider = "") {
  const results = details?.["watch/providers"]?.results;
  if (!results || typeof results !== "object" || Array.isArray(results))
    return null;
  const entries = results[region]?.flatrate;
  if (!Array.isArray(entries)) return [];
  return entries
    .filter(
      (p) =>
        Number.isSafeInteger(p?.provider_id) &&
        p.provider_id > 0 &&
        typeof p.provider_name === "string" &&
        p.provider_name.trim() &&
        (!provider || String(p.provider_id) === provider),
    )
    .filter(
      (p, i, a) =>
        a.findIndex((other) => other.provider_id === p.provider_id) === i,
    )
    .map(({ provider_id, provider_name }) => ({ provider_id, provider_name }));
}
