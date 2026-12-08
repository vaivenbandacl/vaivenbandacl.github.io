// Motion knobs (defaults = measured from the original; see TEARDOWN.md). Directions override per ?rx=<slug>.
window.__remix = window.__remix || {};
window.__remix.motion = Object.assign({
  wordReveal: { startDelay: 0.4, stagger: 0.05, y: 10, duration: 0.4, headlineDuration: 1.6 },
  galleryReveal: { fromOpacity: 0.4, y: 16, duration: 0.8 },
  springOmega: 9.1, // critically damped spring: w = springOmega / duration (fitted to the live headline)
}, window.__remix.motion || {});
