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

## Reviewing a pull request

Add the `preview` label to an owner-authored branch in this repository targeting
`main`. The Pages preview workflow builds the proposed merge on a read-only
runner. A separate job publishes the export at
`https://bogas04.fyi/pr/<number>/` and links it in the job summary. New commits
refresh the same URL. The preview shares the public site's origin, so only use
it for trusted changes. Forks do not publish.

Next uses `NEXT_PUBLIC_PREVIEW_PATH=/pr/<number>` at build time. Native links
and media in article HTML and dialogs are scoped after hydration. Canonical
URLs, absolute links and feeds keep their public identity. Preview pages opt
out of indexing and analytics. The draft summary, sitemap and CNAME are excluded.

Closing the PR or removing the label deletes its folder. Every production build
also carries forward only open, labeled previews, including on the six-hour
schedule. The preview job stops before pushing if the full site would reach
950 MiB. Remove labels from older previews to free space. The first PR adding
these workflows can lose its preview on the next production build until the
preservation step reaches main. Reapply the label to rebuild it.

## PR checks

Every PR targeting main runs unit, exported-output and desktop/mobile Playwright
tests without a preview label. Public tests use the static export. Admin, write
and upload tests use the local Node development server.
The Actions summary compares production builds of
the PR base commit and proposed merge on the same runner. The top-level table
shows the initial HTML and local JavaScript and CSS compressed separately with
gzip. Shared chunks count once per page. The performance-reports artifact keeps
all exported HTML routes in pages.json and the Lighthouse JSON for 14 days.

Lighthouse runs one mobile audit per build on Home, Blog, Pictures, Now, Plays,
Slashes and Feeds. Transfer includes media and other requests on a local server
without production compression. Compare scores, largest contentful paint and
layout shift as signals. Network and runner variance make single runs noisy.
Tests and broken audits fail the check. Score and size changes are informational.

To compare two existing exports without Lighthouse, run
`node scripts/pr-performance.mjs /path/to/main/out out /tmp/site-reports`.
