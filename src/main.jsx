import React, { lazy, Suspense, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  useLocation,
  Navigate,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig, motion } from "framer-motion";
import {
  Menu,
  Search,
  Bookmark,
  ChevronDown,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Analytics } from "@vercel/analytics/react";
import "@fontsource-variable/manrope";
import "@fontsource/bebas-neue";
import "./style.css";
import { Account, useAccount } from "./lib/account";
import { Modal, SearchBox, Loading } from "./components/ui";
import CineTools from "./components/CineTools";
import Home from "./pages/Home";
const Discover = lazy(() => import("./pages/Discover")),
  Details = lazy(() => import("./pages/Details")),
  Tools = lazy(() => import("./pages/Tools")),
  Member = lazy(() => import("./pages/Member")),
  NightPlanner = lazy(() => import("./pages/NightPlanner")),
  CinemaDNA = lazy(() =>
    import("./pages/CinemaTaste").then((m) => ({ default: m.CinemaDNA })),
  ),
  CineWrapped = lazy(() =>
    import("./pages/CinemaTaste").then((m) => ({ default: m.CineWrapped })),
  ),
  HiddenGems = lazy(() =>
    import("./pages/CatalogPremium").then((m) => ({ default: m.HiddenGems })),
  ),
  OTTRadar = lazy(() =>
    import("./pages/CatalogPremium").then((m) => ({ default: m.OTTRadar })),
  ),
  ReleaseCountdown = lazy(() =>
    import("./pages/CatalogPremium").then((m) => ({
      default: m.ReleaseCountdown,
    })),
  ),
  CinemaQuiz = lazy(() => import("./pages/CinemaQuiz"));
const AboutCredits = lazy(() => import("./pages/AboutCredits"));
const Updates = lazy(() => import("./pages/Updates"));
const premiumRoutes = {
  "cinema-dna": CinemaDNA,
  "cine-wrapped": CineWrapped,
  "ott-radar": OTTRadar,
  "release-countdown": ReleaseCountdown,
  "cinema-quiz": CinemaQuiz,
  "hidden-gems": HiddenGems,
};
export const labs = {
  "mood-match": "Mood Match AI",
  "pick-for-me": "Pick For Me",
  "movies-like": "Movies Like This",
  blend: "Blend AI",
  "movie-map": "Movie Map",
  "watch-order": "Watch Order",
  "night-planner": "Movie Night Planner",
  compare: "Compare",
  ott: "Streaming Guide",
  "cinema-dna": "Cinema DNA",
  "cine-wrapped": "Cine Wrapped",
  "ott-radar": "OTT Radar",
  "release-countdown": "Release Countdown",
  "cinema-quiz": "Cinema Quiz",
  "hidden-gems": "Hidden Gems",
};
const main = {
  "": "Home",
  discover: "Discover",
  movies: "Movies",
  "web-series": "Web Series",
  tv: "TV Shows",
  updates: "Updates",
};
function Logo() {
  return (
    <Link to="/" className="logo">
      <img src="/mark.svg" width="37" alt="" />
      CINEVERSE
    </Link>
  );
}
function Shell() {
  const { user, ready } = useAccount(),
    loc = useLocation(),
    [popup, set] = useState("");
  React.useEffect(() => {
    set("");
    window.scrollTo(0, 0);
  }, [loc.key]);
  const links = (obj) =>
    Object.entries(obj).map(([k, v]) => (
      <NavLink onClick={() => set("")} key={k} to={"/" + k}>
        {v}
      </NavLink>
    ));
  return (
    <>
      <a className="sr-only focus:not-sr-only" href="#main">
        Skip to content
      </a>
      <header>
        <button
          aria-label="Navigation"
          className="lg:hidden"
          onClick={() => set("Menu")}
        >
          <Menu />
        </button>
        <Logo />
        <nav>
          {links(main)}
          <button onClick={() => set("Cine tools")}>
            <Sparkles size={16} color="#ac89ff" /> Cine Tools{" "}
            <ChevronDown size={15} />
          </button>
        </nav>
        <div className="flex items-center gap-3 sm:gap-6 ml-auto">
          <button aria-label="Search" onClick={() => set("Search")}>
            <Search />
          </button>
          <Link
            className="hidden sm:block"
            aria-label="Watchlist"
            to="/watchlist"
          >
            <Bookmark />
          </Link>
          <Link className="btn small" to={user ? "/profile" : "/login"}>
            <UserRound size={16} />
            {user ? "Profile" : "Sign in"}
          </Link>
        </div>
      </header>
      {popup && (
        <Modal title={popup} close={() => set("")}>
          {popup === "Search" ? (
            <SearchBox />
          ) : (
            <CineTools
              labels={{
                ...labs,
                watchlist: "Watchlist",
                favorites: "Favorites",
                profile: "Profile",
              }}
              close={() => set("")}
            >
              {popup === "Menu" && links(main)}
            </CineTools>
          )}
        </Modal>
      )}
      <main id="main">
        <Suspense fallback={<Loading />}>
          <motion.div
            key={loc.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="about-credits" element={<AboutCredits />} />
              <Route path="updates" element={<Updates />} />
              <Route path="night-planner" element={<NightPlanner />} />
              {Object.entries(premiumRoutes).map(([path, Page]) => (
                <Route key={path} path={path} element={<Page />} />
              ))}
              {["discover", "movies", "tv", "web-series", "ott"].map((p) => (
                <Route key={p} path={p} element={<Discover mode={p} />} />
              ))}
              {["movie", "tv"].map((p) => (
                <Route
                  key={p}
                  path={p + "/:id"}
                  element={<Details type={p} />}
                />
              ))}
              {Object.entries(labs)
                .filter(
                  ([p]) =>
                    p !== "ott" &&
                    p !== "night-planner" &&
                    !Object.hasOwn(premiumRoutes, p),
                )
                .map(([p, v]) => (
                  <Route
                    key={p}
                    path={p}
                    element={<Tools mode={p} title={v} />}
                  />
                ))}
              {[
                "profile",
                "watchlist",
                "favorites",
                "login",
                "register",
                "forgot",
                "reset",
              ].map((p, i) => (
                <Route
                  key={p}
                  path={p}
                  element={
                    !ready ? (
                      <Loading />
                    ) : i < 3 && !user ? (
                      <Navigate
                        to="/login"
                        state={{ from: loc.pathname }}
                        replace
                      />
                    ) : (
                      <Member mode={p} />
                    )
                  }
                />
              ))}
              <Route
                path="*"
                element={
                  <div className="page">
                    <h1>Page missing</h1>
                    <Link to="/">Return home</Link>
                  </div>
                }
              />
            </Routes>
          </motion.div>
        </Suspense>
      </main>
      <footer className="cine-footer">
        <div className="cine-footer-top">
          <div className="cine-footer-brand">
            <Logo />
            <p>Discover. Explore. Experience.</p>
          </div>
          <div className="cine-footer-group">
            <h3>Explore</h3>
            <Link to="/movies">Movies</Link>
            <Link to="/web-series">Web Series</Link>
            <Link to="/tv">TV Shows</Link>
            <Link to="/discover">Discover</Link>
            <Link to="/updates">Updates</Link>
          </div>
          <div className="cine-footer-group">
            <h3>CINEVERSE</h3>
            <Link to="/about-credits">About &amp; Credits</Link>
            <details className="cine-footer-tools">
              <summary>All Cine Tools</summary>
              <div className="cine-footer-tools-list">{links(labs)}</div>
            </details>
          </div>
        </div>
        <div className="cine-footer-bottom">
          <span>© {new Date().getFullYear()} CINEVERSE</span>
          <Link to="/about-credits">Data sources &amp; acknowledgments</Link>
        </div>
      </footer>
    </>
  );
}
class Boundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="page">
        This view couldn't load. <a href="/">Restart CINEVERSE</a>
      </div>
    ) : (
      this.props.children
    );
  }
}
const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 300000, retry: 1, refetchOnWindowFocus: false },
  },
});
createRoot(document.querySelector("#root")).render(
  <Boundary>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <QueryClientProvider client={client}>
          <Account>
            <Shell />
          </Account>
        </QueryClientProvider>
      </BrowserRouter>
    </MotionConfig>
    <Analytics />
  </Boundary>,
);
