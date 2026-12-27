---
layout: base.njk
title: "Search"
description: "Search the photographs on this site by title, subject, place, album or year."
permalink: /search/
---
<h1 class="page-title">Search</h1>
<p class="page-intro">
  Find a photograph by its title, what it shows, or where and when it was taken: <em>moon</em>,
  <em>heron</em>, <em>Kenya 2025</em>. You can also browse the <a href="/gallery/">Gallery</a>.
</p>

{# The index is made by Pagefind after the Eleventy build, from the listed
   photo pages only (data-pagefind-body in photo.njk). src/js/search.js does
   the searching and draws the results as ordinary gallery tiles. The form is
   a plain GET, so a search has an address that can be kept or shared. #}
<form class="site-search" role="search" action="/search/" method="get">
<label class="site-search__label" for="q">Search photographs</label>
<input class="site-search__input" type="search" id="q" name="q" autocomplete="off" spellcheck="false" />
<button class="site-search__button" type="submit">Search</button>
</form>
<noscript><p>Search needs JavaScript. The <a href="/gallery/">Gallery</a> lists every photograph and can be browsed by subject, place and year.</p></noscript>
<p class="site-search__status" role="status"></p>
<ul class="gallery-grid site-search__results"></ul>
<button class="site-search__more" type="button" hidden>Show more</button>
