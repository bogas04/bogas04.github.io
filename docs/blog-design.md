# Blog design

The blog draws on the Victorian era, Jane Austen, and Marianne North, with
comfortable reading first. Its light appearance draws on Rose Garden, and its
dark appearance on Lavender Salon, following the system color scheme. Use
locally hosted Lora italic for page and post titles, Playfair Display for other
headings and listing summaries, and Georgia for post text. A subtle grain, warm
gradient, painted botanical header, floral divider, and centered header give
the page character without a frame or repeating wallpaper. Keep lists and posts
responsive and legible in both color schemes. The text-size controls remain
available. Local display fonts use metric-adjusted serif fallbacks to reduce layout
shifts during font loading. The header renders without an entrance fade, and its
artwork has reserved space and high fetch priority. The main blog page hints
the browser to prefetch the four post artworks for subsequent navigation. A
small document-head script applies any saved text-size scale before the page renders, avoiding a shift at
hydration; the default size remains usable if storage or JavaScript is unavailable.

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
