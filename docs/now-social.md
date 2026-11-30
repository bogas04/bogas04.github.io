# Now social directory

`src/data/now-social.json` supplies the `/now` page's friend and community
cards. Do not invent people, profile images, or websites.

Add a friend with a name and website URL:

```json
{ "name": "Name", "url": "https://example.com" }
```

Friend and community tiles always use pastel backgrounds and initials; do not
load favicons or other remote avatar images. Add a community with a name,
website URL, initials, and pastel `color`:

```json
{ "name": "Name", "url": "https://example.com", "initials": "NM", "color": "#d8edc8" }
```

The page's add and invite controls link to the GitHub edit screen for this JSON
file, so visitors can suggest entries through a normal repository change.

## Scrapbook updates

`/now` shows every published blog post tagged `now` in one newest-first
scrapbook feed that expands to fit its content. Do not replace the feed with an
older/newer pager or a nested scroll area. Individual `/now/<slug>` routes
remain available as canonical links to each update.
The static build publishes the 20 most recent published updates as RSS at
`/now.xml` and Atom at `/now.atom`, linked below the communities panel. Drafts
are excluded. Consecutive linked images in an entry form a horizontally
scrollable, keyboard-accessible photo carousel; single images remain inline.
Both use 4:3 landscape frames with `object-fit: cover`; this changes presentation, not the source image. On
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

## Following

The following tab has a source dropdown to show all followed posts or only one
source. It shows recent posts from feeds listed in
`src/data/following.json`. Add a name and website URL, and optionally an
explicit `feedUrl` when discovery is insufficient. The existing six-hour
GitHub Actions refresh and `bun run refresh:friends` also refresh
`src/data/following-updates.json`, taking up to 20 entries per source and
linking to the original posts. These are public snapshots, not a private reader
or an archive; they do not track read state. The site's own `/now` feeds remain
limited to its own published updates. If a source cannot be fetched, has no discoverable feed, or returns a non-feed
response, the refresh retains its last successful entries and logs a warning.
A successful empty feed clears its entries. The deployment restores snapshots
from the previously published `gh-pages` branch and saves the new snapshots
there; the committed snapshots provide the initial fallback. Removed sources
are not retained.
