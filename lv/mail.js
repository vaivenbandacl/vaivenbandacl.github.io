// Email links: a mailto: link does nothing on computers without a mail app (e.g. Windows + Gmail in the browser).
// Clicking one opens a small menu instead: write from Gmail, open the mail app, or copy the address.
(function () {
  var box = null;
  function close() { if (box) { box.remove(); box = null; document.removeEventListener('keydown', onKey); } }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function copy(text, btn) {
    var done = function () { btn.textContent = 'Copiado ✓'; setTimeout(close, 900); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch (e) { btn.textContent = text; } t.remove(); }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (!a) { if (box && !box.contains(e.target)) close(); return; }
    e.preventDefault(); close();
    var href = a.getAttribute('href'), m = href.slice(7).split('?'), to = decodeURIComponent(m[0]);
    var q = new URLSearchParams((m[1] || '').replace(/\+/g, '%2B')), subject = q.get('subject') || '', body = q.get('body') || '';
    var gmail = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(to) + (subject ? '&su=' + encodeURIComponent(subject) : '') + (body ? '&body=' + encodeURIComponent(body) : '');
    box = document.createElement('div'); box.className = 'lv-mailbox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Escribir un correo');
    box.innerHTML = '<p class="lv-mb-to"></p>' +
      '<a class="lv-mb-btn" target="_blank" rel="noopener">Escribir desde Gmail</a>' +
      '<a class="lv-mb-btn">Abrir mi app de correo</a>' +
      '<button type="button" class="lv-mb-btn">Copiar dirección</button>' +
      '<button type="button" class="lv-mb-x" aria-label="Cerrar">×</button>';
    box.querySelector('.lv-mb-to').textContent = to;
    var btns = box.querySelectorAll('.lv-mb-btn');
    btns[0].href = gmail; btns[1].href = href;
    btns[0].addEventListener('click', function () { setTimeout(close, 100); });
    btns[1].addEventListener('click', function () { setTimeout(close, 100); });
    btns[2].addEventListener('click', function () { copy(to, btns[2]); });
    box.querySelector('.lv-mb-x').addEventListener('click', close);
    document.body.appendChild(box);
    // place it next to the link, kept inside the viewport
    var r = a.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    var x = Math.min(Math.max(12, r.left), innerWidth - w - 12), y = r.bottom + 10;
    if (y + h > innerHeight - 12) y = Math.max(12, r.top - h - 10);
    if (r.left > innerWidth - 120) x = Math.max(12, r.left - w - 12), y = Math.min(Math.max(12, r.top + r.height / 2 - h / 2), innerHeight - h - 12);
    box.style.left = x + 'px'; box.style.top = y + 'px';
    btns[0].focus(); document.addEventListener('keydown', onKey);
  });
})();
