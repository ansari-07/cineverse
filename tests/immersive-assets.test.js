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
