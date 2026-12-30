import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Clock,
  Coffee,
  Film,
  Link2,
  Sparkles,
  Timer,
} from "lucide-react";
import { api, catalog, useData } from "../lib/api";
import { shelf } from "../lib/editorial";
import { date, genres, languages, name, unique, url } from "../lib/engine";
import {
  budgets,
  breaks,
  movieGenres,
  defaults,
  normalizeFilters,
  readShared,
  buildPlans,
  planLink,
  timeLabel,
  durationLabel,
} from "../lib/nightPlanner";
import { Poster, Rating, Save } from "../components/ui";
import "./nightPlanner.css";

async function loadCandidates(live, f, shared) {
  const selected = shared?.films;
  if (!live) {
    return {
      editorial: true,
      films: selected
        ? selected.map((id) => shelf.find((m) => m.id === id)).filter(Boolean)
        : shelf,
      missing: 0,
    };
  }
  let movies;
  if (selected) movies = selected.map((id) => ({ id }));
  else {
    const args = {
      genre: f.genre,
      lang: f.lang,
      max: f.budget - (f.count === 2 ? f.interval : 0),
    };
    const pages = await Promise.allSettled([
      catalog(true, "movie", args, 1),
      f.count === 2
        ? catalog(true, "movie", { ...args, max: Math.floor(args.max / 2) }, 1)
        : catalog(true, "movie", args, 2),
    ]);
    if (pages.every((p) => p.status === "rejected")) throw pages[0].reason;
    movies = unique(
      pages.flatMap((p) =>
        p.status === "fulfilled"
          ? (p.value.results || []).slice(
              0,
              pages.some((item) => item.status === "rejected") ? 16 : 8,
            )
          : [],
      ),
    )
      .filter((m) => m.id && !m.adult)
      .slice(0, 16);
  }
  let films = [],
    missing = 0;
  for (let i = 0; i < movies.length; i += 4) {
    const responses = await Promise.allSettled(
      movies.slice(i, i + 4).map((m) => api("movie/" + m.id)),
    );
    for (const r of responses) {
      if (r.status === "fulfilled") films.push(r.value);
      else missing++;
    }
  }
  if (movies.length && !films.length && missing)
    throw Error("Movie details could not be loaded. Try again.");
  return { editorial: false, films, missing };
}
function PlanResult({
  plan,
  filters,
  position,
  total,
  move,
  editorial,
  missing,
  shared,
}) {
  const [copy, setCopy] = useState("");
  const [showLink, setShowLink] = useState(false);
  const path = planLink(plan, filters);
  const link = window.location.origin + path;
  const interval = plan.films.length === 2 ? filters.interval : 0;
  const offsets = plan.films.map((m, i) =>
    i === 0 ? 0 : plan.films[0].runtime + interval,
  );
  async function share() {
    try {
      await navigator.clipboard.writeText(link);
      setCopy("Plan link copied!");
    } catch {
      setShowLink(true);
      setCopy("Copy the link below to share.");
    }
  }
  return (
    <section className="night-result" aria-label="Your movie night plan">
      <div className="night-result-head">
        <div>
          <div className="night-eyebrow">
            <Sparkles size={15} /> {shared ? "Shared plan" : "Your movie night"}
          </div>
          <h2>
            {plan.films.length === 2 ? "Double feature" : "One great film"}
          </h2>
          <p>
            {editorial
              ? "Editorial selection"
              : "Based on available catalog runtimes"}
            {missing > 0 ? " · Some details could not be loaded" : ""}
          </p>
        </div>
        <div className="night-time">
          <Clock size={19} />
          <strong>{durationLabel(plan.total)}</strong>
          <span>{durationLabel(plan.spare)} free</span>
        </div>
      </div>
      <div
        className="night-timeline"
        aria-label={
          "Runtime " +
          durationLabel(plan.total) +
          ", spare time " +
          durationLabel(plan.spare)
        }
      >
        {plan.films.map((m, i) => (
          <div
            key={m.id}
            style={{ flexGrow: m.runtime }}
            className={"night-segment seg-" + i}
            title={name(m) + " · " + m.runtime + " min"}
          />
        ))}
        {interval > 0 && (
          <div
            className="night-break-segment"
            style={{ flexGrow: interval, order: 1 }}
            title={"Break " + interval + " min"}
          />
        )}
        {plan.spare > 0 && (
          <div
            className="night-spare-segment"
            style={{ flexGrow: plan.spare }}
            title={"Free " + plan.spare + " min"}
          />
        )}
      </div>
      <div className="night-clockline">
        <span>Start · {filters.start}</span>
        <span>Finish · {timeLabel(filters.start, plan.total)}</span>
      </div>
      <div className="night-films">
        {plan.films.map((m, i) => (
          <div key={m.id}>
            {i === 1 && interval > 0 && (
              <div className="night-break">
                <Coffee size={17} /> {interval}-minute interval{" "}
                <span>{timeLabel(filters.start, plan.films[0].runtime)}</span>
              </div>
            )}
            <article className="night-film">
              <Link
                className="night-poster"
                to={url(m)}
                aria-label={"Details for " + name(m)}
              >
                <Poster m={m} />
              </Link>
              <div className="night-film-info">
                <div className="night-meta">
                  <span>
                    {timeLabel(filters.start, offsets[i])} –{" "}
                    {timeLabel(filters.start, offsets[i] + m.runtime)}
                  </span>
                  <Rating m={m} />
                </div>
                <h3>
                  <Link to={url(m)}>{name(m)}</Link>
                </h3>
                <p>
                  {m.runtime} min · {date(m).slice(0, 4)}
                  {languages[m.original_language]
                    ? " · " + languages[m.original_language]
                    : ""}
                </p>
                <div className="night-film-actions">
                  <Link className="night-detail" to={url(m)}>
                    Details & streaming <ArrowUpRight size={15} />
                  </Link>
                  <Save m={m} cls="btn ghost small">
                    Watchlist
                  </Save>
                </div>
              </div>
            </article>
          </div>
        ))}
      </div>
      <div className="night-result-footer">
        {!shared && total > 1 && (
          <div className="night-pager">
            <button
              className="btn ghost"
              disabled={position === 0}
              onClick={() => move(position - 1)}
              aria-label="Previous plan"
            >
              <ArrowLeft size={18} />
            </button>
            <span>
              Plan {position + 1} of {total}
            </span>
            <button
              className="btn ghost"
              disabled={position === total - 1}
              onClick={() => move(position + 1)}
              aria-label="Next plan"
            >
              <ArrowRight size={18} />
            </button>
          </div>
        )}
        <button className="btn" onClick={share}>
          <Link2 size={18} /> Copy plan link
        </button>
      </div>
      <div className="night-share" role="status">
        {copy}
        {showLink && (
          <input
            readOnly
            aria-label="Shareable plan link"
            value={link}
            onFocus={(e) => e.currentTarget.select()}
          />
        )}
      </div>
    </section>
  );
}
export default function NightPlanner() {
  const [params, setParams] = useSearchParams();
  const shared = useMemo(() => readShared(params), [params]);
  const [filters, setFilters] = useState(() =>
    shared && !shared.invalid ? shared.filters : defaults,
  );
  const [applied, setApplied] = useState(() =>
    shared && !shared.invalid ? shared.filters : null,
  );
  const [position, setPosition] = useState(0);
  const validShared = shared && !shared.invalid && applied ? shared : null;
  const query = useData(
    ["night-planner", applied, validShared?.films],
    (live) => loadCandidates(live, applied, validShared),
    !!applied,
  );
  const plans = useMemo(() => {
    if (!query.data || !applied) return [];
    if (validShared) {
      if (query.data.films.length !== validShared.films.length) return [];
      const exact = validShared.films.map((id) =>
        query.data.films.find((m) => m.id === id),
      );
      if (exact.some((x) => !x)) return [];
      return buildPlans(exact, applied, { editorial: query.data.editorial });
    }
    return buildPlans(query.data.films, applied, {
      editorial: query.data.editorial,
    });
  }, [query.data, applied, validShared]);
  const plan = plans[Math.min(position, Math.max(0, plans.length - 1))];
  function set(key, value) {
    setFilters((old) => ({ ...old, [key]: value }));
  }
  function submit(e) {
    e.preventDefault();
    setPosition(0);
    setApplied(normalizeFilters(filters));
    if (shared) setParams({}, { replace: true });
  }
  return (
    <div className="page night">
      <div className="night-hero">
        <div>
          <div className="night-eyebrow">
            <CalendarClock size={18} /> CINE TOOLS
          </div>
          <h1>Movie Night Planner</h1>
          <p>
            Make every minute count. Find a single film or a double feature that
            actually fits your evening.
          </p>
        </div>
        <div className="night-hero-art" aria-hidden="true">
          <Film size={48} />
          <Clock size={31} />
        </div>
      </div>
      {shared?.invalid && (
        <p className="panel" role="alert">
          This shared link is invalid. You can build a fresh plan below.
        </p>
      )}
      <form className="night-form panel" onSubmit={submit}>
        <h2>Plan your evening</h2>
        <div className="night-fields">
          <label>
            Time available
            <select
              value={filters.budget}
              onChange={(e) => set("budget", +e.target.value)}
            >
              {budgets.map((x) => (
                <option key={x} value={x}>
                  {durationLabel(x)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Number of films
            <select
              value={filters.count}
              onChange={(e) => set("count", +e.target.value)}
            >
              <option value={1}>Single film</option>
              <option value={2}>Double feature</option>
            </select>
          </label>
          <label>
            Start time
            <input
              type="time"
              value={filters.start}
              required
              onChange={(e) => set("start", e.target.value)}
            />
          </label>
          <label>
            Intermission
            <select
              disabled={filters.count === 1}
              value={filters.interval}
              onChange={(e) => set("interval", +e.target.value)}
            >
              {breaks.map((x) => (
                <option key={x} value={x}>
                  {x ? x + " min" : "No break"}
                </option>
              ))}
            </select>
          </label>
          <label>
            Genre
            <select
              value={filters.genre}
              onChange={(e) => set("genre", e.target.value)}
            >
              <option value="">Any genre</option>
              {movieGenres.map((x) => (
                <option key={x} value={x}>
                  {genres[x]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Language
            <select
              value={filters.lang}
              onChange={(e) => set("lang", e.target.value)}
            >
              <option value="">Any language</option>
              {Object.entries(languages).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn night-submit" type="submit">
          <Timer size={19} /> Build my plan
        </button>
      </form>
      {applied &&
        (query.isPending ? (
          <div className="panel night-loading" role="status">
            Checking exact movie runtimes…
          </div>
        ) : query.isError ? (
          <div className="panel" role="alert">
            <p>{query.error.message || "Could not load the catalog."}</p>
            <button className="btn ghost" onClick={() => query.refetch()}>
              Retry
            </button>
          </div>
        ) : plan ? (
          <PlanResult
            key={
              plan.key +
              "-" +
              applied.start +
              "-" +
              applied.budget +
              "-" +
              applied.interval
            }
            plan={plan}
            filters={applied}
            position={Math.min(position, plans.length - 1)}
            total={plans.length}
            move={setPosition}
            editorial={query.data.editorial}
            missing={query.data.missing}
            shared={!!validShared}
          />
        ) : (
          <div className="panel night-empty" role="status">
            <h2>
              {validShared
                ? "Shared plan unavailable"
                : "No fitting plan in this selection"}
            </h2>
            <p>
              {validShared
                ? "One or more films may be unavailable, or their current runtimes no longer fit."
                : "Try a longer time budget, fewer films or wider genre/language filters. No filter was relaxed."}
            </p>
          </div>
        ))}
      <p className="note night-note">
        Plans use confirmed movie runtimes from a bounded catalog sample.
        Trailers, ads and streaming availability may vary. Check each title's
        streaming guide.
      </p>
    </div>
  );
}
