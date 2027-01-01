import { useMemo, useState } from "react";
import { ExternalLink, Filter, Newspaper, RefreshCw } from "lucide-react";
import { movieUpdates, updateCategories, updateIndustries, updatesLastChecked } from "../lib/updates";

export default function Updates() {
  const [category, setCategory] = useState("All");
  const [industry, setIndustry] = useState("All");
  const filtered = useMemo(
    () => movieUpdates.filter((item) =>
      (category === "All" || item.category === category) &&
      (industry === "All" || item.industry === industry)
    ),
    [category, industry],
  );

  return (
    <div className="page updates-page">
      <div className="updates-hero">
        <div>
          <span className="eyebrow"><Newspaper size={15} /> CINEVERSE NEWSROOM</span>
          <h1>Movie Updates</h1>
          <p>Fresh, source-backed developments across Indian and international cinema—kept separate from Spotlight so discovery stays honest.</p>
        </div>
        <div className="updates-refresh"><RefreshCw size={16} /> Last checked {updatesLastChecked}</div>
      </div>
      <div className="updates-controls" aria-label="Update filters">
        <label><Filter size={15} /> Category
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {updateCategories.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label>Industry
          <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
            {updateIndustries.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <span className="updates-count">{filtered.length} updates</span>
      </div>
      <div className="updates-feed">
        {filtered.map((item) => (
          <article className="update-card" key={item.id}>
            <div className="update-card-top">
              <span className="update-category">{item.category}</span>
              <time dateTime={item.published}>{item.published}</time>
            </div>
            <h2>{item.title}</h2>
            <p>{item.summary}</p>
            <div className="update-card-meta">
              <span>{item.industry}</span>
              <span className={item.status.startsWith("Officially") ? "status-official" : "status-reported"}>{item.status}</span>
            </div>
            <a href={item.source} target="_blank" rel="noopener noreferrer">
              Read source · {item.sourceName} <ExternalLink size={15} />
            </a>
          </article>
        ))}
      </div>
      <p className="updates-note">Updates are editorially curated from linked reporting. A “Reported” label means the source lists or reports the development; it is not presented as a studio confirmation.</p>
    </div>
  );
}
