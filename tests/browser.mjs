import { preview } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const config = JSON.parse(readFileSync("vercel.json", "utf8"));
const headers = Object.fromEntries(
  config.headers[0].headers.map(({ key, value }) => [key, value]),
);
const server = await preview({
  preview: { port: 5173, strictPort: true, headers },
});
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: process.env.CI_CHROME
    ? [
        "--disable-dev-shm-usage",
        "--no-zygote",
        "--single-process",
        "--no-sandbox",
        "--enable-unsafe-swiftshader",
        "--use-gl=angle",
        "--use-angle=swiftshader",
      ]
    : [],
});
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    document.addEventListener(
      "securitypolicyviolation",
      (e) =>
        (window.__cspViolations = [
          ...(window.__cspViolations || []),
          e.violatedDirective,
        ]),
    ),
  );
  await p.route("https://image.tmdb.org/**", (r) => r.abort());
  async function open(path, s) {
    const response = await p.goto("http://localhost:5173" + path);
    assert.equal(
      response.headers()["content-security-policy"],
      headers["Content-Security-Policy"],
    );
    await p.getByText(s, { exact: true }).first().waitFor();
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      ),
      false,
      path,
    );
    assert.deepEqual(
      await p.evaluate(() => window.__cspViolations || []),
      [],
      path,
    );
    console.log("OK", path);
  }
  await open("/", "Editor’s picks");
  await p.getByRole("link", { name: /Enter the Cinematic Universe/ }).tap();
  await p.getByRole("heading", { name: "Cinema beyond the screen." }).waitFor();
  assert.equal(
    await p.locator(".iv-canvas canvas").count(),
    0,
    "Mobile uses lightweight cinematic art",
  );
  await p.locator(".iv-intro .iv-artwork img").evaluate((img) => img.decode());
  await p.getByRole("button", { name: "Enter the worlds" }).tap();
  await p.getByRole("button", { name: "Go to Web series" }).tap();
  await p.waitForFunction(
    () =>
      document
        .querySelector('[aria-label="Go to Web series"]')
        ?.getAttribute("aria-current") === "step",
  );
  await p
    .locator("#world-series")
    .getByRole("link", { name: "Explore Web series" })
    .tap();
  await p.waitForURL("**/web-series?region=IN");
  await p.goto("http://localhost:5173/immersive");
  await p.getByRole("heading", { name: "Cinema beyond the screen." }).waitFor();
  assert.equal(
    await p.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 1,
    ),
    false,
  );
  await p.getByRole("link", { name: "Classic mode", exact: true }).click();
  await p.waitForURL("**/");
  await p.locator(".hero h1").waitFor();
  console.log(
    "OK Immersive Mode mobile entry, world navigation and classic return",
  );
  const d = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  d.on("pageerror", (e) => errors.push(e.message));
  await d.route("https://image.tmdb.org/**", (r) => r.abort());
  await d.goto("http://localhost:5173/immersive");
  await d
    .locator(".iv-canvas[data-rendered=true] canvas")
    .waitFor({ timeout: 20000 });
  await d.getByRole("button", { name: "Enter the worlds" }).click();
  await d.getByRole("button", { name: "Go to Thriller" }).click();
  await d.waitForFunction(
    () =>
      document
        .querySelector('[aria-label="Go to Thriller"]')
        ?.getAttribute("aria-current") === "step",
  );
  await d.getByRole("button", { name: "Pause motion" }).click();
  assert.equal(await d.locator(".iv").getAttribute("data-motion"), "off");
  assert.equal(await d.locator(".iv-canvas canvas").count(), 0);
  await d.getByRole("button", { name: "Enable motion" }).click();
  await d.locator(".iv-canvas[data-rendered=true] canvas").waitFor();
  await d.close();
  const r = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  await r.route("https://image.tmdb.org/**", (route) => route.abort());
  await r.goto("http://localhost:5173/immersive");
  await r.getByRole("button", { name: "Enable motion" }).waitFor();
  assert.equal(await r.locator(".iv-canvas canvas").count(), 0);
  await r.close();
  const noGl = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await noGl.route("https://image.tmdb.org/**", (route) => route.abort());
  await noGl.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/i.test(type) ? null : real.call(this, type, ...args);
    };
  });
  await noGl.goto("http://localhost:5173/immersive");
  await noGl
    .getByRole("heading", { name: "Cinema beyond the screen." })
    .waitFor();
  await noGl.locator(".iv-artwork img").first().waitFor();
  await noGl
    .locator(".iv-artwork img")
    .first()
    .evaluate((img) => img.decode());
  assert.equal(await noGl.locator(".iv-canvas canvas").count(), 0);
  await noGl.getByRole("link", { name: "Explore Sci-fi" }).waitFor();
  await noGl.close();
  console.log("OK Desktop 3D, pause/resume, reduced motion and WebGL fallback");

  const openingTitle = await p.locator(".hero h1").innerText();
  await p.waitForFunction(
    (title) => document.querySelector(".hero h1")?.textContent !== title,
    openingTitle,
  );
  await p.getByLabel("Pause movie spotlight").click();
  const tapTarget = await p.getByLabel("Feature Interstellar").boundingBox();
  assert.ok(tapTarget.width >= 44 && tapTarget.height >= 44);
  await p.getByLabel("Feature Interstellar").click();
  await p.locator("h1").getByText("Interstellar").waitFor();
  await p.getByLabel("Navigation").click();
  assert.equal(await p.locator(".directoryGroup a").count(), 11);
  assert.equal(await p.locator(".directoryGroup").count(), 3);
  await p.locator("dialog").getByText("Movies", { exact: true }).click();
  await p.locator("h1").getByText("Movies").waitFor();
  await open("/blend", "Blend AI");
  const search = p.getByRole("textbox", { name: "Search titles" });
  const choices = p.locator(".suggest button:not([aria-label])");
  await search.fill("Dune");
  await choices.filter({ hasText: "Dune" }).first().waitFor();
  await p.locator("h1").tap();
  await p.locator(".suggest").waitFor({ state: "hidden" });
  assert.equal(
    await search.inputValue(),
    "Dune",
    "Outside tap preserves search",
  );
  await search.tap();
  await choices.filter({ hasText: "Dune" }).first().waitFor();
  await choices.first().focus();
  await p.keyboard.press("Escape");
  await p.locator(".suggest").waitFor({ state: "hidden" });
  assert.equal(
    await search.evaluate((el) => document.activeElement === el),
    true,
  );
  await search.tap();
  await choices.filter({ hasText: "Dune" }).first().waitFor();
  await search.fill("Interstellar");
  assert.equal(
    await choices.count(),
    0,
    "Previous title is no longer tappable",
  );
  await p.locator(".suggest [role=status]").waitFor();
  await choices.filter({ hasText: "Interstellar" }).first().click();
  await p.waitForURL("**/blend?id=157336");
  await open("/discover", "Match by description");
  await p.getByLabel("Search titles").fill("Dune");
  await choices.filter({ hasText: "Dune" }).first().waitFor();
  await choices.last().focus();
  await p.keyboard.press("Tab");
  await p.locator(".suggest").waitFor({ state: "hidden" });
  await p.getByLabel("Describe a movie").fill("sci-fi under 2 hours");
  await p.getByText("Match by description").click();
  await p.getByText("≤ 120 min").waitFor();
  for (const [path, s] of Object.entries({
    "/movie/693134": "Where to watch",
    "/tv/1396": "Cast",
    "/watchlist": "Sign in",
    "/favorites": "Sign in",
    "/profile": "Sign in",
    "/register": "Create account",
    "/tv": "TV shows",
    "/compare?id=693134&id=157336": "Runtime",
    "/blend?id=693134&id=157336": /Top blend/,
    "/watch-order?id=693134": "Story chronology",
    "/movies-like?id=693134": "Interstellar",
    "/pick-for-me": "Pick for me",
    "/mood-match": "Find matches",
    "/ott": "Streaming guide",
  }))
    await open(path, s);
  await open("/watch-order?id=11", "Story chronology");
  await p.getByText("Story chronology").click();
  assert.match(await p.locator(".entry").first().innerText(), /Phantom Menace/);
  await open("/mood-match", "Find matches");
  await p.getByText("Feel good", { exact: true }).click();
  await p.getByText("Find matches").click();
  await p.locator("article").first().waitFor();
  await open("/pick-for-me", "Pick for me");
  await p.getByRole("button", { name: "Pick for me" }).click();
  const title = p.locator(".spot h2");
  const firstPick = await title.innerText();
  await p.getByText("Pick another").click();
  assert.notEqual(await title.innerText(), firstPick);
  await p.getByText("Previous", { exact: true }).click();
  assert.equal(await title.innerText(), firstPick);
  await open("/mood-match", "Find matches");
  await p.getByLabel("How are you feeling?").fill("mon kharap, Hindi comedy");
  await p.getByText("Find matches").click();
  assert.equal(await title.innerText(), "3 Idiots");
  await p.getByRole("button", { name: "Remove Hindi" }).click();
  assert.equal(await title.count(), 0);
  await open("/web-series", "Pick a series");
  const hero = p.locator(".seriesHero h2");
  assert.equal(await hero.innerText(), "Breaking Bad");
  await hero.filter({ hasText: "Game of Thrones" }).waitFor();
  await p.getByLabel("Pause slideshow").click();
  await p.getByLabel("Previous slide").click();
  assert.equal(await hero.innerText(), "Breaking Bad");
  await p.getByLabel("Previous slide").click();
  assert.equal(await hero.innerText(), "The Last of Us");
  await p.getByLabel("Next slide").click();
  assert.equal(await hero.innerText(), "Breaking Bad");
  await p.getByText("Pick a series").click();
  await p.getByRole("button", { name: "Pick for me" }).click();
  await p.locator(".spot a[href^='/tv/']").first().waitFor();
  await open("/mood-match?type=tv", "Find matches");
  await p.getByText("Dark", { exact: true }).click();
  await p.getByText("Find matches").click();
  await p.locator(".spot a[href^='/tv/']").first().waitFor();
  await open("/movie/157336", "Movies like this");
  assert.equal(
    await p.getByRole("link", { name: "3D map", exact: true }).count(),
    0,
  );
  await open("/movie-map?id=157336", "Find similar movies →");
  assert.equal(await p.locator("canvas").count(), 0);
  await open("/movie-map?id=693134", "Open details ↗");
  await p.getByText("Next film →").click();
  assert.equal(await p.locator(".matchPanel h2").innerText(), "Dune: Part Two");
  await p.getByText("← Previous film").click();
  assert.equal(await p.locator(".matchPanel h2").innerText(), "Dune");
  console.log("3D canvas", await p.locator("canvas").count());
  if (process.env.REQUIRE_3D) await p.locator("canvas").waitFor();
  await p.setViewportSize({ width: 1280, height: 850 });
  await p.waitForTimeout(700);
  if (process.env.SNAP) await p.screenshot({ path: process.env.SNAP });
  // Exercise configured UI with isolated network responses. No live account needed.
  await p.route("https://www.youtube-nocookie.com/embed/**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<p>Trailer fixture</p>",
    }),
  );
  await p.route("**/api/catalog?*", (r) => {
    const u = new URL(r.request().url()),
      path = u.searchParams.get("path");
    const film = {
      id: 693134,
      title: "Dune: Part Two",
      vote_average: 8.1,
      genre_ids: [878],
      release_date: "2024-03-01",
      poster_path: null,
      backdrop_path: "/art.jpg",
    };
    const lang = u.searchParams.get("with_original_language");
    if (path === "discover/tv" && u.searchParams.get("format") === "series") {
      const networks = u.searchParams.get("with_networks")?.split("|") || [];
      const indianSeries =
        networks.includes("8036") &&
        networks.includes("3919") &&
        u.searchParams.get("with_origin_country") === "IN" &&
        u.searchParams.get("watch_region") === "IN";
      return r.fulfill({
        json: {
          results: indianSeries
            ? [
                {
                  id: 346973,
                  name: "JioHotstar series fixture",
                  first_air_date: "2026-01-01",
                  original_language: "hi",
                  vote_average: 8,
                  genre_ids: [18],
                },
              ]
            : [],
          total_pages: 1,
        },
      });
    }
    if (
      path === "discover/movie" &&
      lang &&
      u.searchParams.get("with_origin_country") === "IN"
    ) {
      return r.fulfill({
        json: {
          results: [
            {
              ...film,
              id: lang.charCodeAt(0) * 256 + lang.charCodeAt(1),
              title: lang + " movie",
              original_language: lang,
              poster_path: "/poster.jpg",
            },
          ],
          total_pages: 1,
        },
      });
    }
    const json =
      path === "status"
        ? { live: true }
        : path === "movie/693134"
          ? {
              ...film,
              videos: {
                results: [
                  { site: "YouTube", type: "Trailer", key: "abcdefghijk" },
                ],
              },
              "watch/providers": {
                results: {
                  IN: {
                    flatrate: [
                      {
                        provider_id: 1,
                        provider_name: "Test provider",
                        logo_path: "/mock.jpg",
                      },
                    ],
                    link: "https://www.themoviedb.org/movie/693134/watch?locale=IN",
                  },
                },
              },
            }
          : path === "watch/providers/movie"
            ? {
                results: [
                  {
                    provider_id: 1,
                    provider_name: "Test provider",
                    logo_path: "/mock.jpg",
                  },
                ],
              }
            : { results: [film], total_pages: 2 };
    return r.fulfill({ json });
  });
  await open("/", "Trending now");
  await p.getByRole("button", { name: "7 days", exact: true }).click();
  assert.equal(
    await p
      .getByRole("button", { name: "7 days", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await p.getByRole("button", { name: "Bengali", exact: true }).click();
  await p.locator(".cinema article").first().waitFor();
  assert.equal(
    await p.locator(".cinema article h3").first().innerText(),
    "bn movie",
  );
  await p.locator(".cinema").getByText("View all ↗").click();
  await p.waitForURL(/origin=IN&lang=bn/);
  await p.getByRole("button", { name: "Indian movies", exact: true }).waitFor();
  await open("/movie/693134", "Test provider");
  await p.getByRole("button", { name: "Watch trailer" }).first().click();
  await p
    .frameLocator('iframe[title="Trailer"]')
    .getByText("Trailer fixture")
    .waitFor();
  assert.deepEqual(await p.evaluate(() => window.__cspViolations || []), []);
  await p.keyboard.press("Escape");
  await open("/ott", "Next");
  await p.getByRole("button", { name: "Test provider" }).click();
  await p.waitForURL(/provider=1/);
  await p.getByLabel("Region").selectOption("US");
  await p.waitForURL(/region=US/);
  await p.locator('.cards a[href*="region=US"]').first().waitFor();
  assert.match(
    await p.locator(".cards a").first().getAttribute("href"),
    /region=US/,
  );
  await p.getByText("Next", { exact: true }).click();
  await p.waitForURL(/page=2/);
  await p.setViewportSize({ width: 390, height: 844 });
  await open("/web-series", "Pick a series");
  await p.getByRole("button", { name: "Indian series" }).tap();
  await p.waitForURL(/origin=IN/);
  await p.locator(".cards a[href^='/tv/346973']").first().waitFor();
  assert.equal(
    await p.evaluate(
      () => document.documentElement.scrollWidth > innerWidth + 1,
    ),
    false,
  );
  console.log("OK Indian series includes both Hotstar networks");
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  server.httpServer.close();
}
