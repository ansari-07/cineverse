import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  CircleHelp,
  Clapperboard,
  RotateCcw,
  Trophy,
  XCircle,
} from "lucide-react";
import { catalog, useData } from "../lib/api";
import { shelf } from "../lib/editorial";
import { makeQuiz } from "../lib/cinemaQuiz";
import { indiaDay } from "../lib/releases";
import { url } from "../lib/engine";
import { Loading, Poster } from "../components/ui";
import "./cinemaQuiz.css";

async function loadQuiz(live) {
  if (!live) return { rows: shelf, editorial: true, partial: false };
  const pages = await Promise.allSettled([
    catalog(true, "movie", { sort: "vote_average.desc" }, 1),
    catalog(true, "movie", { origin: "IN", sort: "vote_average.desc" }, 1),
  ]);
  if (pages.every((p) => p.status === "rejected")) throw pages[0].reason;
  return {
    rows: pages.flatMap((p) =>
      p.status === "fulfilled" ? p.value.results || [] : [],
    ),
    editorial: false,
    partial: pages.some((p) => p.status === "rejected"),
  };
}

function QuizRound({ questions, onRestart }) {
  const [answers, setAnswers] = useState([]);
  const [position, setPosition] = useState(0);
  const titleRef = useRef(null);
  const complete = position >= questions.length;
  const score = answers.filter((v, i) => v === questions[i].answer).length;
  const q = questions[position];
  const selected = answers[position];

  useEffect(() => {
    titleRef.current?.focus();
  }, [position]);

  function choose(value) {
    setAnswers((old) => (old.length === position ? [...old, value] : old));
  }
  if (complete) {
    return (
      <section
        className="quiz-panel quiz-summary"
        aria-labelledby="quiz-result"
      >
        <Trophy className="quiz-trophy" size={48} aria-hidden="true" />
        <h2 id="quiz-result" ref={titleRef} tabIndex={-1}>
          Your final score
        </h2>
        <p className="quiz-score">
          {score}
          <span> / {questions.length}</span>
        </p>
        <p>
          {score === questions.length
            ? "Perfect round! You know your cinema."
            : score * 2 >= questions.length
              ? "Nicely played. Keep exploring the catalog."
              : "Every question is a chance to discover something new."}
        </p>
        <button className="btn" onClick={onRestart}>
          <RotateCcw size={18} aria-hidden="true" /> Play another round
        </button>
        <h3>Review your answers</h3>
        <ol className="quiz-review">
          {questions.map((item, i) => (
            <li key={item.id}>
              {answers[i] === item.answer ? (
                <CheckCircle2
                  className="quiz-correct-icon"
                  aria-label="Correct"
                  size={21}
                />
              ) : (
                <XCircle
                  className="quiz-wrong-icon"
                  aria-label="Incorrect"
                  size={21}
                />
              )}
              <div>
                <strong>{item.prompt}</strong>
                <p>
                  Your answer: {answers[i]}
                  {answers[i] !== item.answer
                    ? " · Correct answer: " + item.answer
                    : " · Correct"}
                </p>
                <Link to={url(item.movie)}>Explore {item.movie.title}</Link>
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }
  return (
    <section className="quiz-panel" aria-labelledby="question-title">
      <div className="quiz-progress-row">
        <span>
          Question {position + 1} of {questions.length}
        </span>
        <span>{score} correct</span>
      </div>
      <progress
        className="quiz-progress"
        aria-label="Quiz progress"
        max={questions.length}
        value={position + (selected !== undefined ? 1 : 0)}
      />
      <p className="quiz-category">{q.type}</p>
      <h2 id="question-title" tabIndex={-1} ref={titleRef}>
        {q.prompt}
      </h2>
      <div className="quiz-options" role="group" aria-label="Answer choices">
        {q.options.map((option, i) => {
          const isCorrect = selected !== undefined && option === q.answer;
          const isWrong = selected === option && !isCorrect;
          return (
            <button
              className={
                "quiz-option" +
                (isCorrect ? " quiz-correct" : isWrong ? " quiz-incorrect" : "")
              }
              key={option}
              aria-pressed={selected === option}
              aria-disabled={selected !== undefined}
              onClick={() => choose(option)}
              type="button"
            >
              <span className="quiz-option-letter" aria-hidden="true">
                {String.fromCharCode(65 + i)}
              </span>
              <span>{option}</span>
              {isCorrect && (
                <CheckCircle2 aria-label="Correct answer" size={22} />
              )}
              {isWrong && <XCircle aria-label="Incorrect answer" size={22} />}
            </button>
          );
        })}
      </div>
      {selected !== undefined && (
        <div>
          <div className="quiz-feedback" role="status">
            <Poster m={q.movie} w={185} />
            <div>
              <strong>
                {selected === q.answer ? "Correct!" : "Not quite."}
              </strong>
              <p>{q.explanation}</p>
              <Link to={url(q.movie)}>Explore film details</Link>
            </div>
          </div>
          <button
            className="btn quiz-next"
            onClick={() =>
              setPosition((p) =>
                p === position && selected !== undefined ? p + 1 : p,
              )
            }
          >
            {position === questions.length - 1
              ? "See your score"
              : "Next question"}{" "}
            <ArrowRight aria-hidden="true" size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
export default function CinemaQuiz() {
  const [seed, setSeed] = useState(1);
  const [round, setRound] = useState(null);
  const today = indiaDay();
  const q = useData(["cinema-quiz", today], loadQuiz);
  const available = useMemo(
    () =>
      q.data
        ? makeQuiz(q.data.rows, { seed, today, editorial: q.data.editorial })
        : [],
    [q.data, seed, today],
  );
  function start() {
    if (available.length) setRound(available);
  }
  function restart() {
    const next = seed + 1;
    setSeed(next);
    const questions = makeQuiz(q.data?.rows, {
      seed: next,
      today,
      editorial: q.data?.editorial,
    });
    if (questions.length) setRound(questions);
    else setRound(null);
  }

  return (
    <div className="page cinema-quiz">
      <div className="quiz-hero">
        <div>
          <p className="quiz-kicker">
            <Clapperboard size={16} aria-hidden="true" /> CINE TOOLS
          </p>
          <h1>Cinema Quiz</h1>
          <p>
            Put your movie knowledge to the test. Answer real catalog-based
            questions, discover the films behind each fact, and play another
            round.
          </p>
        </div>
        <div className="quiz-emblem" aria-hidden="true">
          <CircleHelp size={56} />
        </div>
      </div>
      <div className="quiz-stage">
        {round ? (
          <QuizRound key={seed} questions={round} onRestart={restart} />
        ) : q.isError ? (
          <div className="quiz-panel" role="alert">
            <h2>Quiz catalog unavailable</h2>
            <p>We could not load the movie facts. Please try again.</p>
            <button className="btn" onClick={() => q.refetch()}>
              Retry
            </button>
          </div>
        ) : q.isPending ? (
          <Loading />
        ) : !available.length ? (
          <div className="quiz-panel" role="status">
            <h2>No quiz questions available</h2>
            <p>Try again when the catalog is available.</p>
          </div>
        ) : (
          <section className="quiz-panel quiz-start">
            <h2>Ready to play?</h2>
            <p>
              {available.length} questions · Release years, genres and original
              languages · No time limit
            </p>
            <button className="btn" onClick={start}>
              Start quiz <ArrowRight size={18} aria-hidden="true" />
            </button>
          </section>
        )}
        {q.data && (
          <p className="quiz-source">
            {q.data.editorial
              ? "Practice mode · CINEVERSE editorial movie selection."
              : "Questions use TMDB catalog metadata."}{" "}
            {q.data.partial
              ? "Part of the catalog was unavailable; this round uses the available titles."
              : ""}
          </p>
        )}
      </div>
    </div>
  );
}
