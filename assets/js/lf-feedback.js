// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
//
// lf-feedback.js - a review tool for collecting feedback while reading the site.
//
// On or off for everyone by default, as set in series.json (feedback.default,
// carried in the lf-feedback-default meta tag). A reader's own choice wins:
// ?feedback=false, ?feedback=true or the switch on feedback.html is kept for a
// year in a cookie, lf_feedback. No cookie is set until someone chooses. When on, a feedback button sits in the header. Pressing it captures
// the visible part of the page and opens a small panel, which does not block
// the page, for a comment. Each record holds the time, the site version, the
// full URL (with its #anchor), the scroll position and viewport, the nearest
// heading, any selected text, the comment and a JPEG of the screen.
//
// Records stay in this browser (IndexedDB; localStorage is too small for
// screenshots). feedback.html lists them, downloads the latest or all as JSON
// or Markdown, emails them, and clears them. Nothing is sent anywhere.
//
// The screenshot uses html2canvas-pro (MIT, assets/vendor/), loaded only when
// the button is first pressed.
(function () {
  'use strict';
  var me = document.currentScript;
  var BASE = me && me.src ? me.src.replace(/assets\/js\/lf-feedback\.js.*$/, '') : './';
  var COOKIE = 'lf_feedback';
  var DB = 'lf-feedback', STORE = 'records';
  var meta = function (n) { var m = document.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') : ''; };
  var VERSION = meta('lf-version');
  var EMAIL = meta('lf-feedback-email');
  var SERIES = 'How Modern AI Works';

  // ---- on or off
  var params = new URLSearchParams(location.search);
  var flag = params.get('feedback');
  function setMode(on) { document.cookie = COOKIE + (on ? '=1' : '=0') + '; max-age=31536000; path=/; SameSite=Lax'; }
  if (flag === 'true' || flag === '1') setMode(true);
  if (flag === 'false' || flag === '0') setMode(false);
  var choice = (document.cookie.match(/(?:^|;\s*)lf_feedback=([01])/) || [])[1];
  var enabled = choice ? choice === '1' : meta('lf-feedback-default') === 'on';
  var onFeedbackPage = !!document.getElementById('lf-fb-page');
  if (!enabled && !onFeedbackPage) return;

  // ---- storage
  function db() {
    return new Promise(function (ok, fail) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE, { keyPath: 'id' }); };
      r.onsuccess = function () { ok(r.result); };
      r.onerror = function () { fail(r.error); };
    });
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, fail) {
        var t = d.transaction(STORE, mode), s = t.objectStore(STORE), out = fn(s);
        t.oncomplete = function () { ok(out && out.result !== undefined ? out.result : undefined); };
        t.onerror = function () { fail(t.error); };
      });
    });
  }
  var put = function (rec) { return tx('readwrite', function (s) { return s.put(rec); }); };
  var all = function () { return tx('readonly', function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return x.timestamp < y.timestamp ? 1 : -1; }); }); };
  var remove = function (id) { return tx('readwrite', function (s) { return s.delete(id); }); };
  var clearAll = function () { return tx('readwrite', function (s) { return s.clear(); }); };

  // ---- helpers
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function stamp(d) { return d.replace(/[:.]/g, '-').replace('T', '_').slice(0, 19); }
  function download(name, data, type) {
    var a = el('a', { href: URL.createObjectURL(new Blob([data], { type: type })), download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }
  function nearestHeading() {
    var hs = document.querySelectorAll('main h1, main h2, main h3, .lf-hero h1'), best = '';
    // Skip headings inside a lab experiment that is not showing.
    for (var i = 0; i < hs.length; i++) if (hs[i].getClientRects().length && hs[i].getBoundingClientRect().top <= 140) best = hs[i].textContent.trim();
    return best || (hs[0] ? hs[0].textContent.trim() : document.title);
  }
  var loading = null;
  function loadCapture() {
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (!loading) loading = new Promise(function (ok, fail) {
      var s = el('script', { src: BASE + 'assets/vendor/html2canvas-pro.js' });
      s.onload = function () { ok(window.html2canvas); };
      s.onerror = function () { loading = null; fail(new Error('screenshot library did not load')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function capture() {
    var w = document.documentElement.clientWidth, h = window.innerHeight, sy = window.scrollY;
    return loadCapture().then(function (h2c) {
      return h2c(document.documentElement, {
        // The sticky header would render at the top of the document, so pin it to the top of the view.
        onclone: function (d) { var hd = d.querySelector('.lf-header'); if (hd) { var hh = hd.offsetHeight; d.body.style.paddingTop = hh + 'px'; hd.style.position = 'absolute'; hd.style.top = sy + 'px'; hd.style.left = '0'; hd.style.right = '0'; } },
        x: window.scrollX, y: window.scrollY, width: w, height: h, windowWidth: w, windowHeight: h,
        scale: 1, useCORS: true, logging: false, backgroundColor: '#ffffff',
        ignoreElements: function (n) { return n.classList && (n.classList.contains('lf-fb-panel') || n.classList.contains('lf-fb-toast')); }
      });
    }).then(function (c) {
      var max = 1600;
      if (c.width > max) {
        var r = document.createElement('canvas'); r.width = max; r.height = Math.round(c.height * max / c.width);
        r.getContext('2d').drawImage(c, 0, 0, r.width, r.height); c = r;
      }
      return c.toDataURL('image/jpeg', 0.72);
    });
  }

  // ---- export formats
  function toMarkdown(recs) {
    var out = ['# Feedback on ' + SERIES, '', recs.length + ' note' + (recs.length === 1 ? '' : 's') + ', exported ' + new Date().toLocaleString() + '.', ''];
    recs.slice().reverse().forEach(function (r, i) {
      out.push('## ' + (i + 1) + '. ' + (r.heading || r.title));
      out.push('');
      out.push('* **When** - ' + new Date(r.timestamp).toLocaleString());
      out.push('* **Site version** - ' + (r.siteVersion || 'unknown'));
      out.push('* **URL** - ' + r.url);
      out.push('* **Page** - ' + r.title);
      out.push('* **View** - scrolled to ' + r.scroll.y + ' px in a ' + r.viewport.w + ' x ' + r.viewport.h + ' window');
      if (r.selection) out.push('* **Selected text** - "' + r.selection.replace(/\s+/g, ' ') + '"');
      out.push('* **Screenshot** - ' + (r.screenshot ? 'feedback-' + stamp(r.timestamp) + '.jpg, included in the JSON download' : 'none'));
      out.push('');
      out.push(r.comment || '(no comment)');
      out.push('');
    });
    return out.join('\n');
  }
  function mailto(recs) {
    var body = toMarkdown(recs);
    if (body.length > 1800) body = body.slice(0, 1800) + '\n\n[Cut short for email. The rest is in the feedback download.]';
    // A fixed, searchable prefix, then what the note is about and the site version.
    var about = recs.length === 1 ? (recs[0].heading || recs[0].title) : recs.length + ' notes';
    var subject = '[' + SERIES + ' feedback] ' + about + (VERSION ? ' (v' + VERSION + ')' : '');
    location.href = 'mailto:' + encodeURIComponent(EMAIL) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  function exportJson(recs) {
    return JSON.stringify({ series: SERIES, exported: new Date().toISOString(), siteVersion: VERSION, count: recs.length, records: recs }, null, 2);
  }

  // ---- the button and panel on every page
  function toast(msg) {
    var t = el('div', { class: 'lf-fb-toast', role: 'status', text: msg });
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }
  var panel = null, btn = null, badge = null, pending = null, selection = '';
  function refreshBadge() { all().then(function (a) { if (badge) { badge.textContent = a.length ? String(a.length) : ''; badge.hidden = !a.length; } }); }
  function openPanel() {
    if (panel) { panel.querySelector('textarea').focus(); return; }
    var now = new Date().toISOString();
    pending = {
      id: now + '-' + Math.random().toString(36).slice(2, 7), timestamp: now, siteVersion: VERSION,
      url: location.href, title: document.title, heading: nearestHeading(),
      scroll: { x: Math.round(window.scrollX), y: Math.round(window.scrollY) },
      viewport: { w: document.documentElement.clientWidth, h: window.innerHeight },
      selection: selection, userAgent: navigator.userAgent, comment: '', screenshot: ''
    };
    var shot = el('div', { class: 'lf-fb-shot', text: 'Capturing the screen...' });
    var area = el('textarea', { rows: '5', placeholder: 'What needs to change here?', 'aria-label': 'Feedback comment' });
    var status = el('div', { class: 'lf-fb-status' });
    var save = function (thenEmail) {
      pending.comment = area.value.trim();
      if (!pending.comment && !pending.screenshot) { status.textContent = 'Add a comment first.'; return; }
      var rec = pending;
      put(rec).then(function () { closePanel(); refreshBadge(); toast('Feedback saved.'); if (thenEmail) mailto([rec]); })
        .catch(function (e) { status.textContent = 'Could not save: ' + e.message; });
    };
    area.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save(false); if (e.key === 'Escape') closePanel(); });
    var head = el('div', { class: 'lf-fb-head' }, [el('strong', { text: 'Feedback on this view' }), el('button', { type: 'button', class: 'lf-fb-x', 'aria-label': 'Close', text: '×', onclick: closePanel })]);
    panel = el('aside', { class: 'lf-fb-panel', 'aria-label': 'Feedback' }, [
      head,
      el('div', { class: 'lf-fb-where', text: pending.heading + (VERSION ? ' · version ' + VERSION : '') }),
      selection ? el('blockquote', { class: 'lf-fb-sel', text: selection.length > 240 ? selection.slice(0, 240) + '...' : selection }) : null,
      shot, area,
      el('div', { class: 'lf-fb-row' }, [
        el('button', { type: 'button', class: 'lf-btn', text: 'Save', onclick: function () { save(false); } }),
        el('button', { type: 'button', class: 'lf-btn lf-btn-light', text: 'Save and email', onclick: function () { save(true); } }),
        el('a', { href: BASE + 'feedback.html', class: 'lf-fb-all', text: 'All feedback' })
      ]),
      status
    ]);
    // Drag by the header, so the panel can be moved off whatever it covers.
    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      var r = panel.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      var move = function (m) { panel.style.left = Math.max(0, m.clientX - dx) + 'px'; panel.style.top = Math.max(0, m.clientY - dy) + 'px'; panel.style.right = 'auto'; panel.style.bottom = 'auto'; };
      var up = function () { removeEventListener('pointermove', move); removeEventListener('pointerup', up); };
      addEventListener('pointermove', move); addEventListener('pointerup', up);
    });
    document.body.appendChild(panel);
    area.focus();
    var rec = pending;
    capture().then(function (url) {
      rec.screenshot = url;
      if (pending === rec) { shot.textContent = ''; shot.appendChild(el('img', { src: url, alt: 'Screenshot of this view' })); }
    }).catch(function (e) {
      if (pending === rec) shot.textContent = 'No screenshot (' + e.message + '). The address and scroll position are still saved.';
    });
  }
  function closePanel() { if (panel) panel.remove(); panel = null; pending = null; }

  function addButton() {
    var nav = document.querySelector('.lf-nav');
    if (!nav) return;
    badge = el('span', { class: 'lf-fb-count', hidden: '' });
    btn = el('button', { type: 'button', class: 'lf-fb-btn', title: 'Leave feedback on this view', 'aria-label': 'Leave feedback on this view' });
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M4 5h16v11H9l-5 4z"/><path stroke="currentColor" stroke-width="2" d="M8 9h8M8 12h5"/></svg>';
    btn.appendChild(badge);
    // Read the selection before the click can clear it.
    btn.addEventListener('pointerdown', function () { selection = String(window.getSelection() || '').trim().slice(0, 2000); });
    btn.addEventListener('click', openPanel);
    nav.appendChild(btn);
    refreshBadge();
  }

  // ---- the feedback page
  function renderPage(root) {
    all().then(function (recs) {
      root.innerHTML = '';
      var mode = el('p', { class: 'lf-fb-mode' }, [
        el('label', { class: 'lf-fb-switch' }, [
          (function () { var c = el('input', { type: 'checkbox', role: 'switch' }); c.checked = enabled; c.addEventListener('change', function () {
            setMode(c.checked); enabled = c.checked;
            if (enabled && !btn) addButton();
            if (!enabled && btn) { btn.remove(); btn = null; badge = null; closePanel(); }
            renderPage(root);
          }); return c; })(),
          el('span', { text: 'Show the feedback button on every page' })
        ]),
        el('span', { class: 'lf-fb-hint', text: enabled ? 'The feedback button is on. You can turn it off here, and this browser will remember.' : 'The feedback button is off in this browser. You can turn it back on here.' })
      ]);
      root.appendChild(mode);
      var latest = recs.slice(0, 1);
      root.appendChild(el('p', { class: 'lf-fb-actions' }, [
        el('button', { type: 'button', class: 'lf-btn', text: 'Download all (JSON)', onclick: function () { download('feedback-' + stamp(new Date().toISOString()) + '.json', exportJson(recs), 'application/json'); } }),
        el('button', { type: 'button', class: 'lf-btn lf-btn-light', text: 'Download latest (JSON)', onclick: function () { download('feedback-latest-' + stamp(latest[0].timestamp) + '.json', exportJson(latest), 'application/json'); } }),
        el('button', { type: 'button', class: 'lf-btn lf-btn-light', text: 'Download all (Markdown)', onclick: function () { download('feedback-' + stamp(new Date().toISOString()) + '.md', toMarkdown(recs), 'text/markdown'); } }),
        el('button', { type: 'button', class: 'lf-btn lf-btn-light', text: 'Email all', onclick: function () { mailto(recs); } }),
        el('button', { type: 'button', class: 'lf-btn lf-btn-light lf-fb-danger', text: 'Clear all', onclick: function () {
          if (confirm('Delete all ' + recs.length + ' feedback notes from this browser? Download them first if you need them.')) clearAll().then(function () { renderPage(root); });
        } })
      ]));
      Array.prototype.forEach.call(root.querySelectorAll('.lf-fb-actions button'), function (b) { if (!recs.length) b.disabled = true; });
      root.appendChild(el('p', { text: recs.length ? recs.length + ' note' + (recs.length === 1 ? '' : 's') + ' saved in this browser, newest first. The Markdown download leaves out the screenshots; the JSON download includes them.' : 'No feedback saved in this browser yet.' }));
      recs.forEach(function (r) {
        var item = el('article', { class: 'lf-fb-item' }, [
          r.screenshot ? el('a', { href: '#', class: 'lf-fb-thumb', title: 'Download this screenshot', onclick: function (e) {
            e.preventDefault(); var a = el('a', { href: r.screenshot, download: 'feedback-' + stamp(r.timestamp) + '.jpg' }); document.body.appendChild(a); a.click(); a.remove();
          } }, [el('img', { src: r.screenshot, alt: 'Screenshot for this note', loading: 'lazy' })]) : el('div', { class: 'lf-fb-thumb lf-fb-noshot', text: 'No screenshot' }),
          el('div', { class: 'lf-fb-body' }, [
            el('div', { class: 'lf-fb-when', text: new Date(r.timestamp).toLocaleString() + (r.siteVersion ? ' · version ' + r.siteVersion : '') }),
            el('a', { href: r.url, class: 'lf-fb-url', text: (r.heading || r.title) }),
            el('div', { class: 'lf-fb-path', text: r.url.replace(/^https?:\/\/[^/]+/, '') }),
            r.selection ? el('blockquote', { class: 'lf-fb-sel', text: r.selection }) : null,
            el('p', { class: 'lf-fb-comment', text: r.comment || '(no comment)' }),
            el('p', { class: 'lf-fb-itemrow' }, [
              el('button', { type: 'button', class: 'lf-fb-link', text: 'Download', onclick: function () { download('feedback-' + stamp(r.timestamp) + '.json', exportJson([r]), 'application/json'); } }),
              el('button', { type: 'button', class: 'lf-fb-link', text: 'Email', onclick: function () { mailto([r]); } }),
              el('button', { type: 'button', class: 'lf-fb-link lf-fb-danger', text: 'Delete', onclick: function () { remove(r.id).then(function () { renderPage(root); }); } })
            ])
          ])
        ]);
        root.appendChild(item);
      });
    }).catch(function (e) { root.textContent = 'Feedback storage is not available in this browser: ' + e.message; });
  }

  function start() {
    if (enabled) addButton();
    var root = document.getElementById('lf-fb-page');
    if (root) renderPage(root);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
