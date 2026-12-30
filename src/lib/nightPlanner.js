import { date, ids, kind, name } from "./engine.js";
import { indiaDay } from "./releases.js";

export const budgets = [90, 120, 150, 180, 240, 300, 360, 420];
export const breaks = [0, 10, 15, 20, 30];
export const movieGenres = [
  28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 53,
  10752, 37,
];
const validTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");
export const defaults = {
  budget: 240,
  count: 2,
  interval: 15,
  genre: "",
  lang: "",
  start: "20:00",
};

export function normalizeFilters(f) {
  return {
    budget: budgets.includes(+f.budget) ? +f.budget : defaults.budget,
    count: +f.count === 1 ? 1 : 2,
    interval: breaks.includes(+f.interval) ? +f.interval : defaults.interval,
    genre: movieGenres.includes(+f.genre) ? String(+f.genre) : "",
    lang: /^[a-z]{2}$/.test(f.lang || "") ? f.lang : "",
    start: validTime(f.start) ? f.start : defaults.start,
  };
}

export function readShared(params) {
  if (!params.has("films")) return null;
  if (
    ["films", "budget", "break", "start"].some(
      (key) => params.getAll(key).length !== 1,
    )
  )
    return { invalid: true };
  const raw = params.get("films") || "";
  const films = raw.split(",");
  const budget = Number(params.get("budget")),
    interval = Number(params.get("break"));
  const start = params.get("start");
  if (
    films.length < 1 ||
    films.length > 2 ||
    films.some((x) => !/^([1-9]\d{0,8})$/.test(x)) ||
    new Set(films).size !== films.length ||
    !budgets.includes(budget) ||
    !params.has("break") ||
    !breaks.includes(interval) ||
    !validTime(start)
  )
    return { invalid: true };
  return {
    films: films.map(Number),
    filters: { ...defaults, budget, interval, start, count: films.length },
  };
}

export function eligible(m, f, today = indiaDay(), editorial = false) {
  const released = date(m);
  const releasedDate =
    /^\d{4}-\d{2}-\d{2}$/.test(released) &&
    released <= today &&
    Number.isFinite(Date.parse(released)) &&
    new Date(released).toISOString().slice(0, 10) === released;
  const releasedYear =
    editorial && /^\d{4}$/.test(released) && released < today.slice(0, 4);
  return (
    Number.isInteger(m.id) &&
    m.id > 0 &&
    !!name(m) &&
    kind(m) === "movie" &&
    !m.adult &&
    Number.isInteger(m.runtime) &&
    m.runtime > 0 &&
    m.runtime <= f.budget &&
    (releasedDate || releasedYear) &&
    (!f.genre || ids(m).includes(+f.genre)) &&
    (!f.lang || m.original_language === f.lang)
  );
}

export function buildPlans(
  items,
  filters,
  { today = indiaDay(), editorial = false } = {},
) {
  const f = normalizeFilters(filters);
  const seen = new Set(),
    list = items.filter((m) => {
      if (!eligible(m, f, today, editorial) || seen.has(m.id)) return false;
      seen.add(m.id);
      return true;
    });
  const plans = [];
  const add = (films) => {
    const total =
      films.reduce((s, m) => s + m.runtime, 0) +
      (films.length === 2 ? f.interval : 0);
    if (total > f.budget) return;
    const quality =
      films.reduce(
        (s, m) => s + (Number.isFinite(m.vote_average) ? m.vote_average : 0),
        0,
      ) / films.length;
    plans.push({
      films,
      total,
      spare: f.budget - total,
      quality,
      key: films.map((m) => m.id).join(","),
    });
  };
  for (let i = 0; i < list.length; i++) {
    if (f.count === 1) add([list[i]]);
    else for (let j = i + 1; j < list.length; j++) add([list[i], list[j]]);
  }
  return plans
    .sort(
      (a, b) =>
        a.spare - b.spare ||
        b.quality - a.quality ||
        a.key.localeCompare(b.key),
    )
    .slice(0, 24);
}

export function timeLabel(start, offset) {
  const [h, m] = start.split(":").map(Number),
    total = h * 60 + m + offset;
  const day = Math.floor(total / 1440),
    minute = total % 1440;
  return (
    String(Math.floor(minute / 60)).padStart(2, "0") +
    ":" +
    String(minute % 60).padStart(2, "0") +
    (day ? " (+1 day)" : "")
  );
}
export function durationLabel(n) {
  return [
    n >= 60 ? Math.floor(n / 60) + "h" : "",
    n % 60 || n < 60 ? (n % 60) + "m" : "",
  ]
    .filter(Boolean)
    .join(" ");
}
export function planLink(plan, f) {
  return (
    "/night-planner?" +
    new URLSearchParams({
      films: plan.films.map((m) => m.id).join(","),
      budget: f.budget,
      break: f.count === 2 ? f.interval : 0,
      start: f.start,
    })
  );
}
