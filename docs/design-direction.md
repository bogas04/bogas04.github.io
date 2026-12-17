# Design direction

The site is intentionally not one visual system applied everywhere. Each public
surface can evoke a different remembered web experience while remaining usable
and accessible.

Use bogas04 for the public site identity, including breadcrumbs, page titles
and feed attribution. The homepage hero introduces divjot (dj) and bogas04
together. Preserve names in authored content and external account URLs.

Current directions:

- The 404 page centres the map illustration, heading and way home as one group. Blend the illustration into the page in dark mode.
- Home page: bold colour and personal presence. See [Home page design](home-design.md).
- Blog: easy reading takes priority, with a restrained floral design. See [Blog design](blog-design.md).
- `/plays`: a modern Xbox-inspired games dashboard. See [Plays design](plays-design.md).
- Image gallery: Metro or Windows Phone inspired presentation.
- `/feeds`: an iGoogle-inspired start page with a personal gallery wallpaper,
  site search and feed gadgets. See [Feeds directory](feeds.md).
- `/slashes`: a Mac OS X Leopard Finder-inspired directory, with an early iPhone Settings-inspired mobile view. See [Slash page directory](slashes.md).
- `/now`: an early Orkut scrapbook. Use a blue utility header, pink Orkut-like
  wordmark treatment, compact Arial typography, thin blue borders, black and
  gray body copy, small beveled controls, a left profile rail using
  `public/profile.png`, and compact friend and community cards. Keep the actual
  update content readable and retain its canonical `/now` and `/now/<slug>`
  routes. On desktop, scale this intentionally small-screen-inspired surface
  to 140% so its 1,008px canvas uses roughly 1,410px on a modern display; do
  not make the recreation feel miniature. See [Now social directory](now-social.md)
  for the data-backed right rail.

For every new route, ask the author for its intended visual style before making
design decisions. Helpful prompts can include Hi5, old Facebook, Orkut,
Windows Vista or Aqua skeuomorphism, and Microsoft Office ribbon design, but do
not assume any of them apply.

Record the selected inspiration, interaction constraints, and accessibility
choices in a narrow route or feature document when the route is added.

## Pictures library

Open directly on the year grid. Keep the desktop album sidebar and the mobile
swipe navigation, including album query links and Back history. Scroll the title
bar with the photos and switch the highlight at the swipe midpoint. With reduced
motion, jump directly to the highlighted title. Update history only when the
swipe settles. Use light, lowercase sans-serif type, clear active states and
plain clickable year headings.
Keep one library on each screen without a separate slideshow or preview strip.
Nested folder pages use four columns on desktop and two on mobile. Alphabetical groups have outlined letter tiles that open a Windows Phone-style
alphabet picker. Available letters are blue, unavailable letters are dimmed,
and a plain letter navigation remains available without JavaScript.
