# Feeds directory

`/feeds/` is an iGoogle-inspired personal start page with a gallery wallpaper,
a Google Programmable Search Engine (ID `37d681496c04744d9`) configured in
Google's control panel, and simple, readable feed gadgets. A plain search form
submits to the Google-hosted engine; the feeds page loads no Google search script. It
links the published blog, Now, images and game screenshot streams in RSS and Atom. Each pair of
formats contains the same items; unpublished posts, albums and images are
excluded. The gadgets show the first three entries from each stream, generated
from the same published content at build time; images and screenshots use
lazy-loaded, locally generated 240px WebP previews. `bun run gallery:build` creates
only the six current previews and leaves the original images untouched. The clock uses the visitor's
local time and needs JavaScript. The images feeds exclude the `screenshots` gallery category, which has
its own `/screenshots.xml` and `/screenshots.atom` feeds. Together they include
the full published gallery, so adding an older
or undated image does not exclude it from the feed. They are ordered by capture
date, falling back to the album start date, then undated entries. RSS omits
dates for undated images; Atom requires an updated date and uses the Unix epoch
for those entries. Neither date is a record of publication time. Keep feed
addresses and item links stable and update this page when adding another feed.

## Gadget controls

Drag a gadget onto another or use Alt and an up or down arrow on its heading. Click the heading to fold it. Order and gallery wallpaper are saved in local storage when available. Reset layout restores the defaults. Keep the ibogas04 wordmark in blue with an italic initial.
