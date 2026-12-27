// The derivation logic (slugify, country, wild-or-cultivated,
// natural-or-built, archive grouping, the homepage slideshow selection) lives
// in lib/derivations.js so it can be unit-tested (test/derivations.test.js)
// without booting Eleventy; each function carries its own rationale there.
// This file is the wiring: passthroughs, filters, and collections.
const {
  albumDescription,
  albumSections,
  countryOf,
  galleryByYear,
  galleryNeighbours,
  momentSiblings,
  groupPhotosBy,
  sharePhoto,
  listedPhotos,
  naturalOrBuilt,
  selectHomepagePhotos,
  slugify,
  subjectsWithParents,
  wildOrCultivated,
  SETTINGS,
  SUBJECT_SEE_ALSO
} = require("./lib/derivations.js");
const fs = require("fs");
const path = require("path");
const { jpegSize, readPanelSpec, panelSlices } = require("./lib/panels.js");
const { photoImageObject, jsonLd } = require("./lib/structured-data.js");
const { HtmlBasePlugin } = require("@11ty/eleventy");

// Every collection is built from the listed photos only. An `unlisted: true`
// page still renders at its own URL (Eleventy writes every src/photos/*.md),
// it just appears in no list; see listedPhotos in lib/derivations.js.
const listed = (collectionApi) => listedPhotos(collectionApi.getFilteredByGlob("src/photos/*.md"));

module.exports = function(eleventyConfig) {
  // Rewrites root-relative href, src and srcset in the built HTML under the
  // path prefix (#386). Production builds with the default prefix "/", so it
  // changes nothing there; only the PR preview passes --pathprefix, because
  // a preview is served from a sub-path of the Pages host and every "/css/..."
  // or "/images/..." would otherwise point at the host's root.
  eleventyConfig.addPlugin(HtmlBasePlugin);

  eleventyConfig.addPassthroughCopy({ "src/css": "css" });
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/images": "images" });
  eleventyConfig.addPassthroughCopy({ "src/static/.htaccess": ".htaccess" });
  eleventyConfig.addPassthroughCopy({ "src/static/.well-known": ".well-known" });
  // The IndexNow key, served at the site root as <key>.txt so Bing and the
  // other IndexNow engines can confirm a submission came from this site;
  // scripts/indexnow.js finds it in _site/. Same key as star-rangers.
  eleventyConfig.addPassthroughCopy({ "src/static/indexnow": "/" });

  eleventyConfig.addFilter("absoluteUrl", function(path, base) {
    const siteUrl = base || "https://dermotcochran.com/";
    if (!path) return siteUrl;
    if (/^https?:\/\//i.test(path)) return path;
    return new URL(path.replace(/^\/+/, ""), siteUrl).toString();
  });

  // Build-time check: every photo page must ship its own share image. The
  // og:image tags are emitted by base.njk; a photo page without one would
  // share as a text-only card, silently. A transform runs on every render,
  // including `eleventy --dryrun`, so this fails `npm test` and CI as well
  // as `npm run build`.
  eleventyConfig.addTransform("photo-og-image-check", function(content) {
    const inputPath = (this.page && this.page.inputPath) || "";
    if (/[\\/]src[\\/]photos[\\/][^\\/]+\.md$/.test(inputPath) &&
        !/<meta property="og:image" content="https?:\/\/[^"]+\/images\/photos\/[^"]+"/.test(content)) {
      throw new Error(`${inputPath}: built photo page has no og:image meta tag (see src/_includes/base.njk)`);
    }
    return content;
  });

  eleventyConfig.addFilter("slugify", slugify);

  // The see-also subjects for a subject page (SUBJECT_SEE_ALSO in
  // lib/derivations.js); an empty list for every subject that has none.
  eleventyConfig.addFilter("subjectSeeAlso", (subject) =>
    (SUBJECT_SEE_ALSO[subject] || []).map((key) => ({ key, slug: slugify(key) }))
  );

  eleventyConfig.addCollection("photos", (collectionApi) =>
    listed(collectionApi)
      .sort((a, b) => (a.data.order || 0) - (b.data.order || 0))
  );

  // Homepage slideshow: see selectHomepagePhotos in lib/derivations.js for
  // the featured/recency rules and the one-slide-per-album cap.
  eleventyConfig.addCollection("homepagePhotos", (collectionApi) =>
    selectHomepagePhotos(listed(collectionApi))
  );

  for (const field of ["category", "location", "year", "album"]) {
    eleventyConfig.addCollection(`photo${field[0].toUpperCase()}${field.slice(1)}s`, (collectionApi) =>
      groupPhotosBy(listed(collectionApi), field)
    );
  }

  // Subjects overlap - a photo carries several - so this is the one axis
  // grouped from a list: groupPhotosBy files the photo under each entry.
  // `subjectsWithParents` rolls a narrower kind up into the wider one it sits
  // inside, so a photograph tagged Gulls appears on the Seabirds page without
  // carrying Seabirds itself. The vocabulary, the nesting and the floor and
  // ceiling live in scripts/validate-photos.js and lib/derivations.js.
  eleventyConfig.addCollection("photoSubjects", (collectionApi) =>
    groupPhotosBy(listed(collectionApi), (data) => subjectsWithParents(data.subjects))
  );

  eleventyConfig.addCollection("photoCountries", (collectionApi) =>
    groupPhotosBy(listed(collectionApi), (data) => countryOf(data.location))
  );

  eleventyConfig.addCollection("photoWildOrCultivated", (collectionApi) =>
    groupPhotosBy(listed(collectionApi), wildOrCultivated)
  );

  // Natural / Altered / Built is a spectrum, so it is ordered deliberately
  // rather than alphabetically - "Altered, Built, Natural" would read as three
  // unrelated buckets instead of a progression.
  eleventyConfig.addCollection("photoNaturalOrBuilt", (collectionApi) =>
    groupPhotosBy(listed(collectionApi), naturalOrBuilt)
      .sort((a, b) => SETTINGS.indexOf(a.key) - SETTINGS.indexOf(b.key))
  );

  // Does an archive page exist for this key? The archive collections above
  // are built from listed photos only, so an unlisted page can carry an
  // album, location, year or subject that no listed photo shares, and then
  // the only page that could link to that archive is the one whose row would
  // point at nothing. Found 1 November 2026: *Cygnet*, unlisted the day it
  // went up, linked to /albums/ucd-july-2023/, which was never built. The
  // photo template renders such a row as plain text instead of a dead link.
  eleventyConfig.addFilter("hasGroup", (groups, key) =>
    Array.isArray(groups) && groups.some((g) => String(g.key) === String(key))
  );

  // Let a photo page link to its own country / wild-or-cultivated bucket
  // without repeating the derivation.
  eleventyConfig.addFilter("countryOf", countryOf);
  eleventyConfig.addFilter("subjectsWithParents", subjectsWithParents);
  eleventyConfig.addFilter("sharePhoto", sharePhoto);
  eleventyConfig.addFilter("albumDescription", albumDescription);
  eleventyConfig.addFilter("albumSections", albumSections);
  eleventyConfig.addFilter("galleryByYear", galleryByYear);
  eleventyConfig.addFilter("galleryNeighbours", galleryNeighbours);
  eleventyConfig.addFilter("momentSiblings", momentSiblings);
  eleventyConfig.addFilter("wildOrCultivated", wildOrCultivated);
  eleventyConfig.addFilter("naturalOrBuilt", naturalOrBuilt);
  // One schema.org ImageObject per photo page, for image search; see lib/structured-data.js.
  eleventyConfig.addFilter("photoJsonLd", (data, pageUrl, siteUrl) => jsonLd(photoImageObject(data, pageUrl, siteUrl)));

  // A panel picture's slices for the phone layout (lib/panels.js). Throws
  // rather than rendering a misaligned cut; the validator reports the same
  // fault first, with the file named.
  eleventyConfig.addFilter("panelSlices", (image, panels) => {
    const { spec, error } = readPanelSpec(panels);
    if (error) throw new Error(`panels: ${error} (${image})`);
    const size = jpegSize(fs.readFileSync(path.join(__dirname, "src", "images", "photos", image)));
    if (!size) throw new Error(`panels: cannot read the size of ${image}`);
    return panelSlices(size, spec);
  });

  // The photo page's srcset (issue #383): the 1600 px site image, and the
  // 2400 px copy in src/images/large/ where one exists. Large copies are
  // made from the masters or camera frames on F:, not from the site image,
  // so only some photos have one; the rest get the site image alone.
  eleventyConfig.addFilter("photoSrcset", (image) => {
    const read = (dir) => {
      const file = path.join(__dirname, "src", "images", dir, image);
      return fs.existsSync(file) ? jpegSize(fs.readFileSync(file)) : null;
    };
    const site = read("photos");
    const large = read("large");
    if (!site || !large) return "";
    return `/images/photos/${image} ${site.width}w, /images/large/${image} ${large.width}w`;
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site"
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk"
  };
};
