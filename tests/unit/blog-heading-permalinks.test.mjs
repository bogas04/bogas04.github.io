import assert from "node:assert/strict";
import test from "node:test";
import { toMarkdown } from "../../src/utils/index.ts";

test("headings keep accessible fragment links without emoji", () => {
  const html = toMarkdown("### Case 1\n\n### A [linked heading](https://example.com)");
  assert.match(html, /id="case-1"><a class="heading-permalink" href="#case-1"/);
  assert.match(html, /class="heading-permalink-icon" aria-hidden="true">#<\/span>/);
  assert.match(html, /class="heading-permalink-standalone" href="#a-linked-heading" aria-label="Link to this section">#<\/a>/);
  assert.match(html, /href="https:\/\/example.com"/);
  assert.doesNotMatch(html, /🔗/);
});
