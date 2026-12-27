#!/usr/bin/env node
// Walks a built site and fails if any page points at an address on this site
// that the build did not write: a photo page that was renamed while a note
// still links to it, an image a template names and nothing copies, a sitemap
// entry with no page behind it. Then the listing walk (16 November 2026): no
// unlisted (noindex) page in the sitemap, or linked from any page that is
// not a photo's own page. It reads `_site/` (or the directory given),
// so it runs after `npm run build`; the dry run in `npm test` writes nothing
// to walk. No network: links to other sites are not followed.
//
//   npm run build && npm run check-links
//   node scripts/check-links.js path/to/site

const fs = require("fs");
const path = require("path");
const { checkLinks, checkListing, isNoindex } = require("../lib/links.js");

const siteDir = path.resolve(process.argv[2] || path.join(__dirname, "..", "_site"));
const siteOrigin = new URL(require("../src/_data/site.js")().url).origin;

if (!fs.existsSync(path.join(siteDir, "index.html"))) {
  console.error(`check-links: no built site at ${siteDir} - run \`npm run build\` first.`);
  process.exit(2);
}

const files = new Set();
(function walk(dir, prefix) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) walk(path.join(dir, entry.name), rel);
    else files.add(rel);
  }
})(siteDir, "");

const pages = [...files]
  .filter((f) => f.endsWith(".html"))
  .sort()
  .map((file) => ({ file, html: fs.readFileSync(path.join(siteDir, file), "utf8") }));
const sitemap = files.has("sitemap.xml")
  ? fs.readFileSync(path.join(siteDir, "sitemap.xml"), "utf8")
  : null;

// The search index (Pagefind, npm's `postbuild`): /search/ looks fine without
// it and finds nothing, so its absence fails here. Only listed photos go in.
if (!files.has("pagefind/pagefind.js")) {
  console.error("FAIL  pagefind/pagefind.js: no search index in the built site - did `npm run build` finish?");
  process.exit(1);
}
const leaked = pages.filter((p) => isNoindex(p.html) && /<article[^>]*data-pagefind-body/.test(p.html));
if (leaked.length) {
  for (const p of leaked) console.error(`FAIL  ${p.file}: an unlisted page is in the search index`);
  process.exit(1);
}

const site = { pages, has: (f) => files.has(f), siteOrigin, sitemap };
const problems = checkLinks(site);
// The listing walk reads the same links, so it runs only once they all
// resolve.
const listing = problems.length ? [] : checkListing(site);

for (const p of [...problems, ...listing]) {
  console.error(`FAIL  ${p.file}: ${p.attr}="${p.value}" - ${p.reason}`);
}
if (problems.length) {
  console.error(`Link walk failed: ${problems.length} broken internal reference(s) across ${pages.length} pages.`);
  process.exit(1);
}
if (listing.length) {
  console.error(`Listing walk failed: ${listing.length} finding(s) - an unlisted page is in the sitemap, or linked from a page that is not a photo's own (CLAUDE.md, \`unlisted:\`).`);
  process.exit(1);
}
console.log(`Link walk passed (${pages.length} pages, ${files.size} files, every internal reference resolves).`);
console.log("Listing walk passed (no unlisted page in the sitemap, or linked from outside the photo pages).");
