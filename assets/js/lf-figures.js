/*
 * lf-figures.js
 * Shared animated figures for the "How Modern AI Works" series.
 *
 * Each figure is a function that returns a bitwrench TACO ({t, a, c}).
 * The same function runs in two places:
 *   1. At build time (Node), tools/build.mjs renders it to static SVG with
 *      bw.html(), so the figure is in the HTML for search engines, readers
 *      without JavaScript, and print.
 *   2. In the browser, lf-site.js adds the "armed" and "play" classes so the
 *      CSS animations run when the figure scrolls into view. Some figures
 *      also have an enhance() step for richer behavior.
 *
 * Rule: a figure never carries information that is missing from the text.
 */
(function (root) {
  'use strict';

  // Leapfrog brand palette (brand.lftechnology.com/colors)
  var C = {
    green: '#038E43', green80: '#2AA764', green50: '#65CD95', green30: '#8DE6B5', green10: '#B4FFD6',
    abyss: '#111111', obsidian: '#333333', ivory: '#D9D9D9', white: '#FFFFFF', merino: '#FEFAF2',
    sun: '#FFD700', amethyst: '#822EA0', cerulean: '#102B7B', blush: '#EA4C89', emerald: '#00DF66'
  };

  // Small helpers so the figure code below reads like a drawing.
  function svg(w, h, label, children) {
    return {
      t: 'svg',
      a: { viewBox: '0 0 ' + w + ' ' + h, role: 'img', 'aria-label': label, class: 'lf-svg', preserveAspectRatio: 'xMidYMid meet' },
      c: [{ t: 'title', c: label }].concat(children)
    };
  }
  function g(attrs, children) { return { t: 'g', a: attrs || {}, c: children }; }
  function rect(x, y, w, h, fill, extra) {
    var a = { x: x, y: y, width: w, height: h, rx: 8, fill: fill };
    for (var k in extra || {}) a[k] = extra[k];
    return { t: 'rect', a: a };
  }
  function text(x, y, s, extra) {
    var a = { x: x, y: y, 'text-anchor': 'middle' };
    for (var k in extra || {}) a[k] = extra[k];
    return { t: 'text', a: a, c: s };
  }
  // Stagger helper: CSS reads --d as the animation delay.
  function delay(sec) { return '--d:' + sec + 's'; }

  // ------------------------------------------------------------------
  // Figure: arc. The long arc from human computers to language models.
  // ------------------------------------------------------------------
  function arc() {
    var eras = [
      { y: 'Early 1900s', n: 'Human computers', s: 'People calculate by hand' },
      { y: '1940s-50s', n: 'Electronic machines', s: 'Speed, wired per problem' },
      { y: '1950s-2000s', n: 'Programming languages', s: 'Say exactly what you want' },
      { y: '1970s-80s', n: 'Rules & expert systems', s: 'Knowledge as if-then rules' },
      { y: '1990s-2010s', n: 'Learning from data', s: 'Perception becomes workable' },
      { y: '2017-today', n: 'Language models', s: 'Plain-language instructions' }
    ];
    // Labels alternate above and below the line so long names never collide.
    var W = 960, H = 300, x0 = 115, step = (W - 230) / (eras.length - 1), cy = 150;
    var nodes = eras.map(function (e, i) {
      var x = x0 + i * step, last = i === eras.length - 1, up = i % 2 === 1;
      var ly = up ? cy - 78 : cy + 44;
      return g({ class: 'lf-pop', style: delay(0.3 + i * 0.35) }, [
        { t: 'line', a: { x1: x, y1: up ? cy - 14 : cy + 14, x2: x, y2: up ? cy - 30 : cy + 30, stroke: C.ivory, 'stroke-width': 2 } },
        text(x, ly, e.y, { class: 'lf-t-small', fill: last ? C.green : C.obsidian, 'font-weight': 700 }),
        text(x, ly + 22, e.n, { class: 'lf-t-label', fill: C.abyss }),
        text(x, ly + 42, e.s, { class: 'lf-t-small', fill: C.obsidian }),
        { t: 'circle', a: { cx: x, cy: cy, r: last ? 16 : 11, fill: last ? C.green : C.white, stroke: last ? C.green : C.obsidian, 'stroke-width': 3, class: last ? 'lf-pulse' : '' } }
      ]);
    });
    return svg(W, H, 'Timeline of computing and AI from human computers in the early 1900s to language models today', [
      { t: 'line', a: { x1: x0, y1: cy, x2: W - x0, y2: cy, stroke: C.ivory, 'stroke-width': 6, 'stroke-linecap': 'round' } },
      { t: 'line', a: { x1: x0, y1: cy, x2: W - x0, y2: cy, stroke: C.green, 'stroke-width': 6, 'stroke-linecap': 'round', class: 'lf-draw', pathLength: 100 } },
      text(W / 2, 288, 'Each step reduced the effort needed to hand work to a machine', { class: 'lf-t-caption lf-pop', style: delay(2.6), fill: C.green })
    ].concat(nodes));
  }

  // ------------------------------------------------------------------
  // Figure: delegation. Who sets goals, plans, and does the work.
  // ------------------------------------------------------------------
  function delegation() {
    var cols = ['Before the internet', 'Search era', 'AI era', 'Next'];
    var rows = ['Sets the goal', 'Gathers info & plans', 'Does the work'];
    // P = people, M = machines, PM = people with machines
    var cells = [
      ['P', 'P', 'P', 'PM'],
      ['P', 'P', 'M', 'M'],
      ['P', 'P', 'M', 'M']
    ];
    var W = 960, H = 300, lx = 190, cw = 185, ch = 60, top = 60;
    var out = [];
    cols.forEach(function (c, j) {
      out.push(text(lx + j * cw + cw / 2, 38, c, { class: 'lf-t-label lf-pop', style: delay(0.2 + j * 0.6), fill: C.abyss }));
    });
    rows.forEach(function (r, i) {
      out.push(text(lx - 14, top + i * (ch + 12) + ch / 2 + 6, r, { 'text-anchor': 'end', class: 'lf-t-label', fill: C.obsidian }));
      cells[i].forEach(function (v, j) {
        var x = lx + j * cw + 8, y = top + i * (ch + 12);
        var fill = v === 'P' ? C.merino : (v === 'M' ? C.green : C.green30);
        var tf = v === 'M' ? C.white : C.abyss;
        var label = v === 'P' ? 'People' : (v === 'M' ? 'Machines' : 'People + machines');
        out.push(g({ class: 'lf-pop', style: delay(0.4 + j * 0.6 + i * 0.12) }, [
          rect(x, y, cw - 16, ch, fill, { stroke: v === 'P' ? C.ivory : C.green, 'stroke-width': 2 }),
          text(x + (cw - 16) / 2, y + ch / 2 + 6, label, { class: 'lf-t-label', fill: tf })
        ]));
      });
    });
    out.push(text(W / 2, 288, 'Search scaled knowledge. AI scales work.', { class: 'lf-t-caption lf-pop', style: delay(3.2), fill: C.green }));
    return svg(W, H, 'Table showing that before the internet and in the search era people set goals, planned and did the work, while in the AI era machines plan and do the work with people setting goals', out);
  }

  // ------------------------------------------------------------------
  // Figure: predict. One step of next-token prediction.
  // The static version shows one step. enhance() animates several steps.
  // ------------------------------------------------------------------
  var PREDICT_STEPS = [
    { ctx: 'The client meeting has been moved to', cands: [[' Thursday', 22], [' next', 15], [' tomorrow', 11], [' Friday', 8], [' Monday', 6]], pick: 0 },
    { ctx: 'The client meeting has been moved to Thursday', cands: [[' at', 31], ['.', 24], [' morning', 9], [' afternoon', 8], [',', 7]], pick: 0 },
    { ctx: 'The client meeting has been moved to Thursday at', cands: [[' 10', 18], [' 2', 14], [' 3', 12], [' noon', 9], [' 11', 8]], pick: 0 },
    { ctx: 'The client meeting has been moved to Thursday at 10', cands: [[' am', 46], [':', 21], ['.', 9], [' o', 4], [' AM', 4]], pick: 0 },
    { ctx: 'The client meeting has been moved to Thursday at 10 am', cands: [['.', 63], [',', 12], [' in', 6], [' to', 4], [' so', 3]], pick: 0 }
  ];
  function predictSvg(stepIndex) {
    var s = PREDICT_STEPS[stepIndex || 0];
    var W = 960, H = 370, bx = 330, bw = 520, by = 120, bh = 30, gap = 12;
    var bars = s.cands.map(function (cd, i) {
      var y = by + i * (bh + gap), w = Math.round(bw * cd[1] / 70), picked = i === s.pick;
      return g({ class: 'lf-pop', style: delay(0.2 + i * 0.12) }, [
        text(bx - 16, y + bh / 2 + 6, JSON.stringify(cd[0]), { 'text-anchor': 'end', class: 'lf-t-mono', fill: C.abyss }),
        rect(bx, y, bw, bh, '#F2F2F2', { rx: 6 }),
        rect(bx, y, w, bh, picked ? C.green : C.green30, { rx: 6, class: 'lf-grow', style: delay(0.3 + i * 0.12) + ';transform-origin:' + bx + 'px ' + y + 'px' }),
        text(bx + w + 10, y + bh / 2 + 6, cd[1] + '%', { 'text-anchor': 'start', class: 'lf-t-small', fill: C.obsidian })
      ]);
    });
    return svg(W, H, 'Next-token prediction: the model scores possible next tokens for the text "' + s.ctx + '" and picks one', [
      rect(40, 24, W - 80, 62, C.abyss, { rx: 12 }),
      { t: 'text', a: { x: 64, y: 63, 'text-anchor': 'start', class: 'lf-t-mono', fill: C.white, 'xml:space': 'preserve' }, c: [
        s.ctx,
        { t: 'tspan', a: { class: 'lf-next', fill: C.green50 }, c: s.cands[s.pick][0] }
      ] },
      text(bx - 16, by - 14, 'candidate', { 'text-anchor': 'end', class: 'lf-t-small', fill: C.obsidian }),
      text(bx, by - 14, 'probability (illustrative)', { 'text-anchor': 'start', class: 'lf-t-small', fill: C.obsidian }),
      text(W / 2, 358, 'Score every token, pick one, append it, repeat', { class: 'lf-t-caption', fill: C.green })
    ].concat(bars));
  }
  function predict() { return predictSvg(0); }
  predict.enhance = function (figEl, bw) {
    var i = 0, holder = figEl.querySelector('.lf-fig-body');
    if (!holder || !bw) return;
    setInterval(function () {
      if (!figEl.classList.contains('lf-play')) return;
      i = (i + 1) % PREDICT_STEPS.length;
      bw.mount(holder, predictSvg(i));
    }, 2600);
  };

  // ------------------------------------------------------------------
  // Figure: wire. You -> app -> model API and back.
  // ------------------------------------------------------------------
  function wire() {
    var W = 960, H = 250, y = 70, bh = 90, bw = 200;
    var boxes = [
      { x: 40, n: 'You', s: 'types a question', f: C.merino, tf: C.abyss },
      { x: 380, n: 'The application', s: 'builds the request', f: C.abyss, tf: C.white },
      { x: 720, n: 'Model API', s: 'runs the prediction loop', f: C.green, tf: C.white }
    ];
    var out = boxes.map(function (b) {
      return g({}, [
        rect(b.x, y, bw, bh, b.f, { rx: 14, stroke: b.f === C.merino ? C.ivory : b.f, 'stroke-width': 2 }),
        text(b.x + bw / 2, y + 40, b.n, { class: 'lf-t-label', fill: b.tf }),
        text(b.x + bw / 2, y + 64, b.s, { class: 'lf-t-small', fill: b.tf })
      ]);
    });
    out.push({ t: 'line', a: { x1: 240, y1: y + bh / 2, x2: 380, y2: y + bh / 2, stroke: C.ivory, 'stroke-width': 4, 'stroke-dasharray': '6 8' } });
    out.push({ t: 'line', a: { x1: 580, y1: y + bh / 2, x2: 720, y2: y + bh / 2, stroke: C.ivory, 'stroke-width': 4, 'stroke-dasharray': '6 8' } });
    // Packets. CSS moves them along x; their labels swap between request and response.
    out.push(g({ class: 'lf-packet lf-packet-a' }, [
      rect(-56, y + bh / 2 - 16, 112, 32, C.sun, { rx: 16 }),
      text(0, y + bh / 2 + 6, 'text', { class: 'lf-t-small', fill: C.abyss })
    ]));
    out.push(g({ class: 'lf-packet lf-packet-b' }, [
      rect(-70, y + bh / 2 - 16, 140, 32, C.sun, { rx: 16, class: 'lf-req' }),
      text(0, y + bh / 2 + 6, 'messages[ ]', { class: 'lf-t-mono-s lf-req', fill: C.abyss }),
      rect(-70, y + bh / 2 - 16, 140, 32, C.green10, { rx: 16, class: 'lf-res' }),
      text(0, y + bh / 2 + 6, 'choices[0]', { class: 'lf-t-mono-s lf-res', fill: C.abyss })
    ]));
    out.push(text(480, 210, 'HTTPS POST with JSON. The messages array is the only way in.', { class: 'lf-t-caption', fill: C.green }));
    return svg(W, H, 'Diagram: you type a question, the application builds a JSON request with a messages array, sends it to the model API, and receives a response', out);
  }

  // ------------------------------------------------------------------
  // Figure: ladder. The series as a staircase of capabilities.
  // ------------------------------------------------------------------
  function ladder() {
    var steps = [
      ['1', 'Prediction'], ['2', 'Context'], ['3', 'RAG'], ['4', 'Multimodal'],
      ['5', 'Tools'], ['6', 'MCP'], ['7', 'Skills'], ['8', 'Bots'], ['9', 'A2A'],
      ['10', 'Workflows'], ['11', 'Agents'], ['12-14', 'Your work'], ['15-18', 'Production']
    ];
    var W = 960, H = 330, n = steps.length, sw = (W - 80) / n, base = 290, rise = 16;
    var parts = [C.green10, C.green30, C.green50, C.green80, C.green];
    function partColor(i) { return i < 4 ? parts[0] : i < 9 ? parts[1] : i < 11 ? parts[2] : i < 12 ? parts[3] : parts[4]; }
    var out = steps.map(function (s, i) {
      var h = 40 + i * rise, x = 40 + i * sw, top = base - h;
      return g({ class: 'lf-rise', style: delay(0.15 + i * 0.14) + ';transform-origin:' + (x + sw / 2) + 'px ' + base + 'px' }, [
        rect(x + 3, top, sw - 6, h, partColor(i), { rx: 6, stroke: i === 0 ? C.abyss : 'none', 'stroke-width': 3 }),
        text(x + sw / 2, top + 22, s[0], { class: 'lf-t-small', fill: i >= 11 ? C.white : C.abyss }),
        { t: 'text', a: { x: x + sw / 2, y: top - 10, 'text-anchor': 'middle', class: 'lf-t-tiny', fill: C.obsidian }, c: s[1] }
      ]);
    });
    return svg(W, H, 'The series as a staircase: prediction, context, RAG, multimodal, tools, MCP, skills, bots, A2A, workflows, agents, AI for your own work, and AI in production', [
      { t: 'defs', c: [{ t: 'marker', a: { id: 'lf-arrow', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, c: [{ t: 'path', a: { d: 'M 0 0 L 10 5 L 0 10 z', fill: C.blush } }] }] },
      { t: 'line', a: { x1: 40, y1: base, x2: W - 40, y2: base, stroke: C.obsidian, 'stroke-width': 2 } },
      text(175, 316, 'I  Foundations', { class: 'lf-t-tiny', fill: C.obsidian }),
      text(445, 316, 'II  Doing things', { class: 'lf-t-tiny', fill: C.obsidian }),
      text(675, 316, 'III  Deciding', { class: 'lf-t-tiny', fill: C.obsidian }),
      text(785, 316, 'IV  Your work', { class: 'lf-t-tiny', fill: C.obsidian }),
      text(895, 316, 'V  Production', { class: 'lf-t-tiny', fill: C.obsidian })
    ].concat(out));
  }

  // ==================================================================
  // Article 2
  // ==================================================================

  // Figure: replay. The messages array grows on every turn.
  function replay() {
    var K = {
      sys: { f: C.abyss, tf: C.white, n: 'system' },
      tpl: { f: C.amethyst, tf: C.white, n: 'template (added by app)' },
      usr: { f: C.merino, tf: C.abyss, n: 'user', s: C.ivory },
      ast: { f: C.green30, tf: C.abyss, n: 'assistant' },
      pst: { f: C.sun, tf: C.abyss, n: 'user + pasted draft' }
    };
    var turns = [
      { tok: '52', msgs: [['sys', 16], ['usr', 16, 1]] },
      { tok: '190', msgs: [['sys', 16], ['usr', 16], ['ast', 26], ['usr', 16, 1]] },
      { tok: '1,020', msgs: [['sys', 16], ['usr', 16], ['ast', 26], ['usr', 16], ['ast', 30], ['pst', 70, 1]] },
      { tok: '2,650', msgs: [['sys', 16], ['tpl', 84, 1], ['usr', 16], ['ast', 26], ['usr', 16], ['ast', 30], ['pst', 70], ['ast', 32], ['usr', 16, 1]] }
    ];
    var W = 960, H = 400, base = 330, cw = 170, gap = 60, x0 = (W - (4 * cw + 3 * gap)) / 2;
    var out = [];
    turns.forEach(function (t, j) {
      var x = x0 + j * (cw + gap), y = base, blocks = [];
      t.msgs.forEach(function (m) {
        var k = K[m[0]], h = m[1];
        y -= h + 2;
        blocks.push(rect(x, y, cw, h, k.f, { rx: 4, stroke: m[2] ? C.blush : (k.s || 'none'), 'stroke-width': m[2] ? 2.5 : 1 }));
        if (h >= 16) blocks.push(text(x + cw / 2, y + h / 2 + 4, k.n, { class: 'lf-t-tiny', fill: k.tf }));
      });
      blocks.push(text(x + cw / 2, base + 26, 'Turn ' + (j + 1), { class: 'lf-t-label', fill: C.abyss }));
      blocks.push(text(x + cw / 2, base + 48, t.tok + ' prompt tokens', { class: 'lf-t-small', fill: C.obsidian }));
      out.push(g({ class: 'lf-rise', style: delay(0.2 + j * 0.7) + ';transform-origin:' + (x + cw / 2) + 'px ' + base + 'px' }, blocks));
      if (j < 3) out.push(text(x + cw + gap / 2, base - 20, '→', { class: 'lf-t-label lf-pop', style: delay(0.6 + j * 0.7), fill: C.obsidian }));
    });
    out.push({ t: 'line', a: { x1: x0 - 10, y1: base + 1, x2: W - x0 + 10, y2: base + 1, stroke: C.obsidian, 'stroke-width': 2 } });
    out.push(g({ class: 'lf-pop', style: delay(3.2) }, [
      rect(x0, 8, 14, 14, 'none', { rx: 3, stroke: C.blush, 'stroke-width': 2.5 }),
      text(x0 + 22, 20, 'new this turn. Everything else is sent again.', { 'text-anchor': 'start', class: 'lf-t-small', fill: C.obsidian })
    ]));
    return svg(W, H, 'Four turns of a conversation. Each request contains every earlier message plus the new one, so prompt tokens grow from 52 to 190 to 1,020 to 2,650', out);
  }

  // Figure: spectrum. Four ways your content gets into the prompt.
  function spectrum() {
    var steps = [
      { n: 'Person pastes it', w: 'Chooses: the person', e: 'a draft, an email, a log', art: 'Article 2' },
      { n: 'App adds one document', w: 'Chooses: fixed by the app', e: 'the company SOW template', art: 'Article 2' },
      { n: 'App picks from several', w: 'Chooses: a rule in code', e: 'the contract for this client', art: 'Article 2' },
      { n: 'App searches many', w: 'Chooses: a search', e: 'best 5 passages of 10,000 docs', art: 'Article 3' }
    ];
    var W = 960, H = 320, cw = 210, gap = 20, x0 = (W - (4 * cw + 3 * gap)) / 2, base = 280;
    var fills = [C.merino, C.green10, C.green30, C.green];
    var out = steps.map(function (s, i) {
      var h = 120 + i * 30, x = x0 + i * (cw + gap), y = base - h, dark = i === 3;
      var tf = dark ? C.white : C.abyss;
      return g({ class: 'lf-rise', style: delay(0.2 + i * 0.45) + ';transform-origin:' + (x + cw / 2) + 'px ' + base + 'px' }, [
        rect(x, y, cw, h, fills[i], { rx: 10, stroke: i === 0 ? C.ivory : fills[i], 'stroke-width': 2 }),
        text(x + cw / 2, y + 32, s.n, { class: 'lf-t-label', fill: tf }),
        text(x + cw / 2, y + 56, s.w, { class: 'lf-t-small', fill: tf, 'font-weight': 700 }),
        text(x + cw / 2, y + 78, s.e, { class: 'lf-t-small', fill: tf }),
        text(x + cw / 2, base - 14, s.art, { class: 'lf-t-tiny', fill: dark ? C.green10 : C.obsidian })
      ]);
    });
    out.push({ t: 'line', a: { x1: x0, y1: base + 1, x2: W - x0, y2: base + 1, stroke: C.obsidian, 'stroke-width': 2 } });
    out.push(text(W / 2, 308, 'The model reads the array the same way in all four. What changes is who decides what goes in.', { class: 'lf-t-caption lf-pop', style: delay(2.2), fill: C.green }));
    return svg(W, H, 'Four ways content gets into the prompt: the person pastes it, the app adds one known document, the app picks from several, or the app searches many documents', out);
  }

  // Figure: cache. A stable prefix is reused across requests.
  function cache() {
    var rows = [
      { n: 'Turn 2', segs: [[120, 'system + template', 'new'], [90, 'turns so far', 'new'], [60, 'new turn', 'new']] },
      { n: 'Turn 3', segs: [[120, 'system + template', 'hit'], [150, 'turns so far', 'hit'], [60, 'new turn', 'new']] },
      { n: 'Turn 4', segs: [[120, 'system + template', 'hit'], [270, 'turns so far', 'hit'], [60, 'new turn', 'new']] }
    ];
    var W = 960, H = 290, x0 = 150, rh = 44, top = 50, scale = 1.25;
    var out = [
      g({}, [rect(x0, 14, 16, 16, C.green, { rx: 3 }), text(x0 + 24, 27, 'cached prefix, billed at a fraction', { 'text-anchor': 'start', class: 'lf-t-small', fill: C.obsidian }),
        rect(x0 + 300, 14, 16, 16, C.sun, { rx: 3 }), text(x0 + 324, 27, 'processed at full price', { 'text-anchor': 'start', class: 'lf-t-small', fill: C.obsidian })])
    ];
    rows.forEach(function (r, i) {
      var y = top + i * (rh + 18), x = x0, parts = [text(x0 - 16, y + rh / 2 + 6, r.n, { 'text-anchor': 'end', class: 'lf-t-label', fill: C.abyss })];
      r.segs.forEach(function (s) {
        var w = s[0] * scale, hit = s[2] === 'hit';
        parts.push(rect(x, y, w - 3, rh, hit ? C.green : C.sun, { rx: 6 }));
        parts.push(text(x + w / 2, y + rh / 2 + 5, s[1], { class: 'lf-t-small', fill: hit ? C.white : C.abyss }));
        x += w;
      });
      out.push(g({ class: 'lf-pop', style: delay(0.3 + i * 0.6) }, parts));
    });
    out.push(text(W / 2, 270, 'Put stable content first. Each request starts with the same tokens as the last one.', { class: 'lf-t-caption lf-pop', style: delay(2.2), fill: C.green }));
    return svg(W, H, 'Prompt caching: on later turns the repeated start of the request is served from cache and only the new turn is processed at full price', out);
  }

  // ==================================================================
  // Article 3
  // ==================================================================

  // Figure: ragpipeline. Ingestion ahead of time, retrieval on every question.
  function ragpipeline() {
    var W = 960, H = 380, bw = 140, bh = 56;
    function lane(y, title, color, items, d0, tf) {
      var out = [text(40, y - 16, title, { 'text-anchor': 'start', class: 'lf-t-label', fill: C.abyss })];
      var gap = (W - 80 - items.length * bw) / (items.length - 1);
      items.forEach(function (it, i) {
        var x = 40 + i * (bw + gap), last = i === items.length - 1;
        out.push(g({ class: 'lf-pop', style: delay(d0 + i * 0.3) }, [
          rect(x, y, bw, bh, last ? C.green : color, { rx: 10, stroke: color === C.merino ? C.ivory : 'none', 'stroke-width': 2 }),
          text(x + bw / 2, y + 24, it[0], { class: 'lf-t-label', fill: last ? C.white : tf }),
          text(x + bw / 2, y + 43, it[1], { class: 'lf-t-tiny', fill: last ? C.white : tf })
        ]));
        if (!last) out.push(g({ class: 'lf-pop', style: delay(d0 + i * 0.3 + 0.15) }, [text(x + bw + gap / 2, y + bh / 2 + 7, '→', { class: 'lf-t-label', fill: C.obsidian })]));
      });
      return out;
    }
    var top = lane(50, 'Ahead of time, whenever documents change', C.merino,
      [['Collect', 'docs, wikis, PDFs'], ['Parse', 'text + metadata'], ['Chunk', 'passages'], ['Embed', 'text → numbers'], ['Store', 'search index']], 0.2, C.abyss);
    var bottom = lane(230, 'On every question', C.abyss,
      [['Embed question', 'same model'], ['Search', 'closest chunks'], ['Filter', 'who may see it'], ['Assemble', 'sources + question'], ['Ask model', 'answer + citations']], 1.8, C.white);
    var link = g({ class: 'lf-pop', style: delay(1.6) }, [
      { t: 'path', a: { d: 'M 890 106 C 890 170, 330 150, 330 228', fill: 'none', stroke: C.sun, 'stroke-width': 3, 'stroke-dasharray': '6 6' } },
      text(610, 170, 'the index is searched at question time', { class: 'lf-t-small', fill: C.obsidian })
    ]);
    return svg(W, H, 'RAG in two phases. Ahead of time: collect, parse, chunk, embed and store documents. On every question: embed the question, search, filter by access, assemble the prompt and ask the model.',
      top.concat(bottom, [link, text(W / 2, 355, 'Only the last step uses a language model. The rest is search engineering.', { class: 'lf-t-caption lf-pop', style: delay(3.4), fill: C.green })]));
  }

  // Figure: embedspace. Similar meanings land close together (illustrative, 2D).
  function embedspace() {
    var W = 960, H = 400;
    var groups = [
      { n: 'Time off', c: C.green, pts: [[170, 110], [205, 140], [150, 150], [195, 95]] },
      { n: 'Remote work', c: C.cerulean, pts: [[420, 120], [455, 95], [470, 145], [430, 160]] },
      { n: 'Travel', c: C.amethyst, pts: [[700, 110], [740, 140], [690, 160], [760, 100]] },
      { n: 'Expenses', c: C.blush, pts: [[700, 280], [745, 300], [680, 320], [730, 260]] },
      { n: 'Security', c: C.obsidian, pts: [[200, 290], [240, 310], [180, 330], [235, 270]] }
    ];
    var out = [rect(20, 20, W - 40, H - 70, '#FAFAFA', { rx: 14, stroke: C.ivory })];
    groups.forEach(function (gr, i) {
      var parts = gr.pts.map(function (p) { return { t: 'circle', a: { cx: p[0], cy: p[1], r: 9, fill: gr.c, opacity: 0.85 } }; });
      var cx = gr.pts.reduce(function (s, p) { return s + p[0]; }, 0) / 4, cy = Math.min.apply(null, gr.pts.map(function (p) { return p[1]; }));
      parts.push(text(cx, cy - 20, gr.n, { class: 'lf-t-label', fill: gr.c }));
      out.push(g({ class: 'lf-pop', style: delay(0.2 + i * 0.3) }, parts));
    });
    var q = [300, 200];
    var near = [[205, 140], [150, 150], [170, 110]];
    out.push(g({ class: 'lf-pop', style: delay(2.0) }, near.map(function (p) {
      return { t: 'line', a: { x1: q[0], y1: q[1], x2: p[0], y2: p[1], stroke: C.sun, 'stroke-width': 3, 'stroke-dasharray': '5 5' } };
    }).concat([
      { t: 'path', a: { d: 'M 300 184 L 305 195 L 317 196 L 308 204 L 311 216 L 300 210 L 289 216 L 292 204 L 283 196 L 295 195 Z', fill: C.sun, stroke: C.abyss, 'stroke-width': 1.5 } },
      text(325, 196, '"How much vacation do I get?"', { 'text-anchor': 'start', class: 'lf-t-mono-s', fill: C.abyss })
    ])));
    out.push(text(W / 2, 382, 'The question lands next to the time off passages, though they share no important words.', { class: 'lf-t-caption lf-pop', style: delay(2.6), fill: C.green }));
    return svg(W, H, 'Illustration of embedding space: passages about time off, remote work, travel, expenses and security form clusters, and the question about vacation lands next to the time off cluster', out);
  }

  // ==================================================================
  // Article 4
  // ==================================================================

  // Figure: parts. One message whose content is a list of typed parts.
  function parts() {
    var W = 960, H = 340;
    var items = [
      { t: 'text', d: '"What is the total due?"', f: C.merino, tf: C.abyss, w: 250 },
      { t: 'image', d: 'invoice.png as base64', f: C.green, tf: C.white, w: 250, icon: true },
      { t: 'document', d: 'contract.pdf as base64', f: C.cerulean, tf: C.white, w: 250 }
    ];
    var out = [
      rect(40, 30, W - 80, 230, C.white, { rx: 16, stroke: C.abyss, 'stroke-width': 2 }),
      text(64, 64, '{ "role": "user", "content": [', { 'text-anchor': 'start', class: 'lf-t-mono', fill: C.abyss }),
      text(64, 240, '] }', { 'text-anchor': 'start', class: 'lf-t-mono', fill: C.abyss })
    ];
    items.forEach(function (it, i) {
      var x = 70 + i * 280, y = 90;
      var kids = [
        rect(x, y, it.w, 120, it.f, { rx: 12, stroke: it.f === C.merino ? C.ivory : 'none', 'stroke-width': 2 }),
        text(x + it.w / 2, y + 34, '"type": "' + it.t + '"', { class: 'lf-t-mono-s', fill: it.tf }),
        text(x + it.w / 2, y + 74, it.d, { class: 'lf-t-small', fill: it.tf })
      ];
      if (it.icon) kids.push({ t: 'path', a: { d: 'M ' + (x + 95) + ' ' + (y + 108) + ' l 22 -18 l 14 10 l 18 -16 l 22 24 z', fill: C.green10, opacity: 0.8 } });
      out.push(g({ class: 'lf-pop', style: delay(0.3 + i * 0.5) }, kids));
    });
    out.push(text(W / 2, 300, 'Same messages array as Articles 1 to 3. The content is now a list of typed parts.', { class: 'lf-t-caption lf-pop', style: delay(2), fill: C.green }));
    return svg(W, H, 'A user message whose content is a list of three typed parts: a text question, an image encoded as base64, and a PDF document encoded as base64', out);
  }

  // Figure: imagecost. Tokens for text versus the same content as an image.
  function imagecost() {
    var rows = [
      ['100-word paragraph', 130, C.green30],
      ['Invoice as typed text', 200, C.green30],
      ['Invoice image, GPT-4o (high detail)', 765, C.green],
      ['Same image, Claude', 1500, C.green],
      ['One PDF page, Claude', 2250, C.cerulean]
    ];
    var W = 960, H = 330, x0 = 330, maxW = 520, top = 30, rh = 34, gap = 16;
    var out = rows.map(function (r, i) {
      var y = top + i * (rh + gap), w = Math.round(maxW * r[1] / 2250);
      return g({ class: 'lf-pop', style: delay(0.2 + i * 0.3) }, [
        text(x0 - 16, y + rh / 2 + 6, r[0], { 'text-anchor': 'end', class: 'lf-t-label', fill: C.abyss }),
        rect(x0, y, w, rh, r[2], { rx: 6, class: 'lf-grow', style: delay(0.3 + i * 0.3) + ';transform-origin:' + x0 + 'px ' + y + 'px' }),
        text(x0 + w + 10, y + rh / 2 + 6, i === 4 ? '1,500 to 3,000' : r[1].toLocaleString('en-US'), { 'text-anchor': 'start', class: 'lf-t-small', fill: C.obsidian })
      ]);
    });
    out.push(text(W / 2, 300, 'Approximate input tokens. A picture of a page costs several times its text.', { class: 'lf-t-caption lf-pop', style: delay(2), fill: C.green }));
    return svg(W, H, 'Approximate token cost: a 100-word paragraph is about 130 tokens, the invoice as text about 200, the invoice image about 765 with GPT-4o and 1,500 with Claude, and one PDF page 1,500 to 3,000 with Claude', out);
  }


  // ------------------------------------------------------------------
  // Generic builders for Parts II to V. Each figure below is data plus
  // one of these two drawings, so the series keeps one visual grammar.
  // ------------------------------------------------------------------

  // flow(): one or more lanes of boxes joined by arrows.
  // lanes: [{ title, items: [[name, sub, kind]] }], kind: 'ai' | 'gate' | 'end' | 'bad' | ''.
  function flow(W, lanes, opts) {
    opts = opts || {};
    var out = [], laneH = opts.laneH || 150, y0 = opts.top || 50, t = 0.2;
    lanes.forEach(function (lane, li) {
      var y = y0 + li * laneH, n = lane.items.length, gap = 34;
      var bw = lane.w || Math.min(170, (W - 80 - gap * (n - 1)) / n), bh = 60;
      var span = n * bw + (n - 1) * gap, x0 = (W - span) / 2;
      if (lane.title) out.push(text(opts.titleX || 40, y - 14, lane.title, { 'text-anchor': 'start', class: 'lf-t-label', fill: C.abyss }));
      lane.items.forEach(function (it, i) {
        var x = x0 + i * (bw + gap), k = it[2] || '';
        var fill = k === 'ai' ? C.green : k === 'gate' ? C.sun : k === 'end' ? C.abyss : k === 'bad' ? C.blush : k === 'blue' ? C.cerulean : C.merino;
        var tf = (k === 'gate' || k === '') ? C.abyss : C.white;
        out.push(g({ class: 'lf-pop', style: delay(t) }, [
          rect(x, y, bw, bh, fill, { rx: 10, stroke: k === '' ? C.ivory : 'none', 'stroke-width': 2 }),
          text(x + bw / 2, y + 26, it[0], { class: it[0].length * 9.6 > bw - 10 ? 'lf-t-small' : 'lf-t-label', 'font-weight': 600, fill: tf }),
          text(x + bw / 2, y + 45, it[1] || '', { class: 'lf-t-tiny', fill: tf })
        ]));
        if (i < n - 1 && !lane.plain) out.push(g({ class: 'lf-pop', style: delay(t + 0.15) }, [text(x + bw + gap / 2, y + bh / 2 + 7, '→', { class: 'lf-t-label', fill: C.obsidian })]));
        t += 0.25;
      });
      t += 0.2;
    });
    (opts.extra || []).forEach(function (e) { out.push(g({ class: 'lf-pop', style: delay(t) }, [e])); t += 0.2; });
    var H = opts.height || (y0 + lanes.length * laneH + (opts.caption ? 30 : 0));
    if (opts.caption) out.push(text(W / 2, H - 22, opts.caption, { class: 'lf-t-caption lf-pop', style: delay(t + 0.2), fill: C.green }));
    return { W: W, H: H, c: out };
  }

  // seq(): a sequence diagram. actors are columns, msgs are rows.
  // msgs: [fromIndex, toIndex, label, kind], kind: 'ai' | 'bad' | 'gate' | 'note'.
  function seq(W, actors, msgs, caption) {
    var top = 30, rowH = 42, n = actors.length, colW = (W - 80) / n;
    var X = actors.map(function (a, i) { return 40 + colW * i + colW / 2; });
    var H = top + 70 + msgs.length * rowH + (caption ? 50 : 10);
    var out = [];
    actors.forEach(function (a, i) {
      var k = a[1] || '';
      var fill = k === 'ai' ? C.green : k === 'blue' ? C.cerulean : k === 'end' ? C.abyss : C.merino;
      out.push(g({ class: 'lf-pop', style: delay(0.1 + i * 0.1) }, [
        { t: 'line', a: { x1: X[i], y1: top + 44, x2: X[i], y2: top + 64 + msgs.length * rowH, stroke: C.ivory, 'stroke-width': 2, 'stroke-dasharray': '4 5' } },
        rect(X[i] - Math.min(80, colW / 2 - 8), top, Math.min(160, colW - 16), 44, fill, { rx: 10, stroke: k === '' ? C.ivory : 'none', 'stroke-width': 2 }),
        text(X[i], top + 28, a[0], { class: 'lf-t-label', fill: k === '' ? C.abyss : C.white })
      ]));
    });
    msgs.forEach(function (m, i) {
      var y = top + 82 + i * rowH, a = X[m[0]], b = X[m[1]], k = m[3] || '';
      var col = k === 'ai' ? C.green : k === 'bad' ? C.blush : k === 'gate' ? '#B89B00' : C.obsidian;
      var kids;
      if (m[0] === m[1]) {
        kids = [rect(a - 120, y - 20, 240, 28, k === 'gate' ? C.sun : C.green10, { rx: 6 }),
          text(a, y - 1, m[2], { class: 'lf-t-tiny', fill: C.abyss })];
      } else {
        var dir = b > a ? 1 : -1;
        kids = [
          { t: 'line', a: { x1: a, y1: y, x2: b - dir * 8, y2: y, stroke: col, 'stroke-width': 2.5 } },
          { t: 'path', a: { d: 'M ' + b + ' ' + y + ' l ' + (-dir * 11) + ' -6 l 0 12 z', fill: col } },
          text((a + b) / 2, y - 8, m[2], { class: 'lf-t-tiny', fill: col === C.obsidian ? C.abyss : col })
        ];
      }
      out.push(g({ class: 'lf-pop', style: delay(0.6 + i * 0.35) }, kids));
    });
    if (caption) out.push(text(W / 2, H - 18, caption, { class: 'lf-t-caption lf-pop', style: delay(0.8 + msgs.length * 0.35), fill: C.green }));
    return { W: W, H: H, c: out };
  }
  function draw(f, label) { return svg(f.W, f.H, label, f.c); }


  // Figure: toolloop (Article 5). The model asks, the application acts.
  function toolloop() {
    return draw(seq(960, [['Person'], ['Application', 'end'], ['Model', 'ai'], ['Order system', 'blue']], [
      [0, 1, 'Where is order 4417?'],
      [1, 2, 'request 1: messages + tools'],
      [2, 1, 'tool_calls: get_order_status {"order_id":"4417"}', 'ai'],
      [1, 1, 'validate, authorize, log', 'gate'],
      [1, 3, 'run the real function'],
      [3, 1, '{"status":"shipped","eta":"Thursday"}'],
      [1, 2, 'request 2: same messages + call + result'],
      [2, 1, 'answer text', 'ai'],
      [1, 0, 'Order 4417 shipped with UPS, arriving Thursday.']
    ], 'The model never touches the order system. Every call passes through your code.'),
    'Sequence of the tool loop: the person asks, the application sends messages and tools to the model, the model replies with a tool call, the application validates and runs the real function, sends the result back in a second request, and the model writes the answer.');
  }
  // Figure: mcpchain (Article 6). The model sees tools. Only the host speaks MCP.
  function mcpchain() {
    return draw(seq(960, [['Person'], ['Host + client', 'end'], ['Model', 'ai'], ['MCP server', 'blue']], [
      [1, 3, 'tools/list  (_meta: version 2026-07-28)'],
      [3, 1, 'tools: list_events, create_event'],
      [0, 1, 'What is on my calendar Friday?'],
      [1, 2, 'messages + tools as ordinary definitions'],
      [2, 1, 'tool call: calendar__list_events {"day":"Friday"}', 'ai'],
      [1, 1, 'host decides: allow this call?', 'gate'],
      [1, 3, 'tools/call list_events'],
      [3, 1, 'resultType complete, content: 2 events'],
      [1, 2, 'tool result'],
      [2, 1, 'answer text', 'ai'],
      [1, 0, 'Design review 9:30, Northfield call 2:00']
    ], 'The model never sees MCP. It sees tools, as in Article 5.'),
    'Sequence of one MCP-backed question: the host lists tools from the MCP server, sends them to the model as ordinary tool definitions, the model asks for a tool, the host checks and forwards it as tools/call, the server returns the result, and the model writes the answer.');
  }
  // Figure: disclosure (Article 7). Three levels of loading.
  function disclosure() {
    var f = flow(960, [
      { title: 'Level 1, always loaded: one line per skill (about 50 to 100 tokens each)', plain: true, items: [
        ['sow-writer', 'description'], ['chart-maker', 'description'], ['customer-reply', 'description'],
        ['contract-summary', 'description'], ['release-notes', 'description']] },
      { title: 'Level 2, when the task matches: one SKILL.md body', plain: true, w: 280, items: [
        ['sow-writer', 'SKILL.md, a few hundred tokens', 'ai']] },
      { title: 'Level 3, when a step needs it', plain: true, w: 220, items: [
        ['sow_v7.md', 'reference: read', 'blue'], ['check_sow.py', 'script: run, output only', 'end']] }
    ], { laneH: 125, top: 50, caption: 'Task: "Draft an SOW for Northfield." Four skills stay as one line each.' });
    return draw(f, 'Progressive disclosure in three levels: five skills are listed by name and description, the matching sow-writer skill loads its full instructions, and its reference file is read and its checker script is run only when a step needs them.');
  }
  // Figure: botflow (Article 8). Event, identity, context, model, reply.
  function botflow() {
    var f = flow(960, [
      { title: 'Every bot, whatever the platform', items: [
        ['Event', 'mention, DM, call'], ['Identity', 'who is asking?', 'gate'], ['Context', 'history, docs, tools', 'gate'],
        ['Model loop', 'Articles 2 to 5', 'ai'], ['Reply', 'right thread, right eyes', 'end']] }
    ], { laneH: 130, top: 60, caption: 'The yellow steps decide what this person may see and do.' });
    return draw(f, 'The five parts of a chat bot: an event arrives, the application works out who is asking, loads the history, documents and tools that person may use, runs the model loop, and posts the reply in the right place.');
  }
  // Figure: voicebudget (Article 8). Where the time goes in one voice turn (illustrative).
  function voicebudget() {
    var stages = [
      ['End-of-speech wait', 300, C.ivory, C.abyss], ['Final transcript', 150, C.green30, C.abyss],
      ['Model first token', 350, C.green, C.white], ['First audio', 150, C.cerulean, C.white], ['Network hops', 100, C.obsidian, C.white]
    ];
    var W = 960, H = 280, x0 = 60, scale = 0.8, y = 70, out = [], x = x0, t = 0.2;
    stages.forEach(function (s) {
      var w = s[1] * scale;
      out.push(g({ class: 'lf-pop', style: delay(t) }, [
        rect(x, y, w - 4, 56, s[2], { rx: 6 }),
        text(x + w / 2, y + 26, s[1] + ' ms', { class: 'lf-t-label', fill: s[3] }),
        text(x + w / 2, y + 84, s[0], { class: 'lf-t-tiny', fill: C.abyss })
      ]));
      x += w; t += 0.3;
    });
    var oneSec = x0 + 1000 * scale;
    out.unshift(g({ class: 'lf-pop', style: delay(t) }, [
      { t: 'line', a: { x1: oneSec, y1: 40, x2: oneSec, y2: 200, stroke: C.blush, 'stroke-width': 3, 'stroke-dasharray': '6 5' } },
      text(oneSec - 8, 34, '1 second: callers start to notice', { 'text-anchor': 'end', class: 'lf-t-small', fill: C.blush, 'font-weight': 700 })
    ]));
    out.push(text(x0, 200, 'Total about 1,050 ms. Typical values, not a measurement of any product.', { 'text-anchor': 'start', class: 'lf-t-small lf-pop', style: delay(t + 0.2), fill: C.obsidian }));
    out.push(text(W / 2, H - 22, 'Every stage counts. The model is the largest and least predictable.', { class: 'lf-t-caption lf-pop', style: delay(t + 0.4), fill: C.green }));
    return svg(W, H, 'One voice turn, illustrative: about 300 ms waiting for end of speech, 150 ms for the final transcript, 350 ms to the model first token, 150 ms to first audio and 100 ms of network, about 1,050 ms in total, just past the one-second point where callers notice.', out);
  }
  // Figure: a2astates (Article 9). Task states and how they connect.
  function a2astates() {
    function box(x, y, w, label, sub, fill, tf, d) {
      return g({ class: 'lf-pop', style: delay(d) }, [rect(x, y, w, 58, fill, { rx: 10, stroke: fill === C.merino ? C.ivory : 'none', 'stroke-width': 2 }),
        text(x + w / 2, y + 26, label, { class: 'lf-t-mono-s', fill: tf }), text(x + w / 2, y + 45, sub, { class: 'lf-t-tiny', fill: tf })]);
    }
    function arrow(d, dl, col) { return g({ class: 'lf-pop', style: delay(dl) }, [{ t: 'path', a: { d: d, fill: 'none', stroke: col || C.obsidian, 'stroke-width': 2.5, 'marker-end': 'url(#lf-a2a-arrow)' } }]); }
    var out = [{ t: 'defs', c: [{ t: 'marker', a: { id: 'lf-a2a-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, c: [{ t: 'path', a: { d: 'M0,0 L10,5 L0,10 z', fill: C.obsidian } }] }] },
      box(60, 70, 200, 'SUBMITTED', 'received', C.merino, C.abyss, 0.2),
      arrow('M 262 99 L 368 99', 0.4),
      box(380, 70, 200, 'WORKING', 'progress messages', C.green, C.white, 0.6),
      arrow('M 582 99 L 688 99', 0.8),
      box(700, 70, 200, 'COMPLETED', 'artifacts attached', C.abyss, C.white, 1.0),
      box(300, 210, 160, 'INPUT_REQUIRED', 'a question', C.sun, C.abyss, 1.3),
      box(500, 210, 160, 'AUTH_REQUIRED', 'more credentials', C.sun, C.abyss, 1.4),
      arrow('M 420 130 L 390 206', 1.5), arrow('M 410 268 C 430 300, 520 300, 480 132', 1.6, C.green),
      arrow('M 540 130 L 570 206', 1.7),
      box(700, 210, 200, 'FAILED / CANCELED', 'or REJECTED: no result', C.blush, C.white, 1.9),
      arrow('M 582 112 L 698 226', 2.0, C.blush),
      text(470, 318, 'the caller answers on the same task id', { class: 'lf-t-tiny lf-pop', style: delay(1.8), fill: C.green })
    ];
    out.push(text(480, 372, 'Paused states wait for the caller. Ended states never change.', { class: 'lf-t-caption lf-pop', style: delay(2.2), fill: C.green }));
    return svg(960, 400, 'A2A task states: a task is submitted, then working, then completed with artifacts. While working it can pause in input required or auth required until the caller responds, then continue. It can also end as failed, canceled or rejected.', out);
  }
  // Figure: claimflow (Article 10). A deterministic claim pipeline.
  function claimflow() {
    var f = flow(960, [
      { title: 'Every claim takes one of two paths, both drawn in advance', items: [
        ['Receive', 'store the form'], ['Extract', 'model + schema', 'ai'], ['Classify', 'model + confidence', 'ai'],
        ['Check policy', 'rules in code', 'gate'], ['Route', 'thresholds', 'gate']] },
      { title: '', plain: true, w: 300, items: [
        ['Fast track', 'model drafts letter, sent', 'end'], ['Human review', 'adjuster sees fields + reasons', 'blue']] }
    ], { laneH: 120, top: 60, height: 320, caption: 'Green steps use a model. Yellow steps decide. The engine records every step.' });
    f.c.splice(f.c.length - 1, 0, g({ class: 'lf-pop', style: delay(1.9) }, [
      { t: 'path', a: { d: 'M 846 122 C 846 160, 313 140, 313 176', fill: 'none', stroke: C.obsidian, 'stroke-width': 2, 'stroke-dasharray': '5 5' } },
      { t: 'path', a: { d: 'M 846 122 C 846 160, 647 140, 647 176', fill: 'none', stroke: C.obsidian, 'stroke-width': 2, 'stroke-dasharray': '5 5' } },
      text(440, 196, 'all checks pass', { class: 'lf-t-tiny', fill: C.obsidian }), text(770, 196, 'anything else', { class: 'lf-t-tiny', fill: C.obsidian })
    ]));
    return draw(f, 'A deterministic claim workflow: receive, extract with a model, classify with a model, check the policy with rules, route by thresholds, then either fast track with a drafted letter or human review by an adjuster.');
  }
  // Figure: agentloop (Article 11). Think, act, observe, with limits in code.
  function agentloop() {
    function box(x, y, w, h, label, sub, fill, tf, d) {
      return g({ class: 'lf-pop', style: delay(d) }, [rect(x, y, w, h, fill, { rx: 12, stroke: fill === C.merino ? C.ivory : 'none', 'stroke-width': 2 }),
        text(x + w / 2, y + h / 2 - 2, label, { class: 'lf-t-label', fill: tf }), text(x + w / 2, y + h / 2 + 18, sub, { class: 'lf-t-tiny', fill: tf })]);
    }
    function arc(d, dl, col) { return g({ class: 'lf-pop', style: delay(dl) }, [{ t: 'path', a: { d: d, fill: 'none', stroke: col || C.obsidian, 'stroke-width': 3, 'marker-end': 'url(#lf-loop-arrow)' } }]); }
    var out = [{ t: 'defs', c: [{ t: 'marker', a: { id: 'lf-loop-arrow', viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, c: [{ t: 'path', a: { d: 'M0,0 L10,5 L0,10 z', fill: C.obsidian } }] }] },
      box(60, 150, 170, 70, 'Request', 'the task', C.merino, C.abyss, 0.1),
      arc('M 232 185 C 290 185, 300 110, 326 100', 0.3),
      box(330, 60, 200, 70, 'Think', 'model picks next step', C.green, C.white, 0.5),
      arc('M 532 100 C 600 110, 640 140, 650 160', 0.7),
      box(600, 165, 200, 70, 'Act', 'tool call', C.green, C.white, 0.9),
      arc('M 660 238 C 640 290, 600 295, 536 290', 1.1),
      box(330, 250, 200, 70, 'Observe', 'result appended', C.merino, C.abyss, 1.3),
      arc('M 380 248 C 340 200, 340 170, 380 133', 1.5),
      g({ class: 'lf-pop', style: delay(1.8) }, [rect(560, 300, 340, 74, C.sun, { rx: 10 }),
        text(730, 326, 'Limits in code, every round', { class: 'lf-t-label', fill: C.abyss }),
        text(730, 350, 'steps, budget, tool scope, approval', { class: 'lf-t-tiny', fill: C.abyss })]),
      arc('M 532 95 L 818 95', 2.1, C.green),
      box(830, 60, 110, 70, 'Answer', 'no tool call', C.abyss, C.white, 2.2)
    ];
    out.push(text(480, 420, 'Each round resends everything before it, so cost grows every lap.', { class: 'lf-t-caption lf-pop', style: delay(2.5), fill: C.green }));
    return svg(960, 450, 'The agent loop: a request starts it; the model thinks and picks the next step, acts with a tool call, observes the result appended to the messages, and thinks again, until it answers without a tool call. Limits on steps, budget, tool scope and approval are applied in code on every round.', out);
  }
  // Figure: codingloop (Article 12). The loop on top, the permission layer underneath.
  function codingloop() {
    var f = flow(960, [
      { title: 'The agent loop, tuned for code', items: [
        ['Gather', 'search and read'], ['Plan', 'to-do list'], ['Reproduce', 'run the failing test', 'ai'],
        ['Edit', 'exact replacements', 'ai'], ['Check', 'tests, diff', 'ai']] },
      { title: 'Every call is checked by the tool itself, outside the model', items: [
        ['Hooks', 'your scripts', 'gate'], ['Deny rules', 'checked first', 'bad'], ['Ask rules', 'a person decides', 'gate'],
        ['Allow rules', 'run quietly', 'ai'], ['Sandbox', 'files + network', 'end']] }
    ], { laneH: 130, top: 60, caption: 'Instructions shape what the agent tries. Rules and sandboxes decide what happens.' });
    return draw(f, 'A coding agent session: gather context, plan, reproduce the failure, edit, check. Underneath, every tool call passes through hooks, deny rules, ask rules, allow rules and an operating-system sandbox, all enforced by the tool rather than the model.');
  }
  // Figure: mutation (Article 13). Mutants, tests, killed or survived.
  function mutation() {
    var muts = [['M1', '>= 50 → > 50', false], ['M2', '&& → ||', true], ['M3', '7 → 8', true], ['M4', '* 2 → + 2', true],
      ['M5', '0 → 5', true], ['M6', '=== → !==', true], ['M7', '15 → 10', false]];
    var out = [
      g({ class: 'lf-pop', style: delay(0.1) }, [rect(40, 40, 230, 250, C.merino, { rx: 12, stroke: C.ivory, 'stroke-width': 2 }),
        text(155, 78, 'shippingFee()', { class: 'lf-t-mono', fill: C.abyss }), text(155, 110, 'original code', { class: 'lf-t-small', fill: C.obsidian }),
        text(155, 170, '6 AI-written tests', { class: 'lf-t-label', fill: C.abyss }), text(155, 196, 'all pass', { class: 'lf-t-small', fill: C.green }),
        text(155, 222, '100% line coverage', { class: 'lf-t-small', fill: C.obsidian })]),
      g({ class: 'lf-pop', style: delay(0.4) }, [text(320, 170, '→', { class: 'lf-t-label', fill: C.obsidian }), text(320, 196, 'mutate', { class: 'lf-t-tiny', fill: C.obsidian })])
    ];
    muts.forEach(function (m, i) {
      var y = 40 + i * 36, ok = m[2];
      out.push(g({ class: 'lf-pop', style: delay(0.6 + i * 0.2) }, [
        rect(360, y, 220, 30, ok ? C.green10 : '#FDE2EC', { rx: 6 }),
        text(372, y + 20, m[0] + '  ' + m[1], { 'text-anchor': 'start', class: 'lf-t-mono-s', fill: C.abyss }),
        text(600, y + 20, '→', { class: 'lf-t-small', fill: C.obsidian }),
        rect(620, y, 130, 30, ok ? C.green : C.blush, { rx: 6 }),
        text(685, y + 20, ok ? 'killed' : 'survived', { class: 'lf-t-tiny', fill: C.white })
      ]));
    });
    out.push(g({ class: 'lf-pop', style: delay(2.2) }, [rect(780, 100, 150, 130, C.abyss, { rx: 12 }),
      text(855, 154, '5 / 7', { class: 'lf-t-label', fill: C.white, style: 'font-size:34px' }), text(855, 180, 'mutation score', { class: 'lf-t-tiny', fill: C.white }),
      text(855, 204, 'two gaps found', { class: 'lf-t-tiny', fill: C.green30 })]));
    out.push(text(480, 335, 'Coverage says the code ran. Mutation testing says whether anything was checked.', { class: 'lf-t-caption lf-pop', style: delay(2.5), fill: C.green }));
    return svg(960, 360, 'Mutation testing: seven small changes are made to the shipping fee function. The six AI-written tests catch five of them; the change at the $50 boundary and the express-on-free-order change survive, for a mutation score of 5 out of 7.', out);
  }
  // Figure: askassume (Article 14). Literal, assume out loud, or ask.
  function askassume() {
    var cols = [
      { t: 'Answer literally', s: 'picks the typical reading', ex: '"Here is a 2-page summary."', k: C.ivory, tf: C.abyss, note: 'fast; silent when wrong' },
      { t: 'State assumptions', s: 'picks a reading, says which', ex: '"Assumed: 3 bullets for the board."', k: C.green, tf: C.white, note: 'a miss costs one line to fix' },
      { t: 'Ask first', s: 'one short question', ex: '"Which report, and for whom?"', k: C.cerulean, tf: C.white, note: 'safest; costs attention' }
    ];
    var out = [g({ class: 'lf-pop', style: delay(0.1) }, [rect(330, 24, 300, 46, C.merino, { rx: 10, stroke: C.ivory, 'stroke-width': 2 }),
      text(480, 54, '"Summarize the report."', { class: 'lf-t-label', fill: C.abyss })])];
    cols.forEach(function (c, i) {
      var x = 50 + i * 300;
      out.push(g({ class: 'lf-pop', style: delay(0.5 + i * 0.4) }, [
        { t: 'path', a: { d: 'M 480 72 L ' + (x + 130) + ' 108', stroke: C.obsidian, 'stroke-width': 2, fill: 'none' } },
        rect(x, 110, 260, 64, c.k, { rx: 10 }),
        text(x + 130, 138, c.t, { class: 'lf-t-label', fill: c.tf }), text(x + 130, 160, c.s, { class: 'lf-t-tiny', fill: c.tf }),
        text(x + 130, 204, c.ex, { class: 'lf-t-small', fill: C.abyss, 'font-style': 'italic' }),
        text(x + 130, 234, c.note, { class: 'lf-t-tiny', fill: C.obsidian })
      ]));
    });
    out.push(g({ class: 'lf-pop', style: delay(1.9) }, [rect(150, 262, 660, 40, C.sun, { rx: 8 }),
      text(480, 288, 'Ask when a wrong guess is costly or cannot be undone. Otherwise assume, out loud.', { class: 'lf-t-small', fill: C.abyss, 'font-weight': 700 })]));
    out.push(text(480, 340, 'Most failures are a fair answer to a different question.', { class: 'lf-t-caption lf-pop', style: delay(2.2), fill: C.green }));
    return svg(960, 365, 'One vague request, "Summarize the report", answered three ways: literally with a two-page summary, with a stated assumption of three bullets for the Q3 board, or with one short clarifying question. The rule: ask when a wrong guess is costly or cannot be undone, otherwise assume out loud.', out);
  }
  // Figure: pep (Article 15). Model, policy check, tools, audit log.
  function pep() {
    var out = [];
    function box(x, y, w, h, t, s, fill, tf, d) {
      out.push(g({ class: 'lf-pop', style: delay(d) }, [rect(x, y, w, h, fill, { rx: 12, stroke: fill === C.merino ? C.ivory : 'none', 'stroke-width': 2 }),
        s ? text(x + w / 2, y + h / 2 - 3, t, { class: 'lf-t-label', fill: tf }) : text(x + w / 2, y + h / 2 + 5, t, { class: 'lf-t-small', 'font-weight': 700, fill: tf }),
        text(x + w / 2, y + h / 2 + 18, s, { class: 'lf-t-tiny', fill: tf })]));
    }
    function arrow(x1, y1, x2, y2, label, col, d) {
      out.push(g({ class: 'lf-pop', style: delay(d) }, [{ t: 'line', a: { x1: x1, y1: y1, x2: x2 - 8, y2: y2, stroke: col || C.obsidian, 'stroke-width': 2.5 } },
        { t: 'path', a: { d: 'M ' + x2 + ' ' + y2 + ' l -11 -6 l 0 12 z', fill: col || C.obsidian } },
        label ? text((x1 + x2) / 2, y1 - 8, label, { class: 'lf-t-tiny', fill: col || C.abyss }) : null].filter(Boolean)));
    }
    box(30, 40, 180, 74, 'Untrusted text', 'web page, email, file', '#FDE2EC', C.abyss, 0.1);
    arrow(210, 77, 268, 77, '', C.blush, 0.3);
    box(270, 40, 170, 74, 'Model', 'proposes a tool call', C.green, C.white, 0.5);
    arrow(440, 77, 508, 77, 'tool call', null, 0.7);
    box(510, 20, 200, 114, 'Policy check', 'in code, outside the model', C.sun, C.abyss, 0.9);
    arrow(710, 45, 788, 45, 'allow', C.green, 1.2);
    box(790, 20, 150, 52, 'Run the tool', '', C.abyss, C.white, 1.3);
    arrow(710, 80, 788, 80, 'ask', '#B89B00', 1.4);
    box(790, 78, 150, 40, 'A person decides', '', C.merino, C.abyss, 1.5);
    arrow(710, 118, 788, 128, 'deny', C.blush, 1.6);
    box(790, 124, 150, 40, 'Error to model', '', C.blush, C.white, 1.7);
    out.push(g({ class: 'lf-pop', style: delay(1.9) }, [{ t: 'line', a: { x1: 610, y1: 134, x2: 610, y2: 200, stroke: C.obsidian, 'stroke-width': 2, 'stroke-dasharray': '5 5' } }]));
    box(470, 200, 280, 60, 'Audit log', 'who, tool, args, decision, rule', C.cerulean, C.white, 2.0);
    out.push(text(480, 312, 'Text the model reads can change what it asks for. It cannot change the policy.', { class: 'lf-t-caption lf-pop', style: delay(2.3), fill: C.green }));
    return svg(960, 340, 'The policy enforcement point: untrusted text reaches the model, the model proposes a tool call, a policy check in code decides allow, ask or deny, allowed calls run, asked calls wait for a person, denied calls return an error to the model, and every decision is written to an audit log.', out);
  }
  // Figure: releasepipe (Article 16). Change, gate, shadow, canary, everyone, with rollback.
  function releasepipe() {
    var f = flow(960, [
      { title: 'Every change to a model, prompt, tool, index or setting', items: [
        ['Change', 'a commit'], ['Eval gate', 'pass rate, critical', 'gate'], ['Shadow', 'real traffic, hidden', 'blue'],
        ['Canary', '5% → 25% → 50%', 'ai'], ['Everyone', '100%', 'end']] }
    ], { laneH: 150, top: 60, height: 250, caption: 'Watch error rates and cost at every step. Practice the rollback.' });
    f.c.splice(f.c.length - 1, 0, g({ class: 'lf-pop', style: delay(1.8) }, [
      { t: 'path', a: { d: 'M 703 122 C 680 200, 180 200, 156 126', fill: 'none', stroke: C.blush, 'stroke-width': 2.5, 'stroke-dasharray': '6 5' } },
      { t: 'path', a: { d: 'M 154 122 l -2 13 l 10 -7 z', fill: C.blush } },
      text(430, 196, 'automatic rollback to the current version if errors pass the threshold', { class: 'lf-t-tiny', fill: C.blush })
    ]));
    return draw(f, 'A release pipeline for AI changes: a change is committed, passes an eval gate on pass rate and critical cases, runs in shadow on real traffic, goes to a canary of 5, 25 and 50 percent of users, then to everyone, with automatic rollback if error rates pass a threshold.');
  }
  // Figure: tracetree (Article 17). A trace as a waterfall of nested spans.
  function tracetree() {
    var rows = [
      ['POST /claims/agent', 0, 0, 100, C.obsidian], ['invoke_agent claims-agent', 1, 0.5, 99, C.abyss],
      ['chat gpt-4o', 2, 1, 5, C.green], ['execute_tool lookup_policy', 2, 11.5, 2, C.cerulean], ['tools/call (MCP server)', 3, 12, 1.2, C.amethyst],
      ['chat gpt-4o', 2, 13, 6, C.green], ['execute_tool ask_claimant', 2, 19, 40, C.blush], ['chat gpt-4o', 2, 59.5, 4.5, C.green],
      ['a2a SendMessage (partner)', 3, 82, 6, C.amethyst], ['chat gpt-4o', 2, 96, 3.6, C.green]
    ];
    var x0 = 330, w = 580, top = 30, rh = 27, out = [];
    rows.forEach(function (r, i) {
      var y = top + i * rh;
      out.push(g({ class: 'lf-pop', style: delay(0.1 + i * 0.15) }, [
        text(40 + r[1] * 16, y + 18, r[0], { 'text-anchor': 'start', class: 'lf-t-mono-s', fill: C.abyss }),
        rect(x0, y + 4, w, rh - 8, '#F4F4F4', { rx: 3 }),
        rect(x0 + w * r[2] / 100, y + 4, Math.max(4, w * r[3] / 100), rh - 8, r[4], { rx: 3 })
      ]));
    });
    out.push(g({ class: 'lf-pop', style: delay(1.8) }, [text(x0 + w * 0.39, top + 6 * rh + 18, 'error.type: timeout', { 'text-anchor': 'start', class: 'lf-t-tiny', fill: C.white })]));
    var ly = top + rows.length * rh + 22, items = [['model call', C.green], ['tool', C.cerulean], ['other service', C.amethyst], ['error', C.blush]];
    items.forEach(function (it, i) {
      out.push(g({ class: 'lf-pop', style: delay(2 + i * 0.1) }, [rect(x0 + i * 145, ly - 12, 14, 14, it[1], { rx: 3 }), text(x0 + i * 145 + 22, ly, it[0], { 'text-anchor': 'start', class: 'lf-t-tiny', fill: C.obsidian })]));
    });
    out.push(text(480, ly + 44, 'A waterfall shows where the time went, what failed, and who else was involved.', { class: 'lf-t-caption lf-pop', style: delay(2.5), fill: C.green }));
    return svg(960, ly + 70, 'A trace drawn as a waterfall: an HTTP request contains an agent run, which contains model calls, tool calls, an MCP server call and a hop to a partner agent over A2A. One tool call failed with a timeout.', out);
  }
  // Figure: trustmap (Article 18). Untrusted inputs flow to the model; actions pass a policy gate.
  function trustmap() {
    var out = [];
    var src = [['The user\'s message', 'mistake or attack'], ['Retrieved documents', 'anyone who can edit'], ['Tool results', 'pages, emails, tickets'],
      ['Skills, plugins, MCP', 'outside code and text'], ['Other agents', 'agents you do not run']];
    out.push(text(140, 28, 'Text you did not write', { class: 'lf-t-label', fill: C.abyss }));
    src.forEach(function (s, i) {
      var y = 44 + i * 62;
      out.push(g({ class: 'lf-pop', style: delay(0.1 + i * 0.2) }, [
        rect(30, y, 220, 50, '#FDE2EC', { rx: 10 }),
        text(140, y + 22, s[0], { class: 'lf-t-small', 'font-weight': 700, fill: C.abyss }),
        text(140, y + 39, s[1], { class: 'lf-t-tiny', fill: C.obsidian }),
        { t: 'path', a: { d: 'M 250 ' + (y + 25) + ' C 300 ' + (y + 25) + ', 300 199, 352 199', fill: 'none', stroke: C.blush, 'stroke-width': 2 } }
      ]));
    });
    out.push(g({ class: 'lf-pop', style: delay(0.4) }, [{ t: 'line', a: { x1: 290, y1: 34, x2: 290, y2: 364, stroke: C.blush, 'stroke-width': 2, 'stroke-dasharray': '6 5' } },
      text(290, 382, 'trust boundary', { class: 'lf-t-tiny', fill: C.blush })]));
    out.push(g({ class: 'lf-pop', style: delay(1.2) }, [rect(354, 160, 160, 78, C.green, { rx: 12 }),
      text(434, 195, 'Model', { class: 'lf-t-label', fill: C.white }), text(434, 214, 'treats all of it as data', { class: 'lf-t-tiny', fill: C.white })]));
    function arrow(x1, x2, y, label, d) {
      out.push(g({ class: 'lf-pop', style: delay(d) }, [{ t: 'line', a: { x1: x1, y1: y, x2: x2 - 8, y2: y, stroke: C.obsidian, 'stroke-width': 2.5 } },
        { t: 'path', a: { d: 'M ' + x2 + ' ' + y + ' l -11 -6 l 0 12 z', fill: C.obsidian } },
        text((x1 + x2) / 2, y - 9, label, { class: 'lf-t-tiny', fill: C.abyss })]));
    }
    arrow(514, 584, 199, 'proposes', 1.4);
    out.push(g({ class: 'lf-pop', style: delay(1.6) }, [rect(586, 150, 170, 98, C.sun, { rx: 12 }),
      text(671, 190, 'Policy check', { class: 'lf-t-label', fill: C.abyss }), text(671, 210, 'in code, logged', { class: 'lf-t-tiny', fill: C.abyss })]));
    arrow(756, 804, 199, '', 1.8);
    out.push(g({ class: 'lf-pop', style: delay(1.9) }, [rect(806, 160, 136, 78, C.abyss, { rx: 12 }),
      text(874, 195, 'Actions', { class: 'lf-t-label', fill: C.white }), text(874, 214, 'tools, sends, writes', { class: 'lf-t-tiny', fill: C.white })]));
    out.push(g({ class: 'lf-pop', style: delay(2.1) }, [rect(354, 300, 580, 56, C.merino, { rx: 10, stroke: C.ivory, 'stroke-width': 2 }),
      text(644, 323, 'Break the trifecta: private data + untrusted content + a way to send data out.', { class: 'lf-t-small', 'font-weight': 700, fill: C.abyss }),
      text(644, 342, 'Remove any one of the three and an injected instruction has much less to work with.', { class: 'lf-t-tiny', fill: C.obsidian })]));
    out.push(text(480, 412, 'Every input can carry instructions. Only code decides what runs.', { class: 'lf-t-caption lf-pop', style: delay(2.4), fill: C.green }));
    return svg(960, 430, 'Trust boundaries: the user message, retrieved documents, tool results, skills plugins and MCP servers, and other agents all cross a trust boundary into the model, which treats them as data. The model proposes actions, a policy check in code decides and logs, and only then do tools run. A note says to break the lethal trifecta of private data, untrusted content and a way to send data out.', out);
  }
  //@@NEWFIGS@@

  var LFFigures = {
    colors: C,
    figures: { arc: arc, delegation: delegation, predict: predict, wire: wire, ladder: ladder,
      replay: replay, spectrum: spectrum, cache: cache,
      ragpipeline: ragpipeline, embedspace: embedspace,
      parts: parts, imagecost: imagecost,
      toolloop: toolloop, mcpchain: mcpchain, disclosure: disclosure, botflow: botflow, voicebudget: voicebudget, a2astates: a2astates, claimflow: claimflow, agentloop: agentloop, codingloop: codingloop, mutation: mutation, askassume: askassume, pep: pep, releasepipe: releasepipe, tracetree: tracetree, trustmap: trustmap /*@@REG@@*/ },
    captions: {
      arc: 'The long arc. Each step reduced the effort it takes to hand work to a machine.',
      delegation: 'Who does what. Search made people faster. AI lets people delegate the planning and the work.',
      predict: 'One step of next-token prediction. The model scores candidates, one is picked and appended, and the loop runs again.',
      wire: 'The application sits between you and the model. Everything the model sees travels in the messages array.',
      ladder: 'The series as a staircase. Each article adds one capability on top of the last.',
      replay: 'Context replay. Every request carries the whole conversation so far, so the prompt grows on every turn.',
      spectrum: 'The injection spectrum. Four ways your own content reaches the model, from pasting by hand to search.',
      cache: 'Prompt caching. When each request starts with the same tokens, the provider reuses that work.',
      ragpipeline: 'RAG in two phases. Ingestion runs ahead of time. Retrieval runs on every question.',
      embedspace: 'Embedding space, flattened to two dimensions for illustration. Real embeddings have hundreds of dimensions.',
      parts: 'Content parts. One user message can carry text, images and documents together.',
      imagecost: 'Tokens for text versus images. Figures are approximate and change between model generations.',
      toolloop: 'The tool loop. One question, two model requests, and one real function call that only the application can make.',
      mcpchain: "The whole chain. The host turns MCP tools into ordinary tool definitions, and turns the model's tool calls back into MCP requests.",
      disclosure: "Progressive disclosure. Every skill costs a line. Only the chosen skill costs its instructions.",
      botflow: "The five parts of a bot. Only one of them is the model.",
      voicebudget: "A voice turn, stage by stage. Streaming every stage matters more than any one fast part.",
      a2astates: "The life of an A2A task. Paused states wait for the caller. Ended states never change again.",
      claimflow: "The claim workflow. The path is fixed. Models fill in three steps, and code makes the decisions that move money.",
      agentloop: "The agent loop. The model picks each step. Your code decides whether it runs and when the loop stops.",
      codingloop: "A coding session. The agent proposes each call. The permission layer decides, outside the model.",
      mutation: "Mutation testing. Break the code on purpose. A good suite notices.",
      askassume: "Three ways to answer a vague request. The cost of a wrong guess decides which one fits.",
      pep: "The policy enforcement point. The model proposes. Code decides, logs, and only then acts.",
      releasepipe: "A model change, released like code. Each stage can stop it, and rollback is one config change.",
      tracetree: "One trace, many spans. The trace context travels with every hop, so MCP servers and other agents join the same story.",
      trustmap: "Trust boundaries. Every input can carry instructions. Only code decides what runs." /*@@CAP@@*/
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = LFFigures;
  else root.LFFigures = LFFigures;
})(typeof window !== 'undefined' ? window : this);
