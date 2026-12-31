// Pinned titles are fetched live; only use verified catalog records with art.
export const spotlightIds = { jumanji: 1260649, king: 1145110 };

export function pickSpotlight(movie, id, language) {
  return movie?.id === id &&
    movie.original_language === language &&
    movie.backdrop_path
    ? movie
    : null;
}

function firstUnique(rows) {
  const seen = new Set();
  return rows.filter((m) => {
    if (seen.has(m.id)) return false;
    seen.add(m.id);
    return true;
  });
}

export function movieSlides(pins, regional, globalSlides) {
  const pinned = firstUnique(pins.filter(Boolean));
  const local = regional.filter((m) => m.backdrop_path && m.overview);
  const global = globalSlides.filter((m) => m.backdrop_path);
  const regionalSlots = Math.max(0, 3 - pinned.length);
  return firstUnique([
    ...pinned,
    ...local.slice(0, regionalSlots),
    ...global,
    ...local,
  ]).slice(0, 4);
}
