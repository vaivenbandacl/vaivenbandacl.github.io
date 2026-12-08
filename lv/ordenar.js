// "Modo ordenar" for the home page: open /?ordenar on a computer, drag each video (and the EP cover) where it should go,
// resize it from its corner, then "Copiar diseño" and paste the text to Claude, who fixes it into the site.
// Positions snap to the page's 12-column grid; the vertical position is stored in vw so the layout scales with the window.
// Nothing is published from here: changes live only in this browser (localStorage) until the layout is pasted back.
(function () {
  if (!/(^|[?&])ordenar\b/.test(location.search.slice(1))) return;
  var grid = document.querySelector('.lv-grid'); if (!grid) return;
  var KEY = 'lv-orden', cards = [].slice.call(grid.querySelectorAll(':scope > .lv-card'));
  var keyOf = function (c) { var m = c.className.match(/lv-card-(ep|\d+)/); return m ? m[1] : null; };
  var nameOf = function (c) { var p = c.querySelector('p'); return p ? p.textContent.trim() : keyOf(c); };
  var html = document.documentElement;

  var bar = document.createElement('div'); bar.className = 'lv-ord-bar';
  bar.innerHTML = '<strong>Modo ordenar</strong><span class="lv-ord-hint">Arrastra cada video para moverlo · tira de la esquina ◢ para cambiar el tamaño</span>' +
    '<button type="button" data-a="reset">Restablecer</button><button type="button" data-a="copy" class="lv-ord-main">Copiar diseño</button><a href="/">Salir</a>' +
    '<span class="lv-ord-small">Pantalla muy angosta: ordena desde un computador.</span>';
  document.body.appendChild(bar); html.classList.add('lv-ord');
  if (innerWidth < 810) return; // phones use their own one-column layout: arrange on a computer

  function geo() {
    var r = grid.getBoundingClientRect(), cs = getComputedStyle(grid);
    var pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight), pt = parseFloat(cs.paddingTop), gap = parseFloat(cs.columnGap) || 0;
    var w = r.width - pl - pr, col = (w - 11 * gap) / 12;
    return { left: r.left + pl, top: r.top + scrollY + pt, step: col + gap, col: col, gap: gap };
  }
  // read where every card is right now (columns from the grid, height offset from the page)
  function measure() {
    var g = geo(), out = {};
    cards.forEach(function (c) {
      var cs = getComputedStyle(c), r = c.getBoundingClientRect();
      var start = Math.round((r.left - g.left) / g.step) + 1, span = Math.max(1, Math.round((r.width + g.gap) / g.step));
      out[keyOf(c)] = [start, span, +((r.top + scrollY - g.top) / innerWidth * 100).toFixed(1)];
    });
    return out;
  }
  function apply(L) {
    cards.forEach(function (c) { var v = L[keyOf(c)]; if (!v) return;
      c.style.setProperty('grid-row', '1', 'important'); c.style.setProperty('grid-column', v[0] + ' / span ' + v[1], 'important'); c.style.setProperty('margin-top', v[2] + 'vw', 'important'); });
  }
  var original = measure(), layout;
  try { layout = JSON.parse(localStorage.getItem(KEY)); } catch (e) { layout = null; }
  layout = layout || JSON.parse(JSON.stringify(original)); apply(layout);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(layout)); } catch (e) {} }

  cards.forEach(function (c) {
    var h = document.createElement('span'); h.className = 'lv-ord-h'; h.title = 'Cambiar tamaño'; h.textContent = '◢'; c.appendChild(h);
    var tag = document.createElement('span'); tag.className = 'lv-ord-tag'; tag.textContent = nameOf(c); c.appendChild(tag);
    c.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); }, true);
    c.addEventListener('pointerdown', function (e) {
      if (e.button) return; e.preventDefault(); var k = keyOf(c), v = layout[k], g = geo(), r = c.getBoundingClientRect();
      var resizing = e.target === h, x0 = e.pageX, y0 = e.pageY, top0 = r.top + scrollY, left0 = r.left;
      c.classList.add('is-moving'); c.setPointerCapture(e.pointerId);
      function move(ev) {
        var dx = ev.pageX - x0, dy = ev.pageY - y0;
        if (resizing) { v[1] = Math.max(1, Math.min(13 - v[0], Math.round((r.width + dx + g.gap) / g.step))); c.style.setProperty('grid-column', v[0] + ' / span ' + v[1], 'important'); }
        else c.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
        if (ev.clientY > innerHeight - 70) scrollBy(0, 14); else if (ev.clientY < 70) scrollBy(0, -14);
      }
      function up(ev) {
        c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
        c.classList.remove('is-moving'); c.style.transform = '';
        if (!resizing) {
          var dx = ev.pageX - x0, dy = ev.pageY - y0;
          v[0] = Math.max(1, Math.min(13 - v[1], Math.round((left0 + dx - g.left) / g.step) + 1));
          v[2] = Math.max(0, Math.round((top0 + dy - g.top) / innerWidth * 100 * 2) / 2);
        }
        apply(layout); save();
      }
      c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    });
  });

  bar.addEventListener('click', function (e) {
    var a = e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
    if (a === 'reset') { layout = JSON.parse(JSON.stringify(original)); apply(layout); try { localStorage.removeItem(KEY); } catch (x) {} flash(e.target, 'Listo ✓'); }
    if (a === 'copy') {
      var order = ['ep', '1', '2', '3', '4', '5', '6'], text = 'DISEÑO PORTADA LA VAIVÉN\n' + JSON.stringify(order.filter(function (k) { return layout[k]; }).reduce(function (o, k) { o[k] = layout[k]; return o; }, {}));
      var ok = function () { flash(e.target, 'Copiado ✓ pégalo en el chat'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
      function fallback() { var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); ok(); } catch (x) { prompt('Copia este texto:', text); } t.remove(); }
    }
  });
  function flash(btn, msg) { var t = btn.textContent; btn.textContent = msg; setTimeout(function () { btn.textContent = t; }, 1800); }
})();
