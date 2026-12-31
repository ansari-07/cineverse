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
  assert.equal(await p.locator(".directoryGroup a").count(), 18);
  assert.equal(await p.locator(".directoryGroup").count(), 4);
  await p.locator("dialog").getByText("Movies", { exact: true }).click();
  await p.locator("h1").getByText("Movies").waitFor();
  await open("/night-planner", "Plan your evening");
  await p.getByLabel("Time available").selectOption("360");
  await p.getByLabel("Start time").fill("22:00");
  await p.getByRole("button", { name: "Build my plan" }).click();
  await p.getByRole("region", { name: "Your movie night plan" }).waitFor();
  assert.equal(await p.locator(".night-film").count(), 2);
  await p.getByRole("button", { name: "Next plan" }).click();
  await p.getByText("Plan 2 of", { exact: false }).waitFor();
  assert.equal(
    await p.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    ),
    false,
  );
  await open(
    "/night-planner?films=157336%2C693134&budget=360&break=15&start=22%3A00",
    "Shared plan",
  );
  await p.getByText("Finish · 03:51 (+1 day)", { exact: true }).waitFor();
  assert.equal(await p.locator(".night-film").count(), 2);
  await open(
    "/night-planner?films=157336%2C157336&budget=360&break=15&start=22%3A00",
    "This shared link is invalid. You can build a fresh plan below.",
  );
  for (const [path, heading] of Object.entries({
    "/cinema-dna": "Cinema DNA",
    "/cine-wrapped": "Cine Wrapped",
    "/hidden-gems": "Hidden Gems",
    "/ott-radar": "OTT Radar",
    "/release-countdown": "Release Countdown",
  })) {
    await open(path, heading);
    const privateReport = path === "/cinema-dna" || path === "/cine-wrapped";
    await p
      .getByText(privateReport ? "Make it yours" : "Live catalog unavailable", {
        exact: true,
      })
      .waitFor();
  }
  await open("/cinema-quiz", "Cinema Quiz");
  await p.getByRole("button", { name: "Start quiz" }).tap();
  for (let i = 0; i < 8; i++) {
    await p
      .getByRole("group", { name: "Answer choices" })
      .getByRole("button")
      .first()
      .tap();
    await p
      .getByRole("button", {
        name: i === 7 ? "See your score" : "Next question",
      })
      .tap();
  }
  await p.getByText("Your final score", { exact: true }).waitFor();
  await p.getByRole("button", { name: "Play another round" }).tap();
  await p.getByText("Question 1 of", { exact: false }).waitFor();
  assert.equal(
    await p.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    ),
    false,
  );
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
    if (path === "movie/1260649" || path === "movie/1145110") {
      const isJumanji = path === "movie/1260649";
      return r.fulfill({
        json: {
          ...film,
          id: isJumanji ? 1260649 : 1145110,
          title: isJumanji ? "Jumanji: Open World" : "King",
          original_language: isJumanji ? "en" : "hi",
          overview: "Spotlight movie fixture",
          poster_path: "/poster.jpg",
          release_date: "2026-12-23",
        },
      });
    }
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
  await p.setViewportSize({ width: 390, height: 844 });
  await open("/", "Trending now");
  const movieHero = p.getByRole("region", { name: "Movie spotlight" });
  const heroTitle = movieHero.locator("h1");
  await heroTitle.getByText("Jumanji: Open World", { exact: true }).waitFor();
  const movieButtons = movieHero.locator('button[aria-label^="Feature "]');
  assert.equal(
    await movieButtons.nth(0).getAttribute("aria-label"),
    "Feature Jumanji: Open World",
  );
  assert.equal(
    await movieButtons.nth(1).getAttribute("aria-label"),
    "Feature King",
  );
  await heroTitle
    .getByText("King", { exact: true })
    .waitFor({ timeout: 10000 });
  await movieHero.getByLabel("Pause movie spotlight").tap();
  await movieButtons.nth(0).tap();
  assert.equal(await heroTitle.innerText(), "Jumanji: Open World");
  assert.equal(
    await movieHero.getByText("More info").getAttribute("href"),
    "/movie/1260649",
  );
  await movieHero.evaluate((el) => {
    const touch = (clientX, clientY) =>
      new Touch({ identifier: 1, target: el, clientX, clientY });
    el.dispatchEvent(
      new TouchEvent("touchstart", {
        bubbles: true,
        touches: [touch(300, 200)],
      }),
    );
    el.dispatchEvent(
      new TouchEvent("touchend", {
        bubbles: true,
        changedTouches: [touch(100, 205)],
      }),
    );
  });
  await heroTitle.getByText("King", { exact: true }).waitFor();
  assert.equal(
    await movieHero.getByText("More info").getAttribute("href"),
    "/movie/1145110",
  );
  console.log(
    "OK mobile Spotlight: Jumanji first, KING second, automatic rotation, tap and swipe",
  );
  await p.setViewportSize({ width: 1280, height: 850 });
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
