import assert from "node:assert/strict";
import test from "node:test";
import { getReadingTimeMinutes } from "../../src/utils/blogReadingTime.ts";

const words = (count) => Array(count).fill("word").join(" ");

test("excludes image alt text and its matching formatted caption", () => {
  const caption = words(100);
  assert.equal(getReadingTimeMinutes(`${words(195)}\n\n![${caption}](/image.jpg)\n\n_${caption}_`), 1);
});

test("retains prose after images when it is not the image caption", () => {
  assert.equal(getReadingTimeMinutes(`${words(195)}\n\n![A picture](/image.jpg)\n\n${words(10)}`), 2);
});

test("excludes matching captions on the line immediately after an image", () => {
  const caption = words(100);
  assert.equal(getReadingTimeMinutes(`${words(195)}\n\n![${caption}](/image.jpg)\n${caption}`), 1);
});

test("excludes embedded video captions and code while counting ordinary links", () => {
  const video = `[Watch the original video](https://www.youtube.com/watch?v=eRjWn17kqhI "Embed video"). ${words(100)}`;
  assert.equal(getReadingTimeMinutes(`${words(195)}\n\n${video}\n\n\`\`\`js\n${words(100)}\n\`\`\``), 1);
  assert.equal(getReadingTimeMinutes(`${words(199)} [two words](https://example.com/${words(50).replaceAll(" ", "-")})`), 2);
});
