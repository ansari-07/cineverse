import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Clapperboard, Database, Heart, MonitorPlay } from "lucide-react";

export default function AboutCredits() {
  return (
    <div className="page credits-page">
      <div className="credits-intro">
        <span className="eyebrow">THE STORY BEHIND THE SCREEN</span>
        <h1>Built for the love of <span>cinema.</span></h1>
        <p>
          CINEVERSE is an independent space for discovering films and series,
          finding your next watch, and exploring the stories that stay with you.
        </p>
        <Link to="/" className="credits-home-link">
          <ArrowLeft size={17} aria-hidden="true" /> Back to CINEVERSE
        </Link>
      </div>

      <div className="credits-section-heading">
        <span className="eyebrow">TRANSPARENCY MATTERS</span>
        <h2>About &amp; Credits</h2>
        <p>The services and data sources that make discovery possible.</p>
      </div>

      <div className="credits-providers">
        <section className="credits-provider credits-provider-primary" aria-labelledby="tmdb-credit-title">
          <div className="credits-provider-icon"><Database size={23} aria-hidden="true" /></div>
          <p className="credits-provider-tag">MOVIE &amp; TV DATA</p>
          <h3 id="tmdb-credit-title">The Movie Database</h3>
          <p>Movie and television metadata, artwork, and discovery information are sourced through the TMDB API.</p>
          <a className="credits-provider-logo" href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer" aria-label="Visit The Movie Database">
            <img src="/tmdb.svg" alt="TMDB" width="140" />
            <ArrowUpRight size={17} aria-hidden="true" />
          </a>
          <p className="credits-legal">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        </section>

        <section className="credits-provider" aria-labelledby="justwatch-credit-title">
          <div className="credits-provider-icon"><MonitorPlay size={23} aria-hidden="true" /></div>
          <p className="credits-provider-tag">STREAMING AVAILABILITY</p>
          <h3 id="justwatch-credit-title">JustWatch</h3>
          <p>
            Where-to-watch and streaming availability information comes from
            JustWatch data made available through TMDB. Availability varies by
            country and can change.
          </p>
          <a className="credits-provider-link" href="https://www.justwatch.com/" target="_blank" rel="noopener noreferrer">
            Visit JustWatch <ArrowUpRight size={17} aria-hidden="true" />
          </a>
          <p className="credits-legal">Streaming availability data provided by JustWatch via TMDB.</p>
        </section>
      </div>

      <div className="credits-signoff">
        <div className="credits-signoff-icon"><Clapperboard size={22} aria-hidden="true" /></div>
        <div>
          <h2>Made to explore more.</h2>
          <p>CINEVERSE is not endorsed by or affiliated with TMDB or JustWatch. All third-party titles, data and artwork remain the property of their respective owners.</p>
        </div>
        <Heart className="credits-heart" size={24} aria-hidden="true" />
      </div>
    </div>
  );
}
