import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Dna,
  Film,
  Tv,
  Heart,
  Star,
  Bookmark,
  Globe2,
  Sparkles,
  BarChart3,
  CalendarDays,
  ArrowUpRight,
  LockKeyhole,
} from "lucide-react";
import { useAccount } from "../lib/account";
import { cinemaDNA, cineWrapped, recapYears } from "../lib/cinemaTaste";
import { name, url, kind } from "../lib/engine";
import { Loading, Poster } from "../components/ui";
import "./cinemaTaste.css";

function TasteShell({ title, intro, icon: Icon, children }) {
  return (
    <div className="page taste-page">
      <div className="taste-hero">
        <div>
          <div className="taste-eyebrow">
            <Icon size={18} aria-hidden="true" /> YOUR SPACE
          </div>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        <div className="taste-hero-art" aria-hidden="true">
          <Icon size={68} />
        </div>
      </div>
      {children}
      <p className="taste-privacy">
        <LockKeyhole aria-hidden="true" size={15} /> Personal insights are
        calculated from your own saved library. No external AI service is used.
      </p>
    </div>
  );
}

function AccountGate({ children, route }) {
  const { user, ready, loading } = useAccount();
  const client = useQueryClient();
  if (!ready || loading) return <Loading />;
  if (!user)
    return (
      <section className="panel taste-empty">
        <LockKeyhole size={27} aria-hidden="true" />
        <h2>Make it yours</h2>
        <p>Sign in to see insights from your private movie and TV library.</p>
        <div className="taste-actions">
          <Link className="btn" to="/login" state={{ from: route }}>
            Sign in
          </Link>
          <Link className="btn ghost" to="/discover">
            Explore titles
          </Link>
        </div>
      </section>
    );
  const q = client.getQueryState(["private", user.id]);
  if (q?.status === "error")
    return (
      <section className="panel taste-empty" role="alert">
        <h2>Your library could not be loaded</h2>
        <p>Try again before calculating your personal insights.</p>
        <button
          className="btn"
          onClick={() =>
            client.refetchQueries({
              queryKey: ["private", user.id],
              exact: true,
            })
          }
        >
          Retry
        </button>
      </section>
    );
  if (q?.status !== "success") return <Loading />;
  return children;
}

function Metric({ label, value, icon: Icon }) {
  return (
    <div className="taste-metric">
      <Icon size={20} aria-hidden="true" />
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function GenreBars({ values, count, links = false }) {
  if (!values.length)
    return <p className="taste-muted">No known genres yet.</p>;
  return (
    <ul className="taste-bars">
      {values.slice(0, 6).map(({ id, label, count: n, movies, tv }) => (
        <li key={id}>
          <div className="taste-bar-label">
            {links ? (
              <Link
                to={
                  "/discover?" +
                  new URLSearchParams({
                    type: tv > movies ? "tv" : "movie",
                    genre: String(id),
                  })
                }
              >
                {label} <ArrowUpRight size={13} aria-hidden="true" />
              </Link>
            ) : (
              <span>{label}</span>
            )}
            <span>
              {n} {n === 1 ? "title" : "titles"}
            </span>
          </div>
          <div className="taste-track" aria-hidden="true">
            <span style={{ width: Math.round((n / count) * 100) + "%" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function LanguageList({ values }) {
  return values.length ? (
    <ul className="taste-language-list">
      {values.slice(0, 6).map(({ id, label, count }) => (
        <li key={id}>
          <span>{label}</span>
          <strong>{count}</strong>
        </li>
      ))}
    </ul>
  ) : (
    <p className="taste-muted">Original language data unavailable.</p>
  );
}

function FormatSplit({ movie, tv }) {
  return (
    <div className="taste-format">
      <div className="taste-format-legend">
        <div>
          <Film size={16} aria-hidden="true" />
          <strong>{movie}</strong>
          <span>Movies</span>
        </div>
        <div>
          <Tv size={16} aria-hidden="true" />
          <strong>{tv}</strong>
          <span>TV & series</span>
        </div>
      </div>
      {movie + tv > 0 && (
        <div className="taste-format-track" aria-hidden="true">
          {movie > 0 && <span style={{ flexGrow: movie }} />}
          {tv > 0 && <span style={{ flexGrow: tv }} />}
        </div>
      )}
    </div>
  );
}

function DNAContent() {
  const { rows, prefs } = useAccount();
  const data = cinemaDNA(rows, prefs);
  if (!(data.sampleCount || data.preferences.length || data.preferredLanguage))
    return (
      <section className="panel taste-empty">
        <Dna size={32} aria-hidden="true" />
        <h2>Your Cinema DNA is waiting</h2>
        <p>
          Mark titles as watched, favorite them, or rate them to reveal patterns
          in your cinematic taste.
        </p>
        <div className="taste-actions">
          <Link className="btn" to="/discover">
            Find a movie
          </Link>
          <Link className="btn ghost" to="/profile">
            Set preferences
          </Link>
        </div>
      </section>
    );
  const hasLiked = data.likedCount > 0;
  return (
    <>
      <div className="taste-metrics taste-metrics-three">
        <Metric
          label="Titles in taste profile"
          value={data.sampleCount}
          icon={Sparkles}
        />
        <Metric label="Favorites" value={data.favoriteCount} icon={Heart} />
        <Metric label="Marked watched" value={data.watchedCount} icon={Film} />
      </div>
      <div className="taste-panels">
        <section className="panel taste-panel">
          <h2>
            <Dna size={22} aria-hidden="true" />
            {hasLiked ? "Genres you enjoy" : "Genres you explore"}
          </h2>
          <p className="taste-muted">
            {hasLiked
              ? `Based on ${data.likedCount} distinct favorites or titles you rated 7+. A title counts once per genre.`
              : "Based on titles you marked watched. Watching a film does not necessarily mean you liked it."}
          </p>
          <GenreBars
            values={hasLiked ? data.topGenres : data.exploredGenres}
            count={hasLiked ? data.likedCount : data.sampleCount}
            links
          />
        </section>
        <section className="panel taste-panel">
          <h2>
            <Globe2 size={22} aria-hidden="true" />
            Languages & format
          </h2>
          <p className="taste-muted">
            Original languages from your unique taste-profile titles.
          </p>
          <LanguageList values={data.topLanguages} />
          <FormatSplit movie={data.format.movie} tv={data.format.tv} />
        </section>
        <section className="panel taste-panel taste-full">
          <h2>
            <Sparkles size={22} aria-hidden="true" />
            Your stated preferences
          </h2>
          <p className="taste-muted">
            These settings come from your profile, separate from your library
            patterns.
          </p>
          <div className="taste-chips">
            {data.preferences.map(({ id, label }) => (
              <span key={id}>{label}</span>
            ))}
            {data.preferredLanguage && <span>{data.preferredLanguage}</span>}
            {!data.preferences.length && !data.preferredLanguage && (
              <p className="taste-muted">No preferences set yet.</p>
            )}
          </div>
          <div className="taste-actions">
            <Link className="btn ghost" to="/profile">
              Edit preferences
            </Link>
            <Link className="btn" to="/pick-for-me">
              Find my next watch
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

export function CinemaDNA() {
  return (
    <TasteShell
      title="Cinema DNA"
      intro="Discover the genres, languages and formats that shape your personal film identity."
      icon={Dna}
    >
      <AccountGate route="/cinema-dna">
        <DNAContent />
      </AccountGate>
    </TasteShell>
  );
}

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function WrappedContent() {
  const { rows } = useAccount();
  const [year, setYear] = useState("all");
  const years = recapYears(rows);
  const selected = year !== "all" && !years.includes(year) ? "all" : year;
  const data = cineWrapped(rows, selected);
  const max = Math.max(1, ...data.monthCounts);
  return (
    <>
      <div className="taste-period">
        <div>
          <h2>{selected === "all" ? "All-time recap" : `${selected} recap`}</h2>
          <p className="taste-muted">
            Based on when records were added to your library (India time).
          </p>
        </div>
        <label>
          Period
          <select value={selected} onChange={(e) => setYear(e.target.value)}>
            <option value="all">All time</option>
            {years.map((y) => (
              <option value={y} key={y}>
                {y}
              </option>
            ))}
          </select>
        </label>
      </div>
      {!data.uniqueCount ? (
        <section className="panel taste-empty">
          <BarChart3 size={32} aria-hidden="true" />
          <h2>No activity in this period</h2>
          <p>
            Your recap grows as you start watching, rating and saving titles in
            CINEVERSE.
          </p>
          <Link to="/discover" className="btn">
            Discover titles
          </Link>
        </section>
      ) : (
        <>
          <div className="taste-metrics">
            <Metric
              label="Marked watched"
              value={data.watchedCount}
              icon={Film}
            />
            <Metric
              label="Favorites recorded"
              value={data.favoriteCount}
              icon={Heart}
            />
            <Metric
              label="Watchlist entries"
              value={data.watchlistCount}
              icon={Bookmark}
            />
            <Metric label="Titles rated" value={data.ratingCount} icon={Star} />
          </div>
          <div className="taste-panels">
            <section className="panel taste-panel">
              <h2>
                <Film size={22} aria-hidden="true" />
                Your watched mix
              </h2>
              <FormatSplit movie={data.movies} tv={data.tv} />
              <h3>Most watched genres</h3>
              <GenreBars values={data.genreCounts} count={data.watchedCount} />
            </section>
            <section className="panel taste-panel">
              <h2>
                <Globe2 size={22} aria-hidden="true" />
                Languages watched
              </h2>
              <LanguageList values={data.languageCounts} />
              <div className="taste-rating">
                <Star aria-hidden="true" size={24} />
                <strong>
                  {data.averageRating === null
                    ? "—"
                    : data.averageRating.toFixed(1) + "/10"}
                </strong>
                <span>Average of your personal ratings</span>
              </div>
            </section>
            {selected !== "all" && (
              <section className="panel taste-panel taste-full">
                <h2>
                  <CalendarDays size={22} aria-hidden="true" />
                  Monthly activity
                </h2>
                <p className="taste-muted">
                  Titles marked as watched in {selected}; these are saved record
                  dates, not actual viewing dates.
                </p>
                <div
                  className="taste-months"
                  role="list"
                  aria-label="Monthly watched records"
                >
                  {months.map((month, i) => (
                    <div key={month} role="listitem">
                      <strong>{data.monthCounts[i]}</strong>
                      <div className="taste-month-track" aria-hidden="true">
                        <span
                          style={{
                            height: (data.monthCounts[i] / max) * 100 + "%",
                          }}
                        />
                      </div>
                      <span>{month}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <section className="panel taste-panel taste-full">
              <h2>
                <Star size={22} aria-hidden="true" />
                Your highest-rated titles
              </h2>
              {data.topRated.length ? (
                <div className="taste-top-list">
                  {data.topRated.map(({ rating, item }) => (
                    <Link
                      key={url(item)}
                      to={url(item)}
                      className="taste-top-item"
                    >
                      <div className="taste-top-poster">
                        <Poster m={item} w={185} />
                      </div>
                      <span>
                        <strong>{name(item)}</strong>
                        <small>
                          {kind(item) === "movie" ? "Movie" : "TV & series"}
                        </small>
                      </span>
                      <b>{rating}/10</b>
                      <ArrowUpRight size={17} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="taste-muted">
                  Rate a title to see your favorites ranked here.
                </p>
              )}
            </section>
          </div>
        </>
      )}
      <p className="taste-muted taste-recap-note">
        Recap reflects current saved records, not deleted activity or total
        viewing hours.{" "}
        {data.undated > 0 &&
          "Entries without a recorded date appear only in All time."}
      </p>
    </>
  );
}

export function CineWrapped() {
  return (
    <TasteShell
      title="Cine Wrapped"
      intro="Look back at your cinematic journey with a personal recap drawn from your library."
      icon={BarChart3}
    >
      <AccountGate route="/cine-wrapped">
        <WrappedContent />
      </AccountGate>
    </TasteShell>
  );
}
