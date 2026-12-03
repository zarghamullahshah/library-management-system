/* Shared page motion for Sahiwal Public Library: sticky nav, scroll
   progress, one-shot scroll reveals and animated counters.
   transform/opacity only; prefers-reduced-motion respected. */

(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Sticky nav: blur + shadow once the page has scrolled. */
  var nav = document.getElementById('nav');
  if (nav) {
    var sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.style.cssText = 'position:absolute;top:1px;left:0;width:1px;height:1px;';
    document.body.prepend(sentinel);
    var navIO = new IntersectionObserver(function (entries) {
      nav.classList.toggle('scrolled', !entries[0].isIntersecting);
    });
    navIO.observe(sentinel);
  }

  /* Scroll progress bar. */
  var bar = document.getElementById('scroll-progress');
  if (bar) {
    var onScroll = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* One-shot reveals, ~24px rise, staggered within a row. */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });

  /* Animated counters: easeOutCubic, 1200-1600ms, on view. */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;
    if (reduceMotion) { el.textContent = format(target); return; }
    var start = null, dur = 1400;
    var decimals = (el.getAttribute('data-count').indexOf('.') !== -1) ? 1 : 0;
    function frame(ts) {
      if (!start) start = ts;
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = format(target * eased, decimals);
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function format(n, decimals) {
    return decimals
      ? n.toFixed(decimals)
      : Math.round(n).toLocaleString('en-GB');
  }
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); }
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('.count').forEach(function (el) { cio.observe(el); });

  /* Toast confirmations (used by the app). */
  window.showToast = function (msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.classList.remove('show'); }, 3200);
  };
})();
