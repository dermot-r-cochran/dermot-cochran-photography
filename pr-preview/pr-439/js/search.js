// The search page (/search/). Pagefind's index is built from the listed photo
// pages after the Eleventy build; this file asks it for matches and draws them
// as ordinary gallery tiles (gallery-item.njk), so previous and next on a
// photo page follow the search results the way they follow an album (site.js).
(function () {
  "use strict";

  var form = document.querySelector(".site-search");
  if (!form) return;
  // The site root as this page sees it: "/" live, a sub-path on a PR preview.
  var root = new URL("../", document.currentScript.src).pathname;
  var input = form.querySelector(".site-search__input");
  var status = document.querySelector(".site-search__status");
  var list = document.querySelector(".site-search__results");
  var more = document.querySelector(".site-search__more");

  var BATCH = 24;
  var results = [];
  var shown = 0;
  var latest = 0; // a slow answer to an earlier search is dropped
  var engine = null;

  function load() {
    if (!engine) {
      engine = import(root + "pagefind/pagefind.js").then(function (pagefind) {
        return pagefind.options({ baseUrl: root }).then(function () { return pagefind; });
      });
      engine.catch(function () { engine = null; });
    }
    return engine;
  }

  function tile(data) {
    var meta = data.meta;
    var parts = data.url.split("/");
    var item = document.createElement("li");
    item.className = "gallery-grid__item";
    item.id = "p-" + parts[parts.length - 2];
    var link = document.createElement("a");
    link.href = data.url;
    var frame = document.createElement("span");
    frame.className = "gallery-grid__frame" + (meta.whole ? " gallery-grid__frame--whole" : "");
    var img = document.createElement("img");
    img.loading = "lazy";
    img.decoding = "async";
    img.alt = meta.alt || "";
    img.sizes = "(max-width: 600px) calc(100vw - 4rem), 320px";
    img.srcset = root + "images/thumbs/" + meta.file + " 640w, " + root + "images/photos/" + meta.file + " 1600w";
    img.src = root + "images/thumbs/" + meta.file;
    if (meta.tile) img.style.objectPosition = meta.tile;
    var caption = document.createElement("span");
    caption.className = "gallery-grid__caption";
    caption.textContent = meta.title;
    frame.appendChild(img);
    link.appendChild(frame);
    link.appendChild(caption);
    item.appendChild(link);
    return item;
  }

  function showMore() {
    var mine = latest;
    var batch = results.slice(shown, shown + BATCH);
    return Promise.all(batch.map(function (r) { return r.data(); })).then(function (pages) {
      if (mine !== latest) return null;
      var tiles = pages.map(tile);
      tiles.forEach(function (t) { list.appendChild(t); });
      shown += tiles.length;
      more.hidden = shown >= results.length;
      return tiles;
    });
  }

  function failed() {
    status.textContent = "The search could not be loaded. Please try again, or browse the Gallery.";
  }

  function search(query) {
    var mine = ++latest;
    query = query.trim();
    if (!query) {
      results = [];
      shown = 0;
      list.textContent = "";
      more.hidden = true;
      status.textContent = "";
      return Promise.resolve();
    }
    return load().then(function (pagefind) { return pagefind.search(query); }).then(function (answer) {
      if (mine !== latest) return null;
      results = answer.results;
      shown = 0;
      list.textContent = "";
      more.hidden = true;
      var n = results.length;
      status.textContent = n === 0 ? "No photographs found for “" + query + "”."
        : n + (n === 1 ? " photograph" : " photographs") + " for “" + query + "”.";
      return showMore();
    }).catch(function () { if (mine === latest) failed(); });
  }

  // Keep the address in step, so Back from a photo returns to these results.
  function address(query) {
    query = query.trim();
    history.replaceState(null, "", location.pathname + (query ? "?q=" + encodeURIComponent(query) : ""));
  }

  var typing = null;
  input.addEventListener("focus", function () { load().catch(function () {}); }, { once: true });
  input.addEventListener("input", function () {
    window.clearTimeout(typing);
    typing = window.setTimeout(function () { address(input.value); search(input.value); }, 250);
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    window.clearTimeout(typing);
    address(input.value);
    search(input.value);
  });
  more.addEventListener("click", function () {
    showMore().then(function (tiles) {
      if (tiles && tiles.length) tiles[0].querySelector("a").focus();
    }).catch(failed);
  });

  // Arriving with ?q=, perhaps back from a photo with its tile in the hash:
  // draw batches until that tile is there, then scroll to it.
  var asked = new URLSearchParams(location.search).get("q") || "";
  var hash = location.hash.slice(1);
  if (asked) {
    input.value = asked;
    search(asked).then(function find() {
      var target = hash && document.getElementById(hash);
      if (target) target.scrollIntoView({ block: "center" });
      else if (hash.indexOf("p-") === 0 && shown < results.length) return showMore().then(function (t) { return t && find(); });
    }).catch(failed);
  } else {
    input.focus();
  }
})();
