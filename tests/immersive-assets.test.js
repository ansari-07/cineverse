import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
test("immersive genre artwork is self-hosted, valid WebP and within the combined size budget", () => {
  let total = 0;
  for (const name of ["cosmos", "shadow", "india", "series"]) {
    const bytes = readFileSync(
      new URL("../public/immersive/" + name + ".webp", import.meta.url),
    );
    assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
    assert.equal(bytes.subarray(8, 12).toString(), "WEBP");
    assert.ok(bytes.length > 1000);
    total += bytes.length;
  }
  assert.ok(total < 250 * 1024, "combined artwork must be below 250 KiB");
});

test("editorial thriller and series selections have distinct verified poster metadata", async () => {
  const { shelf } = await import("../src/lib/editorial.js");
  const last = shelf.find((m) => m.id === 100088);
  const thrones = shelf.find((m) => m.id === 1399);
  assert.equal(last.poster_path, "/dmo6TYuuJgaYinXBPjrgG9mB5od.jpg");
  assert.notEqual(last.poster_path, thrones.poster_path);
  assert.ok(
    shelf.filter((m) => m.media_type === "movie" && m.genre_ids.includes(53))
      .length >= 4,
  );
});
