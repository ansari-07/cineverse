import { test } from "node:test";
import assert from "node:assert/strict";
import { makeQuiz, quizMovies } from "../src/lib/cinemaQuiz.js";
import { shelf } from "../src/lib/editorial.js";

const today = "2026-12-31";
const rows = Array.from({ length: 14 }, (_, i) => ({
  id: i + 1,
  title: "Movie " + i,
  release_date: 2000 + i + "-05-01",
  genre_ids: [28, 18, 80],
  original_language: i % 2 ? "hi" : "en",
}));
test("Quiz has eight deterministic factual questions and unique choices", () => {
  const options = { seed: 19, today };
  const questions = makeQuiz(rows, options);
  assert.deepEqual(questions, makeQuiz(rows, options));
  assert.equal(questions.length, 8);
  assert.equal(new Set(questions.map((q) => q.movie.id)).size, 8);
  assert.equal(new Set(questions.map((q) => q.type)).size, 3);
  for (const question of questions) {
    assert.equal(question.options.length, 4);
    assert.equal(new Set(question.options).size, 4);
    assert.equal(
      question.options.filter((o) => o === question.answer).length,
      1,
    );
    if (question.type === "Release year")
      assert.equal(question.answer, String(question.movie.quizYear));
    if (question.type === "Genre")
      assert.ok(["Action", "Drama", "Crime"].includes(question.answer));
    if (question.type === "Original language")
      assert.equal(question.answer, question.movie.quizLanguage);
  }
  assert.notDeepEqual(questions, makeQuiz(rows, { ...options, seed: 20 }));
});
test("Quiz excludes adult, TV, missing dates, invalid calendar dates and future releases", () => {
  const base = rows[0];
  const candidates = [
    base,
    { ...base, id: 20, title: "TV", media_type: "tv" },
    { ...base, id: 21, title: "Adult", adult: true },
    { ...base, id: 22, title: "Future", release_date: "2027-01-01" },
    { ...base, id: 23, title: "Invalid", release_date: "2026-02-30" },
    { ...base, id: 24, title: "Missing", release_date: "" },
    { ...base, id: 25, title: "Year only", release_date: "2026" },
    { ...base, id: 26, title: "Fake" },
    { ...base, id: 27, title: "Fake" },
    { ...base },
  ];
  assert.deepEqual(
    quizMovies(candidates, today).map((m) => m.id),
    [1],
  );
});
test("Editorial mode accepts only past known years and produces a complete movie-only round", () => {
  const questions = makeQuiz(shelf, { editorial: true, today });
  assert.equal(questions.length, 8);
  assert.ok(questions.every((q) => q.movie.media_type === "movie"));
  assert.equal(makeQuiz([], { today }).length, 0);
  assert.equal(makeQuiz(shelf, { today }).length, 0);
  assert.equal(
    quizMovies(
      [{ id: 999, title: "Current year", release_date: "2026" }],
      today,
      true,
    ).length,
    0,
  );
});
