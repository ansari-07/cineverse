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
  Pause,
  Play,
  ChevronDown,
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
    line: "Step inside acclaimed scripted series, streaming originals and binge-worthy stories.",
    color: "#43dcd8",
    icon: Tv,
    filter: { series: true, region: "IN" },
    to: "/web-series?region=IN",
    type: "tv",
  },
];

const artwork = (id) => "/immersive/" + id + ".webp";

function Artwork({ id, priority = false }) {
  return (
    <div className="iv-artwork" aria-hidden="true">
      <img
        src={artwork(id)}
        alt=""
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
      />
      <div className="iv-vignette" />
      <div className="iv-grain" />
    </div>
  );
}

function World({ world, active, attach, motionOn, enableWebGL, onFailure }) {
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
  const Icon = world.icon;
  const move = (e) => {
    if (!motionOn || e.pointerType === "touch") return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty(
      "--pan-x",
      ((e.clientX - r.left) / r.width - 0.5) * 20 + "px",
    );
    e.currentTarget.style.setProperty(
      "--pan-y",
      ((e.clientY - r.top) / r.height - 0.5) * 14 + "px",
    );
  };
  const reset = (e) => {
    e.currentTarget.style.setProperty("--pan-x", "0px");
    e.currentTarget.style.setProperty("--pan-y", "0px");
  };
  return (
    <section
      className="iv-chapter"
      ref={attach}
      id={"world-" + world.id}
      aria-labelledby={"heading-" + world.id}
      style={{ "--world": world.color }}
      onPointerMove={move}
      onPointerLeave={reset}
    >
      <Artwork id={world.id} priority={world.id === "cosmos"} />
      {active && enableWebGL && (
        <Suspense fallback={null}>
          <Scene color={world.color} onFailure={onFailure} />
        </Suspense>
      )}
      <div className="iv-scene-content">
        <div className="iv-copy">
          <div className="iv-kicker">
            <Icon size={16} aria-hidden="true" /> {world.label}
          </div>
          <h2 id={"heading-" + world.id}>{world.title}</h2>
          <p>{world.line}</p>
          <Link className="iv-action" to={world.to}>
            Explore {world.label}
            <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="iv-selection">
          <div className="iv-selection-heading">
            <span>
              {q.data?.editorial ? "Editorial selection" : "Discover titles"}
            </span>
            {q.data?.editorial && (
              <small>Live catalog unavailable in this environment</small>
            )}
          </div>
          <div className="iv-title-list" aria-label={world.label + " titles"}>
            {q.isPending ? (
              <p role="status">Loading titles…</p>
            ) : q.isError ? (
              <div role="status">
                <p>Catalog couldn't load.</p>
                <button className="iv-action" onClick={() => q.refetch()}>
                  Try again
                </button>
              </div>
            ) : results.length === 0 ? (
              <p>No titles available in this collection yet.</p>
            ) : (
              results.map((m) => (
                <Link className="iv-title" key={m.id} to={url(m)}>
                  <div className="iv-poster">
                    <Clapperboard size={26} aria-hidden="true" />
                    {m.poster_path && (
                      <img
                        src={image(m.poster_path, 342)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                      />
                    )}
                    <span className="iv-poster-arrow">
                      <ArrowUpRight size={15} />
                    </span>
                  </div>
                  <strong>{name(m)}</strong>
                  <small>
                    {date(m).slice(0, 4) || "Date unknown"}
                    {m.vote_average > 0
                      ? " · ★ " + m.vote_average.toFixed(1)
                      : ""}
                  </small>
                </Link>
              ))
            )}
          </div>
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
  const sections = useRef([]);
  const intro = useRef(null);
  const desktop =
    typeof window !== "undefined" &&
    window.matchMedia("(min-width: 850px) and (pointer:fine)").matches;
  const motionOn = mode ?? !reduced;
  const enableWebGL = motionOn && desktop && !failed;
  const handleFailure = useCallback(() => setFailed(true), []);
  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      let next = 0;
      const mark = innerHeight * 0.42;
      sections.current.forEach((section, i) => {
        if (!section) return;
        const r = section.getBoundingClientRect();
        if (r.top <= mark) next = i;
        if (motionOn && r.bottom >= 0 && r.top <= innerHeight) {
          const y = Math.max(
            -28,
            Math.min(28, (r.top - (innerHeight - r.height) / 2) * -0.055),
          );
          section.style.setProperty("--scroll-y", y + "px");
        } else section.style.removeProperty("--scroll-y");
      });
      if (intro.current) {
        if (motionOn)
          intro.current.style.setProperty(
            "--scroll-y",
            Math.min(36, window.scrollY * 0.05) + "px",
          );
        else intro.current.style.removeProperty("--scroll-y");
      }
      setActive(next);
    }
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
  }, [motionOn]);
  function go(i) {
    setActive(i);
    sections.current[i]?.scrollIntoView({
      behavior: motionOn ? "smooth" : "instant",
      block: "start",
    });
  }
  return (
    <div className="iv" data-motion={motionOn ? "on" : "off"}>
      <div className="iv-nav-shell">
        <Link to="/" className="iv-back" aria-label="Classic mode">
          <ArrowLeft size={17} />
          <span>Classic mode</span>
        </Link>
        <div className="iv-world-nav" aria-label="Cinematic worlds">
          {worlds.map((w, i) => (
            <button
              key={w.id}
              onClick={() => go(i)}
              aria-label={"Go to " + w.label}
              aria-current={i === active ? "step" : undefined}
              style={{ "--dot": w.color }}
            >
              <span className="iv-nav-dot" />
              <span className="iv-nav-label">{w.label}</span>
              <span className="iv-nav-short">
                {["Sci-fi", "Thriller", "India", "Series"][i]}
              </span>
            </button>
          ))}
        </div>
        <button
          className="iv-control"
          onClick={() => setMode(!motionOn)}
          aria-pressed={motionOn}
          aria-label={motionOn ? "Pause motion" : "Enable motion"}
        >
          {motionOn ? <Pause size={17} /> : <Play size={17} />}
          <span>{motionOn ? "Pause" : "Play"}</span>
        </button>
      </div>
      <section className="iv-intro" ref={intro} aria-labelledby="iv-title">
        <Artwork id="cosmos" priority />
        <div className="iv-intro-content">
          <div className="iv-kicker">
            <Sparkles size={16} /> CINEVERSE IMMERSIVE
          </div>
          <h1 id="iv-title">
            Cinema beyond
            <br />
            the screen.
          </h1>
          <p>
            Travel through four cinematic worlds. Find your next film, series or
            unforgettable story.
          </p>
          <button className="iv-action iv-primary" onClick={() => go(0)}>
            Enter the worlds <ArrowDown size={18} />
          </button>
        </div>
        <button
          className="iv-scroll"
          onClick={() => go(0)}
          aria-label="Scroll to the first world"
        >
          <ChevronDown size={24} />
        </button>
      </section>
      <div className="iv-journey">
        {worlds.map((world, i) => (
          <World
            key={world.id}
            world={world}
            active={active === i}
            attach={(node) => (sections.current[i] = node)}
            motionOn={motionOn}
            enableWebGL={enableWebGL}
            onFailure={handleFailure}
          />
        ))}
      </div>
      <div className="iv-end">
        <Sparkles size={25} />
        <h2>Your next story awaits.</h2>
        <p>Explore more movies, TV and web series.</p>
        <Link className="iv-action iv-primary" to="/discover">
          Open Discover <ArrowRight size={18} />
        </Link>
        <Link className="iv-back" to="/">
          Back to classic mode
        </Link>
      </div>
    </div>
  );
}
