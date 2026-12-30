import { genres, languages } from "./engine.js";
import { indiaDay } from "./releases.js";

const movieGenreIds = [
  28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 53,
  10752, 37,
];

// A deterministic shuffle. Replay can use a different seed; the contents of
// an in-progress round remain immutable and independent of catalog refreshes.
function random(seed) {
  let n = Number(seed) >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
function shuffle(list, rand) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
function uniqueStrings(list) {
  return [...new Set(list.filter(Boolean).map(String))];
}

export function quizMovies(rows, today = indiaDay(), editorial = false) {
  const seen = new Set(),
    titles = new Map();
  const valid = (rows || []).flatMap((m) => {
    if (
      !m ||
      !Number.isInteger(m.id) ||
      m.id <= 0 ||
      m.adult ||
      (m.media_type && m.media_type !== "movie") ||
      typeof m.title !== "string" ||
      !m.title.trim()
    )
      return [];
    const date = m.release_date;
    const exactDate =
      typeof date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      Number.isFinite(Date.parse(date)) &&
      new Date(date).toISOString().slice(0, 10) === date &&
      date <= today;
    const yearOnly =
      editorial && /^\d{4}$/.test(date || "") && date < today.slice(0, 4);
    if ((!exactDate && !yearOnly) || seen.has(m.id)) return [];
    const year = Number(date.slice(0, 4));
    if (year < 1888) return [];
    seen.add(m.id);
    const title = m.title.trim();
    const key = title.toLowerCase();
    titles.set(key, (titles.get(key) || 0) + 1);
    const ids = (
      Array.isArray(m.genre_ids)
        ? m.genre_ids
        : Array.isArray(m.genres)
          ? m.genres.map((g) => g.id)
          : []
    ).filter((g) => movieGenreIds.includes(g));
    return [
      {
        ...m,
        title,
        media_type: "movie",
        quizYear: year,
        quizGenres: [...new Set(ids)],
        quizLanguage: languages[m.original_language] || null,
      },
    ];
  });
  // Avoid ambiguous remakes with identical display names.
  return valid.filter((m) => titles.get(m.title.toLowerCase()) === 1);
}

export function makeQuiz(
  rows,
  { seed = 17, today = indiaDay(), editorial = false, limit = 8 } = {},
) {
  const rand = random(seed),
    movies = shuffle(quizMovies(rows, today, editorial), rand);
  const questionLimit = Math.max(0, Math.min(8, Math.floor(limit) || 0));
  if (!movies.length || !questionLimit) return [];
  const make = (movie, type, prompt, answer, wrong, explanation) => {
    const decoys = shuffle(
      uniqueStrings(wrong).filter((v) => v !== String(answer)),
      rand,
    ).slice(0, 3);
    if (decoys.length !== 3) return null;
    return {
      id: movie.id + ":" + type,
      type,
      movie,
      prompt,
      answer: String(answer),
      options: shuffle([String(answer), ...decoys], rand),
      explanation,
    };
  };
  const used = new Set(),
    questions = [];
  const factories = [
    (movie) => {
      const year = movie.quizYear;
      const decoyYears = Array.from(
        { length: 13 },
        (_, i) => year + i - 6,
      ).filter(
        (y) => y !== year && y >= 1888 && y <= Number(today.slice(0, 4)),
      );
      return make(
        movie,
        "Release year",
        "In which year was " + movie.title + " released?",
        year,
        decoyYears,
        movie.title + " has a cataloged release year of " + year + ".",
      );
    },
    (movie) => {
      const g = shuffle(movie.quizGenres, rand)[0];
      if (!g) return null;
      const wrong = movieGenreIds
        .filter((id) => !movie.quizGenres.includes(id))
        .map((id) => genres[id]);
      return make(
        movie,
        "Genre",
        "Which genre is listed for " +
          movie.title +
          " (" +
          movie.quizYear +
          ")?",
        genres[g],
        wrong,
        "The catalog lists " +
          movie.quizGenres.map((id) => genres[id]).join(", ") +
          ".",
      );
    },
    (movie) => {
      if (!movie.quizLanguage) return null;
      return make(
        movie,
        "Original language",
        "What is the original language of " +
          movie.title +
          " (" +
          movie.quizYear +
          ")?",
        movie.quizLanguage,
        Object.values(languages),
        "The catalog lists " +
          movie.quizLanguage +
          " as its original language.",
      );
    },
  ];
  // Rotate factual categories and avoid repeating a title within a round.
  while (questions.length < questionLimit) {
    let added = false;
    for (const factory of factories) {
      if (questions.length >= questionLimit) break;
      for (const movie of movies) {
        if (used.has(movie.id)) continue;
        const question = factory(movie);
        if (!question) continue;
        used.add(movie.id);
        questions.push(question);
        added = true;
        break;
      }
    }
    if (!added) break;
  }
  return questions;
}
