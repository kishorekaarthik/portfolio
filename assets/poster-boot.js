// Runs in <head> before the first paint: marks JS as on, notes reduced motion,
// defends against framing, and decides whether the hello intro plays.
(function () {
  'use strict';
  var r = document.documentElement;
  r.classList.add('js');

  // Clickjacking defence: GitHub Pages can't send frame-ancestors, so hide and try to break out.
  if (window.top !== window.self) {
    r.classList.add('kk-framed');
    try { window.top.location.replace(window.location.href); } catch (e) { }
  }

  var calm = false;
  try { calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }
  if (calm) r.classList.add('calm');

  // Hello intro: once per visit (shared with the terminal), never with reduced motion,
  // never when a link opens a section, never when framed.
  try {
    if (!calm && !location.hash && !sessionStorage.getItem('kk-intro') && !r.classList.contains('kk-framed')) {
      r.classList.add('intro-on');
    }
  } catch (e) { }

  // Safety net: if assets/poster.js failed to load, drop back to the static page
  // (no intro overlay, nothing waiting on an animation to become visible).
  window.addEventListener('load', function () {
    if (!window.kkPoster) r.classList.remove('js', 'intro-on');
  });
})();
