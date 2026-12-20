// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lf-site.js
 * Small progressive enhancements for article pages. The page is complete
 * without this file. With it, figures animate when they scroll into view,
 * get a replay button, and the header shows reading progress.
 */
(function () {
  'use strict';
  var bw = window.bw;
  var figs = window.LFFigures;

  // Reading progress bar in the header.
  var bar = document.querySelector('.lf-progress');
  if (bar) {
    var onScroll = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Figures: arm, play when visible, add replay.
  var list = Array.prototype.slice.call(document.querySelectorAll('figure.lf-fig[data-fig]'));
  function play(el) {
    el.classList.remove('lf-play');
    void el.getBoundingClientRect(); // restart CSS animations
    el.classList.add('lf-play');
  }
  list.forEach(function (el) {
    el.classList.add('lf-armed');
    var cap = el.querySelector('figcaption');
    if (cap && bw) {
      bw.append(cap, {
        t: 'button', a: { class: 'lf-replay', type: 'button', 'aria-label': 'Replay animation', onclick: function () { play(el); } },
        c: 'Replay'
      });
    }
    var name = el.getAttribute('data-fig');
    var fn = figs && figs.figures[name];
    if (fn && typeof fn.enhance === 'function') fn.enhance(el, bw);
  });

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { play(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.35 });
    list.forEach(function (el) { io.observe(el); });
  } else {
    list.forEach(play);
  }

  // Decorative floating tokens in the hero.
  var tok = document.querySelector('.lf-hero-tokens');
  if (tok && bw && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var words = ['The', ' client', ' meeting', ' has', ' been', ' moved', ' to', ' Thursday', '{"role":', '"user"', 'messages[ ]', 'tokens', 'p=0.22', 'finish_reason', '"assistant"'];
    var kids = words.map(function (w, i) {
      return { t: 'span', a: { style: 'left:' + (58 + (i * 37) % 38) + '%;top:' + (20 + (i * 53) % 70) + '%;animation-delay:' + (i * 0.9) + 's' }, c: w };
    });
    bw.mount(tok, { t: 'div', c: kids });
  }

  // Keep hover definitions on screen. A tooltip centred over a word near the edge
  // of a phone screen would otherwise run off the side.
  function placeTip(e) {
    var t = e.target.closest && e.target.closest('.lf-term');
    var tip = t && t.querySelector('.lf-tip');
    if (!tip) return;
    tip.style.marginLeft = '0px';
    var r = tip.getBoundingClientRect(), pad = 8, vw = document.documentElement.clientWidth;
    var shift = r.left < pad ? pad - r.left : (r.right > vw - pad ? (vw - pad) - r.right : 0);
    if (shift) tip.style.marginLeft = shift + 'px';
  }
  document.addEventListener('mouseover', placeTip);
  document.addEventListener('focusin', placeTip);
})();
