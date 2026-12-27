// The homepage slides are stacked on top of each other, so an inactive slide
// that is merely transparent still catches the click meant for the one showing.
// No build step notices, so the two declarations that prevent it are pinned.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const css = fs.readFileSync(path.join(__dirname, "..", "src", "css", "main.css"), "utf8");

const rule = (selector) => {
  const start = css.indexOf(`\n${selector} {`);
  assert.notEqual(start, -1, `${selector} has a rule in main.css`);
  return css.slice(start, css.indexOf("}", start));
};

test("an inactive slide cannot be clicked or focused", () => {
  const slide = rule(".home-slideshow__slide");
  assert.match(slide, /pointer-events:\s*none/);
  assert.match(slide, /visibility:\s*hidden/);
});

test("the active slide can be clicked and focused", () => {
  const active = rule(".home-slideshow__slide.is-active");
  assert.match(active, /pointer-events:\s*auto/);
  assert.match(active, /visibility:\s*visible/);
});
