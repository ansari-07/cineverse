// Curated, source-backed cinema updates. Refresh this feed after each daily verification run.
// Status is intentionally explicit: reported items are not presented as official confirmations.
export const movieUpdates = [
  {
    id: "mysaa-india-release-2027-01-01",
    title: "Mysaa opens across India",
    summary: "Rashmika Mandanna’s multilingual action drama is listed for a 1 January 2027 theatrical release across Telugu, Hindi, Tamil, Kannada and Malayalam markets.",
    source: "https://indianexpress.com/article/entertainment/telugu/prabhas-mahesh-babu-allu-arjun-mammootty-headline-south-cinemas-biggest-releases-of-2027-11027081/",
    sourceName: "The Indian Express",
    published: "2027-01-01",
    category: "Release",
    industry: "South Indian",
    status: "Reported / release listed",
  },
  {
    id: "visa-vintara-saradaga-release-2027-01-01",
    title: "VISA: Vintara Saradaga arrives in cinemas",
    summary: "The Telugu youthful entertainer is listed for a worldwide theatrical release on New Year’s Day, with the story following four young people navigating love, friendship and life away from home.",
    source: "https://varietyindia.com/jumanji-open-world-to-mysaa-everything-releasing-in-theatres-this-week/",
    sourceName: "Variety India",
    published: "2027-01-01",
    category: "Release",
    industry: "Telugu",
    status: "Reported / release listed",
  },
  {
    id: "werwulf-india-certification-2027-01-01",
    title: "Werwulf blocked from its planned India release",
    summary: "The Robert Eggers film was refused certification by India’s CBFC, so its planned 1 January theatrical release is not going ahead in India.",
    source: "https://au.variety.com/2027/film/news/robert-eggers-werwulf-denied-certification-india-44118/",
    sourceName: "Variety",
    published: "2027-01-01",
    category: "Release change",
    industry: "International",
    status: "Officially confirmed",
  },
  {
    id: "asareeri-postponed-2026-12-31",
    title: "Asareeri postponed from New Year’s Day",
    summary: "The Fahadh Faasil–C Premkumar Tamil thriller has been pushed from 1 January; producers cited unforeseen circumstances and have not announced a revised date.",
    source: "https://indianexpress.com/article/entertainment/tamil/fahadh-faasil-and-c-premkumar-film-asareeri-postponed-11028028/lite/",
    sourceName: "The Indian Express",
    published: "2026-12-31",
    category: "Release change",
    industry: "Tamil",
    status: "Officially confirmed",
  },
  {
    id: "jumanji-open-world-india-2026-12-31",
    title: "Jumanji: Open World releases in India",
    summary: "The latest Jumanji adventure opened in Indian cinemas on 31 December 2026 and remains in CINEVERSE’s recent-release rotation.",
    source: "https://varietyindia.com/jumanji-open-world-to-mysaa-everything-releasing-in-theatres-this-week/",
    sourceName: "Variety India",
    published: "2026-12-31",
    category: "Release",
    industry: "Hollywood",
    status: "Reported / release listed",
  },
];

export const updateCategories = ["All", ...new Set(movieUpdates.map((item) => item.category))];
export const updateIndustries = ["All", ...new Set(movieUpdates.map((item) => item.industry))];
export const updatesLastChecked = "1 January 2027";
