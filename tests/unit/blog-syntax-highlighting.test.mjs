import assert from "node:assert/strict";
import test from "node:test";
import { toMarkdown } from "../../src/utils/index.ts";

test("renders highlighted code as sanitized HTML", () => {
  const html = toMarkdown('```js\nconst answer = "yes"; // note\n```\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert(1))');

  assert.match(html, /<pre class="language-js">/);
  assert.match(html, /<span class="token keyword">const<\/span>/);
  assert.match(html, /<span class="token string">/);
  assert.match(html, /<span class="token comment">/);
  assert.doesNotMatch(html, /<script|javascript:/i);
});
