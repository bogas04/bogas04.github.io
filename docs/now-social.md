# Now social directory

`src/data/now-social.json` supplies the `/now` page's friend and community
cards. Do not invent people, profile images, or websites.

Add a friend with a name and website URL:

```json
{ "name": "Name", "url": "https://example.com" }
```

Friend tiles and updates use the site's favicon when discovered, with pastel
initials as a fallback. Community tiles can also supply an `iconUrl`; otherwise
they use pastel backgrounds and initials. Add a community with a name,
website URL, initials, and pastel `color`:

```json
{ "name": "Name", "url": "https://example.com", "initials": "NM", "color": "#d8edc8" }
```

The page's add and invite controls link to the GitHub edit screen for this JSON
file, so visitors can suggest entries through a normal repository change.

## Scrapbook updates

`/now` shows published blog posts tagged `now`, newest first. It initially
renders up to 10 and the next updates button adds up to 10 older posts at a
time. Loading leaves the reader's scroll position alone and new updates fade
in unless reduced motion is requested; the button remains below the updates.
Individual `/now/<slug>` routes remain available as canonical links.
The static build publishes the 20 most recent published updates as RSS at
`/now.xml` and Atom at `/now.atom`, linked below the communities panel. Drafts
are excluded. Consecutive linked images in an entry form a horizontally
scrollable, keyboard-accessible photo carousel. On mobile it extends to the
viewport edges; on desktop it extends to the update card's edges. The first and
snapped photos align with the post text, and trailing space lets the last photo
snap into the same position. Single images remain inline.
Single images and mobile slides use 4:3 landscape frames with `object-fit: cover`. On
narrow screens the profile photo sits beside the introduction.

## Local composer

When `/now` runs through `bun run start`, its scrapbook has a local-only composer.
It uses the browser's File System Access API to write a published Markdown post
to `src/blog` with the `now` tag; it is not included in the static export.
Pasting an HTTP or HTTPS link into the update field, or using **add preview**,
asks the local authoring server for its Open Graph metadata and inserts ordinary
Markdown for the resulting preview. The server rejects local and
private-network URLs.

Friends and communities appear as three-column previews, capped at nine tiles.
Their `view all` controls open the matching centre view (`#friends` or
`#communities`), where lists larger than nine can be expanded. The top
navigation uses the same centre views; it does not navigate away from `/now`.

## Friend updates

The `/now` page also has an RSS or Atom tab for friends' recent posts. GitHub
Actions refreshes `src/data/friend-updates.json` every six hours and includes
the snapshot in the static export. It never fetches feeds in a visitor's
browser, so cross-origin restrictions and a failed feed cannot break the page.
Keep only the latest available item per friend, so frequent posters do not
crowd out people who post less often.

Feed discovery starts from a friend's website and checks its advertised feed,
then conventional feed paths. Add `"feedUrl": "https://example.com/feed.xml"`
to a friend when discovery needs an explicit URL. Run `bun run refresh:friends`
to refresh the local snapshot; it fetches up to four feeds concurrently, while
reporting and skipping individual failures.

The same refresh discovers favicons from each friend's website and stores their
URLs in the friend snapshot. Direct following sources use the following
snapshot in the same way. Small embedded image favicons are saved directly in
the snapshot. Otherwise the visitor's browser loads images from the source
sites, with no referrer; unavailable images fall back to initials.
Group feeds use the group's favicon rather than an individual author's. A failed
refresh keeps a previously discovered URL, and removing a source removes it.

## Following

The following tab has a source dropdown to show all followed posts or only one
source. It shows recent posts from feeds listed in
`src/data/following.json`. Add a name and website URL, and optionally an
explicit `feedUrl` when discovery is insufficient. Sources are individuals by
default; set `"type": "group"` for a multi-author feed to display entry-level
Atom author names or RSS creators alongside the source when available. Missing
authors fall back to the source name. The existing six-hour
GitHub Actions refresh and `bun run refresh:friends` also refresh
`src/data/following-updates.json`, retaining dated entries from the last 30 days
and up to 100 older entries per source, as available in its feed. The all
following view shows entries from the 30 days before the build, initially up
to 10, with a button to add the next 10. A selected source starts with up to 10
recent entries; its next button can also load older entries in batches of 10.
As in the scrapbook, loading leaves the scroll position alone and new updates
fade in unless reduced motion is requested.
Changing the source resets that count. Friends remain unpaginated and may include undated entries.
When a feed supplies a summary or description, the refresh stores a short
plain-text excerpt and the page displays it below the linked title. Feed HTML
and remote images are not rendered. Feed text character references are decoded
into plain text, including in retained snapshots when a source is unavailable.
These are public snapshots, not a private reader
or an archive; they do not track read state. The site's own `/now` feeds remain
limited to its own published updates. If a source cannot be fetched, has no discoverable feed, or returns a non-feed
response, the refresh retains its last successful entries and logs a warning.
A successful empty feed clears its entries. The deployment restores snapshots
from the previously published `gh-pages` branch and saves the new snapshots
there; the committed snapshots provide the initial fallback. Removed sources
are not retained.

## Scrapbook navigation

The scrapbook arrows change the first visible entry while keeping the older updates available below. The two-photo desktop spread pairs a large first frame with a smaller neighbour. Permalinks open canonical updates. The right rail pairs View all and Manage above the full-width invitation button.
