# Home page design

The home page is Divjot's personal space, not a generic portfolio template. It
should feel bold, playful and unmistakably personal, with room for work,
travel, education and other parts of life. Keep the author's quirky voice and
specific stories. Refine grammar without sanding away personality.

This direction applies to `/` only. Other routes have their own inspirations;
see [Design direction](design-direction.md). Do not treat this as a site-wide
component system.

## Visual language

- Take cues from Windows Phone and Metro: strong blocks of colour, square edges,
  confident type, generous scale and straightforward interactions. The work
  carousel also takes inspiration from iPod Cover Flow.
- The sections have their own strong backgrounds: purple for the introduction,
  charcoal for work, yellow for travel, pink for education, green for talks
  and blue for social links. Preserve the contrast between sections.
- The display serif used for “divjot” and the section headings is Newsreader.
  Manrope provides bold titles and readable UI; DM Mono is used sparingly for
  utility details. Mix type to establish hierarchy, not to decorate every line.
- Section boundaries slope at different angles. Keep the contents and sticky
  headings level. Do not add rectangular shadows that cut across the slants.
- Prefer square corners and simple shapes. A slightly rotated or offset
  background can add character, as in travel and education. Do not substitute
  hard borders and offset shadows when a rotated background is intended.
- The slanted yellow marker highlights in work can draw attention to key facts
  and links. Keep contrast high and avoid highlighting so much that nothing
  stands out.
- Avoid generic, polished portfolio patterns: repeated numbered editorial
  cards, decorative labels and taglines, uniform grids with only background
  variations, or rounded cards that weaken the site's character. Variation
  should come from hierarchy, layout and content, not random colours.

## Introduction and navigation

Keep the personal introduction conversational. The navigation is a Metro poster
layout with icons, labels and short subtitles. On the two-column layout, Now
and Blog share a row, Images and Plays share the next row, Random, Feeds and
Slashes share a compact three-tile row, and LinkedIn and GitHub stay paired.
The layout should also work when the number of links changes. Keep the
navigation tiles in a consistent colour family rather than assigning each a
new colour. On phones keep the portrait, give the intro more room and use solid
purple tile backgrounds. On hover-capable devices, fade photos in on hover or
keyboard focus. On touchscreens, start after two seconds and repeat five beats
at 2.5-second intervals. Reveal Now and Plays, Images alone, Plays and Blog,
Now and Blog, then Blog alone. Keep labels and icons still. Reduced motion disables the automatic cycle and transitions.

## Work

The charcoal background lets the company colours stand out. Use an edge-to-edge,
horizontally snapping Cover Flow carousel. Keep vertical scrolling on the page even over the reflections and ruler. In the carousel, the centred role faces forward and
neighbours angle away. Roles run from older on the left to newer on the right,
with the latest role initially centred. Cards should have matching heights.
Keep the centred card in full colour. Mute neighbouring cards to 60% saturation
until hovered or keyboard-focused.
Avoid translucent cards whose overlaps create distracting patches.

The year ruler runs left to right with visible markings. Apart from the two
early selections below, selecting a year finds the latest start in that year,
then the active role ending latest, then the closest available role. Order companies by start month. Refiral started in
October 2013 before Frrole in November. The 2013 button selects Refiral and
2014 selects Frrole. A completed touch swipe gives a short vibration when the
browser and device support it. The undated
question-mark tile follows the latest role and links to LinkedIn; it is not a
job or a point on the year scale.

Highlights expand inline into a full-width reading view, not a dialog. On
large screens the role information, major achievements and Udaan management
sit on the left, with work details on the right. Keep hierarchy clear between
company, role, duration, website, summary and details. Sticky content needs
space below the section heading and must not obscure the close control. On
mobile, stack content and place the duration length on its own line.

The highlights action is a prominent button. Close returns to the carousel and
brings it into view. Scrolling past the expanded view collapses it without
pulling the reader back up. Preserve shareable `?work=...#work` URLs and browser
history; see [URL compatibility](url-compatibility.md). Only the selected work card participates in the shared-element View Transition;
keep neighbouring cards in the carousel snapshot so they cannot cover it.

## Travel

Keep the map and destination browsing, with a mobile-friendly photo layout.
Tiles and photos have square corners. Light, subtly rotated backgrounds add a
loose, cut-paper feel on the yellow section; they are not brutalist outlined
boxes. Keep destination text readable and map controls accessible.
Each mobile destination includes a link to its full gallery album.
The destinations, map coordinates and photo lists are curated in `home.json`
through `/admin`; publishing a gallery album does not automatically add it to
the home page. On phones, show every year listed for each destination.

## Education

Show NSIT before St. Mary's. Each institution has its name, academic facts,
achievements and website on the left, with a personal account as a prominent
serif blockquote on the right. Stack them on smaller screens. A subtly offset,
rotated background can distinguish the quotation. Preserve meaningful facts
and links; don't replace the section with a programming-language inventory.
The accounts should sound like the author, with specific memories rather than
generic inspirational copy.

## Talks

Talks use the green section and bold, square poster-like treatments that relate
to the home navigation. Soft cream, sage, blush and lavender sit over darker green, subtly rotated
offset backgrounds, with deep green text to keep them readable. Give titles and imagery prominence; keep the talk,
event and recording links distinct and clear. Scale the layout down to mobile
without losing content. Avoid reverting to numbered editorial cards or adding
arbitrary visual decorations.

## Across screen sizes

Keep content legible without hover, preserve keyboard focus and semantic links
and controls, and respect reduced motion. Test the actual mobile layout as well
as desktop. Avoid layout shifts, unwanted scroll jumps and controls that get
lost behind sticky elements. Prefer the platform and Tailwind styles colocated
with markup, as described in [Technical principles](technical-principles.md).

## Homepage visibility and interaction

Keep all destinations, both schools and every talk directly visible in normal page flow. Do not put these resources behind tabs, carousels or horizontal lists. Work is the exception. Within an individual trip, mobile photos can still swipe.

Use the blog’s Marianne North lotus behind the quoted latest published title on its Start tile. The Plays tile uses the first published capture in the screenshots feed at build time. Keep the Start hero and reflected, plain company cards. Mirror just the footer and fade into charcoal before the ruler. Full-card box reflections slowed vertical scrolling. Cache the snap pitch on resize, keep card contents mounted and only update selection when the nearest slot changes. Expand the role identified by its URL even during scroll events.

Place dots against the actual artwork in mapAnchors and tune portrait crops per album. Desktop travel uses the most recent trip year on each pin and a wrapping postcard grid. The full dates remain on the active postcard. On phones show all trip years and keep the album links and photo rolls. Each school has its own open notebook. Talks use a varied poster grid with direct links. Keep the social tiles quiet and left of the profile on desktop. Keep the whole social section lowercase and show only @bogas04 in the profile.

Use the gallery build's 720px WebP copies for the Now, Pictures and Plays tile
backgrounds. Keep the full photos for the gallery and the square crops for Feeds.
