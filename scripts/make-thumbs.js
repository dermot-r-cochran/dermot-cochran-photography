#!/usr/bin/env node
// Grid thumbnails, one per site image (issue #383, December 2026).
//
// Every grid on the site (Gallery, Selected, albums and the archive pages)
// showed tiles about 320 px wide but downloaded the 1600 px site image for
// each one: scrolling the Gallery fetched every full-size photograph on the
// site. Each image in src/images/photos/ now has a 640 px-wide copy of the
// same name in src/images/thumbs/, which is twice a tile's width for sharp
// rendering on a high-density screen. The grid offers both through srcset,
// so a browser that needs more than 640 px still gets the 1600 px file.
//
// The thumbnails are committed rather than made at build time, so the
// overnight cPanel deploy needs no image library and cannot fail on one.
// `sharp` is therefore an optionalDependency: only this script uses it.
//
//   npm run thumbs           make any thumbnail that is missing or older than its image
//   npm run thumbs -- --all  remake every thumbnail
//
// scripts/validate-photos.js fails the build when an image has no thumbnail
// or a thumbnail has no image, so a new photograph cannot go up without one.
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src", "images", "photos");
const OUT = path.join(ROOT, "src", "images", "thumbs");
const WIDTH = 640;
const QUALITY = 78;

let sharp;
try {
  sharp = require("sharp");
} catch {
  console.error("make-thumbs: sharp is not installed. Run `npm install` (it is an optional dependency).");
  process.exit(1);
}

async function main() {
  const all = process.argv.includes("--all");
  fs.mkdirSync(OUT, { recursive: true });
  const images = fs.readdirSync(SRC).filter((f) => /\.jpe?g$/i.test(f)).sort();
  let made = 0;
  for (const name of images) {
    const src = path.join(SRC, name);
    const out = path.join(OUT, name);
    if (!all && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs) continue;
    await sharp(src)
      .rotate() // respect any EXIF orientation before the metadata is dropped
      .resize({ width: WIDTH, withoutEnlargement: true })
      .jpeg({ quality: QUALITY, mozjpeg: true, progressive: true })
      .toFile(out);
    made++;
  }
  // A thumbnail whose image was removed is stale; take it away with the image.
  let removed = 0;
  for (const name of fs.readdirSync(OUT)) {
    if (!images.includes(name)) {
      fs.unlinkSync(path.join(OUT, name));
      removed++;
    }
  }
  console.log(`make-thumbs: ${made} made, ${removed} removed, ${images.length} images.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
