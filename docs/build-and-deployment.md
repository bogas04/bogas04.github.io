# Build and deployment

The site uses Next.js static export and Tailwind. Static export is intentional:
it keeps hosting simple and avoids ongoing server costs.

GitHub Actions is the only deployment path. A push to `main` validates and
builds the gallery, builds the static site, generates the output, and force
publishes it to the `gh-pages` branch. Cloudflare serves the configured public
domain.

There are no preview deployments and the author commonly merges directly to
`main`. Do not introduce a server dependency, runtime API, or deployment path
without the author's explicit approval.

`pnpm build` runs gallery validation and generation before the site build. The
site build also produces the RSS, Atom, and sitemap output. Use focused checks
for the changed area and run the integrated build when practical.

After a build, `node --test tests/unit/sitemap.test.mjs tests/unit/published-output.test.mjs`
checks the exported sitemap and feed previews. The preview budget is 64 KiB per
image and 256 KiB combined; this applies to the `/feeds/` thumbnails, not the
full-size gallery images linked from image feeds. Deployment runs these checks
before publishing.
