// Ver: clicking a photo opens it centred over the page, with its info underneath, and lets you move through all of them
// (arrows on screen, ← → keys, swipe on phones, Esc or × to close). Each photo keeps its own page (/fotos/<slug>/) for direct links.
(function () {
  var links = [].slice.call(document.querySelectorAll('.lv-fgrid .lv-photo'));
  if (!links.length) return;
  var items = links.map(function (a) {
    var img = a.querySelector('img');
    return { href: a.getAttribute('href'), src: img.getAttribute('src'), w: img.getAttribute('width'), h: img.getAttribute('height'),
      title: a.getAttribute('data-title') || img.alt, cap: a.getAttribute('data-cap') || '' };
  });
  var box, img, ttl, cap, num, i = 0, lastFocus = null, x0 = null, y0 = null;

  function build() {
    box = document.createElement('div'); box.className = 'lv-lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Galería de fotos');
    box.innerHTML = '<button type="button" class="lv-lb-x" aria-label="Cerrar">×</button>' +
      '<button type="button" class="lv-lb-nav lv-lb-prev" aria-label="Foto anterior"><span>←</span></button>' +
      '<figure class="lv-lb-fig"><div class="lv-lb-stage"><img alt=""></div>' +
      '<figcaption><span class="lv-lb-num"></span><strong class="lv-lb-ttl"></strong><span class="lv-lb-cap"></span></figcaption></figure>' +
      '<button type="button" class="lv-lb-nav lv-lb-next" aria-label="Foto siguiente"><span>→</span></button>';
    img = box.querySelector('img'); ttl = box.querySelector('.lv-lb-ttl'); cap = box.querySelector('.lv-lb-cap'); num = box.querySelector('.lv-lb-num');
    box.querySelector('.lv-lb-x').addEventListener('click', close);
    box.querySelector('.lv-lb-prev').addEventListener('click', function () { go(-1); });
    box.querySelector('.lv-lb-next').addEventListener('click', function () { go(1); });
    // click on the dark background (not on the photo or a button) closes
    box.addEventListener('click', function (e) { if (e.target === box || e.target.classList.contains('lv-lb-stage')) close(); });
    box.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    box.addEventListener('touchend', function (e) {
      if (x0 === null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1); else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
    });
    document.body.appendChild(box);
  }
  function show(n) {
    i = (n + items.length) % items.length; var it = items[i];
    img.classList.add('lv-lb-fade');
    img.onload = function () { img.classList.remove('lv-lb-fade'); };
    img.src = it.src; img.alt = it.title; if (it.w) { img.width = it.w; img.height = it.h; }
    if (img.complete) img.classList.remove('lv-lb-fade');
    ttl.textContent = it.title; cap.textContent = it.cap; num.textContent = (i + 1) + ' / ' + items.length;
    [items[(i + 1) % items.length], items[(i - 1 + items.length) % items.length]].forEach(function (p) { var im = new Image(); im.src = p.src; });
    if (history.replaceState) history.replaceState(null, '', '#' + it.href.split('/').filter(Boolean).pop());
  }
  function go(d) { show(i + d); }
  function open(n) {
    if (!box) build(); lastFocus = document.activeElement;
    document.documentElement.classList.add('lv-lb-on'); box.classList.add('is-open'); show(n);
    box.querySelector('.lv-lb-next').focus(); document.addEventListener('keydown', onKey);
  }
  function close() {
    if (!box) return; box.classList.remove('is-open'); document.documentElement.classList.remove('lv-lb-on');
    document.removeEventListener('keydown', onKey);
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e) {
    if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
  }
  links.forEach(function (a, n) {
    a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); open(n); });
  });
  // /fotos/#<slug> opens that photo directly
  var h = location.hash.slice(1);
  if (h) items.forEach(function (it, n) { if (it.href.split('/').filter(Boolean).pop() === h) open(n); });
})();
