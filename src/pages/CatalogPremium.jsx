import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  Gem,
  MonitorPlay,
  ArrowUpRight,
  Radar,
} from "lucide-react";
import { api, detail, useData } from "../lib/api";
import { date, name, url, languages, regions } from "../lib/engine";
import { indiaDay, releaseWindow } from "../lib/releases";
import {
  countdownRows,
  hiddenGems,
  recentFrom,
  recentStreamingRows,
  subscriptionProviders,
} from "../lib/catalogPremium";
import { Poster, Rating, Result, Save } from "../components/ui";
import "./catalogPremium.css";

function useIndiaToday() {
  const [today, setToday] = useState(indiaDay);
  useEffect(() => {
    let timer;
    const update = () => {
      clearTimeout(timer);
      const nextDay = indiaDay();
      setToday(nextDay);
      const midnight = Date.parse(
        releaseWindow(nextDay).from + "T00:00:00+05:30",
      );
      timer = setTimeout(update, Math.max(100, midnight - Date.now() + 50));
    };
    update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
    };
  }, []);
  return today;
}

function formatDate(value) {
  return new Date(value + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function CatalogShell({ icon: Icon, label, title, description, children }) {
  return (
    <div className="page premium-catalog">
      <div className="pc-hero">
        <div>
          <div className="pc-kicker">
            <Icon size={18} aria-hidden="true" /> {label}
          </div>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <div className="pc-emblem" aria-hidden="true">
          <Icon size={54} strokeWidth={1.4} />
        </div>
      </div>
      {children}
    </div>
  );
}

function Choices({ label, selected, items, onChange }) {
  return (
    <div className="pc-choices" role="group" aria-label={label}>
      {items.map(([value, label]) => (
        <button
          key={value}
          aria-pressed={selected === value}
          onClick={() => onChange(value)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Dropdown({ label, value, onChange, options, placeholder }) {
  return (
    <label className="pc-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(([key, title]) => (
          <option key={key} value={key}>
            {title}
          </option>
        ))}
      </select>
    </label>
  );
}

async function fetchPages(fetchers) {
  const settled = await Promise.allSettled(fetchers.map((fn) => fn()));
  const successful = settled.filter((item) => item.status === "fulfilled");
  if (!successful.length) throw settled[0].reason;
  return {
    rows: successful.flatMap((item) => item.value.results || []),
    partial:
      successful.length !== settled.length ||
      successful.some((item) => item.value.partial),
  };
}

const OFFLINE =
  "Connect TMDB to browse this live catalog. No unverified release, rating or streaming information is shown.";
function CatalogResults({ q, children }) {
  return (
    <Result q={q}>
      {(data) =>
        data.offline ? (
          <div className="panel" role="status">
            <h2>Live catalog unavailable</h2>
            <p className="mt-2">{OFFLINE}</p>
            <Link className="btn ghost mt-4" to="/discover">
              Browse the editorial selection
            </Link>
          </div>
        ) : (
          <>
            {data.partial && (
              <p className="note pc-note" role="status">
                Some catalog results could not be verified. Showing only the
                results that loaded successfully.
              </p>
            )}
            {children(data.rows)}
          </>
        )
      }
    </Result>
  );
}

function TitleCard({ movie, region, caption, children }) {
  const detail =
    url(movie) + (region ? "?region=" + encodeURIComponent(region) : "");
  return (
    <article className="pc-tile">
      <Link
        className="pc-poster"
        to={detail}
        aria-label={"Open " + name(movie)}
      >
        <Poster m={movie} />
      </Link>
      <div className="pc-tile-body">
        <div className="pc-card-caption">{caption}</div>
        <h3>
          <Link to={detail}>{name(movie)}</Link>
        </h3>
        <div className="pc-meta">
          <Rating m={movie} />
          <span>
            {languages[movie.original_language] ||
              movie.original_language ||
              "Language unavailable"}
          </span>
        </div>
        {children}
        <div className="pc-actions">
          <Link className="pc-open" to={detail}>
            Details <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <Save m={movie} cls="pc-save" />
        </div>
      </div>
    </article>
  );
}

export function HiddenGems() {
  const today = useIndiaToday();
  const [language, setLanguage] = useState("");
  const [genre, setGenre] = useState("");
  const q = useData(["premium-gems", today, language, genre], async (live) => {
    if (!live) return { offline: true };
    const params = {
      "primary_release_date.lte": today,
      "vote_average.gte": 7,
      "vote_count.gte": 100,
      sort_by: "vote_count.asc",
      with_original_language: language,
      with_genres: genre,
    };
    return fetchPages(
      [1, 2].map((page) => () => api("discover/movie", { ...params, page })),
    );
  });
  return (
    <CatalogShell
      icon={Gem}
      label="Discover differently"
      title="Hidden Gems"
      description="Discover well-reviewed films beyond the biggest blockbusters, from Indian cinema to international favorites."
    >
      <div className="pc-control panel">
        <div>
          <h2>Find a quieter favorite</h2>
          <p>
            Rated 7+ with 100–5,000 audience votes. Search across a bounded
            sample, not a global ranking.
          </p>
        </div>
        <div className="pc-filter">
          <Dropdown
            label="Language"
            value={language}
            onChange={setLanguage}
            options={Object.entries(languages)}
            placeholder="All languages"
          />
          <Dropdown
            label="Genre"
            value={genre}
            onChange={setGenre}
            options={[
              ["28", "Action"],
              ["12", "Adventure"],
              ["16", "Animation"],
              ["35", "Comedy"],
              ["80", "Crime"],
              ["99", "Documentary"],
              ["18", "Drama"],
              ["14", "Fantasy"],
              ["27", "Horror"],
              ["9648", "Mystery"],
              ["10749", "Romance"],
              ["878", "Sci-Fi"],
              ["53", "Thriller"],
            ]}
            placeholder="All genres"
          />
        </div>
      </div>
      <CatalogResults q={q}>
        {(rows) => {
          const matches = hiddenGems(
            rows.filter((m) => !genre || m.genre_ids?.includes(Number(genre))),
            today,
            language,
          );
          return matches.length ? (
            <>
              <p className="pc-results-count">
                {matches.length} films in this selection
              </p>
              <div className="pc-grid">
                {matches.map((movie) => (
                  <TitleCard
                    key={url(movie)}
                    movie={movie}
                    caption={date(movie).slice(0, 4)}
                  >
                    <p>
                      {movie.vote_count.toLocaleString("en-IN")} audience votes
                    </p>
                  </TitleCard>
                ))}
              </div>
            </>
          ) : (
            <div className="panel" role="status">
              No films in this sample meet the criteria. Try a different
              language or genre.
            </div>
          );
        }}
      </CatalogResults>
    </CatalogShell>
  );
}

export function OTTRadar() {
  const today = useIndiaToday();
  const [type, setType] = useState("movie");
  const [region, setRegion] = useState("IN");
  const [provider, setProvider] = useState("");
  const [language, setLanguage] = useState("");
  const [days, setDays] = useState(90);
  const providers = useData(
    ["premium-ott-providers", type, region],
    async (live) => {
      if (!live) return { offline: true, results: [] };
      return api("watch/providers/" + type, { watch_region: region });
    },
  );
  const q = useData(
    ["premium-ott-radar", type, today, region, provider, language, days],
    async (live) => {
      if (!live) return { offline: true };
      const field =
        type === "movie" ? "primary_release_date" : "first_air_date";
      const params = {
        [field + ".gte"]: recentFrom(today, days),
        [field + ".lte"]: today,
        sort_by: field + ".desc",
        watch_region: region,
        with_watch_monetization_types: "flatrate",
        with_watch_providers: provider,
        with_original_language: language,
        ...(type === "tv" ? { format: "series", with_type: "2|4" } : {}),
      };
      const result = await fetchPages(
        [1, 2].map(
          (page) => () => api("discover/" + type, { ...params, page }),
        ),
      );
      const candidates = recentStreamingRows(
        result.rows,
        type,
        today,
        days,
        language,
      ).slice(0, 12);
      const verified = [];
      let failures = 0;
      // Discover's watch_region is not a proof of availability on its own.
      for (let i = 0; i < candidates.length; i += 4) {
        const batch = candidates.slice(i, i + 4);
        const details = await Promise.allSettled(
          batch.map((m) => detail(true, type, m.id)),
        );
        details.forEach((item, index) => {
          if (item.status === "rejected") {
            failures++;
            return;
          }
          const listings = subscriptionProviders(item.value, region, provider);
          if (listings === null) {
            failures++;
            return;
          }
          if (listings.length)
            verified.push({ ...batch[index], subscriptions: listings });
        });
      }
      if (candidates.length && failures === candidates.length)
        throw Error(
          "Streaming provider listings could not be verified. Please retry.",
        );
      return { rows: verified, partial: result.partial || failures > 0 };
    },
  );
  const options = (providers.data?.results || [])
    .filter(
      (p) =>
        Number.isSafeInteger(p.provider_id) &&
        p.provider_id > 0 &&
        p.provider_name,
    )
    .filter(
      (p, i, a) =>
        a.findIndex((item) => item.provider_id === p.provider_id) === i,
    )
    .map((p) => [String(p.provider_id), p.provider_name]);
  return (
    <CatalogShell
      icon={Radar}
      label="Streaming intelligence"
      title="OTT Radar"
      description="Keep recently released films and web series on your radar, with current regional subscription availability."
    >
      <div className="pc-control panel">
        <div>
          <h2>What’s available to stream</h2>
          <p>
            Dates refer to the film release or first series premiere, not its
            OTT arrival date. Checks up to 12 candidate titles and shows only
            regional subscription listings. Availability can change.
          </p>
        </div>
        <Choices
          label="Content format"
          selected={type}
          items={[
            ["movie", "Movies"],
            ["tv", "Web series"],
          ]}
          onChange={(value) => {
            setType(value);
            setProvider("");
          }}
        />
        <Choices
          label="Original release window"
          selected={days}
          items={[
            [30, "30 days"],
            [90, "90 days"],
            [180, "180 days"],
          ]}
          onChange={setDays}
        />
        <div className="pc-filter">
          <Dropdown
            label="Streaming region"
            value={region}
            onChange={(value) => {
              setRegion(value);
              setProvider("");
            }}
            options={Object.entries(regions)}
          />
          <Dropdown
            label="Subscription provider"
            value={provider}
            onChange={setProvider}
            options={options}
            placeholder={
              providers.isPending ? "Loading providers…" : "All providers"
            }
          />
          <Dropdown
            label="Original language"
            value={language}
            onChange={setLanguage}
            options={Object.entries(languages)}
            placeholder="All languages"
          />
        </div>
        {providers.isError && (
          <p role="alert" className="note">
            Provider list couldn’t load.{" "}
            <button
              className="btn ghost small"
              onClick={() => providers.refetch()}
            >
              Retry
            </button>
          </p>
        )}
      </div>
      <CatalogResults q={q}>
        {(rows) => {
          const matches = recentStreamingRows(
            rows,
            type,
            today,
            days,
            language,
          );
          return matches.length ? (
            <>
              <p className="pc-results-count">
                Subscription listings in {regions[region]} · {matches.length}{" "}
                matches in this selection
              </p>
              <div className="pc-grid">
                {matches.map((movie) => (
                  <TitleCard
                    key={url(movie)}
                    movie={movie}
                    region={region}
                    caption={type === "movie" ? "Movie" : "Web series"}
                  >
                    <p>
                      {type === "movie" ? "Released" : "First aired"}{" "}
                      <time dateTime={date(movie)}>
                        {formatDate(date(movie))}
                      </time>
                    </p>
                    <p className="pc-subscriptions">
                      {movie.subscriptions
                        .map((p) => p.provider_name)
                        .join(" · ")}
                    </p>
                  </TitleCard>
                ))}
              </div>
            </>
          ) : (
            <div className="panel" role="status">
              No verified matches in this selection. Try a wider release window,
              another provider or another language.
            </div>
          );
        }}
      </CatalogResults>
      <p className="note pc-note">
        Streaming data provided by JustWatch via TMDB. Check title details for
        available provider links and current offers.
      </p>
      <Link className="btn ghost" to="/ott">
        Full streaming guide <MonitorPlay size={18} aria-hidden="true" />
      </Link>
    </CatalogShell>
  );
}

export function ReleaseCountdown() {
  const today = useIndiaToday();
  const [type, setType] = useState("movie");
  const [days, setDays] = useState(90);
  const [india, setIndia] = useState(false);
  const window = releaseWindow(today, days);
  const q = useData(
    ["premium-countdown", type, today, days, india],
    async (live) => {
      if (!live) return { offline: true };
      const field =
        type === "movie" ? "primary_release_date" : "first_air_date";
      const request = (page) =>
        api("discover/" + type, {
          [field + ".gte"]: window.from,
          [field + ".lte"]: window.until,
          sort_by: "popularity.desc",
          with_origin_country: india ? "IN" : undefined,
          ...(type === "tv" ? { format: "series", with_type: "2|4" } : {}),
          page,
        });
      return fetchPages([() => request(1), () => request(2)]);
    },
    true,
    { refetchInterval: 15 * 60 * 1000, refetchOnWindowFocus: true },
  );
  return (
    <CatalogShell
      icon={CalendarClock}
      label="Your cinematic calendar"
      title="Release Countdown"
      description="See how many days remain until announced movie or series premieres. Dates automatically roll forward at midnight in India."
    >
      <div className="pc-control panel">
        <div>
          <h2>Next on the calendar</h2>
          <p>
            Upcoming from {formatDate(window.from)} to{" "}
            {formatDate(window.until)} (IST). Catalog premiere dates may change
            and do not guarantee local theatrical or OTT release.
          </p>
        </div>
        <Choices
          label="Content format"
          selected={type}
          items={[
            ["movie", "Movies"],
            ["tv", "Web series"],
          ]}
          onChange={setType}
        />
        <Choices
          label="Countdown time window"
          selected={days}
          items={[
            [7, "7 days"],
            [30, "30 days"],
            [90, "90 days"],
            [180, "180 days"],
          ]}
          onChange={setDays}
        />
        <Choices
          label="Production origin"
          selected={india}
          items={[
            [false, "Global"],
            [true, "Indian originals"],
          ]}
          onChange={setIndia}
        />
      </div>
      <CatalogResults q={q}>
        {(rows) => {
          const matches = countdownRows(rows, type, today, days);
          return matches.length ? (
            <>
              <p className="pc-results-count">
                {matches.length} upcoming titles in this selection · nearest
                first
              </p>
              <div className="pc-grid">
                {matches.map(({ movie, days: remaining }) => (
                  <TitleCard
                    key={url(movie)}
                    movie={movie}
                    caption={
                      <time dateTime={date(movie)}>
                        {formatDate(date(movie))}
                      </time>
                    }
                  >
                    <div className="pc-countdown">
                      <CalendarClock size={18} aria-hidden="true" />
                      <strong>{remaining}</strong>{" "}
                      {remaining === 1 ? "day" : "days"} left
                    </div>
                  </TitleCard>
                ))}
              </div>
            </>
          ) : (
            <div className="panel" role="status">
              No confirmed future dates in this selection. Try a wider window.
            </div>
          );
        }}
      </CatalogResults>
      <p className="note pc-note">
        This countdown is based on the dates currently in TMDB, excludes today
        and past premieres, and updates in India time.
      </p>
    </CatalogShell>
  );
}
