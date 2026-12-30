import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clapperboard,
  Globe2,
  Orbit,
  ScanEye,
  Sparkles,
  Tv,
  Zap,
} from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { catalog, image, useData } from "../lib/api";
import { date, name, url } from "../lib/engine";
import { indianLanguages } from "../lib/india";
import "./immersive.css";
const Scene = lazy(() => import("./ImmersiveScene"));
const worlds = [
  {
    id: "cosmos",
    label: "Sci-fi",
    title: "Beyond the stars",
    line: "Venture into impossible futures, distant worlds and the mysteries of space.",
    color: "#9c83ff",
    icon: Orbit,
    filter: { genre: "878" },
    to: "/movies?genre=878",
    type: "movie",
  },
  {
    id: "shadow",
    label: "Thriller",
    title: "Into the shadows",
    line: "Twists, ticking clocks and stories that keep you guessing until the final frame.",
    color: "#ff7868",
    icon: ScanEye,
    filter: { genre: "53" },
    to: "/movies?genre=53",
    type: "movie",
  },
  {
    id: "india",
    label: "Indian cinema",
    title: "A billion stories",
    line: "Discover the worlds of Indian cinema — from Hindi and Bengali to South Indian languages.",
    color: "#f4b85e",
    icon: Globe2,
    filter: { origin: "IN" },
    to: "/movies?origin=IN",
    type: "movie",
  },
  {
    id: "series",
    label: "Web series",
    title: "Worlds without end",
    line: "Step inside unforgettable streaming originals and binge-worthy stories.",
    color: "#43dcd8",
    icon: Tv,
    filter: { series: true, region: "IN" },
    to: "/web-series?region=IN",
    type: "tv",
  },
];

function World({ world, index, report, attach }) {
  const q = useData(["immersive", world.id], async (live) => {
    const data = await catalog(live, world.type, world.filter);
    return {
      ...data,
      editorial: !live,
      results:
        !live && world.id === "india"
          ? data.results.filter((m) =>
              indianLanguages.includes(m.original_language),
            )
          : data.results,
    };
  });
  const results = (q.data?.results || []).filter((m) => m.id).slice(0, 4);
  const backdrop = results.find((x) => x.backdrop_path);
  useEffect(() => {
    report(index, backdrop || null);
  }, [index, backdrop, report]);
  const Icon = world.icon;
  return (
    <section
      className="iv-chapter"
      ref={attach}
      id={"world-" + world.id}
      aria-labelledby={"heading-" + world.id}
      style={{ "--world": world.color }}
    >
      <div className="iv-chapter-inner">
        <div className="iv-kicker">
          <Icon size={18} /> {world.label}
        </div>
        <h2 id={"heading-" + world.id}>{world.title}</h2>
        <p>{world.line}</p>
        <Link to={world.to} className="iv-action">
          Explore {world.label} <ArrowUpRight size={17} />
        </Link>
        {q.data?.editorial && (
          <div className="iv-editorial">
            Editorial selection · Live catalog unavailable
          </div>
        )}
        <div className="iv-title-list" aria-label={world.label + " titles"}>
          {q.isPending ? (
            <p role="status">Loading titles…</p>
          ) : q.isError ? (
            <div role="status">
              <p>Catalog couldn't load.</p>
              <button onClick={() => q.refetch()}>Try again</button>
            </div>
          ) : results.length === 0 ? (
            <p>No titles available in this collection yet.</p>
          ) : (
            results.map((m) => (
              <Link key={m.id} className="iv-title" to={url(m)}>
                <div className="iv-poster">
                  {m.poster_path ? (
                    <img
                      src={image(m.poster_path, 185)}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.hidden = true;
                      }}
                    />
                  ) : (
                    <Clapperboard size={22} />
                  )}
                </div>
                <div>
                  <strong>{name(m)}</strong>
                  <span>
                    {date(m).slice(0, 4) || "Release date unknown"}
                    {m.vote_average > 0
                      ? " · ★ " + m.vote_average.toFixed(1)
                      : ""}
                  </span>
                </div>
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export default function Immersive() {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const [backdrops, setBackdrops] = useState({});
  const sections = useRef([]);
  const desktop =
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 850px) and (pointer:fine)").matches;
  const animated = !failed && (mode ?? (desktop && !reduced));
  const report = useCallback(
    (index, backdrop) =>
      setBackdrops((old) =>
        old[index]?.id === backdrop?.id ? old : { ...old, [index]: backdrop },
      ),
    [],
  );
  const handleFailure = useCallback(() => setFailed(true), []);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const threshold = innerHeight * 0.6;
      let next = 0;
      sections.current.forEach((section, index) => {
        if (section && section.getBoundingClientRect().top <= threshold)
          next = index;
      });
      setActive(next);
    };
    function scroll() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", scroll);
    update();
    return () => {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  function go(index) {
    setActive(index);
    sections.current[index]?.scrollIntoView({
      behavior: reduced || !animated ? "instant" : "smooth",
      block: "start",
    });
  }
  const world = worlds[active],
    backdrop = backdrops[active];
  return (
    <div className="iv">
      <div className="iv-intro">
        <div className="iv-top">
          <Link to="/" className="iv-back">
            <ArrowLeft size={16} /> Classic mode
          </Link>
          <span>
            <Sparkles size={15} /> CINEVERSE IMMERSIVE
          </span>
        </div>
        <div className="iv-intro-content">
          <div className="iv-kicker">
            <Orbit size={17} /> A different way to discover
          </div>
          <h1>
            Cinema beyond
            <br />
            <em>the screen.</em>
          </h1>
          <p>
            Four cinematic worlds. Infinite stories. Scroll through the portal
            and find your next obsession.
          </p>
          <button className="iv-action iv-primary" onClick={() => go(0)}>
            Enter the worlds <ArrowDown size={19} />
          </button>
        </div>
        <div className="iv-orbit-art" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <b />
        </div>
      </div>
      <div className="iv-journey">
        <aside
          className="iv-visual"
          style={{ "--world": world.color }}
          aria-label="Cinematic portal"
        >
          <div
            className="iv-art"
            key={world.id}
            style={
              backdrop
                ? {
                    backgroundImage:
                      "url(" + image(backdrop.backdrop_path, 780) + ")",
                  }
                : undefined
            }
          />
          <div className="iv-light" aria-hidden="true" />
          <div className="iv-stage-top">
            <span>
              <span className="iv-dot" /> {world.label}
            </span>
            <button
              className="iv-control"
              onClick={() => setMode(!animated)}
              disabled={failed}
              aria-pressed={animated}
            >
              {failed ? "Static portal" : animated ? "Pause 3D" : "Enable 3D"}{" "}
              <Zap size={15} />
            </button>
          </div>
          <div className="iv-portal">
            <div className="iv-static" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <b />
            </div>
            {animated && (
              <Suspense fallback={null}>
                <Scene color={world.color} onFailure={handleFailure} />
              </Suspense>
            )}
          </div>
          {failed && (
            <p className="iv-fallback" role="status">
              3D unavailable on this device. All discovery features still work.
            </p>
          )}
          <div className="iv-stage-bottom">
            {backdrop && (
              <Link className="iv-featured" to={url(backdrop)}>
                <small>Featured in this world</small>
                <strong>
                  {name(backdrop)} <ArrowUpRight size={15} />
                </strong>
              </Link>
            )}
            <div className="iv-world-nav" aria-label="Cinematic worlds">
              {worlds.map((w, i) => (
                <button
                  key={w.id}
                  onClick={() => go(i)}
                  aria-label={"Go to " + w.label}
                  aria-current={i === active ? "step" : undefined}
                >
                  <span style={{ "--dot": w.color }} />
                </button>
              ))}
              <button
                onClick={() => go(Math.min(active + 1, worlds.length - 1))}
                aria-label="Next world"
                disabled={active === worlds.length - 1}
              >
                <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </aside>
        <div className="iv-chapters">
          {worlds.map((w, i) => (
            <World
              key={w.id}
              world={w}
              index={i}
              report={report}
              attach={(node) => (sections.current[i] = node)}
            />
          ))}
        </div>
      </div>
      <div className="iv-end">
        <Sparkles size={24} />
        <h2>Your next story awaits.</h2>
        <p>Keep exploring with CINEVERSE's discovery tools.</p>
        <Link className="iv-action iv-primary" to="/discover">
          Open Discover <ArrowRight size={17} />
        </Link>
        <Link className="iv-back" to="/">
          Back to classic mode
        </Link>
      </div>
    </div>
  );
}
