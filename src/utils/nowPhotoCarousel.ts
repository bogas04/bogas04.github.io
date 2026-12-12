// Markdown renders each linked image in its own paragraph. Group only adjacent
// image-only paragraphs, leaving prose and single-image posts unchanged.
export function formatNowPhotoCarousels(html: string) {
  const imageParagraph = String.raw`<p>\s*<a\b[^>]*>\s*<img\b[^>]*>\s*</a>\s*</p>`;
  return html.replace(new RegExp(`(?:${imageParagraph}\\s*){2,}`, "gi"), (photos) =>
    `<div class="my-3 ml-[calc(50%-50vw-1rem)] w-screen overflow-hidden [--photo-inset:calc(max(0px,(100vw-63rem)/2)+3.25rem+1px)] lg:-ml-8 lg:w-auto lg:[--photo-inset:0px]"><div role="region" aria-label="Post photos" tabindex="0" class="flex snap-x snap-mandatory scroll-pl-(--photo-inset) gap-2 overflow-x-auto overscroll-x-contain pl-(--photo-inset) [scrollbar-width:thin] after:w-[15%] after:shrink-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#075a9f] [&>p]:!m-0 [&>p]:w-[85%] [&>p]:shrink-0 [&>p]:snap-start [&_img]:!my-0 lg:[&>p]:w-[35%] lg:[&>p:first-child]:w-[63%] lg:[&_img]:!h-44 lg:after:hidden">${photos}</div></div>`,
  );
}

