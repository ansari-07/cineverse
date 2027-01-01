import { useMemo, useState } from "react";
import { ExternalLink, Filter, Newspaper, RefreshCw } from "lucide-react";
import { movieUpdates, updateCategories, updateIndustries, updatesLastChecked } from "../lib/updates";

import { api, image, useData } from "../lib/api";

const subjects = {
  "srk-nelson": ["person", "Shah Rukh Khan"],
  "srk-farah": ["person", "Farah Khan"],
  "srk-yrf": ["person", "Shah Rukh Khan"],
  "spirit-shoot": ["person", "Prabhas"],
  "nedumkandam": ["person", "Mohanlal"],
  "kaaka-date": ["person", "Chiranjeevi"],
  "jai-hanuman": ["person", "Rishab Shetty"],
  "father-date": ["person", "Prakash Raj"],
  "mayan-ott": ["person", "Jayasurya"],
  "hello-kadhal-ott": ["movie", "Hello Kadhal"],
  "alias-rukmini-ott": ["movie", "Alias Rukmini"],
  "mysaa-india-release-2027-01-01": ["person", "Rashmika Mandanna"],
  "visa-vintara-saradaga-release-2027-01-01": ["movie", "VISA: Vintara Saradaga"],
  "werwulf-india-certification-2027-01-01": ["person", "Robert Eggers"],
  "asareeri-postponed-2026-12-31": ["person", "Fahadh Faasil"],
  "jumanji-open-world-india-2026-12-31": ["movie", "Jumanji: Open World"],
};
function NewsImage({ item }) {
  const [failed, fail] = useState(false);
  const [type, subject] = subjects[item.id] || [];
  const q = useData(["news-art", type, subject], async (live) => {
    if (!live || !subject) return null;
    const d = await api("search/" + type, { query: subject });
    const matches = (d.results || []).filter(m =>
      (m.name || m.title || "").trim().toLowerCase() === subject.toLowerCase() &&
      (type === "person" ? m.profile_path : m.backdrop_path));
    if (matches.length !== 1) return null;
    return type === "person" ? matches[0].profile_path : matches[0].backdrop_path;
  }, !!subject);
  return <div style={{position:"relative",aspectRatio:"16/9",overflow:"hidden",borderRadius:12,background:"linear-gradient(135deg,#242038,#101018)",marginBottom:14,display:"grid",placeItems:"center"}}>
    {q.data && !failed ? <img src={image(q.data, type === "person" ? 500 : 780)} alt={subject} loading="lazy" onError={() => fail(true)} style={{width:"100%",height:"100%",objectFit:type === "person" ? "contain" : "cover",position:"absolute",inset:0}} /> : <Newspaper size={38} aria-hidden="true" />}
    {q.data && !failed && <span style={{position:"absolute",bottom:8,left:8,background:"#101018dd",padding:"4px 8px",borderRadius:6,fontSize:11}}>{subject} · TMDB</span>}
  </div>;
}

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
            <NewsImage item={item} />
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
