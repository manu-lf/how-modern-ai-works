// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (Neural Networks and Deep Learning lab)
 *   #lab-neuron  one neuron with weights you set by hand, on AND, OR and exclusive-or
 *   #lab-train   a small network with one hidden layer, trained by backpropagation in the page
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 * Everything is real arithmetic: the neuron's boundary and the network's training run here.
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);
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
  var GATES = {
    AND: [[-1, -1, 0], [-1, 1, 0], [1, -1, 0], [1, 1, 1]],
    OR: [[-1, -1, 0], [-1, 1, 1], [1, -1, 1], [1, 1, 1]],
    'Exclusive or': [[-1, -1, 0], [-1, 1, 1], [1, -1, 1], [1, 1, 0]]
  };
  onLab('neuron', function (el) {
    var st = { gate: 'AND', w1: 0.5, w2: 0.5, b: 0 };
    var cv;
    function out(x, y) { return x * st.w1 + y * st.w2 + st.b > 0 ? 1 : 0; }
    function render() {
      var pts = GATES[st.gate];
      paint(cv, out, pts);
      var right = pts.filter(function (p) { return out(p[0], p[1]) === p[2]; }).length;
      el.querySelector('.lf-nn-score').innerHTML = '<strong>' + right + ' of 4 correct.</strong> ' +
        (right === 4 ? 'This setting solves ' + st.gate + '.' : st.gate === 'Exclusive or' ? 'No setting of the two weights and the bias gets all four. One straight line cannot separate them.' : 'Keep adjusting the weights and bias.');
      el.querySelector('.lf-nn-eq').textContent = 'output = on if  ' + st.w1.toFixed(1) + ' × input 1  +  ' + st.w2.toFixed(1) + ' × input 2  +  ' + st.b.toFixed(1) + '  > 0';
    }
    function slider(key, label) {
      return { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: label },
        { t: 'input', a: { type: 'range', min: -2, max: 2, step: 0.1, value: st[key], oninput: function (e) { st[key] = +e.target.value; render(); } } }] };
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-nn' }, c: [
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Pattern' },
        LF.chips(Object.keys(GATES), function (it, i) { st.gate = Object.keys(GATES)[i]; render(); }, { active: 0, toggle: true })] },
      { t: 'div', a: { class: 'lf-nn-grid' }, c: [
        { t: 'canvas', a: { width: 280, height: 280, class: 'lf-nn-cv', 'aria-label': 'The two inputs as a square. Filled points should be on, open points off. The shaded side is where the neuron says on.' } },
        { t: 'div', c: [slider('w1', 'Weight on input 1'), slider('w2', 'Weight on input 2'), slider('b', 'Bias (moves the line)'),
          { t: 'p', a: { class: 'lf-mono lf-nn-eq' }, c: '' }, { t: 'p', a: { class: 'lf-nn-score' }, c: '' }] }
      ] },
      { t: 'p', a: { class: 'lf-note' }, c: 'Filled points should come out on, open points off. The shaded side of the line is where the neuron says on.' }
    ] });
    cv = el.querySelector('canvas');
    render();
  });

  // ====================================================================
  // 2. Train a small network: 2 inputs, H hidden tanh units, 1 sigmoid output.
  // ====================================================================
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  function dataset(name) {
    var r = rng(7), pts = [], i, x, y;
    for (i = 0; i < 80; i++) {
      x = r() * 2 - 1; y = r() * 2 - 1;
      var lab = name === 'Exclusive or' ? (x * y < 0 ? 1 : 0) : name === 'Circle' ? (x * x + y * y < 0.42 ? 1 : 0) : (y > Math.sin(x * 3) * 0.5 ? 1 : 0);
      pts.push([x, y, lab]);
    }
    return pts;
  }
  onLab('train', function (el) {
    var st = { data: 'Exclusive or', hidden: 4, lr: 0.3, epoch: 0, timer: null };
    var net, pts, cv;
    function init() {
      var r = rng(42 + st.hidden);
      net = { W1: [], b1: [], W2: [], b2: 0 };
      for (var h = 0; h < st.hidden; h++) { net.W1.push([r() * 2 - 1, r() * 2 - 1]); net.b1.push(r() * 0.2 - 0.1); net.W2.push(r() * 2 - 1); }
      pts = dataset(st.data); st.epoch = 0;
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
    function accuracy() { return pts.filter(function (p) { return (forward(p[0], p[1]).o > 0.5 ? 1 : 0) === p[2]; }).length / pts.length; }
    function render(loss) {
      paint(cv, function (x, y) { return forward(x, y).o; }, pts);
      el.querySelector('.lf-nn-stats').innerHTML = 'Passes through the data: <strong>' + st.epoch + '</strong> &middot; ' +
        'correct: <strong>' + Math.round(accuracy() * 100) + '%</strong>' + (loss != null ? ' &middot; loss: <strong>' + loss.toFixed(3) + '</strong>' : '') +
        ' &middot; weights: ' + (st.hidden * 4 + 1);
    }
    function run(n) { var l; for (var i = 0; i < n; i++) l = epoch(); render(l); }
    function stop() { if (st.timer) { clearInterval(st.timer); st.timer = null; el.querySelector('.lf-nn-play').textContent = 'Train'; } }
    function play() {
      if (st.timer) return stop();
      el.querySelector('.lf-nn-play').textContent = 'Pause';
      st.timer = setInterval(function () { run(5); if (st.epoch >= 2000) stop(); }, 40);
    }
    function reset() { stop(); init(); render(null); }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-nn' }, c: [
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Data' },
        LF.chips(['Exclusive or', 'Circle', 'Wave'], function (it, i) { st.data = ['Exclusive or', 'Circle', 'Wave'][i]; reset(); }, { active: 0, toggle: true })] },
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Hidden neurons' },
        LF.chips(['1', '2', '4', '8'], function (it, i) { st.hidden = [1, 2, 4, 8][i]; reset(); }, { active: 2, toggle: true })] },
      { t: 'div', a: { class: 'lf-nn-grid' }, c: [
        { t: 'canvas', a: { width: 280, height: 280, class: 'lf-nn-cv', 'aria-label': 'Training points and the network\'s current answer, shaded where it says on.' } },
        { t: 'div', c: [
          { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
            { t: 'button', a: { class: 'lf-btn lf-nn-play', type: 'button', onclick: play }, c: 'Train' },
            { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { stop(); run(1); } }, c: 'One step' },
            { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: reset }, c: 'Start over' }] },
          { t: 'p', a: { class: 'lf-nn-stats' }, c: '' },
          { t: 'p', a: { class: 'lf-note' }, c: 'Each pass runs every point forward, measures the error, sends the blame back through the layers and moves every weight a little. Loss is the average error, and it should fall.' }
        ] }
      ] }
    ] });
    cv = el.querySelector('canvas');
    reset();
  });
})();
