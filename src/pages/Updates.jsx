import { useMemo, useState } from "react";
import { ExternalLink, Filter, Newspaper, RefreshCw } from "lucide-react";
import { movieUpdates, updateCategories, updateIndustries, updatesLastChecked } from "../lib/updates";

import { api, image } from "../lib/api";
import { useQuery } from "@tanstack/react-query";

const subjects = {
  "srk-nelson": ["person", "Shah Rukh Khan"],
  "srk-farah": ["person", "Shah Rukh Khan"],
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
async function wikiPortrait(subject) {
  const params = new URLSearchParams({action:"query",titles:subject,redirects:"1",prop:"pageimages",piprop:"name|thumbnail",pithumbsize:"800",pilicense:"free",format:"json",origin:"*"});
  const res = await fetch("https://en.wikipedia.org/w/api.php?" + params, {signal:AbortSignal.timeout(8000)});
  if (!res.ok) return null;
  const data = await res.json();
  const page = Object.values(data.query?.pages || {})[0];
  if (!page?.thumbnail?.source || !page.pageimage || page.title.toLowerCase() !== subject.toLowerCase()) return null;
  return {url:page.thumbnail.source, credit:"Wikimedia · image license", href:"https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(page.pageimage)};
}
function NewsImage({ item }) {
  const [index, advance] = useState(0);
  const [type, subject] = item.imageSubject || subjects[item.id] || [];
  const q = useQuery({queryKey:["news-art-v4",type,subject], enabled:!!subject, staleTime:86400000, retry:false, queryFn:async()=>{
    const candidates = [];
    try {
      const d = await api("search/" + type, {query:subject});
      const matches = (d.results || []).filter(m => (m.name || m.title || "").trim().toLowerCase() === subject.toLowerCase() && (type !== "person" || (m.profile_path && m.known_for_department === "Acting"))).sort((a,b)=>(b.popularity || 0)-(a.popularity || 0));
      if (matches.length === 1 || (type === "person" && matches.length > 1 && matches[0].popularity > 3 * (matches[1].popularity || 0))) {
        const m = matches[0];
        for (const path of type === "person" ? [m.profile_path] : [m.backdrop_path,m.poster_path]) {
          if(path) candidates.push({url:image(path,type === "person" ? 500 : 780),credit:"TMDB"});
        }
        if(type === "movie") {
          try {
            const details = await api("movie/" + m.id,{append_to_response:"credits"});
            for(const actor of (details.credits?.cast || []).slice(0,3)) if(actor.profile_path) candidates.push({url:image(actor.profile_path,500),credit:"TMDB · "+actor.name});
          } catch {}
        }
      }
    } catch {}
    try { const portrait = await wikiPortrait(subject); if(portrait) candidates.push(portrait); } catch {}
    return candidates;
  }});
  const art = q.data?.[index];
  return <div style={{position:"relative",aspectRatio:"16/9",overflow:"hidden",borderRadius:14,background:"linear-gradient(135deg,#35244e,#101018 65%)",marginBottom:16,display:"grid",placeItems:"center",isolation:"isolate"}}>
    {art ? <>
      <div aria-hidden="true" style={{position:"absolute",inset:-20,backgroundImage:"url("+art.url+")",backgroundSize:"cover",backgroundPosition:"center",filter:"blur(22px) brightness(.45)",zIndex:-1}}/>
      <img key={art.url} src={art.url} alt={subject} loading="lazy" onError={()=>advance(i=>i+1)} style={{width:"100%",height:"100%",objectFit:"contain",position:"absolute",inset:0}}/>
      <div style={{position:"absolute",inset:0,background:"linear-gradient(transparent 65%,#090910dd)",pointerEvents:"none"}}/>
      <span style={{position:"absolute",bottom:10,left:12,fontSize:12,color:"white"}}>{subject}</span>
      {art.href ? <a href={art.href} target="_blank" rel="noreferrer" style={{position:"absolute",bottom:10,right:12,fontSize:10,color:"white"}}>{art.credit}</a> : <span style={{position:"absolute",bottom:10,right:12,fontSize:10,color:"white"}}>{art.credit}</span>}
    </> : <div style={{padding:24,textAlign:"center",color:"white"}}><span style={{fontSize:10,letterSpacing:3,opacity:.7}}>CINEVERSE / {item.industry.toUpperCase()}</span><div style={{fontSize:24,fontWeight:800,marginTop:12,lineHeight:1.15}}>{subject || item.title}</div><span style={{fontSize:11,opacity:.7}}>{q.isFetching ? "Loading artwork" : "Editorial cover · "+item.category}</span></div>}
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
