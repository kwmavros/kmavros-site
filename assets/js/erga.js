/* KMavros — σελίδα Έργων: φίλτρα, κάρτες, προβολή έργου με γκαλερί */
(function () {
  'use strict';
  var DATA = window.PROJECTS || [];
  var CATS = {
    all:   { label: 'Όλα', color: '#24292F' },
    pv:    { label: 'Φωτοβολταϊκά', color: '#2FA36B' },
    heat:  { label: 'Θέρμανση & αντλίες', color: '#E8742A' },
    build: { label: 'Κατασκευές & ανακαινίσεις', color: '#004AAD' },
    elec:  { label: 'Ηλεκτρολογικά', color: '#D9A400' },
    study: { label: 'Μελέτες & BIM', color: '#7A5AF5' }
  };
  var reduced = document.documentElement.classList.contains('reduced');
  var hasGSAP = typeof window.gsap !== 'undefined';
  var hasFlip = hasGSAP && typeof window.Flip !== 'undefined';
  if (hasFlip) gsap.registerPlugin(Flip);

  var grid = document.getElementById('pgrid');
  var filtersEl = document.getElementById('filters');
  var emptyEl = document.getElementById('pempty');
  if (!grid) return;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  var EYE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';

  /* ---------- counters in hero ---------- */
  var nProj = document.getElementById('n-proj');
  var nCats = document.getElementById('n-cats');
  var nC = Object.keys(DATA.reduce(function (a, p) { a[p.category] = 1; return a; }, {})).length;
  if (nProj) nProj.textContent = DATA.length;
  if (nCats) nCats.textContent = nC;
  var counterEl = document.querySelector('.hero--sub .counter');
  if (counterEl && DATA.length < 3) counterEl.hidden = true;

  /* ---------- filters ---------- */
  var counts = { all: DATA.length };
  DATA.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
  Object.keys(CATS).forEach(function (k) {
    if (k !== 'all' && !counts[k]) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.dataset.cat = k;
    b.setAttribute('aria-pressed', k === 'all' ? 'true' : 'false');
    b.innerHTML = esc(CATS[k].label) + ' <i>' + counts[k] + '</i>';
    b.addEventListener('click', function () { setFilter(k, true); });
    filtersEl.appendChild(b);
  });

  /* ---------- cards ---------- */
  DATA.forEach(function (p, i) {
    var c = CATS[p.category] || CATS.build;
    var li = document.createElement('li');
    li.dataset.cat = p.category;
    li.dataset.flipId = p.id;
    if (p.wide) li.className = 'is-wide';
    var imgs = p.images || [];
    var tagOpen = p.page
      ? '<a class="pcard" href="' + esc(p.page) + '">'
      : '<button class="pcard" type="button" data-id="' + esc(p.id) + '" aria-haspopup="dialog">';
    var tagClose = p.page ? '</a>' : '</button>';
    li.innerHTML =
      tagOpen +
        '<span class="pcard__media">' +
          (imgs[0] ? '<img src="' + esc(imgs[0]) + '" alt="" loading="' + (i < 3 ? 'eager' : 'lazy') + '">' : '') +
          '<span class="pcard__tag" style="--c:' + c.color + '">' + esc(c.label) + '</span>' +
          (p.page ? '<span class="pcard__photos">Σχέδια, υπολογισμοί, φωτογραφίες</span>'
                  : (imgs.length > 1 ? '<span class="pcard__photos">' + imgs.length + ' φωτογραφίες</span>' : '')) +
          '<span class="pcard__view">' + EYE + 'Δείτε το έργο</span>' +
        '</span>' +
        '<span class="pcard__body">' +
          '<h3>' + esc(p.title) + '</h3>' +
          (p.summary ? '<span class="pcard__sum">' + esc(p.summary) + '</span>' : '') +
          '<span class="pcard__meta">' + PIN + esc([p.location, p.year].filter(Boolean).join(' · ')) + '</span>' +
          '<span class="pcard__go">Δείτε το έργο <span aria-hidden="true">→</span></span>' +
        '</span>' +
      tagClose;
    if (!p.page) li.querySelector('.pcard').addEventListener('click', function () { openProject(p.id); });
    grid.appendChild(li);
  });
  var items = Array.prototype.slice.call(grid.children);

  // entrance: plays once on load, cards are never left hidden
  if (hasGSAP && !reduced) {
    gsap.from(items, { opacity: 0, y: 30, duration: 0.7, stagger: 0.08, ease: 'power3.out', delay: 0.15, clearProps: 'opacity,transform' });
  }

  var current = 'all';
  function setFilter(cat, animate) {
    current = cat;
    Array.prototype.forEach.call(filtersEl.children, function (b) { b.setAttribute('aria-pressed', String(b.dataset.cat === cat)); });
    var state = hasFlip && animate && !reduced ? Flip.getState(items) : null;
    var shown = 0;
    items.forEach(function (li) {
      var on = cat === 'all' || li.dataset.cat === cat;
      li.style.display = on ? '' : 'none';
      li.classList.toggle('is-wide', on && cat === 'all' && !!(DATA[items.indexOf(li)] || {}).wide);
      if (on) shown++;
    });
    emptyEl.hidden = shown > 0;
    if (state) {
      Flip.from(state, {
        duration: 0.6, ease: 'power3.inOut', absolute: true, scale: true,
        onEnter: function (els) { return gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.5 }); },
        onLeave: function (els) { return gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.35 }); }
      });
    }
    if (window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 650);
  }

  /* ---------- dialog ---------- */
  var dlg = document.getElementById('pdlg');
  var stage = dlg.querySelector('.pdlg__stage');
  var thumbs = dlg.querySelector('.pdlg__thumbs');
  var countEl = dlg.querySelector('.pdlg__count');
  var infoEl = dlg.querySelector('.pdlg__body');
  var prevBtn = dlg.querySelector('.pdlg__arrow.prev');
  var nextBtn = dlg.querySelector('.pdlg__arrow.next');
  var closeBtn = dlg.querySelector('.pdlg__close');
  var panel = dlg.querySelector('.pdlg__panel');
  var proj = null, imgIdx = 0, lastFocus = null;

  function visibleList() { return DATA.filter(function (p) { return current === 'all' || p.category === current; }); }

  function showImage(k, dir) {
    var imgs = proj.images || [];
    if (!imgs.length) { stage.innerHTML = ''; countEl.hidden = true; return; }
    imgIdx = (k + imgs.length) % imgs.length;
    var old = stage.querySelector('img');
    var img = new Image();
    img.src = imgs[imgIdx];
    img.alt = proj.title + ', φωτογραφία ' + (imgIdx + 1) + ' από ' + imgs.length;
    stage.appendChild(img);
    if (hasGSAP && !reduced && old) {
      gsap.fromTo(img, { xPercent: (dir || 1) * 12, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out' });
      gsap.to(old, { xPercent: (dir || 1) * -12, opacity: 0, duration: 0.4, ease: 'power2.in', onComplete: function () { old.remove(); } });
    } else if (old) old.remove();
    countEl.hidden = imgs.length < 2;
    countEl.textContent = (imgIdx + 1) + ' / ' + imgs.length;
    prevBtn.hidden = nextBtn.hidden = imgs.length < 2;
    Array.prototype.forEach.call(thumbs.children, function (t, j) { t.setAttribute('aria-current', String(j === imgIdx)); });
    var act = thumbs.children[imgIdx];
    if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function renderProject(p) {
    proj = p;
    var c = CATS[p.category] || CATS.build;
    thumbs.innerHTML = '';
    (p.images || []).forEach(function (src, j) {
      var t = document.createElement('button');
      t.type = 'button';
      t.setAttribute('aria-label', 'Φωτογραφία ' + (j + 1));
      t.innerHTML = '<img src="' + esc(src) + '" alt="" loading="lazy">';
      t.addEventListener('click', function () { showImage(j, j > imgIdx ? 1 : -1); });
      thumbs.appendChild(t);
    });
    thumbs.hidden = (p.images || []).length < 2;
    stage.innerHTML = '';
    showImage(0);
    var desc = Array.isArray(p.description) ? p.description : [p.description || p.summary || ''];
    var list = visibleList(), at = list.indexOf(p);
    var prevP = list[(at - 1 + list.length) % list.length], nextP = list[(at + 1) % list.length];
    infoEl.innerHTML =
      '<div class="pdlg__tag" style="--c:' + c.color + '">' + esc(c.label) + '</div>' +
      '<h2 id="pdlg-title">' + esc(p.title) + '</h2>' +
      desc.map(function (d) { return '<p>' + esc(d) + '</p>'; }).join('') +
      '<div class="pdlg__ctas">' +
        (p.page ? '<a class="btn btn--blue" href="' + esc(p.page) + '">Δείτε όλη τη μελέτη του έργου</a>' : '') +
        '<a class="btn' + (p.page ? ' btn--ghost' : '') + '" href="index.html#contact">Θέλω κάτι παρόμοιο</a>' +
      '</div>' +
      '<dl class="specs">' +
        (p.location ? '<dt>Περιοχή</dt><dd>' + esc(p.location) + '</dd>' : '') +
        (p.year ? '<dt>Έτος</dt><dd>' + esc(p.year) + '</dd>' : '') +
        (p.specs || []).map(function (s) { return '<dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd>'; }).join('') +
      '</dl>' +
      (list.length > 1 ?
        '<div class="pdlg__nav"><button type="button" data-go="' + esc(prevP.id) + '">← ' + esc(prevP.title) + '</button>' +
        '<button type="button" data-go="' + esc(nextP.id) + '">' + esc(nextP.title) + ' →</button></div>' : '');
    Array.prototype.forEach.call(infoEl.querySelectorAll('[data-go]'), function (b) {
      b.addEventListener('click', function () { openProject(b.dataset.go, true); });
    });
    dlg.querySelector('.pdlg__info').scrollTop = 0;
    panel.scrollTop = 0;
  }

  function openProject(id, swap) {
    var p = DATA.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    var wasOpen = dlg.classList.contains('is-open');
    if (!wasOpen) lastFocus = document.activeElement;
    renderProject(p);
    if (history.replaceState) history.replaceState(null, '', '#' + encodeURIComponent(id));
    if (!wasOpen) {
      dlg.classList.add('is-open');
      dlg.setAttribute('aria-hidden', 'false');
      document.body.classList.add('dlg-open');
      if (window.__lenis) window.__lenis.stop();
      if (hasGSAP && !reduced) {
        gsap.fromTo('.pdlg__backdrop', { opacity: 0 }, { opacity: 1, duration: 0.35 });
        gsap.fromTo(panel, { y: 60, opacity: 0, scale: 0.97 }, { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out' });
      }
      closeBtn.focus();
    } else if (swap && hasGSAP && !reduced) {
      gsap.fromTo(infoEl, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45 });
    }
  }

  function closeProject() {
    if (!dlg.classList.contains('is-open')) return;
    var done = function () {
      dlg.classList.remove('is-open');
      dlg.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('dlg-open');
      if (window.__lenis) window.__lenis.start();
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    if (hasGSAP && !reduced) {
      gsap.to('.pdlg__backdrop', { opacity: 0, duration: 0.3 });
      gsap.to(panel, { y: 40, opacity: 0, duration: 0.3, ease: 'power2.in', onComplete: done });
    } else done();
  }

  closeBtn.addEventListener('click', closeProject);
  dlg.querySelector('.pdlg__backdrop').addEventListener('click', closeProject);
  prevBtn.addEventListener('click', function () { showImage(imgIdx - 1, -1); });
  nextBtn.addEventListener('click', function () { showImage(imgIdx + 1, 1); });
  document.addEventListener('keydown', function (e) {
    if (!dlg.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeProject();
    else if (e.key === 'ArrowRight') showImage(imgIdx + 1, 1);
    else if (e.key === 'ArrowLeft') showImage(imgIdx - 1, -1);
    else if (e.key === 'Tab') { // keep focus inside
      var f = panel.querySelectorAll('button:not([hidden]), a[href]');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  // swipe
  var sx = null;
  stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', function (e) {
    if (sx == null) return;
    var dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 40) showImage(imgIdx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });

  // deep link: erga.html#project-id
  if (location.hash.length > 1) {
    var want = decodeURIComponent(location.hash.slice(1));
    if (DATA.some(function (p) { return p.id === want; })) setTimeout(function () { openProject(want); }, 300);
  }
})();
