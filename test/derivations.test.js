// Unit tests for lib/derivations.js — the derivation rules that regress
// silently: a branch-order change in naturalOrBuilt or a slideshow-selection
// tweak alters where photos file with no build failure and no visible error.
// Built-in node:test, no new dependencies; run via `node --test test/` (part
// of `npm test`).
const test = require("node:test");
const assert = require("node:assert/strict");

const {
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
  SUBJECT_SEE_ALSO,
  RETIRED_SUBJECTS,
  wildOrCultivated
} = require("../lib/derivations.js");

// A minimal photo-shaped object: the functions only ever read `data`.
const photo = (data) => ({ data });

test("countryOf takes the last comma-separated segment", () => {
  assert.equal(countryOf("Maasai Mara, Kenya"), "Kenya");
  assert.equal(countryOf("Enkewa, Maasai Mara, Kenya"), "Kenya");
});

test("countryOf treats a comma-free location as a country in its own right", () => {
  assert.equal(countryOf("Ireland"), "Ireland");
});

test("countryOf survives a trailing comma and blank segments", () => {
  assert.equal(countryOf("Dublin, Ireland,"), "Ireland");
  assert.equal(countryOf("  "), null);
  assert.equal(countryOf(null), null);
});

test("countryOf files listed open water under At sea", () => {
  assert.equal(countryOf("Baltic Sea"), "At sea");
});

test("wildOrCultivated: animals are out of scope, whatever the tags", () => {
  // Plants-only since 24 September 2026: the category already says Wildlife.
  assert.equal(wildOrCultivated({ category: "Wildlife", competitions: ["DCC"] }), null);
  assert.equal(wildOrCultivated({ category: "Wildlife", competitions: ["IPF-Nature", "IPF-Wildlife"] }), null);
  assert.equal(wildOrCultivated({ category: "Urban Wildlife", competitions: [] }), null);
});

test("wildOrCultivated: the front-matter field states the main subject's case and wins", () => {
  // Brackets at the Root, 8 October 2026: a wild fungus with a path in frame
  assert.equal(wildOrCultivated({ category: "Nature", competitions: ["DCC", "WNPA"], wild_or_cultivated: "Wild" }), "Wild");
  assert.equal(wildOrCultivated({ category: "Nature", competitions: ["DCC", "IPF-Nature"], wild_or_cultivated: "Cultivated" }), "Cultivated");
  assert.equal(wildOrCultivated({ category: "Wildlife", competitions: [], wild_or_cultivated: "Wild" }), null);
  assert.equal(wildOrCultivated({ category: "Nature", competitions: ["DCC"], wild_or_cultivated: "wild" }), "Cultivated");
});

test("wildOrCultivated: a Nature page with no plant in it can opt out", () => {
  // Christmas Eve Moon, 26 December 2026: tagged IPF-Nature, but not a plant
  assert.equal(wildOrCultivated({ category: "Nature", competitions: ["DCC", "IPF-Nature"], wild_or_cultivated: "Not applicable" }), null);
});

test("wildOrCultivated: plants are decided by the IPF-Nature tag", () => {
  assert.equal(wildOrCultivated({ category: "Nature", competitions: ["DCC", "IPF-Nature"] }), "Wild");
  assert.equal(wildOrCultivated({ category: "Nature", competitions: ["DCC"] }), "Cultivated");
  assert.equal(wildOrCultivated({ category: "Macro", competitions: [] }), "Cultivated");
});

test("wildOrCultivated: other categories are out of scope, not Cultivated", () => {
  assert.equal(wildOrCultivated({ category: "Architecture", competitions: ["DCC"] }), null);
  assert.equal(wildOrCultivated({ category: "Landscape", competitions: ["IPF-Nature"] }), null);
});

test("naturalOrBuilt: an explicit setting always wins", () => {
  assert.equal(naturalOrBuilt({ category: "Wildlife", setting: "Altered" }), "Altered");
  assert.equal(naturalOrBuilt({ category: "Architecture", setting: "Mixed" }), "Mixed");
});

test("naturalOrBuilt: an invalid setting reads as absence, never a guess", () => {
  assert.equal(naturalOrBuilt({ category: "Landscape", setting: "Urban" }), null);
});

test("naturalOrBuilt: category defaults", () => {
  assert.equal(naturalOrBuilt({ category: "Architecture" }), "Built");
  assert.equal(naturalOrBuilt({ category: "Urban Wildlife" }), "Built");
  assert.equal(naturalOrBuilt({ category: "Wildlife" }), "Natural");
  assert.equal(naturalOrBuilt({ category: "Nature" }), "Natural");
  assert.equal(naturalOrBuilt({ category: "Macro" }), "Natural");
});

test("naturalOrBuilt: IPF-Nature settles the underivable categories", () => {
  assert.equal(
    naturalOrBuilt({ category: "Landscape", competitions: ["IPF-Nature"] }),
    "Natural"
  );
});

test("naturalOrBuilt: no default and no override means absent, not wrong", () => {
  assert.equal(naturalOrBuilt({ category: "Landscape", competitions: ["DCC"] }), null);
  assert.equal(naturalOrBuilt({ category: "Documentary" }), null);
  assert.equal(naturalOrBuilt({ category: "Creative", competitions: [] }), null);
});

test("slugify maps the standalone Scandinavian letters instead of dropping them", () => {
  assert.equal(slugify("Søndergård"), "sondergard");
  assert.equal(slugify("Ærø, Denmark"), "aero-denmark");
});

test("slugify keeps the base letter of composed accents", () => {
  // Without NFD decomposition "Malmö, Sweden" would collapse to "-sweden".
  assert.equal(slugify("Malmö, Sweden"), "malmo-sweden");
  // ...and therefore lands on the same slug as the plain spelling.
  assert.equal(slugify("Malmo, Sweden"), "malmo-sweden");
});

test("groupPhotosBy buckets by slug and sorts by key", () => {
  const groups = groupPhotosBy(
    [photo({ album: "B Album" }), photo({ album: "A Album" }), photo({ album: "B Album" })],
    "album"
  );
  assert.deepEqual(groups.map((g) => [g.key, g.items.length]), [["A Album", 1], ["B Album", 2]]);
  assert.equal(groups[1].slug, "b-album");
});

test("groupPhotosBy runs an album in shooting order when every photo has a time", () => {
  const dusk = photo({ album: "Mara", taken: "2025-10-20T18:40:00", order: 1 });
  const dawn = photo({ album: "Mara", taken: "2025-10-20T06:10:00", order: 2 });
  const [mara] = groupPhotosBy([dusk, dawn], "album");
  assert.deepEqual(mara.items, [dawn, dusk]);
});

test("groupPhotosBy falls back to site order when an album photo has no time", () => {
  const a = photo({ album: "Mara", taken: "2025-10-20T18:40:00", order: 1 });
  const b = photo({ album: "Mara", order: 2 });
  const c = photo({ album: "Mara", taken: "2025-10-20T06:10:00", order: 3 });
  const [mara] = groupPhotosBy([c, b, a], "album");
  assert.deepEqual(mara.items, [a, b, c]);
});

test("groupPhotosBy leads other archives with awarded, then Selected, newest first", () => {
  const old = photo({ year: 2025, order: 1 });
  const fresh = photo({ year: 2025, order: 9 });
  const picked = photo({ year: 2025, selected: true, order: 2 });
  const won = photo({ year: 2025, award: "First place", order: 3 });
  const [y] = groupPhotosBy([old, fresh, picked, won], "year");
  assert.deepEqual(y.items, [won, picked, fresh, old]);
});

test("sharePhoto offers an album's awarded or Selected frame, not its first tile", () => {
  const dawn = photo({ album: "Mara", taken: "2025-10-20T06:10:00", order: 1 });
  const picked = photo({ album: "Mara", taken: "2025-10-20T18:40:00", selected: true, order: 2 });
  const [mara] = groupPhotosBy([picked, dawn], "album");
  assert.equal(mara.items[0], dawn);
  assert.equal(sharePhoto(mara.items), picked);
});

test("galleryByYear runs newest year first, newest on the site first within it", () => {
  const a = photo({ year: 2025, order: 1 });
  const b = photo({ year: 2026, order: 2 });
  const c = photo({ year: 2025, order: 3 });
  const d = photo({ year: 2026, order: 4 });
  const sections = galleryByYear([a, b, c, d]);
  assert.deepEqual(sections.map((s) => s.year), [2026, 2025]);
  assert.deepEqual(sections[0].items, [d, b]);
  assert.deepEqual(sections[1].items, [c, a]);
});

test("galleryNeighbours follows Gallery order and has none for an unlisted page", () => {
  const at = (url, year, order) => ({ url, data: { year, order } });
  const a = at("/photos/a/", 2025, 1);
  const b = at("/photos/b/", 2026, 2);
  const c = at("/photos/c/", 2025, 3);
  const photos = [a, b, c];
  assert.deepEqual(galleryNeighbours(photos, "/photos/b/"), { prev: null, next: c });
  assert.deepEqual(galleryNeighbours(photos, "/photos/c/"), { prev: b, next: a });
  assert.deepEqual(galleryNeighbours(photos, "/photos/a/"), { prev: c, next: null });
  assert.equal(galleryNeighbours(photos, "/photos/unlisted/"), null);
});

test("momentSiblings links the other listed pages of a moment, never unlisted ones", () => {
  const at = (url, data) => ({ url, data });
  const panel = at("/photos/panel/", { moment: "panel", order: 3 });
  const frame = at("/photos/frame/", { moment: "panel", order: 1 });
  const hidden = at("/photos/hidden/", { moment: "panel", order: 2, unlisted: true });
  const other = at("/photos/other/", { moment: "elsewhere", order: 4 });
  const photos = [panel, frame, hidden, other];
  assert.deepEqual(momentSiblings(photos, "panel", "/photos/panel/"), [frame]);
  assert.deepEqual(momentSiblings(photos, "panel", "/photos/frame/"), [panel]);
  assert.deepEqual(momentSiblings(photos, undefined, "/photos/other/"), []);
});

test("albumSections groups a month abroad as a trip, newest year first", () => {
  const p = (album, location, extra = {}) => photo({ album, location, ...extra });
  const photos = [
    p("Amboseli, October 2025", "Amboseli, Kenya"),
    p("Maasai Mara, October 2025", "Maasai Mara, Kenya", { selected: true }),
    p("Maasai Mara, October 2025", "Maasai Mara, Kenya"),
    p("Fernhill, November 2025", "Dublin, Ireland"),
    p("London, August 2026", "London, England"),
    p("Howth, December 2026", "Howth, Dublin, Ireland"),
    p("Farmleigh, Dublin", "Dublin, Ireland")
  ];
  const sections = albumSections(groupPhotosBy(photos, "album"));
  assert.deepEqual(sections.map((s) => s.title), ["2026", "2025", "Across visits"]);
  assert.deepEqual(sections[0].trips, []);
  assert.deepEqual(sections[0].albums.map((a) => a.album.key), ["Howth, December 2026", "London, August 2026"]);
  assert.equal(sections[1].trips.length, 1);
  assert.equal(sections[1].trips[0].title, "Kenya, October 2025");
  assert.deepEqual(sections[1].trips[0].albums.map((a) => a.album.key), ["Amboseli, October 2025", "Maasai Mara, October 2025"]);
  assert.equal(sections[1].trips[0].albums[1].cover, photos[1]);
  assert.deepEqual(sections[1].albums.map((a) => a.album.key), ["Fernhill, November 2025"]);
  assert.deepEqual(sections[2].albums.map((a) => a.album.key), ["Farmleigh, Dublin"]);
});

test("albumDescription gives the count and a shared country", () => {
  const a = photo({ album: "Amboseli, October 2025", location: "Amboseli, Kenya" });
  const b = photo({ album: "Amboseli, October 2025", location: "Amboseli, Kenya" });
  const [g] = groupPhotosBy([a, b], "album");
  assert.equal(albumDescription(g), "Amboseli, October 2025: 2 photographs by Dermot R. Cochran, taken in Kenya.");
  const c = photo({ album: "Scandinavia", location: "Oslo, Norway" });
  const d = photo({ album: "Scandinavia", location: "Malmö, Sweden" });
  const [s] = groupPhotosBy([c, d], "album");
  assert.equal(albumDescription(s), "Scandinavia: 2 photographs by Dermot R. Cochran.");
  const [sea] = groupPhotosBy([photo({ album: "Scandinavia, May 2025", location: "Baltic Sea" })], "album");
  assert.equal(albumDescription(sea), "Scandinavia, May 2025: 1 photograph by Dermot R. Cochran, taken at sea.");
  const [one] = groupPhotosBy([photo({ album: "UCD, July 2023", location: "UCD, Dublin, Ireland" })], "album");
  assert.equal(albumDescription(one), "UCD, July 2023: 1 photograph by Dermot R. Cochran, taken in Ireland.");
});

test("groupPhotosBy drops photos whose key is empty", () => {
  const groups = groupPhotosBy([photo({ album: "" }), photo({})], "album");
  assert.deepEqual(groups, []);
});

test("groupPhotosBy files a list-valued key under every entry", () => {
  // Subjects overlap: one photo lands in several groups, and a group holds
  // every photo that names it, whichever position it sits at in the list.
  const lion = photo({ subjects: ["Wild Cats", "Big Five", "Silhouettes"] });
  const elephant = photo({ subjects: ["Big Five"] });
  const groups = groupPhotosBy([lion, elephant, photo({})], "subjects");
  assert.deepEqual(
    groups.map((g) => [g.key, g.items.length]),
    [["Big Five", 2], ["Silhouettes", 1], ["Wild Cats", 1]]
  );
  assert.deepEqual(groups[0].items, [lion, elephant]);
});

test("groupPhotosBy skips empty entries inside a list and an empty list", () => {
  const groups = groupPhotosBy([photo({ subjects: ["", "Fungi"] }), photo({ subjects: [] })], "subjects");
  assert.deepEqual(groups.map((g) => [g.key, g.items.length]), [["Fungi", 1]]);
});

test("isListed: only the literal true unlists", () => {
  assert.equal(isListed({}), true);
  assert.equal(isListed({ unlisted: true }), false);
  // These shapes are what the validator rejects; until it runs, they must
  // not silently unlist a photo.
  assert.equal(isListed({ unlisted: "true" }), true);
  assert.equal(isListed({ unlisted: 1 }), true);
  assert.equal(isListed({ unlisted: false }), true);
});

test("listedPhotos drops unlisted photos and keeps order", () => {
  const a = photo({ order: 1 });
  const b = photo({ order: 2, unlisted: true });
  const c = photo({ order: 3 });
  assert.deepEqual(listedPhotos([a, b, c]), [a, c]);
});

// Slideshow fixtures: order doubles as identity so failures name the photo.
const slide = (order, album, featured) => photo({ order, album, featured });

test("slideshow with no featured flags is pure recency, one slide per album", () => {
  const picks = selectHomepagePhotos([
    slide(1, "old"),
    slide(2, "mid"),
    slide(3, "mid"),
    slide(4, "new")
  ]);
  assert.deepEqual(picks.map((p) => p.data.order), [4, 3, 1]);
});

test("numbered featured slides lead in position order, then featured:true, then recency", () => {
  const picks = selectHomepagePhotos([
    slide(1, "a"),
    slide(2, "b", true),
    slide(3, "c", 2),
    slide(4, "d", 1),
    slide(5, "e")
  ]);
  assert.deepEqual(picks.map((p) => p.data.order), [4, 3, 2, 5, 1]);
});

test("a featured photo represents its album instead of the album's newest", () => {
  const picks = selectHomepagePhotos([
    slide(1, "shoot", 1),
    slide(2, "shoot"),
    slide(3, "other")
  ]);
  assert.deepEqual(picks.map((p) => p.data.order), [1, 3]);
});

test("featured slides stop at 7, so three slots always go to recent photos", () => {
  const featured = Array.from({ length: 9 }, (_, i) => slide(i + 1, `feat-${i + 1}`, i + 1));
  const recent = Array.from({ length: 4 }, (_, i) => slide(100 + i, `new-${i}`));
  const picks = selectHomepagePhotos([...featured, ...recent]);
  assert.equal(picks.length, 10);
  assert.deepEqual(picks.map((p) => p.data.order), [1, 2, 3, 4, 5, 6, 7, 103, 102, 101]);
});

test("fewer than 7 featured leaves the rest to recency", () => {
  const photos = [slide(1, "a", 1), ...Array.from({ length: 12 }, (_, i) => slide(10 + i, `r-${i}`))];
  const picks = selectHomepagePhotos(photos);
  assert.equal(picks.length, 10);
  assert.equal(picks[0].data.order, 1);
});

test("the cap is 10 slides however many albums exist", () => {
  const photos = Array.from({ length: 14 }, (_, i) => slide(i + 1, `album-${i + 1}`));
  const picks = selectHomepagePhotos(photos);
  assert.equal(picks.length, 10);
  assert.deepEqual(picks.map((p) => p.data.order), [14, 13, 12, 11, 10, 9, 8, 7, 6, 5]);
});

test("the input array is not reordered by selection", () => {
  const photos = [slide(2, "b"), slide(1, "a")];
  selectHomepagePhotos(photos);
  assert.deepEqual(photos.map((p) => p.data.order), [2, 1]);
});

test("subjectsWithParents rolls a kind up into the kind it sits inside", () => {
  assert.deepEqual(subjectsWithParents(["Gulls"]), ["Gulls", "Seabirds"]);
  assert.deepEqual(subjectsWithParents(["Lions", "Drought"]), ["Lions", "Wild Cats", "Drought"]);
});

test("subjectsWithParents does not duplicate a parent that is also tagged", () => {
  assert.deepEqual(subjectsWithParents(["Gulls", "Seabirds"]), ["Gulls", "Seabirds"]);
});

test("subjectsWithParents leaves a subject with no parent alone, and handles nothing", () => {
  assert.deepEqual(subjectsWithParents(["Flowers"]), ["Flowers"]);
  assert.deepEqual(subjectsWithParents([]), []);
  assert.deepEqual(subjectsWithParents(undefined), []);
});

test("Blossom rolls up into Trees, not into Flowers", () => {
  assert.deepEqual(subjectsWithParents(["Blossom", "Spring"]), ["Blossom", "Trees", "Spring"]);
  assert.ok(!subjectsWithParents(["Blossom"]).includes("Flowers"));
});

test("Garden Flowers rolls up into Flowers, so the wider page keeps everything", () => {
  assert.deepEqual(subjectsWithParents(["Garden Flowers", "Bees"]), ["Garden Flowers", "Flowers", "Bees"]);
  assert.deepEqual(subjectsWithParents(["Flowers"]), ["Flowers"]);
});

test("SUBJECT_SEE_ALSO: Birds links the bird kinds without being their parent", () => {
  assert.deepEqual(SUBJECT_SEE_ALSO.Birds, ["Birds of Prey", "Seabirds", "Waterbirds", "Waders", "Cormorants", "Pigeons and Doves", "Birds in Flight"]);
  assert.deepEqual(subjectsWithParents(["Pigeons and Doves"]), ["Pigeons and Doves"]);
  assert.deepEqual(SUBJECT_SEE_ALSO.Waterbirds, ["Waders", "Cormorants"]);
  assert.deepEqual(SUBJECT_SEE_ALSO.Seabirds, ["Cormorants"]);
  assert.deepEqual(SUBJECT_SEE_ALSO.Trees, ["Acacias"]);
  assert.deepEqual(subjectsWithParents(["Acacias"]), ["Acacias"]);
  // see-also is not nesting: a Birds of Prey photo must not roll up into Birds
  assert.deepEqual(subjectsWithParents(["Birds of Prey"]), ["Birds of Prey"]);
});

test("SUBJECT_SEE_ALSO: Flowers links Garden Flowers and Blossom; Blossom still rolls up into Trees", () => {
  assert.deepEqual(SUBJECT_SEE_ALSO.Flowers, ["Garden Flowers", "Blossom"]);
  assert.deepEqual(subjectsWithParents(["Blossom"]), ["Blossom", "Trees"]);
});

test("RETIRED_SUBJECTS: the four retired subjects keep their fixed URLs", () => {
  const slugs = Object.fromEntries(Object.entries(RETIRED_SUBJECTS).map(([name, r]) => [name, r.slug]));
  assert.deepEqual(slugs, {
    "Big Five": "big-five",
    "Skies and Cloud": "skies-and-cloud",
    "Coast and Sea": "coast-and-sea",
    Bees: "bees"
  });
});

test("RETIRED_SUBJECTS: every successor is distinct from the retired name", () => {
  for (const [name, r] of Object.entries(RETIRED_SUBJECTS)) {
    assert.ok(r.successors.length > 0, name + " has successors");
    assert.ok(!r.successors.includes(name), name + " is not its own successor");
  }
});
