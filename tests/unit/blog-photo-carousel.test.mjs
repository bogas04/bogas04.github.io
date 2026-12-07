import assert from "node:assert/strict";
import test from "node:test";
import { toMarkdown, linkBlogImages } from "../../src/utils/index.ts";
import { formatBlogPhotoCarousels } from "../../src/utils/blogPhotoCarousel.ts";

const render = (markdown) => formatBlogPhotoCarousels(linkBlogImages(toMarkdown(markdown)));

test("groups adjacent images, stopping at prose and preserving a later single image", () => {
  const result = render("![one](/one.jpg)\n\n![two](/two.jpg)\n\nText\n\n![three](/three.jpg)");
  assert.equal((result.match(/class="blog-photo-carousel"/g) || []).length, 1);
  assert.match(result, /<figure class="blog-photo-carousel-slide"><a[^>]*href="\/one.jpg"[^>]*><img[^>]*alt="one"/);
  assert.match(result, /<\/figure><\/div>\s*<p>Text<\/p>\s*<p><a[^>]*href="\/three.jpg"/);
});

test("captions photos and removes only an immediately repeated last caption", () => {
  const result = render("![](/one.jpg)\n\n![Fall Leaves](/two.jpg)\n\nFall Leaves\n\nMore text");
  assert.equal((result.match(/Fall Leaves/g) || []).length, 2); // alt text and caption
  assert.match(result, /<figcaption>Fall Leaves<\/figcaption>/);
  assert.match(result, /<p>More text<\/p>/);
  assert.match(render("![one](/one.jpg)\n\n![two](/two.jpg)\n\nOther text"), /<p>Other text<\/p>/);
});

test("consecutive lines group, but images separated by text do not", () => {
  assert.match(render("![one](/one.jpg)\n![two](/two.jpg)"), /blog-photo-carousel/);
  assert.doesNotMatch(render("![one](/one.jpg)\n\nSome text\n\n![two](/two.jpg)"), /blog-photo-carousel/);
  assert.doesNotMatch(render("![one](/one.jpg)\nSome text\n![two](/two.jpg)"), /blog-photo-carousel/);
});
