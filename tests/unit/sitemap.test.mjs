import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import test from "node:test";

const script = fileURLToPath(new URL("../../scripts/generate-sitemap.ts", import.meta.url));

test("sitemap retains nested albums and excludes their photo pages", () => {
  const root = mkdtempSync(path.join(tmpdir(), "sitemap-test-"));
  try {
    const makeFile = (name, content = "") => {
      const file = path.join(root, name);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, content);
    };
    for (const route of ["images", "images/screenshots", "images/screenshots/game", "images/screenshots/game/a photo", "images/bali", "images/bali/photo", "blog"]) {
      makeFile(`out/${route}/index.html`);
    }
    makeFile("gallery/generated/manifest.json", JSON.stringify({ albums: [], folders: [], images: [
      { photoUrl: "/images/screenshots/game/a%20photo/" },
      { photoUrl: "/images/bali/photo/" },
    ] }));
    execFileSync(process.execPath, ["--no-warnings", script], { cwd: root });
    const output = readFileSync(path.join(root, "out/sitemap.xml"), "utf8");
    assert.match(output, /<loc>https:\/\/bogas04\.fyi\/images\/screenshots\/game<\/loc>/);
    assert.match(output, /<loc>https:\/\/bogas04\.fyi\/images\/bali<\/loc>/);
    assert.match(output, /<loc>https:\/\/bogas04\.fyi\/blog<\/loc>/);
    assert.doesNotMatch(output, /a photo|bali\/photo/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
