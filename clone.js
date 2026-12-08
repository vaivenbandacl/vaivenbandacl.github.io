// Rebuilt Framer runtime behaviors (the original runtime is stripped).
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const M = (window.__remix && window.__remix.motion) || {}; const WR = M.wordReveal, GR = M.galleryReveal;
  // Framer "duration + bounce:0" spring ~= critically damped: x(t) = 1 - (1 + wt) e^(-wt).
  // Fitted on the live info headline: duration 1.6s -> w ~= 5.7, so w = 9.1 / duration.
  const spring = (dur) => { const w = (M.springOmega || 9.1) / dur; return (t) => 1 - (1 + w * t) * Math.exp(-w * t); };
  function animate(el, { delay, dur, y = 0 }) {
    if (reduce) { el.style.opacity = 1; el.style.transform = 'none'; return; }
    const ease = spring(dur), t0 = performance.now() + delay * 1000, end = dur * 1.6;
    (function frame(now) {
      const t = Math.max(0, (now - t0) / 1000), k = Math.min(1, ease(t));
      el.style.opacity = 0.001 + (1 - 0.001) * k;
      el.style.transform = y ? `translateY(${(1 - k) * y}px)` : 'none';
      if (t < end) requestAnimationFrame(frame); else { el.style.opacity = 1; el.style.transform = 'none'; }
    })(performance.now());
  }

  // 1) Word-by-word text appear (tokenization "word", y:10, startDelay .4, stagger .05).
  //    Info headline uses duration 1.6; "back to overview" links use 0.4 (both from the page bundles).
  const containers = new Set();
  document.querySelectorAll('span[style*="opacity:0.001"]').forEach((s) => containers.add(s.closest('[data-framer-component-type="RichTextContainer"]') || s.parentElement));
  containers.forEach((c) => {
    const dur = c.closest('[data-rx-headline]') ? WR.headlineDuration : WR.duration;
    [...c.querySelectorAll('span[style*="opacity:0.001"]')].forEach((s, i) => animate(s, { delay: WR.startDelay + i * WR.stagger, dur, y: WR.y }));
  });

  // 2) Element appear animations, params read from Framer's own (inert) appear JSON.
  const cfgEl = document.getElementById('__framer__appearAnimationsContent');
  const bpEl = document.getElementById('__framer__breakpoints');
  if (cfgEl) {
    const cfg = JSON.parse(cfgEl.textContent), bps = bpEl ? JSON.parse(bpEl.textContent) : [];
    const active = (bps.find((b) => matchMedia(b.mediaQuery).matches) || {}).hash;
    document.querySelectorAll('[data-framer-appear-id]').forEach((el) => {
      const c = cfg[el.getAttribute('data-framer-appear-id')]; if (!c) return;
      const v = (active && c[active]) || c.default; const tr = (v.animate && v.animate.transition) || {};
      animate(el, { delay: tr.delay || 0, dur: tr.duration || 0.4, y: (v.initial && v.initial.y) || 0 });
    });
  }

  // 3) Looping reels: SSR includes a copy per breakpoint variant (the Framer runtime prunes the
  //    inactive ones). Only the copy that is actually displayed gets its src and plays.
  const syncVideos = () => document.querySelectorAll('video[data-src]').forEach((v) => {
    const shown = v.offsetParent !== null || v.getClientRects().length > 0;
    if (shown) {
      if (!v.getAttribute('src')) v.src = v.dataset.src;
      v.muted = true; const p = v.play(); if (p) p.catch(() => {});
    } else if (!v.paused) v.pause();
  });
  syncVideos();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(syncVideos, 150); });

  // 4) Photo detail galleries: gallery-fix marker + in-view reveal
  //    (enter {opacity:.4, y:16} -> {1, 0}, spring bounce .2 / duration .8, animateOnce, threshold 0).
  document.querySelectorAll('.framer-hn0fjm').forEach((g) => g.setAttribute('data-gallery-fix', 'true'));
  const reveal = [...document.querySelectorAll('[style*="opacity:0.4"][style*="translateY(16px)"]')];
  if (reveal.length) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const el = e.target; const o0 = GR.fromOpacity; el.style.opacity = o0;
      if (reduce) { el.style.opacity = 1; el.style.transform = 'none'; return; }
      const ease = spring(GR.duration), t0 = performance.now();
      (function f(now) { const t = (now - t0) / 1000, k = Math.min(1, ease(t));
        el.style.opacity = o0 + (1 - o0) * k; el.style.transform = `translateY(${(1 - k) * GR.y}px)`;
        if (t < GR.duration * 1.6) requestAnimationFrame(f); else { el.style.opacity = 1; el.style.transform = 'none'; } })(t0);
    }), { threshold: 0 });
    reveal.forEach((el) => io.observe(el));
  }
})();
