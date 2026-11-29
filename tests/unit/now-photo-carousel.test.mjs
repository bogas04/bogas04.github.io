import assert from "node:assert/strict";
import test from "node:test";
import { formatNowPhotoCarousels } from "../../src/utils/nowPhotoCarousel.ts";

const photo = (id) => `<p><a href="/images/now/${id}/"><img src="/img/now/${id}.jpg" alt="${id}"></a></p>`;

test("adjacent photo paragraphs become a carousel without changing links or prose", () => {
  const single = `<p>Words</p>\n${photo("one")}`;
  assert.equal(formatNowPhotoCarousels(single), single);
  const result = formatNowPhotoCarousels(`${single}\n${photo("two")}\n<p>After</p>`);
  assert.match(result, /aria-label="Post photos"/);
  assert.ok(result.includes(photo("one")) && result.includes(photo("two")));
  assert.ok(result.startsWith("<p>Words</p>") && result.endsWith("<p>After</p>"));
});
