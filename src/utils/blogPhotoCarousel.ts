// Match only paragraphs containing images (optionally linked), including
// multiple images on consecutive Markdown lines in the same paragraph.
export function formatBlogPhotoCarousels(html: string) {
  const image = String.raw`(?:<a\b[^>]*>\s*)?<img\b(?:"[^"]*"|'[^']*'|[^'">])*>(?:\s*</a>)?`;
  const paragraph = String.raw`<p>\s*(?:${image}\s*)+</p>`;
  return html.replace(new RegExp(`((?:${paragraph}\\s*)+)(<p>[^<]*</p>)?`, "gi"), (_match, group: string, following: string | undefined) => {
    const photos = group.match(new RegExp(image, "gi")) ?? [];
    if (photos.length < 2) return group + (following ?? "");
    const captions = photos.map((photo) => photo.match(/\balt="([^"]*)"/i)?.[1] ?? "");
    // A standalone paragraph that repeats the final alt text is the existing
    // caption for that photo; keep all other following prose in place.
    const duplicateCaption = captions.at(-1) && following === `<p>${captions.at(-1)}</p>`;
    return `<div class="blog-photo-carousel" role="region" aria-label="Post photos, scroll horizontally" tabindex="0">${photos.map((photo, index) => `<figure class="blog-photo-carousel-slide">${photo}${captions[index] ? `<figcaption>${captions[index].replace(/</g, "&lt;").replace(/>/g, "&gt;")}</figcaption>` : ""}</figure>`).join("")}</div>${duplicateCaption ? "" : following ?? ""}`;
  });
}
