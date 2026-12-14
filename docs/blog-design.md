# Blog design

The blog draws on the Victorian era and Marianne North, with
comfortable reading first. Its light appearance draws on Rose Garden, and its
dark appearance on Lavender Salon, following the system color scheme. Use
locally hosted Lora italic for page and post titles, Playfair Display for other
headings and listing summaries, and Georgia for post text. A subtle grain, warm
gradient, painted botanical header, floral divider, and centered header give
the page character without a frame or repeating wallpaper. Keep lists and posts
responsive and legible in both color schemes. The text-size controls remain
available. Blog pages preload WOFF2 versions of the local display fonts and use optional font
display with metric-adjusted serif fallbacks, avoiding a late swap on slow first
visits while keeping the text readable. The header renders without an entrance fade, and its
artwork has reserved space and high fetch priority. The main blog page hints
the browser to prefetch the four post artworks for subsequent navigation. A
small document-head script applies any saved text-size scale before the page renders, avoiding a shift at
hydration; the default size remains usable if storage or JavaScript is unavailable.

Fenced code blocks with a language are highlighted by Prism during static
generation. The exported HTML contains the token classes and the blog styles
provide corresponding light and dark colors and rounded code blocks;
highlighting needs no browser JavaScript.
Keep HTML sanitization enabled and preserve the token and language classes.

Reading time estimates count prose at 200 words per minute. They omit code,
image alt text, matching captions alongside or immediately after images, and captions on
explicitly embedded videos. Other prose following an image still counts.

Post headings retain shareable fragment links without a permanent link icon or
underline. A small hash appears on hover and keyboard focus.

The archived udaan posts use lazy YouTube embeds for their original videos.
An explicit `Embed video` link title opts a validated YouTube watch or Shorts
link into a static embed. The original link remains available for readers and
feed clients. Embeds still depend on YouTube and are not local archives.

Blog posts have a desktop-only section rail with links to the beginning,
headings, and comments. A Markdown Contents list supplies the section links when
present; otherwise they are generated from the post's headings. The rail
supports keyboard focus and works without JavaScript. Posts without headings
still link to the beginning and comments.

The main blog page has its own fixed Marianne North [lotus overlay](https://github.com/bogas04/day-planner/blob/main/assets/overlays/image-1.png).
Published post pages cycle through the artwork in chronological post order,
counted from the oldest post so new posts do not change earlier choices. Other
blog pages use a stable title hash to choose between the author’s [other
botanical overlays](https://github.com/bogas04/day-planner/tree/main/assets/overlays)
(images 5 and 8) and two cutouts derived from paintings supplied by the author.
Those cutouts were generated with AI background removal, which also altered
painted details. The images are resized and served locally.

The botanical header includes a linked caption. AI-altered cutouts are labeled,
and all five captions name and link to their original painting.

## Asset sources

- Lora Italic and Playfair Display are distributed under the SIL Open Font
  License 1.1. Their original license and copyright notices are included beside
  the font files in `public/fonts/`. The files were obtained from the Google
  Fonts repositories for [Lora](https://github.com/google/fonts/tree/main/ofl/lora)
  and [Playfair Display](https://github.com/google/fonts/tree/main/ofl/playfairdisplay).
  The WOFF2 files retain the original fonts' full character coverage and variable axes;
  the original TTF URLs remain available.
- The lotus, Sterculia, and Victoria Regia cutouts were supplied from the
  author's day-planner repository. The author confirms they are photographs of
  Marianne North paintings with their backgrounds removed, used on this open
  source, noncommercial website. That repository does not record the source or
  license of the underlying photographs; the painting captions identify the
  works but do not establish the terms of those particular reproductions.
- The hibiscus and Datura cutouts were AI-generated from images supplied by the
  author. Their captions link to Wikimedia Commons records for the paintings;
  those records identify the works as public domain, while noting that reuse of
  photographic reproductions can vary by jurisdiction. The exact provenance
  and reuse rights of the supplied reproductions remain unverified.

## Journal layout

All journal pages use the same centred masthead and reading controls. System appearance chooses the palette. The index lotus cycles through the credited plates. Keep the introduction short in visual height and pair each rounded 5:3 thumbnail with its title, including at larger reading sizes.
