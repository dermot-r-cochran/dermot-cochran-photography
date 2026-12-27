// The site's derived facets, extracted verbatim from .eleventy.js so the
// logic is unit-testable (test/derivations.test.js) without booting Eleventy
// — the same move star-rangers made with lib/classify-content.js on
// 2026-08-24. .eleventy.js remains the only production consumer.

// Standalone letters that aren't base+diacritic compositions, so NFD
// normalization below doesn't decompose them (unlike o-with-diaeresis,
// which splits into "o" + a combining mark that the ASCII strip removes).
// Scandinavian place names are common enough in this site's location/album
// fields (Sonderga, etc.) to need these spelled out explicitly.
const SLUG_LETTER_MAP = { "\u00f8": "o", "\u00d8": "o", "\u00e5": "a", "\u00c5": "a", "\u00e6": "ae", "\u00c6": "ae", "\u00f0": "d", "\u00d0": "d", "\u00fe": "th", "\u00de": "th", "\u00df": "ss" };

function slugify(value) {
  return String(value)
    .replace(/[\u00f8\u00d8\u00e5\u00c5\u00e6\u00c6\u00f0\u00d0\u00fe\u00de\u00df]/g, (ch) => SLUG_LETTER_MAP[ch])
    // Decompose remaining accented letters (e.g. o with diaeresis -> "o" +
    // a combining mark) so the base letter survives the ASCII-only strip
    // below instead of the whole character just vanishing - without this,
    // "Malmo" (plain) and the accented spelling collide on the same slug,
    // and "<accented city>, Sweden" collapses to "-sweden" with the city
    // name gone.
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// Country is derived from `location` rather than stored in front matter, so
// there is nothing extra to write per photo and nothing that can drift out of
// sync. The convention is "Place, Country" - sometimes with an intermediate
// region, e.g. "Enkewa, Maasai Mara, Kenya" - so the country is the last
// comma-separated segment. A location with no comma is taken to be a country
// in its own right.
//
// Open water has no country. Those locations are listed here explicitly rather
// than guessed at, because there is no way to tell "Baltic Sea" from a
// single-word country name by inspection.
const AT_SEA_LOCATIONS = new Set(["Baltic Sea"]);

function countryOf(location) {
  if (!location) return null;
  const value = String(location).trim();
  if (AT_SEA_LOCATIONS.has(value)) return "At sea";
  const segments = value.split(",").map((part) => part.trim()).filter(Boolean);
  return segments.length ? segments[segments.length - 1] : null;
}

// Wild vs cultivated is derived from the competitions tagging rather than
// stored, for the same reason country is: the information is already there and
// already load-bearing, so a separate field could only drift out of sync.
//
// IPF-Nature's ruleset bans cultivated plants and ornamental gardens outright,
// so the presence of that tag IS the "wild" marker - a rose from St Anne's
// rose garden can never carry it, and a thistle growing in a field always can.
//
// It is a strict binary: every photo in scope is Wild or Cultivated, never
// both and never an in-between.
//
// The scope is plants and natural subjects: Nature and Macro only (Dermot's
// ruling, 24 September 2026). Animals were in scope until then, filed Wild by
// category, and that put the row on every Wildlife page to repeat what the
// category already said - 89 pages, none of them sorted by it. "Cultivated"
// is a word for plants: the animal version of the question is wild, captive
// or domestic, and the category rules already answer it (pure wildlife ->
// Wildlife, free-living in a built setting -> Urban Wildlife, captive or any
// hand of man -> Documentary). A zoo animal labelled Cultivated would read
// oddly and one labelled Wild would be false, so animals have no bucket here.
//
// Within that scope the tag is exact, because IPF-Nature is a COMPOUND test -
// wild AND no human element AND not cultivated AND not feral - and for a plant
// the only realistic way to fail it is cultivation. (For an animal it usually
// fails on a vehicle track or a building in frame, which is one more reason the
// tag was never the animal signal.) A Nature frame with an animal in it, such
// as a hoverfly on a thistle, is labelled by the plant, which is the reading
// the tag already gives.
//
// Every other category is out of scope and appears in neither bucket -
// asking whether the Ha'penny Bridge is cultivated is not a question.
//
// The facet follows the MAIN SUBJECT, not the setting and not the tag
// (Dermot's ruling, 8 October 2026, on Brackets at the Root: a wild fungus
// on a planted tree in an arboretum, with a gravel path in frame). The tag
// cannot be carried there for a reason that is not cultivation - the path is
// a human element - so the derivation alone would file a wild organism as
// Cultivated. `wild_or_cultivated: Wild` (or Cultivated) in front matter
// states the subject's own case and wins. `wild_or_cultivated: Not applicable`
// is for a Nature page with no plant or fungus in it at all, such as the moon
// (Dermot, 26 December 2026, on Christmas Eve Moon): it gets no row and is in
// neither bucket. The validator accepts only those three values, and only on
// a Nature or Macro page. Everything without the field keeps the tag rule.
function wildOrCultivated(data) {
  if (data.category !== "Macro" && data.category !== "Nature") return null;
  if (data.wild_or_cultivated === "Not applicable") return null;
  if (data.wild_or_cultivated === "Wild" || data.wild_or_cultivated === "Cultivated") return data.wild_or_cultivated;
  return (data.competitions || []).includes("IPF-Nature") ? "Wild" : "Cultivated";
}

// Natural / Altered / Built describes the ENVIRONMENT a photograph was made
// in - never the subject standing in it (Dermot's wording, 15 August 2026, and
// the distinction the whole facet turns on). "Natural" here means natural
// *environment*, not natural *subject*. Documentary already carries whether
// people or their works are present.
//
// The Mara is the Mara whether or not a balloon is crossing it, which is why
// "Balloon over the Mara" and "Watching Lions at Dusk" are Natural. By the same
// reading the Bray air-display frames are Natural too: sky and cloud are a
// natural environment, and a Mustang is emphatically not a natural subject.
// Reading "Natural" as a claim about the subject is the specific mistake this
// comment exists to prevent - those three were first filed Built on exactly
// that error, which could not be reconciled with the balloon.
//
// Three values, not two, because the most interesting third of this portfolio
// sits between them. A reservoir is a manufactured thing that looks like a
// lake; a groyne is timber imposed on a beach; a birch avenue is a wood someone
// planted in rows. Forcing those either way discards what the photograph is
// about. ALTERED is natural ground shaped by human hand.
//
// The line that keeps Altered from eating the world: it means VISIBLE HUMAN
// WORKS IN THE LANDSCAPE, never human causation. "The Drowned Forest" is
// Natural - Lake Naivasha rose and the trees died, and nobody built anything
// there - even though the rise may well be anthropogenic in origin. On a
// causation test the Dublin Mountains would fail too, their heather being
// burned and grazed to keep it heather. This mirrors IPF-Nature, which bans
// human elements in frame rather than human influence.
//
// Unlike wildOrCultivated this is not a strict binary with an out-of-scope
// null: "is the Ha'penny Bridge cultivated" is a category error, whereas "is
// Bohernabreena natural or built" has the real answer "both".
//
// Most of it derives. An explicit `setting:` in front matter always wins and is
// needed only for Landscape, Documentary and Creative, where the category
// cannot tell you. A photo with neither a default nor an override returns null
// and simply does not appear - deliberately, so a missing judgement surfaces as
// absence rather than as a confident wrong answer.
// MIXED (added 24 August 2026, Dermot's direction: "a new category for
// photos where the environment is mixed or unsure") is the explicit judgement
// that the frame's environment cannot be filed cleanly as one of the other
// three - genuinely mixed ground, or a call that resists being made. It is a
// RECORDED judgement, which is what separates it from an absent `setting:`:
// absence still means "not yet judged" and still keeps the photo off
// /natural-or-built/, exactly as before.
const SETTINGS = ["Natural", "Altered", "Built", "Mixed"];
function naturalOrBuilt(data) {
  if (data.setting) return SETTINGS.includes(data.setting) ? data.setting : null;
  if (data.category === "Architecture" || data.category === "Urban Wildlife") return "Built";
  if (["Wildlife", "Nature", "Macro"].includes(data.category)) return "Natural";
  // An IPF-Nature tag asserts no human element anywhere in frame, which settles it.
  return (data.competitions || []).includes("IPF-Nature") ? "Natural" : null;
}

// Subject nesting, declared once (Dermot, 21 September 2026). A kind sits
// inside a wider kind, and the wider page rolls the narrower one up: a
// photograph tagged Lions appears on the Wild Cats page without being tagged
// Wild Cats. Before this the hierarchy was encoded by tagging both, which is
// what grew `Birds` to 51 photographs - a quarter of the site - before it was
// split. Tag the narrowest kind that fits; the parent is implied, and tagging
// both is redundant and rejected by scripts/validate-photos.js.
const SUBJECT_PARENTS = {
  Blossom: "Trees",
  "Garden Flowers": "Flowers",
  Gulls: "Seabirds",
  Lions: "Wild Cats"
};

// Retired subjects (Dermot's ruling, 4 December 2026). A subject that leaves
// the vocabulary keeps its URL, the same rule as pages-are-never-removed and
// `unlisted:` (11 September 2026): the old /subjects/<slug>/ still builds, with
// `noindex`, in no list and no sitemap, and points the visitor to the subjects
// that now hold its photographs. Search Console showed these four as 404s
// before this. Retiring a subject adds it here in the same change. The slug is
// stored, not recomputed, because the URL must stay fixed even if `slugify`
// changes; scripts/validate-photos.js fails a retired name that is back in the
// vocabulary, a successor that is not, a slug that collides, and a bad date.
const RETIRED_SUBJECTS = {
  "Big Five":        { slug: "big-five",        retired: "2026-09-21", successors: ["Elephants", "Lions", "Rhinos", "Buffalo", "Wild Cats"] },
  "Skies and Cloud": { slug: "skies-and-cloud", retired: "2026-09-21", successors: ["Cloud", "Storms", "Sunrise and Sunset"] },
  "Coast and Sea":   { slug: "coast-and-sea",   retired: "2026-09-21", successors: ["Coast", "Sea"] },
  "Bees":            { slug: "bees",            retired: "2026-11-23", successors: ["Insects"] }
};

// Related pages that are not nested (22 September 2026). `Birds` is the
// residual term since the split of 21 September - the birds no kind covers -
// and deliberately not a parent, because rolling the kinds back up would put
// it at about 51 photographs again. That left a visitor who arrived at Birds
// seeing nine photos with no sign that forty more were a click away. A
// see-also line links the pages without re-inflating the one it sits on.
// Listed in the order they render; scripts/validate-photos.js fails any name
// outside the subject vocabulary, since a stale one would be a dead link.
// Flowers got the same line the same day: Blossom sits inside Trees, not
// Flowers, so a flowering tree is a click away rather than on the page, and
// Garden Flowers - nested inside Flowers, so already on it - is linked as the
// narrower view.
const SUBJECT_SEE_ALSO = {
  Birds: ["Birds of Prey", "Seabirds", "Waterbirds", "Waders", "Cormorants", "Pigeons and Doves", "Birds in Flight"],
  // Waterbirds reached 22 on 7 October 2026 and was split the same way Birds
  // was: Waders and Cormorants are sibling kinds, not nested, so the page
  // that was over the ceiling does not roll them back up. Cormorants sit on
  // the sea as often as on a lake, so Seabirds links them too.
  Waterbirds: ["Waders", "Cormorants"],
  Seabirds: ["Cormorants"],
  Flowers: ["Garden Flowers", "Blossom"],
  // Trees reached 21 on 27 December 2026. Five of them were also Acacias, so
  // Acacias became a sibling kind, the shape Waders took.
  Trees: ["Acacias"]
};

// Every subject a photograph belongs to: the ones it carries plus the wider
// kinds those sit inside, in order and without duplicates. Loop-guarded, so a
// mistake in SUBJECT_PARENTS cannot hang the build.
function subjectsWithParents(subjects) {
  const out = [];
  for (const subject of subjects || []) {
    let current = subject;
    const seen = new Set();
    while (current && !seen.has(current)) {
      seen.add(current);
      if (!out.includes(current)) out.push(current);
      current = SUBJECT_PARENTS[current];
    }
  }
  return out;
}

// Groups a "photos" collection into { key, slug, items } buckets, sorted by
// key - drives the paginated archive templates (src/category, src/location,
// src/year, src/albums, src/country, src/subjects) via
// `pagination: { data: "collections.photo<Field>" }`.
//
// `keyOf` takes either a front-matter field name or a function of the photo's
// data, which is what lets country be a derived grouping.
function groupPhotosBy(photos, keyOf) {
  const extract = typeof keyOf === "function" ? keyOf : (data) => data[keyOf];
  const groups = new Map();
  for (const photo of photos) {
    // A list value (the `subjects:` field) files the photo under every
    // entry. Every other axis is single-valued: album and location are
    // exclusive by meaning, subjects overlap by meaning.
    const value = extract(photo.data);
    const keys = Array.isArray(value) ? value : [value];
    for (const key of keys) {
      if (!key) continue;
      const slug = slugify(key);
      if (!groups.has(slug)) groups.set(slug, { key, slug, items: [] });
      groups.get(slug).items.push(photo);
    }
  }
  const sorted = Array.from(groups.values()).sort((a, b) => String(a.key).localeCompare(String(b.key)));
  const order = keyOf === "album" ? byCaptureTime : byStanding;
  for (const group of sorted) group.items = order(group.items);
  return sorted;
}

// The order of photographs inside an archive page (Dermot, 13 December 2026).
// Before this the items followed Eleventy's input order, which falls back to
// file dates and so differed between machines.
//
// An album is one outing, so it runs in shooting order: the day read as it
// happened. `taken:` is the camera's own time from the source frame. Unless
// every photo in the album has one, the album falls back to `order` (the
// sequence photos joined the site, usually one batch per outing), so a single
// missing time can never shuffle a half-dated album.
function byCaptureTime(items) {
  const dated = items.every((p) => p.data.taken);
  return [...items].sort((a, b) =>
    dated
      ? String(a.data.taken).localeCompare(String(b.data.taken)) || (a.data.order || 0) - (b.data.order || 0)
      : (a.data.order || 0) - (b.data.order || 0)
  );
}

// Every other archive mixes outings, so the strongest recorded frames lead:
// awarded, then Selected, then the rest; newest on the site first in each
// tier. Only what the page records decides it, never a judgment made here.
function standing(data) {
  if (data.award) return 0;
  if (data.selected) return 1;
  return 2;
}
function byStanding(items) {
  return [...items].sort((a, b) =>
    standing(a.data) - standing(b.data) || (b.data.order || 0) - (a.data.order || 0)
  );
}

// The photograph an archive page offers when shared (its og:image): the
// strongest recorded frame by the same standing, whatever order the page
// shows its tiles in.
function sharePhoto(items) {
  return byStanding(items)[0];
}

// The Gallery in year sections (Dermot's ruling 4 on #383, 13 December 2026):
// newest year first, and inside a year the photos newest on the site first,
// so the page opens on recent work. A photo with no year (the validator
// requires one, so this is defensive) is left out rather than given a heading
// of its own.
function galleryByYear(photos) {
  const years = new Map();
  for (const photo of photos) {
    const year = photo.data.year;
    if (!year) continue;
    if (!years.has(year)) years.set(year, []);
    years.get(year).push(photo);
  }
  return [...years.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, items]) => ({ year, items: [...items].sort((a, b) => (b.data.order || 0) - (a.data.order || 0)) }));
}

// A photo page's previous and next photograph in Gallery order (issue #383,
// Navigation). This is what the page carries in its HTML, for a visitor who
// arrives from outside a set or without scripts; js/photo-nav.js replaces it
// with the set the visitor came from (Selected, an album, a subject page...).
// An unlisted page is in no list, so it has no neighbours: null.
function galleryNeighbours(photos, url) {
  const order = galleryByYear(photos).flatMap((section) => section.items);
  const i = order.findIndex((photo) => photo.url === url);
  if (i === -1) return null;
  return { prev: order[i - 1] || null, next: order[i + 1] || null };
}

// The Albums index in sections (Dermot's ruling 5 on #383, 13 December 2026:
// a cover per album, grouped by trip). An album's name ends in its month
// ("Amboseli, October 2025"), so the index runs year by year, newest first.
// Inside a year, albums taken outside Ireland in the same month are one trip
// and sit together under the trip's countries and month: the four Kenya
// parks of October 2025, the five Scandinavian cities of May 2026. Every
// other album of the year follows, newest month first. An album whose name
// carries no month (a place followed across visits, such as "Farmleigh,
// Dublin") goes in a last section of its own. Each album's cover is its
// sharePhoto, the frame its page offers when shared.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];
const HOME_COUNTRY = "Ireland";

function albumMonth(key) {
  const match = /(?:^|, )([A-Z][a-z]+) (\d{4})$/.exec(String(key));
  if (!match || !MONTHS.includes(match[1])) return null;
  return { year: Number(match[2]), month: MONTHS.indexOf(match[1]) + 1, label: `${match[1]} ${match[2]}` };
}

function listCountries(names) {
  const sorted = [...names].sort();
  return sorted.length <= 1 ? sorted.join("") : `${sorted.slice(0, -1).join(", ")} and ${sorted[sorted.length - 1]}`;
}

function albumSections(albums) {
  const years = new Map();
  const undated = [];
  for (const album of albums) {
    const when = albumMonth(album.key);
    const countries = new Set(album.items.map((photo) => countryOf(photo.data.location)).filter(Boolean));
    const entry = { album, when, countries, cover: sharePhoto(album.items) };
    if (!when) { undated.push(entry); continue; }
    if (!years.has(when.year)) years.set(when.year, []);
    years.get(when.year).push(entry);
  }
  const newestMonthFirst = (a, b) => b.when.month - a.when.month || String(a.album.key).localeCompare(String(b.album.key));
  const sections = [...years.entries()].sort((a, b) => b[0] - a[0]).map(([year, entries]) => {
    const abroad = new Map();
    for (const entry of entries) {
      if (entry.countries.has(HOME_COUNTRY)) continue;
      if (!abroad.has(entry.when.month)) abroad.set(entry.when.month, []);
      abroad.get(entry.when.month).push(entry);
    }
    const trips = [...abroad.entries()]
      .filter(([, group]) => group.length >= 2)
      .sort((a, b) => b[0] - a[0])
      .map(([, group]) => {
        const countries = new Set(group.flatMap((entry) => [...entry.countries]));
        countries.delete("At sea");
        return { title: `${listCountries(countries)}, ${group[0].when.label}`, albums: group.sort(newestMonthFirst).map(strip) };
      });
    const inTrip = new Set(trips.flatMap((trip) => trip.albums.map((a) => a.album)));
    const rest = entries.filter((entry) => !inTrip.has(entry.album)).sort(newestMonthFirst).map(strip);
    return { title: String(year), trips, albums: rest };
  });
  if (undated.length) {
    sections.push({
      title: "Across visits",
      trips: [],
      albums: undated.sort((a, b) => String(a.album.key).localeCompare(String(b.album.key))).map(strip)
    });
  }
  return sections;
}
function strip(entry) {
  return { album: entry.album, cover: entry.cover };
}

// An album's meta description (Dermot's ruling 8 on #383, 13 December 2026):
// factual, for search results only, nothing added to the page. The album's
// name already carries the place and the month; the count and the country
// (when every photo shares one) are what a searcher cannot see from the title.
function albumDescription(group) {
  const n = group.items.length;
  const countries = new Set(group.items.map((photo) => countryOf(photo.data.location)).filter(Boolean));
  const only = countries.size === 1 ? [...countries][0] : null;
  const where = !only ? "" : only === "At sea" ? ", taken at sea" : `, taken in ${only}`;
  return `${group.key}: ${n} photograph${n === 1 ? "" : "s"} by Dermot R. Cochran${where}.`;
}

// Homepage slideshow: one slide per album, capped at SLIDESHOW_CAP (10), so a
// run of same-shoot uploads (all sharing one album) can't crowd out the rest
// of the portfolio. `featured` photos are curated slides: they take slots
// first (and lead the rotation), up to FEATURED_CAP (7), and within an album
// a featured photo represents it instead of the newest one. `featured: <n>`
// fixes a slide's position (1 opens); `featured: true` slides follow the
// numbered ones, newest first. The remaining slots - at least three, so
// recent work always shows (Dermot, 6 December 2026) - go to the newest
// photo from each not-yet-shown album.
const SLIDESHOW_CAP = 10;
const FEATURED_CAP = 7;
function selectHomepagePhotos(photos) {
  const newestFirst = [...photos].sort((a, b) => (b.data.order || 0) - (a.data.order || 0));
  const featuredRank = (photo) =>
    typeof photo.data.featured === "number" ? photo.data.featured : Infinity;
  const seenAlbums = new Set();
  const picks = [];
  const take = (candidates, limit) => {
    for (const photo of candidates) {
      if (picks.length >= limit) return;
      if (seenAlbums.has(photo.data.album)) continue;
      seenAlbums.add(photo.data.album);
      picks.push(photo);
    }
  };
  take(
    newestFirst
      .filter((photo) => photo.data.featured)
      .sort((a, b) => featuredRank(a) - featuredRank(b)),
    FEATURED_CAP
  );
  take(newestFirst, SLIDESHOW_CAP);
  return picks;
}

// `unlisted: true` keeps a photo's page (and so its URL) but takes it out of
// every collection: the gallery, the archives, the subjects pages, the
// homepage slideshow, Selected, and the sitemap. It exists because pages are
// never removed or renamed once published (Dermot's ruling, 11 September
// 2026: an outside link may point at them), so this is the only way a photo
// stops showing. Only the literal `true` counts; the validator enforces the
// shape so a quoted "true" or a 1 cannot silently list or unlist a photo.
function isListed(data) {
  return data.unlisted !== true;
}

function listedPhotos(photos) {
  return photos.filter((photo) => isListed(photo.data));
}

// "Also from this moment" (Dermot, 18 December 2026). A single frame and the
// stack or panel built from its burst may both have pages when they are
// different pictures, and each links to the other. Pages that belong together
// carry the same `moment:` key; this returns the OTHER listed pages with that
// key, in the order they joined the site. Unlisted pages never appear: a link
// from a listed page would make them discoverable again, which is the one
// thing `unlisted:` exists to stop. No key, no siblings.
function momentSiblings(photos, moment, url) {
  if (!moment) return [];
  return listedPhotos(photos || [])
    .filter((photo) => photo.data.moment === moment && photo.url !== url)
    .sort((a, b) => (a.data.order || 0) - (b.data.order || 0));
}

module.exports = {
  AT_SEA_LOCATIONS,
  FEATURED_CAP,
  SLIDESHOW_CAP,
  SETTINGS,
  SUBJECT_PARENTS,
  SUBJECT_SEE_ALSO,
  RETIRED_SUBJECTS,
  albumDescription,
  albumSections,
  countryOf,
  galleryByYear,
  galleryNeighbours,
  groupPhotosBy,
  isListed,
  listedPhotos,
  momentSiblings,
  naturalOrBuilt,
  selectHomepagePhotos,
  sharePhoto,
  slugify,
  subjectsWithParents,
  wildOrCultivated
};
