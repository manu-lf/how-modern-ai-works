// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lf-analytics.js - a small, cookieless analytics hook for the series pages.
 *
 * Every page calls lfTrack(name, props). Where the events go is set in
 * series.json under "analytics" and written into each page as
 *   <meta name="lf-analytics" content='{"provider":"...","endpoint":"...","domain":"..."}'>
 *
 *   provider "none"      (default) nothing leaves the browser. Events are kept
 *                        in window.lfEvents so you can see them in the console.
 *   provider "plausible" events go to Plausible's Events API (plausible.io or a
 *                        self-hosted instance at "endpoint"), without loading
 *                        Plausible's own script.
 *   provider "endpoint"  events are POSTed as JSON to "endpoint", for a log
 *                        drain of your own (a small serverless function, etc.).
 *
 * No cookies, no local storage, no personal data, and nothing at all when the
 * browser sends Do Not Track or Global Privacy Control.
 *
 * Events: pageview, lab_use (first interaction with each lab on a page),
 * term_explainer (a Concepts and Terms explainer opened), download (book),
 * outbound (link to another site), read_75 (scrolled three quarters down).
 *
 * Code license: Apache-2.0 (see LICENSE).
 */
(function () {
  'use strict';
  var w = window, d = document;
  var cfg = { provider: 'none' };
  try {
    var m = d.querySelector('meta[name="lf-analytics"]');
    if (m) cfg = Object.assign(cfg, JSON.parse(m.getAttribute('content') || '{}'));
  } catch (e) { /* keep the default */ }
  var optedOut = navigator.doNotTrack === '1' || w.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  w.lfEvents = w.lfEvents || [];

  function send(body) {
    var url = cfg.provider === 'plausible' ? (cfg.endpoint || 'https://plausible.io').replace(/\/$/, '') + '/api/event' : cfg.endpoint;
    if (!url) return;
    var data = JSON.stringify(body);
    // text/plain keeps the request "simple", so no CORS preflight is needed.
    if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([data], { type: 'text/plain' }))) return;
    try { fetch(url, { method: 'POST', body: data, keepalive: true, headers: { 'Content-Type': 'text/plain' } }); } catch (e) { /* ignore */ }
  }

  function track(name, props) {
    var ev = { name: name, url: location.href.split('#')[0], referrer: d.referrer || null, props: props || {} };
    w.lfEvents.push(ev);
    if (optedOut || local || cfg.provider === 'none') return;
    if (cfg.provider === 'plausible') {
      send({ name: name, url: ev.url, domain: cfg.domain || location.hostname, referrer: ev.referrer, props: ev.props });
    } else if (cfg.provider === 'endpoint') {
      send({ event: name, url: ev.url, path: location.pathname, referrer: ev.referrer, props: ev.props,
        lang: navigator.language, screen: w.innerWidth, ts: new Date().toISOString() });
    }
  }
  w.lfTrack = track;

  // Page view, with the page kind so article, lab and reference pages can be compared.
  var path = location.pathname;
  var kind = /\/lab\.html$/.test(path) ? 'lab' : /\/articles\//.test(path) ? 'article' : 'site';
  track('pageview', { kind: kind });

  // First real use of each lab on the page.
  var usedLabs = {};
  d.addEventListener('input', labUse, true);
  d.addEventListener('click', function (e) {
    labUse(e);
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/downloads\/[^/]+\.(pdf|epub)$/.test(href)) track('download', { file: href.split('/').pop() });
    else if (a.host && a.host !== location.host && /^https?:/.test(a.href)) track('outbound', { host: a.host });
  }, true);
  function labUse(e) {
    var lab = e.target.closest && e.target.closest('.lf-lab[data-lab]');
    if (!lab) return;
    var id = lab.getAttribute('data-lab');
    if (usedLabs[id]) return;
    usedLabs[id] = 1;
    track('lab_use', { lab: id });
  }

  // Concepts and Terms explainers.
  d.addEventListener('toggle', function (e) {
    var el = e.target;
    if (el.open && el.classList && el.classList.contains('lf-gl-more')) {
      var entry = el.closest('.lf-gl-entry');
      track('term_explainer', { term: entry ? entry.id.replace(/^term-/, '') : '' });
    }
  }, true);

  // Read most of the page.
  var read = false;
  w.addEventListener('scroll', function () {
    if (read) return;
    var h = d.documentElement.scrollHeight - w.innerHeight;
    if (h > 400 && w.scrollY / h > 0.75) { read = true; track('read_75', { kind: kind }); }
  }, { passive: true });
})();
