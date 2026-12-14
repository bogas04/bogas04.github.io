# Build and deployment

The site uses Next.js static export and Tailwind. Static export is intentional:
it keeps hosting simple and avoids ongoing server costs.

GitHub Actions deploys the static site. A push to `main`, a manual workflow
dispatch, or the six-hour schedule validates and builds the gallery, refreshes
friend and followed-feed updates, builds the site, and force publishes the output to `gh-pages`.
Feed snapshots are carried forward from the previous `gh-pages` deployment so
a temporary source failure does not erase its last successful posts. Deployments
are serialized to avoid an older run overwriting newer snapshots.
The configured public domain serves that output. The Telegram authoring Worker
has its own Cloudflare deployment; see [Telegram bot](telegram-bot.md).

The author commonly merges directly to `main`. Do not introduce a new site
server dependency, runtime API, or deployment path without explicit approval.
Cloudflare Worker preview builds are controlled separately in its dashboard;
the `gh-pages` output branch should not trigger a build of the source project.

`bun run build` runs gallery validation and generation before the site build. The
site build also produces the RSS, Atom, and sitemap output. Use focused checks
for the changed area and run the integrated build when practical.

After a build, `bun test tests/unit/sitemap.test.mjs tests/unit/published-output.test.mjs tests/unit/telegram-bot.test.mjs`
checks the exported sitemap, feed previews, and simulated Telegram flows. The
preview budget is 64 KiB per image and 256 KiB combined; this applies to the
`/feeds/` thumbnails, not the full-size gallery images linked from image feeds.
Deployment runs these checks before publishing. The site build also fetches the
GitHub profile image into `public/profile.png`, preserves the legacy favicon,
and regenerates the 32-pixel favicon and 180-pixel Apple touch icon from it.
