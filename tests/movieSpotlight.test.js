import test from "node:test";
import assert from "node:assert/strict";
import {
  movieSlides,
  pickSpotlight,
  spotlightIds,
} from "../src/lib/movieSpotlight.js";

const film = (id, lang = "en", backdrop_path = "/art.jpg") => ({
  id,
  original_language: lang,
  backdrop_path,
  overview: "A film",
});
const j = film(spotlightIds.jumanji);
const k = film(spotlightIds.king, "hi");
const a = film(123, "bn"),
  b = film(456),
  c = film(789);

test("Jumanji first, KING second and no duplicate when also in feeds", () => {
  const slides = movieSlides(
    [j, k],
    [a, { ...k, title: "list record" }],
    [{ ...j, title: "list record" }, b, c],
  );
  assert.deepEqual(
    slides.map((m) => m.id),
    [j.id, k.id, a.id, b.id],
  );
  assert.equal(slides[0], j);
  assert.equal(slides[1], k);
});

test("unavailable Jumanji preserves KING, offline preserves editorial order", () => {
  assert.equal(movieSlides([null, k], [a], [b, c])[0].id, k.id);
  assert.deepEqual(movieSlides([], [], [a, b, c]), [a, b, c]);
});

test("only matching live titles with backdrops can be pinned", () => {
  assert.equal(pickSpotlight(j, spotlightIds.jumanji, "en"), j);
  assert.equal(pickSpotlight(k, spotlightIds.king, "hi"), k);
  assert.equal(pickSpotlight(j, spotlightIds.king, "hi"), null);
  assert.equal(pickSpotlight(film(j.id, "en", null), j.id, "en"), null);
});
