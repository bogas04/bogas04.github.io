// Markdown renders each linked image in its own paragraph. Group only adjacent
// image-only paragraphs, leaving prose and single-image posts unchanged.
export function formatNowPhotoCarousels(html: string) {
  const imageParagraph = String.raw`<p>\s*<a\b[^>]*>\s*<img\b[^>]*>\s*</a>\s*</p>`;
  return html.replace(new RegExp(`(?:${imageParagraph}\\s*){2,}`, "gi"), (photos) =>
    `<div class="my-3 overflow-hidden"><div role="region" aria-label="Post photos" tabindex="0" class="flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#075a9f] [&>p]:m-0 [&>p]:w-[85%] [&>p]:shrink-0 [&>p]:snap-start [&_img]:my-0">${photos}</div></div>`,
  );
}

