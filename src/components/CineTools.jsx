import { NavLink } from "react-router-dom";
import {
  Sparkles,
  Dices,
  CopyPlus,
  Blend,
  Orbit,
  ListOrdered,
  CalendarClock,
  Columns2,
  MonitorPlay,
  Bookmark,
  Heart,
  UserRound,
  Fingerprint,
  BarChart3,
  Radar,
  Timer,
  BrainCircuit,
  Gem,
} from "lucide-react";
import "./cineTools.css";

const groups = [
  [
    "Find your next watch",
    [
      ["mood-match", Sparkles, "Describe your mood"],
      ["pick-for-me", Dices, "Get one surprise pick"],
      ["movies-like", CopyPlus, "Find films like a favorite"],
      ["blend", Blend, "Combine two movies"],
    ],
  ],
  [
    "Explore & plan",
    [
      ["movie-map", Orbit, "Explore a series in 3D"],
      ["watch-order", ListOrdered, "Follow franchise viewing order"],
      ["night-planner", CalendarClock, "Fit movies into your evening"],
      ["compare", Columns2, "Compare up to four films"],
      ["ott", MonitorPlay, "See where to stream"],
    ],
  ],
  [
    "Cinematic extras",
    [
      ["cinema-dna", Fingerprint, "Discover your taste profile"],
      ["cine-wrapped", BarChart3, "Your viewing year in review"],
      ["ott-radar", Radar, "Find recent titles on streaming"],
      ["release-countdown", Timer, "Track upcoming premieres"],
      ["cinema-quiz", BrainCircuit, "Test your movie knowledge"],
      ["hidden-gems", Gem, "Find overlooked highly rated films"],
    ],
  ],
  [
    "Your space",
    [
      ["watchlist", Bookmark, "Saved for later"],
      ["favorites", Heart, "Titles you love"],
      ["profile", UserRound, "Taste & history"],
    ],
  ],
];
export default function CineTools({ labels, close, children }) {
  return (
    <div className="toolDirectory">
      {children && <div className="browseLinks">{children}</div>}
      {groups.map(([title, tools]) => (
        <div
          role="group"
          aria-label={title}
          className="directoryGroup"
          data-group={title}
          key={title}
        >
          <h3>{title}</h3>
          <div>
            {tools.map(([path, Icon, hint]) => (
              <NavLink key={path} to={"/" + path} onClick={close}>
                <span className="toolGlyph">
                  <Icon size={19} aria-hidden="true" />
                </span>
                <span>
                  <strong>{labels[path]}</strong>
                  <small>{hint}</small>
                </span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
