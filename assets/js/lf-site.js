// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lf-site.js
 * Small progressive enhancements for article pages. The page is complete
 * without this file. With it, figures animate when they scroll into view,
 * get a replay button, the header shows reading progress, and a lab shows
 * one experiment at a time.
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

  // Lab pages: show one experiment at a time, chosen from the menu. The address keeps the
  // choice (lab.html#2-write-rules...), so links and the Back button work.
  var menu = document.querySelector('.lf-lab-menu');
  if (menu && bw) {
    var layout = menu.parentNode, parts = Array.prototype.slice.call(layout.querySelectorAll('.lf-lab-part'));
    var links = Array.prototype.slice.call(menu.querySelectorAll('li a')), one = true, cur = 0;
    var open = function (on) { menu.classList.toggle('is-open', on); more.setAttribute('aria-expanded', String(on)); more.textContent = on ? 'Close the list' : 'Choose another experiment'; };
    var draw = function () {
      parts.forEach(function (p, i) { p.hidden = one && i !== cur; });
      links.forEach(function (a, i) { if (one && i === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      layout.classList.toggle('is-all', !one);
      all.textContent = one ? 'Show all on one page' : 'Show one at a time';
    };
    var top = function (el) {
      var head = document.querySelector('.lf-header'), y = el.getBoundingClientRect().top + window.scrollY - (head ? head.offsetHeight : 0) - 24;
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
    };
    // Show part i and move there. Focus follows, so keyboard and screen reader users land on it too.
    var go = function (i, push) {
      cur = i; open(false); draw();
      if (push) history.pushState(null, '', '#' + parts[i].getAttribute('data-part'));
      var h = parts[i].querySelector('h2, h3') || parts[i];
      h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
      top(one ? layout : parts[i]);
    };
    var fromHash = function () {
      var id = decodeURIComponent(location.hash.slice(1)), el = id && document.getElementById(id);
      for (var i = 0; i < parts.length; i++) if (el && parts[i].contains(el)) return i;
      return -1;
    };
    var add = function (host, taco) { bw.append(host, taco); return host.lastElementChild; };
    var all = add(menu, { t: 'button', a: { type: 'button', class: 'lf-lab-menu-btn', onclick: function () { one = !one; draw(); open(false); top(one ? layout : parts[cur]); } }, c: '' });
    var more = add(menu, { t: 'button', a: { type: 'button', class: 'lf-lab-menu-btn lf-lab-menu-more', onclick: function () { open(!menu.classList.contains('is-open')); } }, c: '' });
    links.forEach(function (a, i) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(i, true); }); });
    parts.forEach(function (p, i) {
      if (i === parts.length - 1) return;
      var name = links[i + 1].firstChild.textContent;
      add(p, { t: 'div', a: { class: 'lf-lab-next' }, c: { t: 'button', a: { type: 'button', class: 'lf-btn', onclick: function () { go(i + 1, true); } }, c: (i ? 'Next: ' : 'Start: ') + name } });
    });
    menu.classList.add('is-live');
    var start = fromHash(); cur = Math.max(0, start); open(false); draw();
    if (start > 0) window.addEventListener('load', function () { top(layout); });
    window.addEventListener('popstate', function () { var i = fromHash(); go(Math.max(0, i), false); });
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
