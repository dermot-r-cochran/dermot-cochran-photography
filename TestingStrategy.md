# Testing Strategy

How this repository is tested, what each check exists to catch, and how to
extend it. Editorial rules the checks enforce live in `CLAUDE.md`; taste lives
in `STYLE.md` and is deliberately not checkable.

## The governing principle

The build proving the templates render is a different question from the front
matter being *right*, and most of what can go wrong here is front matter: a
typo'd tag or a colliding `order` produces a site that builds green and quietly
misfiles a photograph. So the strategy is: **fail on what is always wrong, warn
on what is a judgement not yet made, and leave judgement itself to Dermot.**

`unlisted:` (11 September 2026) fails on any value but the literal `true`, and
fails beside `featured:`, `selected:` or `award:` - each is a promise a page in
no list cannot keep. An unlisted photo does not count toward the subjects floor.

The line between fail and warn is exact. A `setting:` value outside
Natural/Altered/Built is always wrong (worse: `naturalOrBuilt` nulls it, so the
typo reads back as a deliberate absence) and fails. A Landscape/Documentary/
Creative photo with *no* `setting:` is a judgement not yet made — staying off
`/natural-or-built/` is the documented deliberate behaviour — so it warns,
every run, until the judgement is recorded.

## Layer 1 — `scripts/validate-photos.js` (in `npm test`)

Fails on:

- a missing required field (`layout`, `title`, `category`, `location`, `year`,
  `album`, `image`, `alt`, `order` — and `competitions:`, which must be present
  even as `[]`, because "eligible for nothing" is itself an evaluation and an
  absent key is indistinguishable from a photo nobody assessed)
- a `category` outside the eight in use, or a `competitions:` tag outside
  DCC / WNPA / IPF-Nature / IPF-Wildlife — a typo'd `IPF-Nature` silently
  misfiles a plant on `/wild-or-cultivated/` and `/natural-or-built/`
- a `subjects:` that is not a list, names a word outside the vocabulary at
  the top of the script, or repeats one — a subject is an overlapping tag, so
  an unknown word wouldn't misfile a photo the way a bad category does, but
  it would build a `/subjects/` page holding one photo under a name nobody
  else will spell the same way. A subject carried by fewer than two photos
  (`SUBJECT_FLOOR`; four until 21 September 2026) only **warns**: the floor is a judgement (retire the word, or tag the photos
  that should carry it), and CLAUDE.md's "Subjects" says why it is not a gate
- an `image:` that doesn't exist, is shared by two photos (the no-duplicates
  rule: publish the combination or the best single frame, never both), or is
  not a `.jpg` — the pipeline is only verified for JPEG; before the first GIF,
  verify passthrough and `photo.njk` carry it, then widen the check in the same
  change (CLAUDE.md's GIF note)
- an image on disk that no photo references — either a forgotten `.md` (the
  photo silently isn't on the site) or a rename leftover
- a duplicate `order` — the homepage picks "newest" by order, so a collision
  makes that pick arbitrary
- a `featured:` that is neither `true` nor a positive integer — the slideshow
  treats any truthy value as featured but only a *number* as a fixed
  position, so a quoted `"1"` silently becomes an unranked slide, and `0` or
  `false`, being falsy, silently behave as unflagged (not-featured = omit the
  key); and a numeric featured *position* claimed twice, which makes the
  slide order arbitrary the same way a duplicate `order` does. More than 7
  featured photos only **warns**: the featured cap (7 of the 10 slides, the
  other 3 kept for recent photos) dropping the back of the sequence
  is documented behaviour, so it is surfaced, not enforced. So does a second
  featured photo in one album, which the one-slide-per-album rule hides.
- an awarded photo that is not featured (unless another awarded photo holds
  its album), or whose featured position is not a number below every
  non-awarded slide's (6 December 2026) — awarded images take priority, by
  Dermot's rule. Above seven awarded albums the featured slots cannot
  hold them all, so the check becomes "seven are featured" (the best seven
  or the most recent seven, his rule the same day)
- a `featured:` on a page with neither `selected: true` nor `award:`
  (6 December 2026) — featured slides are the best subset of the selected
  and awarded photos, by Dermot's rule
- a UTF-8 byte order mark before the opening `---` (22 September 2026). This
  is the one check here that exists for readers *other* than the build: it
  parses front matter with `gray-matter`, the same parser Eleventy uses, and
  gray-matter strips a BOM, so a marked file renders correctly and the mark
  survives unnoticed. Any reader that does not strip it sees a first line of
  `\ufeff---` rather than `---`, finds no front matter, and drops the photo in
  silence. Three files carried one from whenever they were first saved until
  a tool in `applied-statistics-for-ai-engineers` counted 176 photos carrying
  `subjects:` where 179 do — which is how they were found, and the reason the
  check is a failure rather than a warning: nothing about it is visible from
  inside this repository. It is recorded rather than thrown, so the file's other
  checks still run in the same pass.
- a `panels:` value of the wrong shape, or a count, gutter and frame that do
  not divide the image into equal whole-pixel panels (11 October 2026). The
  page still builds with a mis-measured gutter, and every phone slice is cut a
  few pixels off its panel edge, which nobody notices until they look on a
  phone; checking the numbers against the image's own size catches it.

The category and competition vocabularies live at the top of the script; a new
category is added there **in the same change** that introduces it.

## Layer 1a — unit tests (`test/derivations.test.js`, in `npm test`)

The derived facets and the homepage slideshow selection live in
`lib/derivations.js` (extracted verbatim from `.eleventy.js` on 2026-08-27,
mirroring `star-rangers`' `lib/classify-content.js` move) so they can be
tested without booting Eleventy — `.eleventy.js` remains the only production
consumer. `node --test test/*.test.js` runs first in `npm test`: built-in
`node:test`, no new dependencies. The suite pins `countryOf` (comma parsing,
`AT_SEA_LOCATIONS`), `wildOrCultivated` (the
IPF-Nature tag decides Nature and Macro, animals and everything else out of
scope),
`naturalOrBuilt` (explicit `setting:` precedence, category defaults, the
deliberate null), `slugify` (the Scandinavian letter map and NFD accent
stripping), `groupPhotosBy` (including the list-valued case `subjects:`
relies on — one photo filed under every entry), and `selectHomepagePhotos` (featured ordering,
one slide per album, at most 7 featured and 10 in all, pure recency when nothing is flagged) —
CLAUDE.md's worked examples as executable fixtures.

`test/panels.test.js` (11 October 2026) pins `lib/panels.js`, the geometry
that stacks a panel picture on a phone: the JPEG size reader (null rather than
a guess on bytes it cannot read), the `panels:` spec, and the slice offsets for
the two real pictures that use it, so a change to the arithmetic shows as a
failure here rather than as panels cut slightly off their edges.

`test/indexnow.test.js` (17 October 2026) pins `scripts/indexnow.js`, the
deploy's IndexNow step: the sitemap reader, the URL-to-file mapping (which
refuses other hosts), the `<main>`-only page hash (so a footer version stamp
does not mark every page changed), which URLs a deploy submits (all on the
first deploy; new, changed and gone after that), the manifest, and the key
file's shape. The script never fails a deploy, so these tests are the only
place a wrong submission list shows up.

## Layer 1b — commented photos (`lib/commented-photos.js`, in `npm test`)

A photo whose page has drawn a reader's comment is never unlisted and does not
count toward the soft ceiling (Dermot, 10 November 2026). The record is
`lib/commented-photos.json`, append-only, filled by `scripts/commented-photos.js`
(not part of `npm test`: it needs the network). Without `--write` it only
prints what it would add and any discussion title that maps to no photo. It
reads the public REST API and sees who wrote comments and replies; REST does
not list who reacted, so a reaction-only reader can be missed. `validate-photos.js` then:

- **fails** a malformed registry: bad shape, a path not `src/photos/<slug>.md`,
  a path that does not exist, a duplicate, a `since` that is not a real
  YYYY-MM-DD date, a `ref` that is not a github.com URL;
- **fails** a registered page carrying `unlisted: true`;
- **warns** at 220 or more listed pages without `award:` and not registered,
  the soft ceiling's count. A warning, because pairing an addition with an
  unlisting is a judgement.

`test/commented-photos.test.js` pins the registry checks, the title-to-file
mapping (including a title that is not a photo page), what counts as reader
activity (the owner and `[bot]` logins never do), and the two pure helpers the
validator uses.

## Layer 2 — build and CI

- `eleventy --dryrun` (the rest of `npm test`): template errors.
- The `photo-og-image-check` transform in `.eleventy.js` (6 October 2026):
  every built photo page must carry an `og:image` pointing at
  `/images/photos/`, or the build fails. Transforms run in the dry run too, so
  `npm test`, CI and the cPanel build all enforce it.
- The internal-link walk, `npm run check-links` (11 November 2026): every
  address a built page points at on this site must be a file the build wrote.
  It reads `_site/` after `npm run build`, since the dry run writes nothing to
  walk, and follows `href`, `src`, the slideshow's `data-src`, `srcset`, `poster`,
  the `og:image`, `og:url` and `twitter:image` metas and the sitemap's page
  and image entries; a `#fragment`
  must be an id on the page it lands on. Links to other sites are not
  followed, so it needs no network. Pages are never removed or renamed, and
  notes link one photograph to another, so a slip in either would otherwise
  build green and show up as a 404 for a visitor. CI runs it in the build and
  test job, after a real build; the cPanel deploy does not. The logic is in
  `lib/links.js`, pinned by `test/links.test.js`.
- The listing walk, in the same `npm run check-links` run (16 November
  2026): what `unlisted: true` promises, read off the built site. A page is
  taken as unlisted when it carries the `noindex` robots meta. It fails when
  the sitemap names such a page, and when any page other than a photo's own
  page links to one (a gallery, an archive, a subject page, the slideshow).
  A photo's own page is left alone, because a note on another photograph may
  link to an unlisted one, as *The Path* does to *The Far Shore*; so a link
  from a photo page's other markup is not seen. Before this, the promise
  rested on every collection being built from `listedPhotos`, which a unit
  test pins as a function and nothing checked on the pages a visitor gets.
  It runs only once the link walk is clean. `checkListing` in
  `lib/links.js`, same tests.
- CI (`.github/workflows/ci.yml`): `npm test`, ShellCheck
  (`--severity=warning`) over the five deploy scripts, and the
  **shared-scripts job** — `deploy-lib.sh`, `mail-lib.sh`, `ensure-node.sh`,
  `cpanel-autopull.sh` and (since 1 November 2026) `indexnow.js` are
  byte-identical twins of `star-rangers`' copies,
  and the job diffs them against that repo's `main`: pre-existing drift fails,
  a PR that is itself changing a shared script warns only (the identical edit
  lands in the sibling as its own PR, and one of the two has to merge first).
  Its first run caught real drift: this repo carried a pre-15-August
  `cpanel-autopull.sh` for nine days.
- `pr-preview.yml`: a GitHub Pages preview per PR — the human check for what
  no validator can see. Wait for all three CI checks before merging.

## What CI cannot verify: deployment

Deployment is a cPanel cron pulling `main` overnight, not CI. A green merge
means **merged and due to deploy overnight** — say **live** only once
`curl -s https://dermotcochran.com/version.txt` shows a commit at or past the
merge, and quote what you saw. `version: dev` means the build did not come
through the cPanel path at all. (Full detail in `CLAUDE.md` and README.)

## Deliberately not automated

- **Looking at the actual image.** Recognisable people, background buildings a
  competition tag forgot, a subject that fails to read at page size — the
  standing rules all end in "check the frame, not the title", and no script
  does that.
- **Category and setting judgements** — the checks enforce the vocabulary, not
  the choice.

## Known gaps (candidates for next)

- The five photos currently warned on for missing `setting:`
  (`at-the-field-edge`, `bench-under-the-turning-tree`,
  `blossom-tree-at-farmleigh`, `sheep-and-alpaca`, `the-easel-on-the-lawn`)
  stay warned until the judgements are made.
