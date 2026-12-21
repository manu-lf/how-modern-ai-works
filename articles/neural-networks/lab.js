// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Neural Networks and Deep Learning lab)
 *   #lab-neuron  one neuron with weights you set by hand, on three office decisions (AND, OR, exclusive or)
 *   #lab-train   a small network with one hidden layer, trained in the page and tested on new points
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 * Everything is real arithmetic: the neuron's boundary and the network's training run here.
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);
  var title = LF.title, button = LF.button, goalList = LF.goalList, firstHint = LF.firstHint, noteBox = LF.noteBox;
  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }

  var GREEN = [3, 142, 67], GRAY = [120, 120, 120];

  // Shade a canvas by a function f(x, y) in [0, 1] over the square [-1.2, 1.2], then draw points.
  function paint(cv, f, pts) {
    var ctx = cv.getContext('2d'), W = cv.width, H = cv.height, img = ctx.createImageData(W, H), step = 4;
    for (var py = 0; py < H; py += step) for (var px = 0; px < W; px += step) {
      var x = (px / W) * 2.4 - 1.2, y = 1.2 - (py / H) * 2.4, v = f(x, y);
      var r = Math.round(255 - (255 - GREEN[0]) * v * 0.35), gg = Math.round(255 - (255 - GREEN[1]) * v * 0.35), b = Math.round(255 - (255 - GREEN[2]) * v * 0.35);
      for (var dy = 0; dy < step; dy++) for (var dx = 0; dx < step; dx++) {
        var i = ((py + dy) * W + px + dx) * 4; img.data[i] = r; img.data[i + 1] = gg; img.data[i + 2] = b; img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    ctx.strokeStyle = '#ddd'; ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
    pts.forEach(function (p) {
      var px = ((p[0] + 1.2) / 2.4) * W, py = ((1.2 - p[1]) / 2.4) * H;
      ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2);
      ctx.fillStyle = p[2] ? 'rgb(' + GREEN.join(',') + ')' : '#fff'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = p[2] ? 'rgb(' + GREEN.join(',') + ')' : 'rgb(' + GRAY.join(',') + ')'; ctx.stroke();
    });
  }

  // ====================================================================
  // 1. One neuron
  // ====================================================================
  // Three office decisions. Each has two yes or no inputs. -1 is no, 1 is yes.
  var JOBS = [
    { name: 'Two approvals', ask: 'Release a payment only when both managers approve.', a: 'Manager A', b: 'Manager B', yes: 'says yes', no: 'says no', on: 'release', off: 'hold', pts: [[-1, -1, 0], [-1, 1, 0], [1, -1, 0], [1, 1, 1]], sol: [1, 1, -1],
      hint: 'One approval on its own should not be enough. Lower the bias, so that it takes both inputs together to get past zero.', why: 'both weights are positive and the bias is low, so it takes two approvals to get past zero.' },
    { name: 'Door or window alarm', ask: 'Sound the alarm when the door or the window is open.', a: 'Door', b: 'Window', yes: 'open', no: 'closed', on: 'alarm', off: 'quiet', pts: [[-1, -1, 0], [-1, 1, 1], [1, -1, 1], [1, 1, 1]], sol: [1, 1, 1],
      hint: 'Either one should be enough on its own. Make both weights positive and raise the bias, so that one input gets past zero.', why: 'the weights are the same as for two approvals, and only the bias changed. Now one input is enough.' },
    { name: 'Records that disagree', ask: 'Flag an invoice when exactly one of two systems says it was paid.', a: 'Finance system', b: 'Bank record', yes: 'paid', no: 'unpaid', on: 'flag', off: 'fine', pts: [[-1, -1, 0], [-1, 1, 1], [1, -1, 1], [1, 1, 0]], sol: [1, 1, 1],
      hint: 'Look at where the filled points are. Can one straight line put both of them on the same side, with the open points on the other?', why: 'there isn\'t one. This is the best a single neuron can do, three out of four. The two filled points sit in opposite corners, and one straight line cannot separate them. You need more neurons, which is the next experiment.' }
  ];
  var W_START = { w1: -0.5, w2: 0.5, b: 0 };
  onLab('neuron', function (el) {
    var st = { job: 0, w1: W_START.w1, w2: W_START.w2, b: W_START.b, note: '' }, cv;
    var $ = function (q) { return el.querySelector(q); };
    function out(x, y) { return x * st.w1 + y * st.w2 + st.b > 1e-9 ? 1 : 0; }
    function render() {
      var J = JOBS[st.job], right = J.pts.filter(function (p) { return out(p[0], p[1]) === p[2]; }).length;
      paint(cv, out, J.pts);
      $('.lf-nn-ask').textContent = J.ask;
      $('.lf-nn-w1').textContent = 'How much ' + J.a + ' counts: ' + st.w1.toFixed(1);
      $('.lf-nn-w2').textContent = 'How much ' + J.b + ' counts: ' + st.w2.toFixed(1);
      $('.lf-nn-b').textContent = 'Bias, how easily it says yes: ' + st.b.toFixed(1);
      $('.lf-nn-axis').textContent = 'Left to right is ' + J.a + ', from "' + J.no + '" to "' + J.yes + '". Bottom to top is ' + J.b + '. Filled points should be "' + J.on + '", open points "' + J.off + '". The shaded side is where your neuron says "' + J.on + '".';
      $('.lf-nn-eq').textContent = st.w1.toFixed(1) + ' × ' + J.a + '  +  ' + st.w2.toFixed(1) + ' × ' + J.b + '  +  ' + st.b.toFixed(1) + '  is above 0';
      $('.lf-nn-note').innerHTML = st.note;
      $('.lf-nn-score').innerHTML = '<p><strong>' + right + ' of 4 right.</strong> ' + (right === 4 ? 'Your neuron does this job.' : '') + '</p><ul class="lf-checks">' + J.pts.map(function (p) {
        var o = out(p[0], p[1]);
        return '<li class="' + (o === p[2] ? 'is-pass' : 'is-fail') + '">' + J.a + ' ' + (p[0] > 0 ? J.yes : J.no) + ', ' + J.b + ' ' + (p[1] > 0 ? J.yes : J.no) + '<small>Your neuron says "' + (o ? J.on : J.off) + '"' + (o === p[2] ? '.' : ', and it should say "' + (p[2] ? J.on : J.off) + '".') + '</small></li>'; }).join('') + '</ul>';
    }
    function put(w) { st.w1 = w[0]; st.w2 = w[1]; st.b = w[2]; ['w1', 'w2', 'b'].forEach(function (k) { $('.lf-nn-in-' + k).value = st[k]; }); }
    function slider(key) {
      return { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', a: { class: 'lf-nn-' + key }, c: '' },
        { t: 'input', a: { type: 'range', class: 'lf-nn-in-' + key, min: -2, max: 2, step: 0.1, value: st[key], oninput: function (e) { st[key] = +e.target.value; st.note = ''; render(); } } }] };
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-nn lf-build' }, c: [
      title('Step 1. Pick a decision'),
      LF.chips(JOBS.map(function (j) { return j.name; }), function (it, i) { st.job = i; st.note = ''; put([W_START.w1, W_START.w2, W_START.b]); render(); }, { active: 0, toggle: true }),
      { t: 'p', a: { class: 'lf-answer lf-nn-ask' }, c: '' },
      title('Step 2. Set the neuron until all four are right'),
      { t: 'div', a: { class: 'lf-nn-grid' }, c: [
        { t: 'canvas', a: { width: 280, height: 280, class: 'lf-nn-cv', 'aria-label': 'The two inputs as a square. Filled points should get a yes, open points a no. The shaded side is where the neuron says yes.' } },
        { t: 'div', c: [slider('w1'), slider('w2'), slider('b'),
          { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
            button('Give me a hint', function () { st.note = noteBox('Hint', JOBS[st.job].hint); render(); }),
            button('Show a solution', function () { var J = JOBS[st.job]; put(J.sol); st.note = noteBox(st.job === 2 ? 'The solution' : 'One solution', J.why); render(); }),
            button('Start over', function () { put([W_START.w1, W_START.w2, W_START.b]); st.note = ''; render(); })] }] }
      ] },
      { t: 'div', a: { class: 'lf-nn-note', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-nn-score', 'aria-live': 'polite' }, c: '' },
      { t: 'p', a: { class: 'lf-note lf-nn-axis' }, c: '' },
      title('Look inside: the whole neuron'),
      { t: 'p', c: 'It says yes when this sum' }, { t: 'p', a: { class: 'lf-mono lf-nn-eq' }, c: '' }
    ] });
    cv = $('canvas');
    render();
  });

  // ====================================================================
  // 2. Train a small network: 2 inputs, H hidden tanh units, 1 sigmoid output.
  // ====================================================================
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  // Two sets of points in the same shape: 80 to learn from, and 200 the network never trains on.
  function dataset(name, seed, n) {
    var r = rng(seed), pts = [], i, x, y;
    for (i = 0; i < n; i++) {
      x = r() * 2 - 1; y = r() * 2 - 1;
      var lab = name === 'Opposite corners' ? (x * y < 0 ? 1 : 0) : name === 'A ring' ? (x * x + y * y < 0.42 ? 1 : 0) : (y > Math.sin(x * 3) * 0.5 ? 1 : 0);
      pts.push([x, y, lab]);
    }
    return pts;
  }
  onLab('train', function (el) {
    var SHAPES = ['Opposite corners', 'A ring', 'A wave'], SIZES = [1, 2, 4, 8], LAST = 1000;
    var st = { data: SHAPES[0], hidden: 1, lr: 0.3, epoch: 0, timer: null, note: '' };
    var net, pts, fresh, cv;
    function init() {
      var r = rng(42 + st.hidden);
      net = { W1: [], b1: [], W2: [], b2: 0 };
      for (var h = 0; h < st.hidden; h++) { net.W1.push([r() * 2 - 1, r() * 2 - 1]); net.b1.push(r() * 0.2 - 0.1); net.W2.push(r() * 2 - 1); }
      pts = dataset(st.data, 7, 80); fresh = dataset(st.data, 99, 200); st.epoch = 0;
    }
    function forward(x, y) {
      var hs = net.W1.map(function (w, h) { return Math.tanh(w[0] * x + w[1] * y + net.b1[h]); });
      var z = net.b2; for (var h = 0; h < hs.length; h++) z += net.W2[h] * hs[h];
      return { hs: hs, o: 1 / (1 + Math.exp(-z)) };
    }
    // One pass over the data: forward, error, backpropagate, small step on every weight.
    function epoch() {
      var loss = 0;
      pts.forEach(function (p) {
        var f = forward(p[0], p[1]), o = f.o, t = p[2];
        loss += -(t * Math.log(o + 1e-9) + (1 - t) * Math.log(1 - o + 1e-9));
        var dz = o - t;
        for (var h = 0; h < st.hidden; h++) {
          var dh = dz * net.W2[h] * (1 - f.hs[h] * f.hs[h]);
          net.W2[h] -= st.lr * dz * f.hs[h];
          net.W1[h][0] -= st.lr * dh * p[0]; net.W1[h][1] -= st.lr * dh * p[1]; net.b1[h] -= st.lr * dh;
        }
        net.b2 -= st.lr * dz;
      });
      st.epoch++;
      return loss / pts.length;
    }
    function accuracy(set) { return Math.round(set.filter(function (p) { return (forward(p[0], p[1]).o > 0.5 ? 1 : 0) === p[2]; }).length / set.length * 100); }
    function goals() {
      var a = accuracy(pts), b = accuracy(fresh);
      return [
        { ok: a >= 95, name: 'Learn the 80 examples (95% or better)', got: a + '% right.', hint: 'Each neuron adds one more line the network can bend its answer around. Pick more neurons and train again.' },
        { ok: b >= 90, name: 'Get new points right (90% or better)', got: b + '% right on 200 points it never saw in training.', hint: 'It does better on the examples than on new points. Try a different number of neurons and compare.' }
      ];
    }
    var $ = function (q) { return el.querySelector(q); };
    function render(loss) {
      paint(cv, function (x, y) { return forward(x, y).o; }, pts);
      $('.lf-nn-stats').innerHTML = 'Practice rounds: <strong>' + st.epoch + '</strong> of ' + LAST + '<br>Examples right: <strong>' + accuracy(pts) + '%</strong>' +
        (loss != null ? '<br>Average error: <strong>' + loss.toFixed(2) + '</strong>' : '') + '<br>Numbers it can adjust: <strong>' + (st.hidden * 4 + 1) + '</strong>';
      $('.lf-nn-tnote').innerHTML = st.note;
      $('.lf-nn-result').innerHTML = st.epoch >= LAST ? goalList(goals(), 'The network found the shape by itself.') : '<p>' + (st.timer ? 'Training...' : 'Not trained yet. Press Train.') + '</p>';
    }
    function run(n) { var l; for (var i = 0; i < n; i++) l = epoch(); render(l); }
    function stop() { if (st.timer) { clearInterval(st.timer); st.timer = null; } }
    function play(then) {
      stop(); init(); render(null);
      st.timer = setInterval(function () { if (st.epoch + 10 >= LAST) { stop(); if (then) st.note = then; run(LAST - st.epoch); } else run(10); }, 30);
    }
    function reset() { stop(); init(); render(null); }
    function size(n) { st.hidden = n; el.querySelectorAll('.lf-nn-size .lf-chip').forEach(function (c, i) { c.classList.toggle('is-on', SIZES[i] === n); }); }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-nn lf-build' }, c: [
      title('Step 1. Pick a shape and a number of neurons'),
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Shape to learn' },
        LF.chips(SHAPES, function (it, i) { st.data = SHAPES[i]; st.note = ''; reset(); }, { active: 0, toggle: true })] },
      { t: 'div', a: { class: 'lf-row lf-nn-size' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Neurons in the middle layer' },
        LF.chips(SIZES.map(String), function (it, i) { st.hidden = SIZES[i]; st.note = ''; reset(); }, { active: 0, toggle: true })] },
      title('Step 2. Train it, then see how it did'),
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        button('Train', function () { st.note = ''; play(); }, true),
        button('Give me a hint', function () { st.note = noteBox('Hint', st.epoch < LAST ? 'Press Train first, and watch whether the shading settles around the filled points.' : firstHint(goals())); render(null); }),
        button('Show a solution', function () { size(8); st.note = ''; play(noteBox('One solution', 'eight neurons in the middle layer. That is 33 numbers to adjust, enough to draw any of these three shapes. Four is enough for two of them.')); }),
        button('Start over', function () { size(1); st.note = ''; reset(); })] },
      { t: 'div', a: { class: 'lf-nn-grid' }, c: [
        { t: 'canvas', a: { width: 280, height: 280, class: 'lf-nn-cv', 'aria-label': 'The 80 examples and the network\'s current answer, shaded where it says yes.' } },
        { t: 'div', c: [{ t: 'p', a: { class: 'lf-nn-stats' }, c: '' }, { t: 'p', a: { class: 'lf-note' }, c: 'Filled points should be shaded and open points should not. In each round the network checks every example, works out which numbers caused the mistakes, and moves each one a little.' }] }
      ] },
      { t: 'div', a: { class: 'lf-nn-tnote', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-nn-result', 'aria-live': 'polite' }, c: '' }
    ] });
    cv = $('canvas');
    reset();
  });
})();
