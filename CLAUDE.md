# dermot-cochran-photography

Dermot Cochran's photography portfolio. Eleventy static site published to
dermotcochran.com. PRs get a GitHub Pages preview
(`.github/workflows/pr-preview.yml`).

**Deployment is automatic, but it is not CI, and it is not immediate.** A cron
job on the cPanel account runs `scripts/cpanel-autopull.sh`, which
fast-forwards the server's checkout and — only when that moves it past the
commit this clone last *successfully* deployed — hands off to
`scripts/cpanel-deploy.sh` (Node, `npm ci`, Eleventy build, rsync to
`public_html/`, verification, and a deploy-log email either way). Nothing in
GitHub Actions publishes: CI only builds, lints and previews.

**Mind the interval.** README.md documents the crontab line as
`*/10 * * * *`, but that is the worked example, not the install. **Dermot's
actual cron runs once a day, overnight**, so a merge typically publishes the
following morning rather than within minutes. The schedule lives in cPanel →
Cron Jobs on the account, not in this repo, so the repo cannot tell you what it
is — don't infer the interval from the README.

*This section described a wholly manual cPanel process until 12 August 2026.
The cron landed on 10 August (PRs #74–#76) and this file was not updated with
it, while README.md was.*

**A failed autopull now emails you** (13 August 2026). It used to write to
stderr, which cron delivers to the cPanel account's own system mailbox rather
than to `ADMIN_EMAIL` — so a run that failed and a run with nothing to do both
arrived as silence. A run that fires and *fails* (exit 1, or exit 3 when the
pull can't fast-forward) now mails `ADMIN_EMAIL` directly. Silence therefore
means "nothing needed doing", and only that. Two limits worth keeping in mind:
a held lock (exit 2) stays deliberately quiet because a long deploy holding it
is normal, and **a cron that stops firing entirely still reports nothing** —
nothing runs to complain. `--status` now prints when it last ran, which is the
question that answers.

**Confirm rather than assume, in both directions.** A green cron run only
proves the script ran. `curl -s https://dermotcochran.com/version.txt` returns
the `git describe` of the build actually being served — that is the check that
a merge really landed, and `version: dev` means the build did not come through
the cPanel deploy path at all. So: say a photograph is **merged and due to
deploy overnight**; say it is **live** only once `/version.txt` shows a commit
at or past it, and quote what you saw.

A GitHub Actions FTP deploy was considered and deliberately rejected in July
2026: it needs `FTP_*` credentials stored against a public repo, and an FTP
password for the cPanel account is a key to the whole hosting account. cPanel
pulling from a public repo needs no credentials at all, which is why this is
the safer arrangement. Don't propose the Actions route again.

**Creative direction lives in [`STYLE.md`](./STYLE.md)**, not here — the
enigmatic/withholding treatment, what to crop away, the darkroom pass, and the
frame-withholds/note-supplies pairing. This file holds mechanical conventions,
which are checkable; that one holds taste, which is not.

**Camera settings that worked in the field live in
[`FIELD-NOTES.md`](./FIELD-NOTES.md)** — per situation (the first is woodland
floor macro on a support), with the reasoning, so a day out starts from the
last day's settings rather than from scratch. Add to an existing entry when a
day confirms or corrects it, rather than starting a new note.

## Adding a photo

1. Create `src/photos/<slug>.md`:

   ```yaml
   ---
   layout: photo.njk
   title: "Leopard in Morning Light"
   category: "Wildlife"          # see category rules below
   location: "Maasai Mara, Kenya"
   year: 2025                    # from EXIF DateTimeOriginal, not file mtime
   album: "Maasai Mara, October 2025"
   image: "leopard-in-morning-light.jpg"
   alt: "A leopard resting in dew-covered grass, lit by low sunrise light"
   order: 34                     # next integer after the current highest
   ---
   ```

2. Place the image at `src/images/photos/<slug>.jpg`.
3. Run `npm run thumbs` and commit the new file in `src/images/thumbs/`.

That's all — category/location/year/album archive pages are generated
automatically from front matter. No template changes needed, even for a
brand-new category, location, or album.

**`source:` (optional) names the frame on `F:` the page's image was made
from**, as `<card folder>/<file>`, e.g. `"105FARML/DSC_6831.NEF"` (added
7 October 2026, Dermot's observation that a renamed JPEG hides its NEF unless
a lookup exists). The folder is part of the key, not decoration: the two
D3100s count independently, so one frame number recurs across cards (three
files on `F:` are numbered 6831). Name the NEF where the image was developed
from raw and the JPG where the camera's rendering was used, so the line also
records which source the published file came from. It is not rendered and
the validator does not require it; pages published before this date carry it
only as they are backfilled from the thumbnail index.

**`taken:` (optional) is the camera's time for the source frame**, quoted, as
`"2025-10-20T06:42:13"` (added 13 December 2026). It orders an album: an album
is one outing, so its page runs in shooting order, the day as it happened.
Read it from the frame named in `source:` (EXIF DateTimeOriginal, camera
time, not corrected). Unless every listed photo in an album has one, that
album falls back to `order`, so one missing time cannot shuffle it. **Every
other archive page** (subject, category, location, country, year and the two
derived facets) leads with the strongest recorded frames: awarded first, then
`selected: true`, then the rest, newest on the site first within each. Both
rules are Dermot's (13 December 2026) and live in `groupPhotosBy` in
`lib/derivations.js`; before them the order was Eleventy's input order,
which falls back to file dates and differed between machines. Add `taken:`
with `source:` on every new page.

**A composite takes its first frame's camera time** as `taken:`, so its
album can run in shooting order (Dermot, 15 December 2026: "All as
recommended", on a ballot that recommended this option). Panels follow the
same rule: they are not composites (see *Composites say what they are*), but
*Keeping Pace* and *Evening Class* already carried their first frame's time
before the ruling. *First* is read as the earliest by the camera's clock.
`source:` lists the frames, the first one first, and the time is that file's
own EXIF. Where no record and no match to the picture
identifies the first frame, leave `taken:` off; never estimate it. A single
exposure is not a composite, however it was treated (*Sørenga Inverted*,
*Gold Water*, *The Column*): it needs its own frame's time, like any other
photograph.

**`tile_position:` (optional) moves a grid tile's crop** (13 December 2026,
Dermot's ruling 2 on #383). Every grid tile is a fixed 3:2 crop of the
image, centred; no masonry. A frame that loses its point in the middle of
that crop carries a CSS position, quoted, e.g. `tile_position: "50% 60%"`
(the second figure moves the window down a tall frame). It changes the tile
only, never the photo page. *The Column* and *Table for One* carry it. A
panel picture (`panels:`) is shown whole in its tile instead, letterboxed,
because any 3:2 crop of a strip cuts off its outer panels. The validator
accepts only one or two CSS positions.

**`featured:` (optional) reserves a homepage slide.** The slideshow is
normally the newest photo from each of the 10 most recently added-to albums —
a recency sampler, not a best-of. A featured photo takes a slot ahead of that
and leads the rotation, and within its album it represents the album instead
of the newest photo. `featured: <n>` fixes the slide's position (`1` opens the
rotation); `featured: true` slides follow the numbered ones, newest first. One
slide per album still holds (two featured photos in one album: the first in
that sequence wins). The slideshow holds 10 slides and **featured photos take
at most 7 of them; at least 3 always go to recent photos** (Dermot, 6
December 2026), so featuring more than 7 drops the ones at the back of the
sequence. The two numbers are `FEATURED_CAP` and `SLIDESHOW_CAP` in
`lib/derivations.js`. Unflagged behaviour is unchanged — with
no `featured:` anywhere, the slideshow is pure recency.

**Which photos are featured is a rule since 6 December 2026** (Dermot's
words: *"The featured would be the best subset of the selected and awarded
photos, reviewed each time a new photo is added to selected or awarded. The
selected would be updated each time a new photo is added to the site."*).
So the featured slides are the best of the photos carrying `selected: true`
or `award:`, and nothing else; the slots they leave go to recency. The rule
chains two reviews:

- **Every new photograph** is put against the champion of each subject page
  it joins (the `selected:` paragraph below). That was already the rule; this
  makes it a step of every publish, not something done when remembered.
- **Every new `selected: true` or `award:`** is put against the featured set:
  does it belong among the best, and if so which slide does it take or
  displace. "Best" means the same as it does for Selected — distinctive over
  conventional. The size of the set is not fixed; it is however many earn it,
  up to 7.
- **Awarded images take priority** (Dermot, the same day). Every awarded
  photo is featured, with no comparison, and leads the rotation: its numbered
  position comes before every selected slide. Where an awarded photo shares an
  album with a selected one, the award wins the album's one slide. The
  comparison above only decides the selected photos that follow the awards.
  **Above seven awarded photos** (counted by album, since one slide per
  album) the featured slots cannot hold them all: then feature the best
  seven, **or the most recent seven if in doubt** (Dermot, the same day:
  *"best 7 or use most recent if in doubt"*). The best seven is the default
  and is a comparison like the Selected one, distinctive over conventional;
  where the comparison does not clearly separate the candidates for the last
  places, recency decides them. Either way the
  featured set is then all awards and no selected photo shows, while the
  three recent slots still do.
- **How the numbers were settled, all the same day.** He first said the
  best or most recent *ten* awards. Growing the slideshow to 12 or 14 was
  then raised and declined: a longer rotation would not bring back the
  selected and recent photos that ten awards displace, and at 6 seconds a
  slide ten is already a minute. He then settled it as **up to 7 best
  awarded or featured, and 3 slots for recent photos**, which keeps the
  slideshow at 10 and guarantees new work a place.

The validator fails a `featured:` on a page with neither `selected: true` nor
`award:` (it tests the fields, not membership of `/selected/`, because the
winners leave that page at the fourth award), and warns when two featured
photos share an album, since the second never shows. It also fails an
awarded photo that is not featured (unless another awarded photo already
holds its album; above seven awarded albums it fails only fewer than seven
featured) and an awarded slide whose position is not a number below
every non-awarded slide's. Applying the rule the day it was made took the
flag off *Nine Mustangs over Bray* and *Grey Seals Hauled Out*, two of
Dermot's August picks that are on neither list. The award priority then put
*Cheetah on the Mound*, the one awarded photo, at slide 1, and took the flag
off *Three Suns over the Mara*: they share the Maasai Mara album, so only one
of them could show. *Three Suns* stays on Selected.

**`award:` (optional) records a competition result** on the photo page, as the first row of the metadata list — one string, the placing then the competition, e.g. `"First place, Digital Novice Mono — Dublin Camera Club Summer Competition 2026"` (added 8 September 2026 for *Cheetah on the Mound*, the first). Name the section exactly as the club does: DCC runs Digital and Print sections separately, so *Digital Novice Mono* is a different section from the Prints one, and *Novice Mono* on its own names neither (Dermot's correction, 9 September 2026). It is a fact, not a taste call, so add it the day the result is announced; the SUBMISSION LOG in `F:\Competition Masters\README.txt` gets the same result line. **A page that carries `award:` shows the exact version that won** (Dermot's rule, 11 September 2026): the same crop, tone and mono/colour as the file entered, downsized to site size. Add the award line and check the site image against the entered file in the same change; if they differ, swap the image to the entered version, or leave the award line off the page and log it in the masters README only. *Cheetah on the Mound* is the worked example: the monochrome that placed replaced the colour frame, and the note says the colour frame stays in the folder. **Two versions that win different competitions each get their own page** (Dermot's rule, same day): if a colour cut and a mono cut, or two crops, are entered separately and each places, that is a clear exception to the no-duplicates rule, because each page has to show the exact version that won. Each page carries its own `award:` and its own image; the notes cross-reference the other. Placing is not the only route to a second page: a colour and a mono from one raw are not duplicates in any case (see *What is not a duplicate* under Source material), so an unplaced second version may still go up on its own merits. **A competition winner is always added to the site and is on the Selected page** (Dermot's rule, same day, "for completeness, despite my disdain for external validation"): a placing is a fact about the work, so the winning version goes up even if it would not otherwise have been chosen for the site, with its award line, which puts it on `/selected/` by that fact. This never puts anything below his standards on the site, because nothing below them is ever entered: **a competition entry must meet Dermot's own taste standards and every other rule here, the people rule and the sensitive-topic rules included** (his words, 11 September 2026: submitting otherwise "would be a serious error"). Venue-fitting shapes the cut; it never lowers the bar on what is cut. So a winner going up for completeness is a photo that would have cleared the site's bars anyway. **At four or more awarded photos, the winners leave `/selected/` for a section of their own** (Dermot's direction, 11 September 2026). Until then the Selected page carries them, as above; the trigger is the count of pages carrying `award:` (one today, *Cheetah on the Mound*), and four is the same threshold a subject needs before it earns a page. When the fourth lands, the same change builds the awards section, stops `selected/index.md` admitting a photo by `award:` alone, and updates this file and the `selected:` paragraph below; an awarded photo that Dermot has also flagged `selected: true` stays on Selected by that flag. **The Selected page keeps its name** (Dermot's ruling, same day, "leave it as selected"): after the split it holds only his own picks, which is exactly what the word describes, so only the intro sentence admitting competition placings comes out; no rename, and the `/selected/` URL stays. The validator warns at the threshold so the count is not missed.

**`panels:` (optional) stacks a panel picture on a phone** (added 11 October
2026, Dermot's choice after the sizes were worked out). A strip of panels
shown at a phone's width shrinks each panel to a sliver: *Keeping Pace* went
to about 117×80 px a panel. With `panels:` set, a screen 600 px wide or less
shows the same JPEG cut into one slice per panel, stacked top to bottom;
wider screens, a tablet or a phone turned sideways, keep the strip. No second
image file is made. The value is the panel count, or the count with the
gutter between panels and the frame round them in source pixels:

```yaml
panels:
  count: 3
  gutter: 10   # px between panels, default 0
  border: 10   # px of frame all round, default 0
```

Measure the gutter and frame from the image; the validator fails a set of
numbers that does not divide it into equal whole-pixel panels, since a
mis-measured gutter cuts every slice slightly off its edge and still builds.
It is a choice per picture, not a default: *Keeping Pace* and *Three Ways to
Dry* carry it, while *Three Strides* stays a strip, because its panels are
already upright (stacked they run to about two and a half screens) and the
stride-by-stride sequence reads best across the strip. Geometry and reasoning: `lib/panels.js`.

**`unlisted:` (optional) keeps a photo's page but takes it out of every
list** (added 11 September 2026, the day pages stopped being removed or
renamed). `unlisted: true` is the only value. The page still builds at its
URL for anyone who has the link, with a `noindex` meta; it is in no gallery,
archive, subjects page, slideshow, Selected page or sitemap, and it does not
count toward the subjects floor. The validator fails any other value, and
fails the flag beside `featured:`, `selected:` or `award:`, each of which
would be a promise the page could not keep (an awarded photo is always on
the site by Dermot's rule). Use it where a removal would once have been
used; the image file stays referenced, so the no-orphan check is unaffected.

**`moment:` (optional) links the pages from one moment** (added 18 December
2026, Dermot's request: an "also from this moment" link). A single frame and
the stack or panel made from its burst may both have pages when they are
different pictures (see *A burst of related near-duplicates is material*);
without a link, a visitor on one never learns the other exists. Pages that
belong together carry the same `moment:` key, a lowercase slug, by
convention the combination's own page slug (`moment: "three-ways-to-dry"`
on *Three Ways to Dry* and *Drying Wings*). Each page then shows an *Also
from this moment* row at the end of its details, linking the others by
title. Unlisted pages are never linked, since a link from a listed page
would make them discoverable again; an unlisted page may keep its key, so
the link returns if it is relisted. The validator fails a key that is not a
slug, and a key that only one listed page carries (it would link to
nothing). **Which pages qualify:** a page whose source frame is one of the
combination's own frames. Frames a few seconds either side are the same
scene but not the same moment, and stay unlinked unless Dermot says
otherwise. First tagged: *Buck and Doe at the Rut* with *Doe at the Rut*
and *Reading the Air*; *Three Ways to Dry* with *Drying Wings*; *One
Giraffe Three Times* with *Looking Up*; *One Mustang Eight Times* with
*Nine Mustangs over Bray* (two stacks of one pass, sharing five frames).
Logic: `momentSiblings` in `lib/derivations.js`.

**`selected:` (optional) puts a photo in the `/selected/` gallery** — the
curated tier above the main gallery, added 29 August 2026. `selected: true` is
the only value; there is no ordering, and the page renders in the same order
as the main gallery. **Which photos carry it was Dermot's call alone until 22
September 2026**, when he replaced free choice with a rule: **one champion per
subject page, on every page carrying six or more photographs.** He asked the
question that prompted it — what the criterion for being on the page actually
was — and the honest answer was that there had never been one for staying on:
the page was a snapshot of twenty-one comparison rounds run on 29 August plus
four later additions, and twenty-nine photographs had been published since
without any of them being put against the champion of their kind.

- **The rule.** Each subject page with six or more photographs has one
  champion, and that champion carries `selected: true`. **This does not mean a
  subject page displays one flagged photograph** — photographs carry several
  subjects, so a page shows its own champion plus any champion of another page
  that happens to carry the same subject, and Trees shows three. The rule
  selects; it does not mark up the browsing pages. A photograph may
  champion several pages — *The Column* takes Drought and Reflections,
  *Lioness with Cubs* takes Lions and Young Animals — and nesting makes no
  difference, so Gulls and Seabirds each choose from everything on their own
  page and may land on different frames.
- **Setting the flag is now mine, with ties escalated.** His instruction:
  *select the best champion of each subject or kind; ask me if there is a close
  tie or unsure.* So propose and apply, but put a genuinely close call to him
  rather than guessing — and always say when a change would take the flag off
  something he picked himself.
- **Why six.** One champion on all 41 pages would have taken the page from 28
  photographs to about 39, a fifth of the site, because there are more subjects
  than he had ever picked. The threshold drops eleven thin pages — Aircraft,
  Bees, Blossom, Boats and Ships, Buffalo, Martello Towers, Mixed Herds,
  Rhinos, Sea, Storms, Winter — leaves thirty qualifying, and lands the page at
  29, within one of the size it already was. A kind with three frames does not
  need a champion.
  *Cape Buffalo* is the one photograph that lost its flag to the threshold
  rather than to a comparison; he said that if a buffalo ever represents the
  kind it should be *Cape Buffalo, in Mono*.
- **What "best" means here is his revealed preference, not a stated rule**, and
  it is worth naming because it decides most pages: across twenty-one rounds he
  chose the distinctive over the technically strong conventional one every
  single time, the behaviour or story frame over the clean portrait, and the
  quiet-but-odd over the postcard. Applied here that is why Trees went to *The
  Drowned Forest*, Skylines to *Zebra Below the City* (since 15 December 2026 *City Limits*) over the tower, Woodland
  to the *Two and a Half Seconds* blur, and Waterbirds to the *Three Strides*
  triptych ahead of three frames he had picked himself.
- **The at-large tier stays his alone** (his ruling the same day). Twenty
  listed photographs carry no subject at all and so can never be champions;
  one of them, *Rock Hyrax on the Coffee Machine*, was already on the page and
  keeps its flag. Adding or removing a flag outside the 29 qualifying pages is
  still his say-so and nobody else's.
- **A new publish now has a defined consequence**: it joins its subject pages
  and can take a championship from the frame holding it. That is the gap this
  rule closes.
- **The validator enforces it** (added the same day): a subject page of six or
  more photographs with nothing on `/selected/` fails the build. This is a
  gate rather than a warning, unlike the subject floor and ceiling, because a
  page losing its champion is *silent* — an unlisting, a retag or a pass over
  the flags can take the last one away and nothing else would say so. The fix
  is a taste call, so the message names the page and asks for a comparison
  rather than guessing. Note that a page can also hold several flagged
  photographs and still be fine, since the others are champions of other pages
  passing through, so the check is "at least one", not "exactly one".
- **What distinguishes an at-large pick from a champion is, today, that it
  carries no subject at all**, which is why no extra field was added when the
  question came up. That holds only while at-large means exactly that. The day
  something that *does* carry subjects is flagged without being a champion,
  `selected: true` stops being self-describing and needs a real marker — a
  separate field, or a value such as `selected: at-large`. Add it then, not
  before.

**A photo carrying `award:` is on the page too**
(Dermot's direction, 9 September 2026) — a competition placing is a fact, and
`selected/index.md` admits a photo by either field, so an awarded photo needs
no `selected: true` to appear and adding the award is enough — until the fourth awarded photo, when the winners move to their own section (see the `award:` paragraph above). Context: the site's publication bar is
deliberately permissive (anything as interesting as the site's floor goes up
unless too similar), so this page is where the ceiling stays visible. It is
also the pool for `featured:`: since 6 December 2026 the homepage's featured
slides are chosen only from the selected and awarded photos (see the
`featured:` paragraph above).

**Country is derived, not written.** There is no `country:` field. `.eleventy.js`
takes the last comma-separated segment of `location`, so "Enkewa, Maasai Mara,
Kenya" and "Maasai Mara, Kenya" both roll up under Kenya, and `/country/` pages
stay correct with nothing extra to maintain. A location with no comma is treated
as a country in its own right. Open water is the one case that can't be parsed —
add it to `AT_SEA_LOCATIONS` in `.eleventy.js` and it groups under "At sea"
(currently just "Baltic Sea").

**Location depth varies; spelling does not** (settled 1 September 2026, after
*Godwits Roosting* briefly sat at "Wexford Wildfowl Reserve, Wexford, Ireland"
while the Saltee photos sat at "Wexford, Ireland", giving one county two
`/location/` pages). `location` is *where in the world* — the region a viewer
would browse by — written as deep as the place needs and ending in the country:
"Wexford, Ireland" and "Maasai Mara, Kenya" are complete, and "Bohernabreena,
Dublin, Ireland" or "Greenwich, London, England" add a segment because the
middle one carries real information. Don't invent a level to make every
location three segments; the country derivation exists precisely so depth can
vary. The rule that does bind is that both `location` and `album` are grouping
keys, so **the same place is always the same string** — "Co. Wexford, Ireland"
beside "Wexford, Ireland" is two pages for one place. `album` is the other axis,
*which outing*: "Great Saltee, August 2026", the site or city plus the month —
no region, country or date grammar, since `location` already carries the
geography on every photo and the album name is a label and a URL. A specific
site therefore lives in the album, not the location, unless the site is itself
the region a viewer would look for.

**Subjects are the one overlapping axis** (built 3 September 2026, after the
question whether the site needed a topic index for collections such as big
cats, mushrooms or skies). Every other grouping field is single-valued —
category is genre, location and album are exclusive by meaning — and none of
them says what is *in* the frame, which is how a viewer thinks about wildlife:
Wildlife was 65 photos with nothing between it and a 29-photo album. So:

- `subjects: [Birds of Prey, Silhouettes]` is an **optional list**, and
  a photo carries as many as apply. A subject with one or two frames (the
  giraffe, the hyraxes) carries none, and an absent key means exactly that.
- **A subject is what the picture is about, not what happens to be in it**
  (Dermot, 1 October 2026, verbatim: *"relevance to the subject is also a
  criterion not just the quality of the image"*). A frame joins a subject
  group only when that subject is its point: a storm sky behind a lodge and a
  baboon troop is a backdrop, so *Tenants* carries no `Storms`, while the two
  acacia frames, which are pictures of the weather, do. A strong image does
  not earn a place in a group it is only incidentally part of, and a frame
  whose real subject has no group yet carries none.
- **The vocabulary is fixed**, in `scripts/validate-photos.js` beside the
  categories, and a word outside it fails `npm test`. Free-text subjects were
  rejected because they drift: "Big Cats", "big cats" and "Cats" is three
  pages for one subject, the same failure the location spelling rule exists
  for. The name is *Wild Cats*, not *Big Cats*, because the serval is in it. The
  field is called `subjects` rather than `keywords` because that is what it
  holds; "keywords" would suggest free text, which it is not.
- **A subject earns its page at four photos.** The validator counts and
  *warns* below its floor (`SUBJECT_FLOOR`, two since 21 September 2026: see
  below) rather than failing, because a subject slipping
  under it is a decision — retire the word, or tag the photos that should
  carry it — and a gate would just teach the eye to skip the warning. A new
  subject joins the vocabulary in the same change that first tags a photo with
  it, and earns its place at two (Dermot, 21 September 2026: *two or three can
  be a group*, which covers creating a subject and not only comparing against
  one). That ruling superseded the four-photo floor in the validator as well
  (commit 3b9fb606): `SUBJECT_FLOOR` is two, so the warning fires only on a
  subject under two, and four is the bottom of the preferred band, not a
  warning. The preferred band is four to fifteen; `SUBJECT_CEILING` warns over
  twenty, where a subject has stopped being a kind to browse.
- **Nesting is declared once and rolled up, never double-tagged** (21 September
  2026). `SUBJECT_PARENTS` in `lib/derivations.js` holds the hierarchy — Gulls
  sits inside Seabirds, Lions inside Wild Cats — and `subjectsWithParents`
  files a photograph under the wider kind as well, so the Seabirds page shows ten
  while only two photographs carry the word. **Tag the narrowest kind that fits;
  the wider one is implied, and tagging both fails the check.** Before this the
  hierarchy was encoded by tagging both. The two counts differ
  on purpose: the floor and ceiling read the page count, which is what a visitor
  browses, and the message names the tagged count beside it. **`Birds` is the exception** (Dermot, 21 September
  2026): as an umbrella over Waterbirds, Seabirds and Birds of Prey it reached 51
  photographs, a quarter of the site, so it was split. A photograph that carries a
  bird *kind* no longer carries `Birds` as well, and `Birds` is now the residual
  term for the birds no kind covers — doves, a starling, a roller, an ostrich. Note
  that `Birds in Flight` is a treatment tag rather than a kind, so a photograph
  carrying only that keeps `Birds`. Because a residual page hides where the
  rest went, the Birds page carries a *More birds* line linking Birds of Prey,
  Seabirds, Waterbirds and Birds in Flight (22 September 2026) — declared in
  `SUBJECT_SEE_ALSO` beside `SUBJECT_PARENTS`, and deliberately not nesting, so
  it links the kinds without rolling them back up. Flowers got the same line
  the same day, linking Garden Flowers and Blossom. **Waterbirds got the same
  treatment on 7 October 2026** (Dermot: *"that split makes sense"*) when it
  reached 22: *Waders* (the two godwit pages and the stilt) and *Cormorants*
  (Drying Wings, Three Ways to Dry, The Pinnacle) are sibling kinds, not
  nested, so Waterbirds falls to 18 and carries a *More waterbirds* line to
  both; Seabirds links Cormorants too, since the pinnacle birds are on the
  sea. Three pages each, which is a group by his 21 September ruling. *Pigeons and Doves* followed on 1 December 2026 (Dermot: *"Yes, open it"*): a kind, not a treatment, one family under one name (*Doves* alone would misname a feral pigeon), so it replaces `Birds` on the Nairobi doves, the Ireland's Eye tower pigeons and the two Malmö café frames, nests under nothing and sits on the *More birds* line. Roses was dropped because
  the St Anne's Park album *is* the roses page. Treatment tags
  (Silhouettes, Reflections, Birds in Flight, Feeding) describe the photograph
  rather than the subject and are the most subjective to tag — one look at the
  frame each, the same discipline as the competition tags. Seasons (Spring,
  Autumn, Winter) only mean anything for Ireland and Scandinavia; every Kenya
  frame is October.
- **`Blossom` was split out of `Flowers` on 21 September 2026, and it sits inside
  `Trees`, not inside `Flowers`.** Dermot asked whether Flowers should divide into
  wild and cultivated. It should not: the site already carries that axis at
  `/wild-or-cultivated/`, derived from category and the IPF-Nature tag, so the
  split would have said the same thing twice — and it would not have worked
  anyway, since the cultivated side held eighteen of the twenty-one and stayed
  over the ceiling. The division that does describe the photographs is a flowering
  tree seen whole against a single flower head seen close: *Blossom Tree at
  Farmleigh*, *Chestnut Blossom Branch*, *Horse Chestnut in Bloom* and *The
  Rhododendron Arch*, all four of which already carried `Trees` and `Spring`. That
  takes Flowers to 17 and leaves Trees at 19, because the rollup gives Trees back
  what it lost. **Note the mechanism**: a child does not shorten its parent's
  page, so nesting Blossom under Flowers would have fixed nothing — it had to
  become a sibling under a different parent. `Roses` remains off the table for the
  reason above.
- **`Acacias` is a sibling of `Trees`, not a child, and a photograph carries one
  or the other** (Dermot, 27 December 2026: *"Make the split"*). Trees had
  reached 21 with five acacia frames carrying both words. They keep `Acacias`,
  and the Trees page links it through `SUBJECT_SEE_ALSO`. *Teide over the Pines*
  left Trees too: it is a picture of the mountain. That takes Trees to 15. A
  `Lone Trees` subject was considered and dropped, because it would overlap
  Acacias.
- **`Garden Flowers` was added on 21 September 2026, and it sits inside
  `Flowers`.** Dermot's ruling, after I had argued against it: the site already
  draws the wild/cultivated line at `/wild-or-cultivated/`, so a subject on the
  same axis states it twice. His answer is that a facet and a subject are not the
  same thing — the facet is a way to filter the whole site, the subject is a page
  you browse — and of the two names he chose **Garden Flowers** over *Cultivated
  Flowers*, because it names where the photograph was taken rather than what a
  gardener did before he got there. **Which flowers are garden ones is not judged
  page by page**: it is read from `wildOrCultivated` in `lib/derivations.js`, so
  the subject and the facet cannot drift apart. Twelve listed photographs carry
  it; three stay on `Flowers` directly — *Spear Thistle*, *Hoverfly on Thistle
  Flower* (unlisted 15 December 2026) and *Wild Angelica* — which makes `Flowers` the residual term for wild
  ones, the same shape `Birds` took after its split. **There is deliberately no
  `Wild Flowers` subject yet.** Three would clear the floor, but symmetry is not
  a reason to make a page, and the Birds precedent leaves the residual on the
  parent. Add it when a fourth wild flower arrives and it is worth browsing. Note
  that `Blossom` is *not* under `Flowers` and so is not affected: a flowering
  tree sits under `Trees`.
- **`Big Five` was retired on 21 September 2026, and the reason is a values one.**
  Every other subject here is a thing in the frame or a quality of the
  photograph; Big Five is a hunting-era checklist kept alive by safari
  marketing, and it describes nothing you can see — a lion portrait and a
  buffalo in mono share a page only because a brochure says so. The structural
  tell was that splitting it would have left it holding one leopard. Its 23
  photographs went to kinds that describe them: Elephants (10, unchanged),
  Lions (8, new, sitting inside Wild Cats), Rhinos (2, new), Buffalo (2, new),
  and the single leopard to Wild Cats, which it already carried. Nothing was
  orphaned and nothing outside the generated index linked to the facet.
- **`Monochrome` was added on 22 September 2026, and it is a treatment tag
  that needs no judgement.** Dermot's framing: mono can be treated as a kind of
  subject or as a kind of treatment. In this vocabulary those are the same
  mechanism — Silhouettes, Reflections, Birds in Flight and Feeding are all
  subjects, and what makes them treatments is only that they describe the
  photograph rather than what is in it. Mono is the best-behaved member of that
  group, because it is a fact about the file: measuring mean saturation across
  every image on the site returned eight at exactly zero and nothing between
  them and the next frame at 0.069, so the set is found rather than decided.
  The eight are *Cheetah on the Mound*, *Cape Buffalo, in Mono*, *Tusker on the
  Plain, in Mono*, *Spotted Hyena at the Den, in Mono*, *Dalkey Island, in
  Mono*, *Vulture Landing, in Mono*, *Great Black-backed Gull with Chick, in
  Mono* and *Parasol* — note that the last two of those do not say so in the
  title, so **never build the set from titles**. The name is *Monochrome* and
  not *Mono*, though every title says Mono, because a browsing facet is read by
  people who have not seen the titles. It gives *Spotted Hyena at the Den, in
  Mono* its first subject of any kind. Its champion is *Cheetah on the Mound*,
  already on `/selected/` by its award, so the page adds a kind to browse and
  nobody to the selection — which is worth saying because the question that
  prompted it was whether a Monochrome page would get *Cape Buffalo, in Mono*
  onto Selected. It does not, and the honest reason is that the cheetah is the
  better monochrome.
- **`Bees` was retired on 23 November 2026** (Dermot: *"Bees would no
  longer be a subject until more are added"*). Three of its four pages had
  been unlisted, so it showed one photo. The four keep `Insects` and
  `Garden Flowers`; add the word back when enough listed bee frames exist
  to make a page.
- **A retired subject keeps its URL** (Dermot's ruling, 4 December 2026, the
  same rule as `unlisted:`). Retiring a subject adds it to `RETIRED_SUBJECTS` in
  `lib/derivations.js` in the same change, with its slug, its date and the
  subjects that now hold its photographs. Its `/subjects/<slug>/` URL then
  serves a noindexed pointer page (`src/subjects/retired.njk`): in no list and
  not in the sitemap, naming the date and linking the successors, instead of
  a 404. The validator fails a retired name still in the vocabulary, a dead
  successor, a slug collision or a bad date. The four so far are Big Five,
  Skies and Cloud, Coast and Sea, and Bees.
- **`Coast` means the coast is the picture, not the place it was taken**
  (Dermot's ruling, 22 September 2026, looking at the page: *not all those
  images show enough coast*). Land and sea have to be in the same frame and the
  meeting of the two has to be what the photograph is about. An animal on a
  rock with sea washed flat behind it is a photograph of the animal; it carries
  its kind and not `Coast`. Nine frames lost the word on that reading — the
  gull and gannet portraits from Dalkey Island, Great Saltee and Ireland's Eye,
  three of which showed no sea at all — taking the page from 19, one under the
  ceiling, to 10. *Grey Seals Hauled Out* kept it: weed-covered rock above the
  tide is the intertidal zone, and that meeting is the frame. Nothing was
  orphaned, because every frame that lost `Coast` is on `Gulls` or `Seabirds`
  already. **The test is the frame, never the location or the album** — half
  the site is shot within sight of Dublin Bay, so "taken at the coast" would
  make the word mean nothing.
- On the photo page the row is labelled **Subjects**. The wild-or-cultivated
  facet's row was labelled "Subject" until this change and is now **Wild or
  cultivated**: it is a scope laid over the subjects, not the subject itself
  (Flowers holds both a spear thistle and a dahlia), and the rows are grouped
  so the four that describe the picture — Category, Subjects, Wild or
  cultivated, Natural or built — come before the four that describe the outing.

**Wild vs cultivated is derived too.** No field for it either.
`/wild-or-cultivated/` reads `competitions:` — `IPF-Nature` bans cultivated
plants and ornamental gardens outright, so the tag *is* the wild marker.

**It is a strict binary — every photo in scope is Wild or Cultivated, never
both and never in between — and the scope is plants** (Dermot's ruling,
24 September 2026). `IPF-Nature` is a *compound* test (wild AND no human
element AND not cultivated AND not feral), and for a plant the only realistic
way to fail it is cultivation, so within that scope it is an exact marker.

- **Macro and Nature → `IPF-Nature` decides.** A Nature frame with an animal in
  it (*Hoverfly on Thistle Flower*) is labelled by the plant.
- **Wildlife and Urban Wildlife are out of scope.** They were filed Wild by
  category until 24 September 2026, which put the row on every animal page to
  repeat what the category already said. "Cultivated" is a plant word: the
  animal question is wild, captive or domestic, and the category rules already
  answer it (captive or hand of man → Documentary). A zoo animal has no honest
  bucket here either way, so animals have none.
- **Everything else is out of scope** and gets no Wild or cultivated row; the
  question is meaningless for architecture.

**The facet follows the main subject, not the setting** (Dermot's ruling,
8 October 2026, on *Brackets at the Root*: *"wild or cultivated applied to
the main subject"*). The tag rule above is right for every case but one: a
wild organism that cannot carry `IPF-Nature` for a reason that is not
cultivation, which in practice is a human element in frame, a gravel path
beside a wild fungus on a planted tree. There `wild_or_cultivated: Wild`
(or `Cultivated`) in front matter states the subject's own case and wins;
the validator accepts it only on a Nature or Macro page. Leave the field off
everywhere the tag already says the right thing.

**A Nature page with no plant or fungus in it takes
`wild_or_cultivated: "Not applicable"`** (26 December 2026, on *Christmas Eve
Moon*; Dermot: *"In what sense is a moon 'wild'?"*). It gets no row and is in
neither list. It is still a Nature photo and keeps its competition tags.

So getting a *competitions* tag wrong on a Nature or Macro photo misplaces a
plant, and shows up in two places — this page and the Garden Flowers subject,
which reads the same function.

## Category rules

Categories in use: Wildlife, Urban Wildlife, Landscape, Architecture, Nature,
Macro, Documentary, Creative.

- Pure wildlife (no human element) → **Wildlife**. **An official ear tag, band
  or collar on a free-living animal is not a human element** (Dermot, 31 October
  2026, on the Phoenix Park fallow deer: *"Official animal tags are allowed in
  some Nature competitions"*, then *"Wildlife"*). The FIAP and PSA nature
  definitions allow scientific tags, so a tagged wild animal stays Wildlife.
- **Free-living animals in a built or urban setting → Urban Wildlife.** Added
  July 2026 to close a gap: the old rules forced a false choice for these, since
  `Wildlife` ignored the buildings and `Documentary` ignored that they are
  wildlife pictures. The animal must be free — not captive, not a pet. Feral
  counts; a hyrax in a museum coffee machine chose that machine. This aligns
  with WNPA's own Urban Wildlife section, so these are worth checking for that
  entry rather than assuming DCC-only.
- Not pure wildlife → **Nature** or **Documentary**
- Any other "hand of man" in a wildlife/nature scene (vehicles, people,
  balloons) → **Documentary**
- **Macro is the exception, not the default** (Dermot's rule, 15 August 2026).
  Prefer **Nature** for plants and natural subjects; reach for **Macro** only
  when the frame is *very* close up and the subject genuinely enlarged.
  Magnification is the test, and it is worth **measuring rather than
  eyeballing** — reproduction ratio is `sensor width / (subject size in life ×
  frame width in px / subject width in px)`, with the D3100 at 23.1 mm and
  4608 px and the D7200 at 23.5 mm and 6000 px (added 18 October 2026, the
  D7200 in use since 10 October; the `source:` folder says which body took a
  frame). Measure against the body that took it: D3100 figures on a D7200
  frame overstate the magnification by about 1.3 times. The Bohernabreena close-ups of 15 August looked like macro work and
  measured 1:7 to 1:11, so all of them are Nature. True macro is 1:1 and even
  conventional close-up work starts near 1:4.
  This boundary went unwritten until now, which is why
  `amber-rose-in-dappled-light` (Macro) and `clematis-seedheads` (Nature) sit
  in different categories at the same magnification. **Ruled 16 December 2026**
  (his *"All as recommended"*): *Clematis Seedheads* stays in Nature. The
  ruling does not cover the rose, which stays where it is until he says.
  Note the category is the *only* choice here: Wild vs Cultivated is derived
  from the `IPF-Nature` tag and cannot be set directly.
- **Creative follows the competition definitions** (Dermot, 27 November
  2026: *"align with the definitions used for competitions or as generally
  adopted by photography organizations"*). The site's Creative is the IPF
  National Photography Competition's: work that is **"imaginative,
  constructed, conceptual or expressive"**, every element his own. The
  IPF's own list is abstract, minimalism, composites, conceptual, altered
  reality and surrealism, still life and experimental technique. So
  Creative takes:
  - **composites and montages**: frames of different moments or places
    combined, burst stacks included (*Three Suns over the Mara*, *One
    Mustang Eight Times*, *One Giraffe Three Times*);
  - **panels**: separate frames shown side by side as one picture, each its
    own exposure (*Buck and Doe at the Rut*, *Evening Class*, *Three
    Strides*). A panel is constructed, and its meaning lives in the
    pairing, so it is Creative even when no frame is altered;
  - **altered reality**: inversion, solarisation, colour or form visibly
    changed (*Sørenga Inverted*);
  - **abstraction, minimalism and camera technique** in one exposure:
    intentional blur, long exposure made for the effect, a subject reduced
    to texture or shape (*Gold Water*, *Two and a Half Seconds*, *The
    Column*, *Backlit Fountain*).

  **What does not make a photograph Creative** is any blend that the FIAP
  nature definition (INFO 313/2025, agreed with PSA) lists as faithful
  recording: exposure blending or HDR, focus stacking, and a stitched
  panorama of overlapping frames taken in sequence. Those stay in their
  genre. The test is whether the blend records the scene or builds
  something from it: *Nine Times the Sea* is Creative because averaging
  took things off the water, not just noise out of it.

  **PSA's Creative is narrower**: "altered reality", and the alteration
  has to be readily apparent; unaltered HDR does not count. So at a
  PSA-patronised salon, a panel, an abstract or a single expressive
  exposure from this category goes to an Open section, not to Creative.
  The site's category follows the IPF, which is his federation, and the
  entry follows whatever the venue's rules say.

  **No nature section takes any of it.** FIAP nature allows only the
  same-subject blends above, and a panel is two images, not one record
  of a scene. A panel's single frames can still be entered as nature on
  their own.
- **Composites say what they are** (Dermot's choice, 29 September 2026, of
  three options put to him). Creative holds three kinds of picture in one
  category: *real, creatively seen* (one exposure of a scene that existed,
  e.g. *Backlit Fountain*); *real time, compressed* (several frames of one
  event, every position real, e.g. *One Mustang Eight Times*, *One Giraffe
  Three Times*);
  and *fictional* (real frames combined into a scene that never appeared,
  e.g. *Three Suns over the Mara*). The category stays one; the **note** of
  every composite states how many frames it combines and whether they show
  one moment or a scene that never happened, in plain words and in the
  site's usual withholding voice. A composite is not published without that
  note. A single frame, however strange its colour, is not a composite and
  needs no such line. **A panel's note says the same of its frames**: how
  many there are, how far apart in time, and that each panel is its own
  exposure, as *Buck and Doe at the Rut* and *Evening Class* already do.
  A panel is not a composite, because the borders show the joins, but a
  viewer is owed the same plain account.
- Photos *of* other people (photographers in action, visitors with animals)
  are good Documentary material — but group photos that include Dermot were
  taken by someone else and must not go on the site.

## People in photographs

**No recognisable person goes on the site** (standing instruction, 12 August
2026). If a frame contains one, it is deleted, blurred or cropped — those are
the three options, and cropping is usually the honest one because it changes
nothing about the pixels that remain.

- **Recognisable** means a viewer could identify the individual: face legible,
  or distinctive enough in build, dress and context to be picked out. It is
  about identifiability, not about whether Dermot knows them.
- **Distant and anonymous figures are fine** and always have been — silhouettes
  against a sunrise, strangers a hundred metres off, a walker ten pixels tall at
  the end of a path. `poolbeg-watchers-at-sunrise` is published on exactly this
  basis.
- **One exception: a street or documentary photograph taken with clear
  permission** (Dermot, 30 November 2026, verbatim: *"If I took a street or
  documentary photo with clear permission and decided it had enough artistic
  merit then it might also appear on my site, but no one should appear by
  accident."*). A recognisable person may appear only when all three hold:
  the person gave clear permission for the photograph; Dermot himself decides
  it has the artistic merit to go up (a taste call that is his alone, never
  proposed on a frame's behalf); and it is a deliberate street or documentary
  picture of that person, not a frame they wandered into. Everyone else in it
  is still cropped, blurred or left in the folder. The permission record is
  kept on the desktop, never in this repository, since issues and commits are
  public and the permission is personal data. The exception does not reach
  family and friends (next point).
- **No one appears by accident.** The exception is the only route in; a
  recognisable stranger with no recorded permission is cropped, blurred or the
  frame stays off the site, however good it is. The Contact page tells anyone
  who believes they appear how to ask for a change or a take-down (30 November
  2026): re-crop or blur the image, or unlist the page; pages are never deleted.
- **Family and friends are never published at all**, recognisable or not. This
  is a category rule and not a permission question: don't propose asking them.
- **Check the frame, not the title.** People hide at the far end of paths, in
  reflections, and on distant benches. Look at the actual image at full size
  before tagging or publishing — the same discipline the competition tags need.

## Mating and other explicit animal behaviour

**Don't publish the act** (Dermot's instruction, 14 August 2026). Where a
sequence covers mating, publish the pair *before or after* — resting together,
standing, the companionable frames — and leave the copulation itself in the
folder. His reason: some viewers, women especially, are uncomfortable being
shown it, and a portfolio should not put that in front of them unasked.

This is a presentation rule, not a squeamishness about natural history. The
behaviour can still be *written about* in the note — the Amboseli pair on the
pan (*The Pair*, `123KENYA` `DSC_8751`) carries a line explaining that a
courting pair leaves the pride for several days, which is why two lions are
alone out there. Say it in words, don't show it.

The frames themselves stay on `F:` — nothing is deleted, and `DSC_8764` is the
clearest of that mount sequence if it is ever wanted for another purpose.

## Generative edits follow the tags

**The site is no stricter than an open competition; what a photo may carry
depends on its tags** (Dermot, 21 November 2026: *"The site does not need to be
any more restrictive than an open competition. It depends on the tags."*).

- **AI processing is fine on any photo:** Denoise, masking, sharpening, colour
  and tone. It works on what the camera recorded.
- **Generative fill, removal and expansion** (Remove tool, Content-Aware Fill,
  Generative Fill, Generative Expand) are allowed **at the edges and in the
  background** of a photo whose tags are all open, non-nature venues (`DCC` as
  the open competition). **The main subject is never generated.**
- **A photo carrying any nature tag** (`WNPA`, `IPF-Nature`, or `DCC` where it
  stands for a nature round) gets **nothing generated**: those rules bar object
  addition or removal. If a generatively edited version is the one published,
  the nature tags come off it; the untouched frame stays on `F:` for nature
  venues.
- **IPF Creative** bans images made "in whole or in part" by AI, so a
  generatively edited photo is never tagged for it.
- The original frame is never overwritten; the edited copy is its own file.

This replaces the earlier "nothing generated, ever" line in `STYLE.md` and
the 27 October 2026 ruling that the site never carries a generatively edited
copy.

## Competition eligibility tagging

Every photo's front matter carries a `competitions:` list. Evaluate each new
photo against both rulesets when adding it:

- **DCC** (Dublin Camera Club, dublincameraclub.ie full competition rules):
  any subject, must be wholly Dermot's own work; composites allowed if every
  component is his. Effectively every site photo qualifies. **The tag names
  the open competition**; the club's nature competitions follow the FIAP
  definitions below, so a baited or captive frame that carries `DCC` is
  open-only (Dermot, 15 September 2026). Digital spec:
  JPEG sRGB, max 3840×2160 px, max 3 MB.
- **WNPA** (World Nature Photography Awards): nature subjects only; **no
  captive or restrained animals** (Giraffe Centre shots are out), **no
  composites** or object addition/removal, no baiting — the rule as published
  (checked 15 September 2026) bars "live bait, dead bait, food lures, feeding,
  feeding stations, scent, sound or call playback, captive prey, or any other
  method of attraction or manipulation … where it alters natural behaviour",
  which a fish thrown to eagles that come to the boats plainly does. Spec: JPEG, longest
  side 1000–3000 px, max 3 MB, EXIF intact, no name in metadata. Deadline is
  **30 June** (midnight GMT).
  **14 categories**, checked against the published rules 28 July 2026:
  Animals in their habitat; Animal portraits; Behaviour — Amphibians and
  reptiles / Birds / Invertebrates / Mammals; Plants and fungi; **Urban
  wildlife**; Planet Earth's landscapes and environments; Underwater; Black
  and white; Nature art; Nature photojournalism; People and nature.
  **The rules do not ban built environments, man-made structures, feral
  animals, or cultivated plants** — an earlier note here claimed they ruled
  out built environments, and that isn't in the text. "Not captive or
  restrained" is the only animal restriction. So Urban Wildlife photos
  qualify via that category, and garden plants qualify under Plants and
  fungi. Don't under-claim WNPA on either.
- **IPF-Nature / IPF-Wildlife** (Irish Photographic Federation; FIAP
  definitions — DCC also uses these for its own Nature competitions):
  **strictest** ruleset. No human elements at all (vehicles, vehicle tracks,
  buildings, balloons, boats all disqualify), no cultivated plants or
  ornamental gardens, no feral/domestic animals, no composites; dust-spot
  removal and crops are fine. **Technical fixes are allowed; cloning or
  healing never is, for any nature or wildlife competition** (Dermot,
  21 September 2026, on *Cross Bills*, a third marabou removed from the
  corner). Technical means dust-spot healing, denoising, sharpening,
  exposure, white balance, crop: things done to the camera's rendering.
  Cloning or healing scene content, adding or removing anything, is out
  for IPF-Nature, IPF-Wildlife, DCC nature rounds and WNPA alike. A
  cloned or healed frame is `[DCC]` (open) at most; say in the PR body
  what was healed.
  **Two exceptions to "no human elements", straight from the definition in
  force** (FIAP INFO 313/2025, agreed with PSA — checked 14 August 2026 against
  `F:\CLAUDE\FIAP Nature Rules 2025.pdf`): a human element is allowed *"when
  they are a small but unavoidable part of the scene, such as an unobtrusive
  footprint or track in the background"*, and **"scientific tags, collars, and
  bands are specifically allowed"**. So a ringed bird is not disqualified —
  `irelands-eye-herring-gull-calling` carries a blue numbered leg ring and is
  tagged for both IPF sections. Don't under-claim on a ring. **IPF-Wildlife** additionally requires
  zoological subjects living wild and free — captive animals can appear in
  Nature sections at some events but never Wildlife. Landscapes and geology
  qualify for Nature only. IPF national digital spec: 1600 px long edge —
  the site images already comply, no separate master needed.

Tag as `competitions: [DCC, WNPA, IPF-Nature, IPF-Wildlife]` down to `[DCC]`
— if a photo is eligible for nothing, leave the list empty and the 1600 px
site version is all that's needed. Look at the actual image before tagging:
background buildings, tracks, or a cruise-ship deck are easy to forget from
the title alone (Sunset at Sea is DCC-only for exactly that reason).

## Natural / Altered / Built

A second derived facet alongside wild-or-cultivated, added 15 August 2026.
`/natural-or-built/`, plus a row on each photo page, labelled "Natural or built" since 30 November 2026 (it was "Setting", which a visitor could not connect to the page).

**It describes the ENVIRONMENT, never the subject standing in it** (Dermot's
wording, and the distinction the whole thing turns on). Natural *environment*,
not natural *subject*. The Bray air-display frames are Natural because sky and
cloud are, though a Mustang is emphatically not a natural subject — they were
first filed Built on exactly that misreading, which could not be reconciled
with *Balloon over the Mara* being Natural. Human presence is Documentary's
job, not this facet's.

**Altered means visible human works in the landscape, never human causation.**
*The Drowned Forest* is Natural: Lake Naivasha rose and the trees died, and
nobody built anything there. On a causation test the Dublin Mountains would
fail too, their heather burned and grazed to keep it heather. Same instinct as
IPF-Nature, which bans human *elements* in frame rather than human *influence*.

Three values, not two, because the interesting photographs sit between: a
reservoir is a manufactured thing that looks like a lake. This is *unlike*
wild-or-cultivated, where a third bucket was rejected — "is the Ha'penny Bridge
cultivated?" is a category error, but "is Bohernabreena natural or built?" has
the real answer "both".

Most of it derives: Architecture and Urban Wildlife → Built; Wildlife, Nature
and Macro → Natural; any `IPF-Nature` tag → Natural, since that tag already
asserts no human element in frame. Only Landscape, Documentary and Creative
need an explicit `setting:` in front matter. **A photo with neither a default
nor an override returns null and does not appear** — deliberately, so a missing
judgement shows as absence rather than a confident wrong answer.

**`Mixed` is the fourth value** (Dermot's direction, 24 August 2026: a new
category for photos where the environment is mixed or unsure). It is for
frames whose environment genuinely cannot be filed as one of the other three —
mixed ground, or a call that resists being made cleanly. The distinction that
keeps it honest: `setting: Mixed` is a **recorded judgement** ("I looked, and
it is both / it will not settle"), while an absent `setting:` still means
"not yet judged" and still keeps the photo off `/natural-or-built/`. So Mixed
never becomes the lazy default — reaching for it requires the same look at the
frame the other values do. It is explicit-only: no category or tag derives it.

## Notes on a photograph

The markdown **body** of a `src/photos/*.md` file renders as a note under the
title (`photo.njk`, `.photo-note`). It is optional and renders only when there
is body text, so a photo without one still looks finished.

**The house rule: never describe what is visible — add what is not.** A note
earns its place by telling the viewer something the frame cannot.

**A subject that does not read is the exception** (Dermot's ruling, 15 August
2026). Where the subject is genuinely hard to find, a note may point to it, and
saying where to look stops being description because the viewer could not see it
unaided. *Hyena Below the Migration* is the worked example: the hyena is 10.6% of
the frame width, dead centre-bottom, and almost exactly the tone of the muddy
water it is sitting in — Dermot could not find it himself. The test is whether
the subject actually fails to read at page size, not whether it is small; keep
the orientation to one clause at the end and let the rest of the note do the
usual job. (The file the page carries now is a different cut, in which the hyena
sits left of centre at the far edge of the pool and reads easily, so its note
lost the clause on 11 October 2026. The rule stands, and the measurements here
describe the frame it was written for. Check the clause against the frame
whenever a page's image changes.)

Note what this exception is *not* a licence to do: it does not justify cropping.
The same photo is the case in point — the herd on the skyline and the hyena are
770 px apart vertically, so the tightest 3:2 crop holding both leaves the hyena
at 14.7% of the width, a 1.39× gain that costs the right-hand third of the herd.
That ceiling is the same working from the full-res original on `F:`, so it is the
composition and not the resolution. Where the geometry is what hides the subject,
the note is the fix and the frame stays as shot.

**Baited or arranged encounters must carry one** (standing rule, 14 August
2026). If an animal was fed, called, or otherwise brought to the camera, the
note says so. The four Lake Naivasha birds are the worked example: the boatman
was throwing fish for the eagles and offering fish to the pelicans, and no
amount of looking at a clean sky would tell you that.

This is separate from the `competitions:` tags, which handle eligibility.
Baiting is banned by WNPA and by FIAP, so a baited photo is `[DCC]` at most —
and **`DCC` means the club's open competition only** (Dermot's ruling,
15 September 2026: *Fish Eagle with a Catch* "would count as Wildlife in
general but not for IPF or DCC competitions … would still be allowed in DCC
open but not for DCC nature"). The club's nature competitions run on the
federation's definitions, so a baited frame is out of them exactly as it is
out of IPF-Nature and IPF-Wildlife; the `DCC` tag never claimed otherwise,
and this paragraph now says so. The category stays Wildlife, the tag is for
the rulebooks and the note is for the viewer, and both are needed.

## Competition masters

Photos eligible for either competition get a high-res master in
`F:\Competition Masters\<year>\` (CamelCase title names): 3240×2160 (fit
within DCC's 3840×2160), quality ~92, ≤3 MB, EXIF kept. Downsize to 3000 px
long edge at submission time for WNPA. `README.txt` there carries the full
eligibility manifest and rules summaries. Files still at 1600 px are
placeholders whose originals haven't been located yet.

**The folder is a contender pool, not a final selection** (Dermot's ruling,
23 August 2026, settling a day of cap-widening: 24 → 30 → 48 → 50 → ~60).
With no sharp way to choose a top-N in advance, a master means "in the
running", and **Dermot makes the final pick when a competition is due**.
Guideline is about **60 masters per year**, if and when suitable images are
found; there may be more competitions to choose from than the local
calendar, while 24 remains sufficient for uniqueness in local DCC
competitions — the headroom serves the wider entries, not DCC.

## Image conventions

- Landscape orientation: 1600 px long edge (1600×1067 for 3:2)
- Portrait orientation: 1200×1600
- **Every image has a grid thumbnail** (issue #383, 13 December 2026): a
  640 px-wide copy of the same name in `src/images/thumbs/`, made by
  `npm run thumbs` and committed. Every grid tile loads it and offers the
  1600 px file through `srcset`, so the Gallery no longer downloads every
  full-size photograph. They are committed rather than built so the overnight
  cPanel deploy needs no image library; `sharp` is an optional dependency for
  the script alone. The validator fails a missing thumbnail, a thumbnail with
  no image, and one whose shape no longer matches its image. **Rerun
  `npm run thumbs` whenever an image file changes**, including a recrop or a
  tone change at the same size, which the shape check cannot see
  (`npm run thumbs -- --all` remakes them all).
- **Some photos have a 2400 px copy** in `src/images/large/`, same name
  (issue #383, ruling 7, 14 December 2026: the Selected and awarded photos).
  The photo page offers it through `srcset`, so a high-density screen gets a
  sharp picture; nothing else uses it. It is made from the competition master
  or the camera frame on `F:`, never by enlarging the site image, and only
  where the source shows exactly the site's crop and tone: the region the site
  image shows is found by feature alignment, cut from the source, resized to
  2400 px at the site image's proportions and written with no metadata (camera
  JPGs carry GPS). It is accepted only if, shrunk back to site size, it differs
  from the site image by about 4 levels or less on average, and by eye where
  close. No script remakes them, so **a recrop or re-tone of a site image
  must remake or remove its large copy**; the validator fails a large copy
  whose shape no longer matches, one with no image, and one no larger than
  its image. An awarded photo gets one only from the exact entered file.
- JPEG, sRGB, roughly 250–550 KB. Minimalist frames (silhouettes, plain skies)
  land well under that at quality 88 — that's fine, don't inflate quality.
- Photos are heavily HDR/vivid-processed in camera (Nikon) — preserve the
  punchy look; downscaling from full-res source tames sky noise.
- Use `sharp` (Node). No ImageMagick on this machine. Python 3.14 is present;
  `pip install --target <scratch dir> rawpy numpy pillow` gives a raw (NEF)
  developer without touching the system install - used when a frame is dark or
  blown and the JPEG has already lost it (`F:\CLAUDE\Photo Review\_tools\develop-pastel.py`).

## Verifying and shipping

**In a fresh checkout, run `npm ci` before anything else** (22 September 2026).
`node_modules/` is gitignored and `package-lock.json` is committed, so a
machine that has never built this site has no packages at all — which is the
normal state of a Claude Code cloud session, where the repository is cloned
fresh into a container and nothing is installed. The unit suite survives that
— `test/*.test.js` imports nothing outside `node:` — so `npm test` reports every
unit test passing and then stops dead at its second step, where
`scripts/validate-photos.js` dies at its `require("gray-matter")` on line 23.
The `&&` chain means the Eleventy dry run never runs at all; it would fail
too, there being no Eleventy either. **The trap is the middle step, because it
reads as a broken script rather than a missing install**: a session adding the
BOM check planted a mark on a file, saw no failure, and spent a while doubting
the guard, when the validator had in fact aborted at that require and never
looked at the file at all. `npm ci` rather than `npm install`, since it
installs the committed lockfile exactly, which is what CI and the cPanel
deploy both do.

**Read front matter with `gray-matter`, never with a regex** (22 September
2026, learned the hard way, twice in one day). Three photo files began with a
UTF-8 BOM — `african-fish-eagle.md`, `fish-eagle-over-the-drowned-forest.md`
and `great-white-pelican-on-naivasha.md`. Eleventy and
`scripts/validate-photos.js` both parsed them correctly, because `gray-matter`
strips the mark, so nothing here ever showed it. A throwaway
`split(/^---$/m)` does not strip it: the BOM sits before the opening `---`, so
the split lands on the *closing* delimiter and hands back the note body as if
it were front matter, and those three photographs read as having no title and
no subjects and vanish from whatever is being counted. That is how a
one-champion-per-subject pass came to miss that Birds of Prey holds eleven
photographs rather than nine and that Birds in Flight qualifies at all — and,
the same day, how a tool in `applied-statistics-for-ai-engineers` counted 176
photos carrying `subjects:` where 179 do. Two lessons, and both hold. The
repo already depends on `gray-matter`; use it for any script that reads these
files, including a five-line one. **And the mark itself is now a validator
failure** — see the `npm test` bullet below — so the three files have been
re-saved without it and a fourth cannot arrive unnoticed. A defect invisible
to every reader inside the repository was never going to be found from inside
it.

- `npm test` runs the unit suite (`node --test test/*.test.js`, added
  27 August 2026 — it pins `lib/derivations.js`, the derived facets and
  homepage slideshow selection extracted verbatim from `.eleventy.js` so
  they are testable without booting Eleventy), then
  `scripts/validate-photos.js` (added 24 August 2026), then the Eleventy dry
  run; CI runs `npm test`. The validator fails on what is always wrong: a
  missing required field, a category or `competitions:` tag outside the real
  vocabulary (a typo'd `IPF-Nature` silently misfiles a plant on
  `/wild-or-cultivated/`), a `subjects:` entry outside the fixed vocabulary
  or repeated, an invalid `setting:`, an `image:` that doesn't
  exist or is shared by two photos, an image file no photo references, a
  duplicate `order` (the homepage picks "newest" by order), or a `featured:`
  that is neither `true` nor a positive integer — or a numeric featured
  position claimed twice (since 27 August 2026; a quoted `"1"` silently
  becomes an unranked slide and `0`/`false` silently behave as unflagged, so
  only the two meaningful shapes are accepted), or a `featured:` on a page
  with neither `selected: true` nor `award:` (since 6 December 2026), or an
  awarded photo that is not featured or does not lead the featured slides
  (the same day; above seven awarded albums, fewer than seven featured), or a **UTF-8 byte order
  mark** before the opening `---` (since 22 September 2026). That last one is
  the only check here written for a reader other than this build: gray-matter
  strips a BOM, so a marked file renders perfectly and the mark is invisible
  from inside the repository, while any other reader of the front matter sees
  none and drops the photo without a word. Three files carried one until a
  tool in `applied-statistics-for-ai-engineers` counted 176 photos carrying
  `subjects:` where 179 do — which is how they were found. It only *warns* on a
  Landscape/Documentary/Creative photo with no `setting:` — that absence
  is a judgement not yet made, and staying off `/natural-or-built/` is the
  deliberate behaviour — on more than 7 `featured:` photos, where the
  documented featured cap drops the back of the sequence — on two featured photos in
  one album, where the second never shows — and on a subject carried by
  fewer than two photos (`SUBJECT_FLOOR`; four until 21 September 2026), the
  floor under a `/subjects/` page. The category and
  competition vocabularies live at the top of the script; a new category is
  added there in the same change that introduces it. The full testing
  picture — what fails vs warns and why, and how to extend the validator —
  is written up in `TestingStrategy.md` (added 24 August 2026): mechanics
  there, editorial rules here, taste in `STYLE.md`.
- Build locally with `npm run build`; check the new pages exist under `_site/`
  and that every `images/photos/*.jpg` reference resolves. Since 11 November
  2026 `npm run check-links` does the second half: it walks `_site/` and
  fails on any internal link, image or sitemap entry with no built file
  behind it, and CI runs it after a real build (`TestingStrategy.md`,
  Layer 2). Since 16 November 2026 the same run also checks the `unlisted:`
  promise on the built pages: no unlisted page in the sitemap, or linked
  from any page other than a photo's own (where a note may link to one).
- On the desktop, `gh pr create --head <branch> --base main --body-file <file>`
  opens a PR (`--head` is needed explicitly here), `gh pr checks <n> --watch`
  follows CI, and `gh pr merge <n> --merge --delete-branch` lands it. How the
  desktop signs in to GitHub is a connection detail and is kept there (*Work
  that needs the desktop*). CI runs
  `npm test` (validator + Eleventy dry run), ShellCheck over the deploy
  scripts, a shared-scripts check, and a PR preview deploy; wait for all of
  them before merging.
- **Five deploy scripts are shared, byte-identical, with `star-rangers`** —
  `deploy-lib.sh`, `mail-lib.sh`, `ensure-node.sh`, `cpanel-autopull.sh` and,
  since 17 October 2026, `indexnow.js` (`cpanel-deploy.sh` is each repo's
  own). Since 24 August 2026 CI's shared-scripts job diffs them against the
  sibling's `main` (both repos, pointing at each other): pre-existing drift
  fails, while a PR that is itself changing a shared script only warns, since
  the identical edit lands in the sibling as its own PR and one of the two
  has to merge first. `indexnow.js` was added to this repo's job on
  1 November 2026; the sibling's job still lists the four shell scripts. So
  change one of these and land the same edit in `star-rangers` in the same
  piece of work.

- **No inline scripts: they never run live** (14 December 2026). The
  site's Content-Security-Policy (`src/static/.htaccess`) allows scripts
  from `'self'` only, so a `<script>` written into a page works in a local
  build and is blocked on dermotcochran.com. Behaviour goes in a file under
  `src/js/`: `site.js` is loaded on every page (the Gallery's Back to top,
  and the photo pages' previous, next and Back, which follow the set the
  visitor came from), `slideshow.js` on the home page.

- **The site's own search is Pagefind** (since 27 December 2026, Dermot's
  *"Add search"*). `/search/` (`src/search/index.md`, `src/js/search.js`)
  searches the listed photo pages: title, alt text, note, award and the meta
  rows, plus each subject's parents. An unlisted page carries no
  `data-pagefind-body`, so it is never a result. The index is built after
  Eleventy by npm's `postbuild`, and by its own line in
  `scripts/cpanel-deploy.sh`, which does not go through npm;
  `npm run check-links` fails if it is missing or holds an unlisted page.
  The CSP carries `'wasm-unsafe-eval'` for it. A new row in `photo.njk`
  needs `data-pagefind-ignore` on its label, or the label matches every page.

- **Image search reads two things the page never shows** (since 7 November
  2026, Dermot's *"Yes, photography first"*). Each listed photo's sitemap
  entry names its image (`src/sitemap.njk`, Google's image-sitemap
  extension), and each photo page carries one schema.org `ImageObject` as
  JSON-LD (`lib/structured-data.js`, pinned by
  `test/structured-data.test.js`): creator, credit, copyright, the CC
  BY-NC-ND licence and `/license/`, the place, and keywords derived from the
  page's own facts (category, subjects with parents, the derived scopes,
  place, country, album, year). Nothing is hand-tagged, and there is no
  `<meta name="keywords">`: search engines ignore it. A new fact worth
  searching on joins the keywords by being a real field first.

Dermot's DCC submission workflow folders (`Ready for Submission`,
`Submitted Images`) are on the desktop, in a cloud-synced folder whose path
is kept there; he submits via Pixoroo.

## Source material

Raw camera dumps (JPG + NEF) live in `F:\<NNNXXXXX>\` folders (e.g.
`F:\103KENYA`). One-off photos to process are staged in a `CLAUDE` folder
beside the DCC ones, whose path is kept on the desktop.
Get `year` from EXIF DateTimeOriginal. When choosing from a burst, compare
frames visually — Laplacian sharpness scores track grass texture, not focus.

**The site itself has no numeric cap** (Dermot's ruling, 23 August 2026,
reaffirmed 11 September 2026). The masters guideline above is about
competition curation, not the portfolio.

**But it has a soft ceiling of about 220 listed photographs, held by one in,
one out** (Dermot's choice, 25 October 2026, of three options put to him,
when 203 were listed; set at 200 then, and raised to 220 by him on
15 December 2026, because good photographs were being unlisted only for
room). **The number is reviewed once a month and raised slightly when it is
needed** (Dermot, the same day: *"review the upper limit of number of site
photos once each month and increase slightly as needed"*). Needed means five
or fewer places left, or a good photograph unlisted only to make room since
the last review; a raise is 10, at most once a month, and the third in a row
goes to him first. The desktop runs the review on the 3rd. The guide of 20 on
a subject page is a separate limit and is not part of it. The ceiling is not a
cap: nothing stops a good photograph going up. Below about 220 listed, nothing changes. At or above it, a new photograph
goes up with an unlisting in the same change: the weakest frame in its own
group by the swap rule below, or, where its group is too small to hold a
weaker one, the weakest frame on the site. The PR names the frame that made
way and why. The point is the ratchet, not the number: once the count stops
growing, every addition is a comparison, so the bar rises at the rate good
new work arrives and no faster. Unlisted pages do not count toward the
ceiling, and **neither do award winners** (Dermot, 25 October 2026,
verbatim: *"Award Winners do not count towards the 200 soft limit."*). A
page carrying `award:` is on the site by that fact, can never be unlisted,
and so never takes a slot or forces a swap. Adding the award line to a page
that is already up therefore frees a slot. **Nor does a photo a reader has
commented on** (Dermot, 10 November 2026; see *A photo a reader has
commented on is never unlisted*, below). The count to check is listed pages
without `award:` and not in `lib/commented-photos.json`.

**The competition pool and the site listing are one gate, read both ways**
(Dermot's two rulings, 7 October 2026, verbatim): *"Anything flagged as a
possible competition entry should qualify for the site unless I have ruled
it out"*, and *"If unlisted from the site, I would probably not enter it for
competition either."* So a frame in `F:\Competition Masters\` or on the
Print Candidates register is a site candidate by that fact, and goes up
unless he has said no to it (as he did for *Feeding the Giraffes*, same
day); and a page unlisted for quality leaves the entry pool with it, which
the masters README records beside the file. The first application: *The
Pinnacle* and *The Nursery Floor* (Great Saltee masters with no page) went
up the same day, and the two quality unlistings with masters (*Vulture
Landing, in Mono*, *Chestnut Blossom Branch*) are marked not for entry
unless he says otherwise. Duplicate-rule unlistings are not quality
unlistings and keep their place in the pool: *Herring Gull Portrait* stays
in it. His refinement the same day, verbatim: *"Duplication is a valid
reason why a competition master might not appear on my site"*, *"or near
duplication"*. So a master
with no page, or an unlisted one, is only out of the pool when the reason
was quality; where the site already shows the same picture in another
version or a near frame, the master stays eligible and nothing is owed to
the site.

**So the competition candidates are normally a subset of the counted photographs**
(Dermot, 25 October 2026, verbatim: *"The competition candidates would
normally be a subset of the 200 not yet award winners on my site"*, said when
the ceiling was 200). The
pool is drawn from listed photographs that do not yet carry `award:`, which
are the same pages the soft ceiling counts. Award winners sit outside both
the pool and the count. *Normally* covers the one exception already set out
above: a master kept off the site, or unlisted, because the site shows the
same picture in another version or a near frame. Since 15 December 2026 it
also covers a frame unlisted only to make room (below), so the ceiling no
longer bounds the pool exactly. Every quality unlisting, whether from a swap,
a thinning pass or the minimum, takes the frame out of the pool in the same
change. Where that frame has a master, the masters README on `F:` records it
as not for entry, and since a cloud session cannot write there, that step is
a `needs-desktop` issue naming the frames.
**A frame unlisted only to make room stays in the pool** (15 December 2026): it
was good enough, and its master stays eligible.
**A commented photo stays in the pool** (Dermot, 10 November 2026, verbatim:
*"Stays in the pool"*). It leaves the ceiling's count but not the candidates,
because a reader's comment says nothing either way about whether a frame suits
a competition. So the pool is the counted pages plus the listed commented
photos without `award:`. Since a commented photo is never unlisted, it never
leaves the pool by a quality unlisting either.

**The publication bar is best-in-group** (Dermot's ruling, 11 September
2026, replacing the earlier "as interesting as the site's floor"): a new
photo must be at least as good as, and preferably better than, every
existing photo of the same **kind: the same category and the same
subjects**. The comparison set is the listed pages that match on both; if
none does, the photo has no peer and the old floor applies. **The group is
the kind, not the place** (Dermot's choice, 25 October 2026, of three
options put to him; it replaces the four-field group of location, category,
setting and subjects). Matching on all four left 124 of 154 groups holding a
single photograph and 186 of 199 listed photographs in groups under four, so
the softened bar governed almost every addition and an Amboseli elephant was
compared only with Amboseli elephants. On kind, 52 photographs sit in groups
of four or more, and a new elephant has to stand beside the Mara's and
Nairobi's too. Location and setting stay on the page and in the PR's
description of the peers; they no longer narrow the set. A photograph with no
`subjects:` is grouped with the others of its category that carry none.
**Under-represented groups get
flexibility** (Dermot, same evening): with fewer than four existing pages in
the group, the bar softens toward the floor, since a group that small is
still being filled rather than refined. Four is the same threshold a subject
needs before it earns its own page. At four and above, best-in-group holds
in full. "As good as" is a judgement
made by looking at the candidate beside its peers at the same size, and
the PR says which peers it was set against and why it holds up. This is
the bar for the site; competitions have their own ([[competition-selection-bar]]
in the memory store, and the masters README). That memory store is Claude Code's
local one on Dermot's Windows machine; a cloud session cannot read it, so a rule
that has to hold everywhere belongs in this file, not there.

**Mono conversions carry a higher quality gate than colour** (same ruling,
restated by Dermot as "a higher quality gate for mono in general"): the
technical bar for a mono page sits above the bar for any colour page, so
critically sharp, clean and well exposed are the entry conditions, and the
mono must then be clearly better in mono than in colour. **Where the gate is judged** (Dermot's question the same night, "what was
the criterion that lifted the Buffalo"): on the elements that carry the
picture, at display size. A mono lives on its edges, its masses and its
tonal contrast; fine texture is secondary. So a frame whose outline, mass
and eye are sharp and whose softness sits only in texture at 100% (the
buffalo: horn edge, black bulk against pale grass and the stare all crisp,
fur soft) can pass when its graphic merit is exceptional. Texture-only
softness is a penalty to weigh, not a veto; softness on an edge, a mass or
an eye is a veto. Say which it was in the PR. *Cape Buffalo, in Mono* is the
worked example, and this criterion, not a waiver, is why it is up. Mono is exceptional on the site, not a
programme, and the best-in-group bar applies to a mono against the other
monos in its group as well as against the colour pages.

**An award winner is never taken off the site, whatever other rule points the
other way** (Dermot, 21 September 2026, in those words). With the commented-photo rule
below (10 November 2026), it is one of the two rules here that override every other: the best-in-group bar, the swap rule, the
thinning rule, and any future reason for unlisting. A placing is a fact about
the work, and the site does not un-say a fact because a later comparison is
unflattering. It is enforced rather than trusted - `scripts/validate-photos.js`
fails any page that carries `award:` beside `unlisted: true`, and the failure
message names this ruling. If a group is over-represented and the weakest frame
in it happens to be a winner, thin a different one or thin nothing.

**A photo a reader has commented on is never unlisted** (Dermot, 10 November
2026, verbatim: *"Likewise comments on my photo site would prefer an image from
being unlisted and it would no longer count against the general linitnof 200
photos"*, read as *prevent* and *limit of*). It is the photo site's form of the
rule he made the same day for *Fian Ilchruinne*, where a page locks once
readers arrive. A comment is a reader's attention, and the site does not take a
picture away from someone who answered it. So it stands beside the award rule
above, and the two together are the only rules that override every other. A
photo counts once someone other than Dermot comments, replies or reacts on its
discussion thread. A reaction counts too, as it does for the story site's lock
(his choice there the same day). Such photos are listed in
`lib/commented-photos.json`, filled from the site's own Discussions by
`scripts/commented-photos.js`, and entries are only ever added. The validator
fails any listed page that carries `unlisted: true`. Such a photo also leaves
the soft ceiling's count, as an award winner does. A thinning pass or a swap
passes it over, as with a winner. It may still lose a `selected:` flag in a
champion comparison, since that is not an unlisting.

**Pages are not removed or renamed** (Dermot's ruling, 11 September 2026):
a published URL may be linked from outside, and taking a page down or
changing its slug can break that later. Withdrawals and renames made before
this date stand and are not an issue; from here on, a photo that should no
longer show gets `unlisted: true` (above), never a deletion or a rename.
**Swapping out to unlisted is allowed** (Dermot, same night): when a new
photo clears the best-in-group bar and makes an existing page in the group
the weakest, that page may be unlisted in the same change, so the group
improves rather than merely grows. The swap is named in the PR with the
reason, it is his call when the two are close, and the unlisted page keeps
its URL as always.

**Thinning an over-represented group is a second reason to unlist** (Dermot's
decision, 21 September 2026, and the first use of unlisting with no new photo
arriving). The swap rule above needs a newcomer to displace someone; this does
not. Where one afternoon has put several near-interchangeable frames on the
site, the group may be cut back to the ones that carry it, by the same
best-in-group comparison, in a change of its own. The worked example is the
roses: eight of the seventeen Flowers photographs came from St Anne's Park in
July 2026, five of them a rose alone, and two of those five were the same yellow
rose in the same light against the same background - two attempts at one
photograph rather than two photographs. *Amber Rose in Dappled Light* and
*Golden Rose in Full Bloom* were unlisted; *Blush Rose Unfurling*, *Coral Rose
Among the Leaves* and *Cream Rose with Crimson Heart* stay, because each is a
different kind of rose photograph. **The test is one champion per kind, not a
quota** - nothing here caps how many photographs a group may hold, and a group
of genuinely different frames is not over-represented however large. Both pages
keep their URLs, as always.

**A thinning pass runs twice a year, most concentrated album first** (Dermot's
choice, 25 October 2026, alongside the ceiling above). Take the album that
supplies the largest share of the listed site and lay its frames out side by
side by subject at the same size. Unlist near-duplicates by the no-duplicates
rule, and frames that now fall under the minimum by the rule below. Keep one
champion per kind and do not set a quota. The first pass was Amboseli, October
2025, which had 37 listed pages and was then the largest album; it came out
at 33. The second, Maasai Mara, went from 33 to 28, and the third, Nairobi
National Park, from 16 to 15; the fourth, Farmleigh, from 14 to 12; the fifth took Dalkey Island
and Bohernabreena together, nine each, and found one, Dalkey to 8. Each pass
adds the rows of the negative-examples table below, so the table records
where the bar has moved. Clear cases are applied, and close calls go to him
in the PR, as with any unlisting.

**Falling below the site's minimum is a third reason to unlist, and being the
best of a small group is no defence** (Dermot, 2 October 2026, on *Fern
Croziers*, verbatim: *"It might have been selected as the best of 3 but still
no longer meets the minimum threshold for the site"*). Best-in-group is a
relative test and the minimum is an absolute one, and a frame has to pass both.
The minimum also moves: it is the *current* bar, set by what the site now
holds, so a page that cleared it when it went up can fall under it later
without anything about the page changing. A `selected:` flag that the champion
rule set does not protect a frame from this, because the rule only picks the
best of what is there; when such a champion is unlisted the flag comes off in
the same change, and a subject that falls under six listed photographs simply
stops needing one. Since 25 October 2026 a flag he set himself is no shield
either (see *The Coalition* below), and an award winner is never unlisted at all.

**The pages unlisted for quality are the negative examples of the bar** (Dermot, same day,
verbatim: *"The un listed now act as negative examples of images below the
current bar for the site"*). So before publishing a borderline frame, set it
beside these and ask whether it is better in the respect that sank them. The
ones unlisted for quality, and what failed:

| Page | Unlisted | What put it under the bar |
|---|---|---|
| *Ghost Herd* | 15 Sept 2026 | too blurry to use even as a creative frame |
| *Egret, Passing* | 15 Sept 2026 | the same |
| *Chestnut Blossom Branch* | 2 Oct 2026 | the blossoms are out of focus; the focus fell behind them |
| *Bumblebee on Giant Scabious* | 2 Oct 2026 | a small, soft subject in flat grey light |
| *Fern Croziers* | 2 Oct 2026 | depth of field too thin: one edge of one crozier is sharp |
| *Vulture Landing, in Mono* | 7 Oct 2026 | motion blur on the wing edges and the head lost in its own shadow; mono dropped the only tones (brown secondaries, pink face) that separated the bird from itself. The first mono-gate unlisting: the colour page stays |
| *African Fish Eagle* | 7 Oct 2026 | the whole bird soft at 100%: no feather edge and no eye on a head-on flight frame; Dermot saw it first on the screensaver. Was the Birds in Flight champion; that page falls under six and needs none |
| *Puffball with a Fly* | 7 Oct 2026 | focus missed the puffball; the fly is the only sharp thing and the spines are a white blur with the highlights gone. Was a champion on four pages, each of which keeps another |
| *Bird of Prey at Dawn* | 13 Oct 2026 | Dermot's call. A small silhouette with no shape that names the bird, in a sky full of ISO 10000 grain; the dawn colour is a thin band low in the frame |
| *Parasol* | 13 Oct 2026 | Dermot's call. A mono with no blacks and no whites, only flat greys, and the cap softens toward the near edge. The site had no colour version, so the parasol leaves altogether |
| *Vulture Landing* | 13 Oct 2026 | Dermot's call, six days after its mono. The same faults in colour: motion blur on the wing edges, the head turned down into shadow, and the bird small above half a frame of thorn bush |
| *Cygnet* | 13 Oct 2026 | Dermot's call, the day it went up, after a second look. A heavy crop of a dark frame: the down is grey on near-black water with little tonal separation, and the bird sits low in its own reflection. The lesson for triage is that a crop rescued from a frame he liked for its other bird starts below the bar |
| *The Far Shore* | 25 Oct 2026 | First thinning pass (Amboseli). A heavy panoramic crop of a dark frame: blotchy noise across the storm sky, soft distance, and no subject to hold the strip of marsh and lake. *The Path*, the same morning, stays and its link still resolves |
| *Passengers* | 25 Oct 2026 | First thinning pass (Amboseli). A small, soft subject in flat grey light, as with *Bumblebee on Giant Scabious*: the geese on the hippo sit in a narrow band and bare mud fills two-thirds of the frame |
| *The Line* | 25 Oct 2026 | Dermot's call, first thinning pass (Amboseli). Six gazelles seen from behind, soft in heat haze, the line's rhythm not enough to carry the softness; *Tenants, in Mono*, put to him in the same pass, stays |
| *Vulture in Flight* | 25 Oct 2026 | Second thinning pass (Maasai Mara). Motion blur along both wings and a second bird smeared across the top of the frame, the fault that sank *Vulture Landing*. *Lappet-faced Vultures* carries the kind |
| *Watching Lions at Dusk* | 25 Oct 2026 | Second thinning pass (Maasai Mara). The two lions are soft and half behind the bush in failing light, so the vehicle reads first. *Watching the Vultures* keeps the Documentary idea with a subject that holds |
| *Last Light on the Mara* | 25 Oct 2026 | Second thinning pass (Maasai Mara). A conventional sunset over a black lower half in which the two lions the note points to do not read. *Three Suns over the Mara*, made from the same evening's frames, keeps that sunset on the site |
| *Tusker on the Plain, in Mono* | 25 Oct 2026 | Dermot's call, second thinning pass (Maasai Mara). Fails the mono gate: the sky goes to a flat grey and the frame is not clearly better than the colour one, which keeps the blue sky and the herd on the horizon. The colour page stays |
| *Superb Starling* | 25 Oct 2026 | Third thinning pass (Nairobi National Park). Focus fell on the ground behind: the bird is soft from bill to tail and the eye does not hold, the *Chestnut Blossom Branch* fault |
| *Snowdrops at Farmleigh* | 25 Oct 2026 | Fourth thinning pass (Farmleigh). Soft across the whole frame, no flower head and no leaf edge sharp, with flat light on a busy lawn; the shake or missed focus is the fault |
| *Mallard Preening* | 25 Oct 2026 | Dermot's call, fourth thinning pass (Farmleigh). Underexposed: the head sits in shadow, the plumage is soft, and the frame shows a duck swimming rather than the preening the title promises |
| *The Muglins* | 25 Oct 2026 | Dermot's call, fifth thinning pass (Dalkey Island and Bohernabreena). Technically clean, but a postcard: the beacon centred in an even field of open sea under a flat sky, with nothing the frame withholds. The first unlisting for being conventional rather than faulty; *Across the Sound* and the two *Dalkey Island* frames carry the coast |
| *Coral Rose Among the Leaves* | 10 Nov 2026 | Dermot's call, after a 100% check of every listed flower page. Focus fell on the glossy leaves behind, pin sharp, while the rose's centre is soft: the *Chestnut Blossom Branch* fault. A sharp background behind a soft subject reads as a miss, not a choice |
| *Bumblebee on Golden Rose* | 10 Nov 2026 | Dermot's call, the same check. The bumblebee the title names is soft at 100%, while the stamens beside it are sharper; with an insect in the title, a soft insect is the miss. *Bee Foraging in a Sunlit Rose* keeps a bee in a rose on the site |
| *Jeanie Johnston* | 23 Nov 2026 | Dermot's call, on a second look. Soft and smeared at 100%: no crisp rigging line, the deck mushy with noise reduction and haloed, from a heavy near-square crop. The hull's shadow side is blocked to black and the bow is cut by the bottom edge. Its first reading as a "cluttered snapshot" was the wrong fault; the softness is the one that sinks it |
| *Backlit Tree Fern, in Mono* | 11 Dec 2026 | Dermot's call, three days after it went up: *"They were not successful as mono conversions."* Fails the mono gate, not clearly better in mono than in colour. The colour page stays |
| *Doe at the Rut, in Mono* | 11 Dec 2026 | Dermot's call, the same words. Fails the mono gate; the colour page, his December Winter League entry, stays |
| *Yellow Clusters on a Fallen Branch, in Mono* | 11 Dec 2026 | Dermot's call, the same words. Fails the mono gate; the colour page stays |
| *Zebra Below the City* | 15 Dec 2026 | Dermot's call: *"Zebra focus is too soft"*. The zebra is smeared at 100%, shot at 1/60 s and 400 mm, and half hidden by out-of-focus grass. *City Limits*, the same idea nine minutes later with a zebra looking at the lens, replaces it and takes the Skylines championship |
| *Hoverfly on Thistle Flower* | 15 Dec 2026 | Dermot's call, from a 100% crop: *"Yes, hoverfly off"*. The focus fell on the flower tips at the lower right, so the fly the title names is soft in the eye and the body. Relisted earlier the same day with the photographs unlisted only for room, then looked at closely |

**A page unlisted to make room is not a negative example** (Dermot, 15 December
2026, first on *Topi in the Long Grass*: *"unlisted to make room for a better
photo not because of quality issues"*, then on the rest: *"not all are negative
examples"*, they are *"good enough but not in the top 200"*). These cleared the
bar and lost a place at the soft ceiling to something better. Do not cite them
as faults, and their masters stay in the competition pool. The first
eleven (*Beech Leaves in Autumn*, *Topi in the Long Grass*, *Sunrise Behind an
Acacia*, *Hoverfly on Thistle Flower*, *A Single Mushroom*, *Above the Clouds*,
*Balloon over the Mara*, *Elephant at Sunset*, *Clematis Seedheads*,
*Yellow-billed Stork* and the Ireland's Eye *Great Black-backed Gull*) went
back on the site the same day, when he raised the ceiling to 220 (*"Yes add
them back"*, subject to the group limits, which all eleven fit; Trees is now
at its ceiling of 20). *Hoverfly on Thistle Flower* came off again that day, this
time for its focus, and is in the table above.

A later ceiling swap starts a list here: the page, the date, and what it made
room for. It goes in the table above only when a fault
would have taken the page down anyway, and the PR says which it is.

The other unlisted pages are not negative examples either. They were
one photograph published twice (a second crop, a second attempt, a second
frame of one burst): *Amber Rose in Dappled Light*, *Golden Rose in Full
Bloom*, *Bee Approaching an Amber Rose*, *Herring Gull Portrait*, *The National
Maritime Museum*, *Pigeon on the Café Tray*, *The Valve Towers*, *Marabou at the Carcass* (Dermot's call: the third frame
of one carcass beside *Lappet-faced Vultures* and *Watching the Vultures*),
*The Watch* (Dermot's call, 4 November 2026: the same three lions in the same
framing as *The Yawn*, two seconds later, and the yawn is the moment) and
*Flamingos Feeding* (the same feeding pair in the same light as *Almost Symmetry*, which
stays for the swallow and because it cuts no bird at the edge). What they
teach is the no-duplicates rule, not where the bar is. Keep the table current:
a quality unlisting adds a row in the same change, with the fault named.

**Find these by counting, not by hunch** (22 September 2026). Asked which pages
were worth the same look as the gulls, I guessed from album names and guessed
wrong: Dalkey Island and Great Saltee turned out near the bottom. The check that
works is to walk every subject page and ask what share of it comes from a single
album, then look at the top of that list — the Kenya trip supplies the most
concentrated pages, Aircraft is 4 of 4 from one air show, Birds of Prey 8 of 9
from one Mara outing. **Concentration is a prompt to look, not a verdict**: of the
eleven pages over half, Winter, Elephants, Birds in Flight, Antelope and Martello
Towers were clean, and Aircraft's two Mustang stacks are two pictures because one
is a flowing arc at even scale and the other puts a single aircraft huge in frame.
Four pairs did come out of it, read the same way as the herring gulls — one scene,
two frames, one tighter — and three were unlisted: *Bee Approaching an Amber Rose*
(the same rose and the same bee, which crawls onto the stamens between frames),
*The Valve Towers* and *The National Maritime Museum*. **The fourth stayed, and
why it stayed is the rule worth keeping.** *The Coalition* is the same two lions
in the same grass as *Lion Portrait at Dusk* and is flat and underexposed beside
it — but it carries `selected: true`, and Dermot left it listed: **a `selected:`
flag is a taste call and outranks a technical read against the frame**, and it is
the only photograph on the site showing two males together, which is what the word
means. **That shield was lifted on 25 October 2026** (Dermot, verbatim:
*"selected can be reviewed unless clearly an award winner"*). A `selected:` photo
now goes through the thinning pass and the minimum on the same tests as any
other, and the flag comes off if it is unlisted. Only an `award:` page is exempt,
because an award winner is never unlisted. Check for `selected:` before proposing
an unlisting and say so in the PR when it is there. *The Coalition* stayed listed
on his earlier word until 3 November 2026, when Dermot judged it too similar to
*The Watch* (the same coalition, 13 minutes earlier, with more light) and it was
unlisted (commit edcff74a); *The Watch* was unlisted in turn for *The Yawn* on
4 November. Note
the shape of the bee one:
the plain version of that rose was already unlisted in the roses pass, and the
bee frame survived only because it sat on a different page — **a thinning pass
cleans the page it is looking at, not the frame**, so a scene can survive on a
second page it also carries.

**A burst of related near-duplicates is material, not a problem** (23
August 2026). Where several frames of a burst combine in interesting ways,
stacking composites and small GIFs are allowed and *encouraged* — the burst
stacks (*Nine Mustangs over Bray*, *Three Suns over the Mara*) are the
worked examples of the stacking half. The no-duplicates rule still governs
the individual frames: never the burst spread across several pages.

**The combination and the best single frame may both go up when they are
different pictures** (Dermot, 18 December 2026: *"Both is allowed when they
are different pictures"*). A stack or panel in Creative can sit beside the
burst's best frame on its own page in its own genre, because the
no-duplicates rule is about the same picture twice, not about one frame
being reused inside a different picture. The test is whether the
combination shows something the single frame cannot: travel across the
scene, a sequence, a change between frames. A panel that only repeats the
single frame's moment is still a duplicate. Each picture clears the bar on
its own.

**Near-duplicates: the three grounds for a second page** (Dermot's ruling,
11 September 2026). Two versions of one raw may each have a page on any one
of these, each sufficient by itself:

1. **Different competition awards** — each version placed somewhere, and an
   awarded page must show the exact version that won.
2. **Mono versus colour** — a monochrome edit and a colour edit are two
   pictures, at the same crop or not.
3. **A very different composition** — a crop that changes what the picture
   is about, not a trim.

Outside those three, the no-duplicates rule holds: the same frame at two
sizes, a light recrop, or a burst spread across pages is one page. Each
version still clears the site's floor on its own merits. **The worked example
of the rule catching something already published** is *Herring Gull Portrait*
and *Herring Gulls Resting on the Rock* (22 September 2026): the same herring
gull in the same pose on the same lichen ridge, same companion behind, same
weed at the right edge, the second a tighter crop of the first. The companion's
head has turned between them, so they are two frames of one burst rather than
one file cropped twice — the same answer either way. Dermot kept the tighter
crop, where the black-and-white wingtip becomes the incident and the companion
reads as a bird instead of a white lump; *Herring Gull Portrait* is unlisted and
keeps its URL. **The second instance came the same day**: *Table for One* and
*Pigeon on the Café Tray* are the same pigeon on the same tray on the same
table, a crop apart. *Table for One* stays — the empty seats and the cobbles
are what make it a joke rather than a bird portrait, and it is the Birds
champion — and *Pigeon on the Café Tray* is unlisted. **Two frames that differ only in how far in you cropped are one
photograph**, and the cue that found this one was a subject page showing five
frames from a single afternoon side by side — worth doing deliberately when one
outing dominates a page. A GIF has no precedent on the
site yet — before the first one, check the pipeline actually carries `.gif`
(the `image:` field, Eleventy passthrough, and `photo.njk`) rather than
assuming it.

## Which model does which work

Dermot's direction, 11 October 2026, matching the rule of the same day in
`star-rangers`'s `CLAUDE.md`. Opus is the default here; Fable's quota is
the one he runs out of.

- **Opus: taste and judgement.** Best-in-group comparisons, subject
  champions (ties still go to him), the mono gate, near-duplicates and
  proposed unlistings, subject and competition tagging, alt text checked
  against the frame, the people check, and review of anything a subagent did.
- **Fable: the notes under a photograph, when needed.** A note is short
  prose in the withholding voice (*Notes on a photograph*, and `STYLE.md`),
  which is the one kind of work here that Fable is kept for. Use it for a
  note that needs the voice, not for a mechanical edit to an existing note.
- **Sonnet: work the validator or `npm test` checks.** Validator failures,
  BOM fixes, `location` and `album` spelling, template and Eleventy changes,
  `lib/derivations.js` with its tests, and counts across the photo files.
  Delegate it to a subagent with a clear brief; Opus reviews the diff and
  approves it, and it merges when CI is green.
- **Opus approves a Sonnet or Haiku subagent's work and escalates as
  needed** (Dermot, 11 October 2026): a judgement Opus should not make alone
  goes to Fable where one is available, otherwise to Dermot directly as
  choices. Taste calls that are his by this file's own rules stay his.
  Haiku may also work under a Sonnet subagent, its searches and summaries
  feeding Sonnet's job as input; approval still comes from Opus, never from
  Sonnet.

A subagent runs on its parent session's model unless the call names
another, so name the model on every delegation. No model in a cloud session
can start from the originals on `F:`; that stays a `needs-desktop` step.

**Haiku makes no edits here** (Dermot, 11 October 2026); it may run
read-only searches. **The Chrome extension runs on Opus** for anything that
signs in, submits or posts (a Pixoroo submission is the usual case), on
Sonnet for read-only browsing such as checking `/version.txt`, and never on
Haiku: it acts in Dermot's own Chrome with his sign-ins, and a web page can
carry text written to steer the model.

## Work that needs the desktop

A Claude Code cloud session has this repository in a fresh container and
nothing else of Dermot's. It cannot read `F:\` (his photographs, the working
folder and its TODO lists), the local memory store, or a key that lives only
on his Windows machine, and the GitHub path it pushes through cannot publish
tags. **When a piece of work stops at one of those limits, the step that is
left gets an issue here labelled `needs-desktop`**, saying what is owed, the
exact command or file where it is known, and anything it waits on. A sentence
in a pull request body or in a session's closing report is not a record,
because nothing reads those again (added 5 October 2026 at Dermot's
direction, after a release tag in `star-rangers` sat unpushed for three days
with a sentence in a merged pull request as the only note that it was owed).

**Connection details stay off GitHub** (Dermot, 1 November 2026,
verbatim: *"Some connection details should only be kept locally on the
desktop or privately within Claude but never in the public GitHub repos"*,
applied here at his word the same day; the rule is also in
`star-rangers`'s `CLAUDE.md`). Which browser profile or account a tool runs
under, how the desktop signs in to a service, the plan or subscription
behind a tool, its limits, quotas and reset dates, and the paths of synced
or account-held folders on his machine are kept on his desktop or in
Claude's private memory, never in a commit, a pull request, an issue or a
comment here. What may be written is a tool's or service's name (Pixoroo,
cPanel), that a step needs the desktop, and the `F:\` card folders, which
are a local drive and name no account. A cloud session that is told a
connection detail uses it in the session and says it was not written down;
a `needs-desktop` issue that owes one says only that a local note is owed.
Removing a detail later does not take it back, since git history keeps it.

A desktop session lists the whole queue, across every repository, with
`gh search issues --owner dermot-r-cochran --label needs-desktop --state open`.
It checks the queue when it starts work, does what it can, and closes each
issue with a line saying what was done.

Two limits on what goes in. Issues here are publicly readable, so nothing
personal goes in one. And a decision that is Dermot's (which frame, which
crop, whether a photograph belongs on the site) is not a desktop step: it
stays in the pull request that names it and does not take this label.

In this repository the usual case is **the source frame**. The NEFs, the card
folders and the competition masters are on `F:\` (*Source material* above),
so adding a photograph, re-cropping from the original or developing again
from the RAW starts there. A cloud session can change a page, a note, a tag
or a template; it cannot produce or replace an image file from the original.
Name the frame number and the folder if they are known.

## Related repositories

Four other repositories of Dermot's read from this one, and none writes to it
(added 29 September 2026, after a session had to discover the second game by
listing his repositories: nothing here named it; the fourth reader was added
the same day, having been missed by the first pass even though this file
already told its story under *Verifying and shipping*). Each CLAUDE.md names
its own neighbours; the whole map of the account's public repositories is
`RELATED-REPOSITORIES.md` in `dermot-r-cochran/star-rangers`. This section is
the part a session here needs, so a change here can be checked against what
consumes it.

- **`dermot-r-cochran/star-rangers`** shares five byte-identical deploy scripts
  with this repo (see *Verifying and shipping*), and its
  `scripts/build-photo-catalogue.js` builds a committed catalogue of the
  photographs here from a sibling checkout, so its site can offer Dermot's own
  frames before generating an image. A retitle or unlisting here is invisible
  to that catalogue until it is rebuilt.
- **`dermot-r-cochran/photo-safari-tutorial-game`** — *Photo Safari*, a
  one-file tutorial game about wildlife photography, served at
  https://dermot-r-cochran.github.io/photo-safari-tutorial-game/ from its
  `main`. Its `images/` holds copies of this site's frames at site size (26 at
  the time of writing), shown after a stop as the frame the lesson was learned
  on, under this repository's CC BY-NC-ND terms rather than its own licence.
- **`dermot-r-cochran/photo-safari-range`** — *Photo Safari Range*, the
  tutorial's sibling: a one-file arcade where the shutter follows the subject,
  served at https://dermot-r-cochran.github.io/photo-safari-range/ from its
  `main`. Same arrangement: copies of this site's frames (57 at the time of
  writing), shown beside the player's plate as a comparison, under this
  repository's photo licence.
- **`dermot-r-cochran/applied-statistics-for-AI-engineers`** — a one-file
  statistics course whose two real datasets are built from this repository.
  Reference Set 2 is real frames with real EXIF and a real kept-or-not
  ground truth; Reference Set 3 crosses the `subjects:` tags on 179 listed
  photographs with two crude rules over the `alt` text, rebuilt by its
  `tools/build-reference-set-3.js` from a sibling checkout of this repo. The
  alt text itself never ships there (these pages are CC BY-NC-ND, that
  repository CC BY 4.0). Building it is how the three BOM-marked pages were
  found. A retag, a rewritten alt or an unlisting here changes what a rebuild
  produces, and its lessons quote figures from the committed csv, so a
  rebuild there is a deliberate act with its own check, not a side effect.
- **`dermot-r-cochran/dermot-cochran-films`**: short films at
  films.dermotcochran.com, made from Dermot's photographs with motion generated
  by Grok and music by MyTunes. Added 19 December 2026 and recorded on issue
  #421. It is kept apart so that this site's rule, that a photograph's main
  subject is never generated, stays untouched: nothing it makes comes here.
  The frames it sends to Grok are Dermot's own originals that meet his criteria
  of 20 December 2026, always at site size. Being published here is no longer
  required; this site's bar serves as the quality bar. Its film pages link the
  photo pages here where a frame has one, so a retitled or unlisted photograph
  can break a link there. It copies no files from this
  repository.

Two consequences for work here. The games copy files rather than link pages,
so nothing they do can break on a change in this repository, and nothing here
needs to wait for them; but a photograph that is unlisted or re-edited here
stays as it was in their `images/` until someone copies it again, so say so in
the PR when a frame they carry changes. And the About page names both games
(since PR #236); if a fifth consumer arrives, it joins this list and, where a
reader would care, that paragraph.
