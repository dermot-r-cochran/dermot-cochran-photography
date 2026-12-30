// Site-wide behaviour, loaded on every page. Everything here is an
// enhancement: each page works without it. It is a file rather than inline
// script because the site's Content-Security-Policy (src/static/.htaccess)
// allows scripts from 'self' only, so an inline <script> never runs live.

(function () {
  "use strict";

  // --- Back to top (Gallery) -------------------------------------------
  // Shown once the reader is a screen down; without the script it is always
  // shown, which is the safe failure.
  var toTop = document.querySelector(".back-to-top");
  if (toTop) {
    var update = function () { toTop.classList.toggle("is-hidden", window.scrollY < window.innerHeight); };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  // --- Previous and next follow the set the visitor came from ----------
  // Issue #383, Navigation. A photo page carries Gallery-order links in its
  // HTML (galleryNeighbours in lib/derivations.js). When the visitor follows
  // a tile on any grid page (Selected, an album, a subject, a year...), that
  // page's photos are remembered for the tab, in page order, and the photo
  // page swaps its links for that set's: previous, next, and Back to the
  // set, returning to the tile. The set is used only while the visitor is
  // still inside it: arriving from the set's own page or from one of its
  // photos. Anything else, such as a link from the home slideshow or from
  // another site, keeps the Gallery order.
  // Paths are compared resolved (link.pathname), not as written, so the
  // same code works on a PR preview built under a sub-path.
  var KEY = "photoSet";
  var PHOTO = /\/photos\/[^\/]+\/$/;

  function remember(event) {
    var link = event.target.closest && event.target.closest(".gallery-grid__item a");
    if (!link || !PHOTO.test(link.pathname)) return;
    var items = [];
    var links = document.querySelectorAll(".gallery-grid__item a");
    for (var i = 0; i < links.length; i++) {
      var path = links[i].pathname;
      if (PHOTO.test(path) && items.indexOf(path) === -1) items.push(path);
    }
    var heading = document.querySelector(".page-title");
    // `back` keeps the ?q= of a search, which the referrer check must not see.
    var set = { url: location.pathname, back: location.pathname + location.search, title: heading ? heading.textContent.trim() : document.title, items: items };
    try { sessionStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* storage off: Gallery order */ }
  }
  document.addEventListener("click", remember);
  document.addEventListener("auxclick", remember);

  var nav = document.querySelector(".photo-nav");
  if (!nav) return;

  var set = null;
  try { set = JSON.parse(sessionStorage.getItem(KEY) || "null"); } catch (e) { set = null; }
  var here = location.pathname;
  var from = "";
  try {
    var ref = new URL(document.referrer);
    if (ref.origin === location.origin) from = ref.pathname;
  } catch (e) { from = ""; }

  if (set && set.items && set.items.indexOf(here) !== -1 &&
      (from === set.url || set.items.indexOf(from) !== -1)) {
    var i = set.items.indexOf(here);
    var place = function (selector, href) {
      var link = nav.querySelector(selector);
      if (!link) return;
      if (href) { link.setAttribute("href", href); link.hidden = false; }
      else { link.removeAttribute("href"); link.hidden = true; }
    };
    place(".photo-nav__prev", set.items[i - 1]);
    place(".photo-nav__next", set.items[i + 1]);
    var parts = here.split("/");
    var slug = parts[parts.length - 2];
    var backs = document.querySelectorAll(".photo-nav__back");
    for (var b = 0; b < backs.length; b++) {
      backs[b].setAttribute("href", (set.back || set.url) + "#p-" + slug);
      backs[b].textContent = "← Back to " + set.title;
    }
  }

  // ← and → step through the set, unless a key is being typed somewhere or
  // a modifier is held (Alt+← is the browser's own Back).
  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    var t = event.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    var selector = event.key === "ArrowLeft" ? ".photo-nav__prev" : event.key === "ArrowRight" ? ".photo-nav__next" : null;
    if (!selector) return;
    var link = nav.querySelector(selector);
    if (link && !link.hidden && link.getAttribute("href")) {
      event.preventDefault();
      location.href = link.getAttribute("href");
    }
  });
})();
