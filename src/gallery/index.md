---
layout: base.njk
title: "Gallery"
description: "Photography gallery — nature, wildlife, landscape, macro, and occasional architecture shots by Dermot R. Cochran."
---
<h1 class="page-title">Gallery</h1>
<p class="page-intro">
  Every photograph on the site: nature, wildlife, landscape and macro, with the occasional
  architecture shot, newest first. For a shorter pick, start with <a href="/selected/">Selected</a>.
</p>

{# The browse links that were in the intro, as a bar of chips (Dermot's
   ruling 4 on #383, 13 December 2026). Each goes to the index of that
   facet; nothing on this page is filtered in place. #}
<nav class="chip-bar" aria-label="Browse by">
<span class="chip-bar__label">Browse by</span>
<a class="chip" href="/category/">Category</a>
<a class="chip" href="/subjects/">Subject</a>
<a class="chip" href="/albums/">Album</a>
<a class="chip" href="/location/">Location</a>
<a class="chip" href="/country/">Country</a>
<a class="chip" href="/year/">Year</a>
<a class="chip" href="/wild-or-cultivated/">Wild or cultivated</a>
<a class="chip" href="/natural-or-built/">Natural or built</a>
</nav>

{% for section in collections.photos | galleryByYear %}
<section class="gallery-year" aria-labelledby="year-{{ section.year }}">
<h2 class="gallery-year__heading" id="year-{{ section.year }}"><a href="/year/{{ section.year }}/">{{ section.year }}</a> <span class="gallery-year__count">({{ section.items.length }})</span></h2>
<ul class="gallery-grid">
{% for photo in section.items %}
  {% include "gallery-item.njk" %}
{% endfor %}
</ul>
</section>
{% endfor %}

<a class="back-to-top" href="#main-content">Back to top</a>
<script>
  // Shown once the reader is a screen down; without the script it is always
  // shown, which is the safe failure.
  (function () {
    var link = document.querySelector(".back-to-top");
    if (!link) return;
    function update() { link.classList.toggle("is-hidden", window.scrollY < window.innerHeight); }
    window.addEventListener("scroll", update, { passive: true });
    update();
  })();
</script>
