// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js  (The Quiet Decades lab)
 *   #lab-fuzzy    design a fuzzy fan controller: set the groups and rules, test it on a day, see a solution
 *   #lab-hmm      set up a hidden Markov model, test it on three shifts, see a solution (Viterbi)
 *   #lab-bayes    write a blocked-word list, train a naive Bayes filter, test both on new mail
 *   #lab-classic  draw a line between genuine and fraudulent payments, then compare learned ones on new payments
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 * Every method here runs for real in the page, on small examples written for this lab.
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);
  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function pct(v) { return Math.round(v * 100) + '%'; }
  function bar(label, v, extra) {
    return '<div class="lf-bar-row"><span class="lf-bar-lbl">' + label + '</span><span class="lf-bar"><span style="width:' + (v * 100).toFixed(1) + '%"></span></span><span class="lf-bar-val">' + (extra || pct(v)) + '</span></div>';
  }

  var goalList = LF.goalList, firstHint = LF.firstHint, noteBox = LF.noteBox, title = LF.title, button = LF.button;

  // ====================================================================
  // 1. Design a fuzzy fan controller
  // The reader sets where cold, warm and hot begin and how gradually one
  // becomes the next, writes one rule for each, then tests the design on a
  // working day. A width of zero is an ordinary fixed limit.
  // ====================================================================
  var SPEEDS = [[0, 'off'], [25, 'low'], [50, 'medium'], [75, 'fast'], [100, 'full']];
  function blank() { return { c: 20, cw: 0, h: 28, hw: 0, cold: null, warm: null, hot: null }; }
  var SOLUTION = { c: 20, cw: 4, h: 28, hw: 4, cold: 0, warm: 50, hot: 100 };
  // How far t has moved past a boundary, from 0 (not yet) to 1 (completely).
  function past(t, mid, width) { return width === 0 ? (t >= mid ? 1 : 0) : Math.max(0, Math.min(1, (t - (mid - width / 2)) / width)); }
  function groups(d, t) {
    var hot = past(t, d.h, d.hw), cold = 1 - past(t, d.c, d.cw), warm = Math.max(0, 1 - cold - hot), sum = cold + warm + hot;
    return { cold: cold / sum, warm: warm / sum, hot: hot / sum };
  }
  function fanAt(d, t) { var g = groups(d, t); return g.cold * d.cold + g.warm * d.warm + g.hot * d.hot; }
  // The test day: a reading every two minutes from 8:00 to 18:00, drifting about a degree either way.
  var DAY = (function () {
    var plan = [[0, 17], [120, 20], [210, 20.5], [300, 28], [420, 28], [480, 32], [540, 32], [600, 27]], out = [];
    for (var m = 0; m <= 600; m += 2) {
      var k = 0; while (k < plan.length - 2 && m > plan[k + 1][0]) k++;
      var a = plan[k], b = plan[k + 1];
      out.push(a[1] + (b[1] - a[1]) * (m - a[0]) / (b[0] - a[0]) + 0.8 * Math.sin(m * 2 * Math.PI / 40));
    }
    return out;
  })();
  function testDay(d) {
    var fan = DAY.map(function (t) { return fanAt(d, t); });
    // One jump may spread over several readings, so count each unbroken run once.
    var big = fan.map(function (v, i) { return i > 0 && Math.abs(v - fan[i - 1]) > 10; });
    var jumps = big.filter(function (b, i) { return b && !big[i - 1]; }).length;
    var at17 = Math.round(fanAt(d, 17)), at24 = Math.round(fanAt(d, 24)), at31 = Math.round(fanAt(d, 31));
    return { fan: fan, goals: [
      { ok: at17 <= 5, name: 'Off when it is cold', got: 'at 17 °C the fan runs at ' + at17 + '%. It should be 5% or less.',
        hint: d.cold > 5 ? 'Look at the rule for cold. Nobody wants a breeze at 17 degrees.' : 'At 17 degrees the room already counts as partly warm. Make the change from cold to warm start later, or happen faster.' },
      { ok: at24 >= 40 && at24 <= 60, name: 'Gentle when it is warm', got: 'at 24 °C it runs at ' + at24 + '%. It should be between 40% and 60%.',
        hint: d.warm < 40 || d.warm > 60 ? 'Look at the rule for warm. It needs a speed somewhere in the middle.' : 'At 24 degrees the room should count as almost entirely warm. Check that neither boundary is too close to 24.' },
      { ok: at31 >= 90, name: 'Strong when it is hot', got: 'at 31 °C it runs at ' + at31 + '%. It should be 90% or more.',
        hint: d.hot < 90 ? 'Look at the rule for hot. At 31 degrees people want all the air they can get.' : 'At 31 degrees the room does not count as fully hot yet. Make the change from warm to hot happen earlier, or faster.' },
      { ok: jumps === 0, name: 'No sudden jumps', got: jumps ? 'the speed jumped by more than 10 points ' + jumps + (jumps === 1 ? ' time' : ' times') + ' in the day. It should never change that much within two minutes.' : 'the speed never changed by more than 10 points within two minutes.',
        hint: 'The jumps happen where one group turns into the next. Try the two "How gradually" sliders. At zero, a tenth of a degree takes the room from entirely warm to entirely hot.' }
    ] };
  }
  onLab('fuzzy', function (el) {
    var d = blank(), now = 28, tested = null, hint = '', solved = false;
    var $ = function (q) { return el.querySelector(q); };
    function ready() { return d.cold !== null && d.warm !== null && d.hot !== null; }
    var COL = { cold: '#2f6fb0', warm: '#038E43', hot: '#b4501e' };
    function svg(h, label, body) { return '<svg viewBox="0 0 360 ' + h + '" style="display:block;width:100%;max-width:600px;height:auto" role="img" aria-label="' + label + '">' + body + '</svg>'; }
    function text(x, y, t, anchor, fill) { return '<text x="' + x + '" y="' + y + '" font-size="11" text-anchor="' + (anchor || 'start') + '" fill="' + (fill || '#555') + '">' + t + '</text>'; }
    function groupChart() {
      var X = function (t) { return 34 + (t - 14) * 15.6; }, Y = function (v) { return 90 - v * 68; }, b = '';
      ['cold', 'warm', 'hot'].forEach(function (k) {
        var p = ''; for (var t = 14; t <= 34.001; t += 0.05) p += (p ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(groups(d, t)[k]).toFixed(1);
        b += '<path d="' + p + '" fill="none" stroke="' + COL[k] + '" stroke-width="2.5"/>';
      });
      b += text((X(14) + X(d.c)) / 2, 14, 'cold', 'middle', COL.cold) + text((X(d.c) + X(d.h)) / 2, 14, 'warm', 'middle', COL.warm) + text((X(d.h) + X(34)) / 2, 14, 'hot', 'middle', COL.hot);
      [14, 18, 22, 26, 30, 34].forEach(function (t) { b += text(X(t), 106, t + '°', 'middle'); });
      return svg(110, 'How much each temperature counts as cold, warm and hot', text(28, 26, 'fully', 'end') + text(28, 94, 'not', 'end') + b);
    }
    function dayChart(fan) {
      var X = function (i) { return 34 + i * 312 / (DAY.length - 1); }, b = '';
      [0, 50, 100].forEach(function (v) { b += '<line x1="34" x2="346" y1="' + (112 - v) + '" y2="' + (112 - v) + '" stroke="#ddd"/>' + text(28, 116 - v, v + '%', 'end'); });
      function line(arr, f) { return arr.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + f(v).toFixed(1); }).join(''); }
      b += '<path d="' + line(fan, function (v) { return 112 - v; }) + '" fill="none" stroke="#038E43" stroke-width="2"/>';
      b += '<path d="' + line(DAY, function (t) { return 200 - (t - 16) * 3; }) + '" fill="none" stroke="#777" stroke-width="1.5"/>';
      b += text(28, 200, '16°', 'end') + text(28, 154, '33°', 'end');
      b += text(34, 217, '8:00') + text(190, 217, '13:00', 'middle') + text(346, 217, '18:00', 'end');
      return svg(222, 'Fan speed and room temperature over the test day', b);
    }
    function draw() {
      $('.lf-fz-cv').textContent = d.c + ' °C'; $('.lf-fz-hv').textContent = d.h + ' °C';
      $('.lf-fz-cwv').textContent = d.cw ? 'over ' + d.cw + ' degrees' : 'all at once'; $('.lf-fz-hwv').textContent = d.hw ? 'over ' + d.hw + ' degrees' : 'all at once';
      $('.lf-fz-groups').innerHTML = groupChart();
      $('.lf-fz-t').textContent = now.toFixed(1) + ' °C';
      var g = groups(d, now);
      $('.lf-fz-now').innerHTML = !ready() ? '<p>Choose a speed for all three rules to see what the fan does.</p>' :
        '<p>' + ['cold', 'warm', 'hot'].map(function (k) { return 'The room is <strong>' + pct(g[k]) + ' ' + k + '</strong>, and that rule says ' + d[k] + '%: adds ' + (g[k] * d[k]).toFixed(1); }).join('<br>') + '</p>' + bar('Fan speed', fanAt(d, now) / 100);
      var out = $('.lf-fz-result');
      if (!tested) out.innerHTML = '<p>' + (ready() ? 'Not tested yet with these settings. Press Test my design.' : 'Your fan has no rules yet, so there is nothing to test.') + '</p>';
      else {
        var n = tested.goals.filter(function (x) { return x.ok; }).length;
        out.innerHTML = '<p><strong>' + (n === 4 ? 'All four goals met.' : n + ' of 4 goals met.') + '</strong>' + (n === 4 ? ' The fan follows the room without anyone noticing it change.' : '') + '</p><ul>' +
          tested.goals.map(function (x) { return '<li><strong>' + (x.ok ? 'Met' : 'Not met') + ': ' + x.name + '</strong> - ' + x.got + '</li>'; }).join('') + '</ul>' +
          '<div class="lf-panel-title">Your fan over the day (green), and the room temperature (gray)</div>' + dayChart(tested.fan);
      }
      $('.lf-fz-hint').innerHTML = solved ? '<p class="lf-note"><strong>One solution:</strong> cold is off, warm is medium and hot is full, and each group changes into the next over 4 degrees. The rules are the ones most people write first. The gradual change is what stops the jumps, because near 28 degrees the warm and hot rules share the decision. Other settings work too. Try making the changes wider or narrower and find where it starts to fail.</p>' :
        hint ? '<p class="lf-note"><strong>Hint:</strong> ' + hint + '</p>' : '';
      $('.lf-fz-test').disabled = !ready();
    }
    function changed() { tested = null; hint = ''; solved = false; draw(); }
    function setControls() {
      [['c', d.c], ['cw', d.cw], ['h', d.h], ['hw', d.hw]].forEach(function (x) { $('.lf-fz-' + x[0]).value = x[1]; });
      ['cold', 'warm', 'hot'].forEach(function (k) { $('.lf-fz-r' + k).value = d[k] === null ? '' : String(d[k]); });
    }
    function slide(label, key, valCls, min, max, step) {
      return { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: [label + ' ', { t: 'strong', a: { class: valCls }, c: '' }] },
        { t: 'input', a: { type: 'range', class: 'lf-fz-' + key, min: min, max: max, step: step, value: d[key], oninput: function (e) { d[key] = +e.target.value; changed(); } } }] };
    }
    function rule(k) {
      return { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: ['If the room is ', { t: 'strong', c: k }, ', set the fan to'] },
        { t: 'select', a: { class: 'lf-fz-r' + k, onchange: function (e) { d[k] = e.target.value === '' ? null : +e.target.value; changed(); } },
          c: [{ t: 'option', a: { value: '' }, c: 'choose a speed' }].concat(SPEEDS.map(function (s) { return { t: 'option', a: { value: String(s[0]) }, c: s[1] + ' (' + s[0] + '%)' }; })) }] };
    }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-fuzzy' }, c: [
      title('Step 1. Write the rules'),
      rule('cold'), rule('warm'), rule('hot'),
      title('Step 2. Say what cold, warm and hot mean'),
      { t: 'div', a: { class: 'lf-fz-groups' }, c: '' },
      { t: 'div', a: { class: 'lf-two' }, c: [
        { t: 'div', c: [slide('Cold becomes warm around', 'c', 'lf-fz-cv', 16, 23, 1), slide('How gradually:', 'cw', 'lf-fz-cwv', 0, 8, 1)] },
        { t: 'div', c: [slide('Warm becomes hot around', 'h', 'lf-fz-hv', 25, 32, 1), slide('How gradually:', 'hw', 'lf-fz-hwv', 0, 8, 1)] }] },
      title('Step 3. Test it on a working day'),
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        { t: 'button', a: { class: 'lf-btn lf-fz-test', type: 'button', onclick: function () { if (!ready()) return; tested = testDay(d); hint = ''; draw(); } }, c: 'Test my design' },
        { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () {
          solved = false;
          if (!ready()) hint = 'Start with the rules in step 1. Ask what you would want the fan to do in each case.';
          else { tested = testDay(d); var f = tested.goals.filter(function (x) { return !x.ok; })[0]; hint = f ? f.hint : 'Nothing to fix. All four goals are met.'; }
          draw(); } }, c: 'Give me a hint' },
        { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { Object.keys(SOLUTION).forEach(function (k) { d[k] = SOLUTION[k]; }); setControls(); tested = testDay(d); hint = ''; solved = true; draw(); } }, c: 'Show a solution' },
        { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { var b = blank(); Object.keys(b).forEach(function (k) { d[k] = b[k]; }); setControls(); changed(); } }, c: 'Start over' }] },
      { t: 'div', a: { class: 'lf-fz-hint', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-fz-result', 'aria-live': 'polite' }, c: '' },
      title('Look inside: how your rules decide at one temperature'),
      { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: ['Room temperature: ', { t: 'strong', a: { class: 'lf-fz-t' }, c: '' }] },
        { t: 'input', a: { type: 'range', min: 14, max: 34, step: 0.1, value: now, oninput: function (e) { now = +e.target.value; draw(); } } }] },
      { t: 'div', a: { class: 'lf-fz-now' }, c: '' }
    ] });
    setControls(); draw();
  });

  // ====================================================================
  // 2. Hidden Markov model: a machine is Idle, Running or Faulty (hidden).
  // We only see a vibration reading each minute: low, medium or high.
  // The reader sets how steady machines are and how far to trust the sensor.
  // ====================================================================
  var STATES = ['Idle', 'Running', 'Faulty'], OBS = ['low', 'medium', 'high'];
  // stay: percent chance of being in the same state a minute later. 33 means no memory at all.
  // trust: percent of readings that match the true state.
  function tables(d) {
    var p = d.stay === 33 ? 1 / 3 : d.stay / 100, q = (1 - p) / 2, r = d.trust / 100, w = 1 - r;
    return { trans: [[p, q, q], [q, p, q], [q, q, p]], emit: [[r, w * 0.8, w * 0.2], [w / 2, r, w / 2], [w * 0.2, w * 0.8, r]] };
  }
  function viterbi(seq, d) {
    var T = tables(d), V = [[0, 1, 2].map(function (s) { return Math.log(T.emit[s][seq[0]]); })], back = [];
    for (var t = 1; t < seq.length; t++) {
      var row = [], bk = [];
      for (var s = 0; s < 3; s++) {
        var best = -Infinity, arg = 0;
        for (var r = 0; r < 3; r++) { var v = V[t - 1][r] + Math.log(T.trans[r][s]); if (v > best + 1e-9) { best = v; arg = r; } }
        row.push(best + Math.log(T.emit[s][seq[t]])); bk.push(arg);
      }
      V.push(row); back.push(bk);
    }
    var last = V[V.length - 1], cur = last.indexOf(Math.max.apply(null, last)), path = [cur];
    for (var i = back.length - 1; i >= 0; i--) { cur = back[i][cur]; path.unshift(cur); }
    return path;
  }
  // Three past shifts where we know what the machine was really doing.
  var SHIFTS = [
    { name: 'A healthy shift', obs: [0, 0, 2, 0, 0, 0, 1, 1, 1, 2, 1, 1, 0, 1], real: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1] },
    { name: 'A fault that stays', obs: [1, 1, 1, 1, 1, 2, 2, 1, 2, 2, 2, 1, 2, 2], real: [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2] },
    { name: 'A short fault, quickly fixed', obs: [1, 1, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1, 1], real: [1, 1, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1, 1] }
  ];
  function calls(path) { return path.filter(function (v, i) { return v === 2 && path[i - 1] !== 2; }).length; }
  function times(n) { return n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times'; }
  onLab('hmm', function (el) {
    var d = { stay: 33, trust: 70 }, tested = null, note = '', own = SHIFTS[0].obs.slice();
    var $ = function (q) { return el.querySelector(q); };
    function row(label, arr, names, cls) {
      return '<div class="lf-align-row"><span class="lf-label">' + label + '</span><div class="lf-toks">' + arr.map(function (v, i) {
        return '<span class="lf-tok ' + (cls === 'obs' ? 'lf-hmm-o' + v : 'lf-hmm-' + names[v].toLowerCase()) + '">' + names[v] + '</span>'; }).join('') + '</div></div>';
    }
    function test() {
      var g = SHIFTS.map(function (s) { return viterbi(s.obs, d); });
      var a = calls(g[0]), b = calls(g[1]), first = g[1].indexOf(2), short = g[2].some(function (v, i) { return v === 2 && SHIFTS[2].real[i] === 2; });
      return { guess: g, goals: [
        { ok: a === 0, name: 'No false alarms', got: a ? 'maintenance was called ' + times(a) + ' to a healthy machine.' : 'nobody was called to the healthy machine.',
          hint: 'A single high reading is being taken as a fault. Real machines rarely change state from one minute to the next, so raise the first slider.' },
        { ok: b === 1 && first >= 5 && first <= 8, name: 'One call for one fault', got: b === 0 ? 'the lasting fault was never reported.' : 'the lasting fault led to ' + b + (b === 1 ? ' call.' : ' separate calls.'),
          hint: b === 0 ? 'The model is refusing to believe the readings. Lower the first slider, or trust the sensor more.' : 'A medium reading in the middle of the fault is being taken as a recovery. Raise the first slider so that one odd reading does not end the fault.' },
        { ok: short, name: 'Catch a short fault', got: short ? 'the four-minute fault was noticed.' : 'the four-minute fault was dismissed as noise.',
          hint: 'The model expects machines never to change, so it explains away four high readings in a row. Lower the first slider a little, or trust the sensor more.' }
      ] };
    }
    function draw() {
      $('.lf-hm-stayv').textContent = d.stay === 33 ? 'no idea, any state is equally likely' : d.stay + '% of the time';
      $('.lf-hm-trustv').textContent = d.trust + '% of the time';
      $('.lf-hm-note').innerHTML = note;
      $('.lf-hm-result').innerHTML = !tested ? '<p>Not tested yet with these settings. Press Test my model.</p>' :
        goalList(tested.goals, 'The model ignores odd readings and still believes a real fault.') + SHIFTS.map(function (s, i) {
          return '<div class="lf-panel-title">' + s.name + '</div>' + row('Reading', s.obs, OBS, 'obs') + row('Your model says', tested.guess[i], STATES) + row('What was true', s.real, STATES); }).join('');
      $('.lf-hm-own').innerHTML = '<div class="lf-align-row lf-hmm-obs"><span class="lf-label">Reading</span><div class="lf-toks">' + own.map(function (o, i) {
        return '<button type="button" class="lf-tok lf-hmm-o' + o + '" data-i="' + i + '">' + OBS[o] + '</button>'; }).join('') + '</div></div>' +
        row('One reading at a time', own, STATES) + row('Your model says', viterbi(own, d), STATES);
    }
    function slide(label, key, cls, min, max) {
      return { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: [label + ' ', { t: 'strong', a: { class: cls }, c: '' }] },
        { t: 'input', a: { type: 'range', class: 'lf-hm-' + key, min: min, max: max, step: 1, value: d[key], oninput: function (e) { d[key] = +e.target.value; tested = null; note = ''; draw(); } } }] };
    }
    function put(stay, trust) { d.stay = stay; d.trust = trust; $('.lf-hm-stay').value = stay; $('.lf-hm-trust').value = trust; }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-hmm lf-build' }, c: [
      title('Step 1. Tell the model what you know'),
      slide('A machine is in the same state a minute later:', 'stay', 'lf-hm-stayv', 33, 99),
      slide('The sensor reading matches the true state:', 'trust', 'lf-hm-trustv', 50, 95),
      title('Step 2. Test it on three past shifts'),
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        button('Test my model', function () { tested = test(); note = ''; draw(); }, true),
        button('Give me a hint', function () { tested = test(); note = noteBox('Hint', firstHint(tested.goals)); draw(); }),
        button('Show a solution', function () { put(80, 70); tested = test(); note = noteBox('One solution', 'machines stay in the same state 80 percent of the time, and the sensor is right 70 percent of the time. Changing state is now unlikely, so one odd reading is cheaper to explain as noise. Several in a row are not, so the model accepts that the machine really changed. Other settings work too.'); draw(); }),
        button('Start over', function () { put(33, 70); tested = null; note = ''; draw(); })] },
      { t: 'div', a: { class: 'lf-hm-note', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-hm-result', 'aria-live': 'polite' }, c: '' },
      title('Look inside: click a reading to change it'),
      { t: 'div', a: { class: 'lf-hm-own' }, c: '' }
    ] });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.lf-hmm-obs button'); if (!b) return;
      var i = +b.getAttribute('data-i'); own[i] = (own[i] + 1) % 3; draw();
      var again = el.querySelector('.lf-hmm-obs button[data-i="' + i + '"]'); if (again) again.focus();
    });
    draw();
  });

  // ====================================================================
  // 3. Naive Bayes spam filter
  // ====================================================================
  var TRAIN = [
    ['spam', 'Win a free prize now, click here to claim your reward'],
    ['spam', 'Limited offer: cheap loans, act now, no credit check'],
    ['spam', 'Your account has won a cash prize, claim it today'],
    ['spam', 'Free gift card for you, click the link now'],
    ['ham', 'Can we move the project review to Thursday afternoon?'],
    ['ham', 'Here is the draft statement of work for your review'],
    ['ham', 'The client call is at 10, I will send the agenda'],
    ['ham', 'Please review the invoice and the timeline before Friday']
  ];
  function words(t) { return (t.toLowerCase().match(/[a-z']+/g) || []).filter(function (w) { return w.length > 2; }); }
  // Eight new messages neither method has seen. The text says which are spam.
  var MAIL = [
    ['ham', 'Are you free Thursday to review the project timeline?'],
    ['ham', 'Please send the draft agenda for the client call'],
    ['ham', 'Click through the statement of work before our review'],
    ['ham', 'The invoice is ready, can you check it on Friday?'],
    ['spam', 'You have won a cash reward, act now'],
    ['spam', 'Claim your free gift today'],
    ['spam', 'Cheap credit, limited offer, no check'],
    ['spam', 'Your prize is waiting, click the link']
  ];
  onLab('bayes', function (el) {
    var ORDER = [0, 4, 1, 5, 2, 6, 3, 7];   // mix the examples so the labels are not given away by position
    var st = { list: 'free, prize, click, loans', labels: {}, tested: false, note: '', text: 'Please confirm the invoice, your payment details are overdue', extra: [] };
    var $ = function (q) { return el.querySelector(q); };
    function train() { return ORDER.filter(function (i) { return st.labels[i]; }).map(function (i) { return [st.labels[i], TRAIN[i][1]]; }); }
    function count(k) { return train().filter(function (d) { return d[0] === k; }).length; }
    function ready() { return count('spam') > 0 && count('ham') > 0; }
    function blocked(t) { var L = words(st.list); return words(t).filter(function (w) { return L.indexOf(w) >= 0; })[0]; }
    function score(text) {
      var c = { spam: {}, ham: {} }, n = { spam: 0, ham: 0 }, docs = { spam: 0, ham: 0 }, vocab = {};
      train().concat(st.extra).forEach(function (d) { docs[d[0]]++; words(d[1]).forEach(function (w) { c[d[0]][w] = (c[d[0]][w] || 0) + 1; n[d[0]]++; vocab[w] = 1; }); });
      var V = Object.keys(vocab).length, ls = Math.log(docs.spam), lh = Math.log(docs.ham), rows = [];
      words(text).forEach(function (w) {
        var ps = ((c.spam[w] || 0) + 1) / (n.spam + V), ph = ((c.ham[w] || 0) + 1) / (n.ham + V);
        ls += Math.log(ps); lh += Math.log(ph); rows.push([w, ps / (ps + ph)]);
      });
      return { p: 1 / (1 + Math.exp(lh - ls)), rows: rows };
    }
    function goals() {
      function tally(f) { return { lost: MAIL.filter(function (m) { return m[0] === 'ham' && f(m[1]); }).length, missed: MAIL.filter(function (m) { return m[0] === 'spam' && !f(m[1]); }).length }; }
      var a = tally(blocked), out = [{ list: true, ok: !a.lost && !a.missed, name: 'Your word list', got: 'it blocked ' + a.lost + ' of 4 real messages and let ' + a.missed + ' of 4 spam through.' }];
      if (ready()) {
        var b = tally(function (t) { return score(t).p > 0.5; }), wrong = ORDER.some(function (i) { return st.labels[i] && st.labels[i] !== TRAIN[i][0]; });
        out.push({ ok: !b.lost && !b.missed, name: 'Your trained filter', got: 'it blocked ' + b.lost + ' of 4 real messages and let ' + b.missed + ' of 4 spam through.',
          hint: wrong ? 'One of your labels looks wrong. A filter learns whatever it is shown, including mistakes. Read the examples again.' : 'Your labels are fine, but there are too few of them. Label more of the examples, and keep a balance of spam and real mail.' });
      }
      return out;
    }
    function draw() {
      ORDER.forEach(function (i) { $('.lf-nb-l' + i).value = st.labels[i] || ''; });
      $('.lf-nb-note').innerHTML = st.note;
      var g = goals();
      $('.lf-nb-result').innerHTML = !st.tested ? '<p>Not tested yet with this list and these labels. Press Test on new mail.</p>' :
        '<ul>' + g.map(function (x) { return '<li><strong>' + x.name + '</strong> - ' + (x.ok ? 'all eight right. ' : '') + x.got + '</li>'; }).join('') + (ready() ? '' : '<li><strong>Your trained filter</strong> - not ready. Label at least one spam and one real message in step 2.</li>') + '</ul>' +
        '<div style="overflow-x:auto"><table><thead><tr><th>New message</th><th>Really</th><th>Word list</th><th>Trained filter</th></tr></thead><tbody>' + MAIL.map(function (m) {
          var a = blocked(m[1]) ? 'spam' : 'ham', b = ready() ? (score(m[1]).p > 0.5 ? 'spam' : 'ham') : null;
          function cell(v) { return v === null ? 'not trained' : (v === 'spam' ? 'blocked' : 'delivered') + (v === m[0] ? '' : ', <strong>wrong</strong>'); }
          return '<tr><td>' + esc(m[1]) + '</td><td>' + (m[0] === 'spam' ? 'spam' : 'real') + '</td><td>' + cell(a) + '</td><td>' + cell(b) + '</td></tr>'; }).join('') + '</tbody></table></div>';
      if (!ready()) $('.lf-nb-inside').innerHTML = '<p>Train the filter in step 2 to see its word scores.</p>';
      else {
        var r = score(st.text);
        $('.lf-nb-inside').innerHTML = '<p>Chance of spam: <strong>' + pct(r.p) + '</strong>, so the filter would ' + (r.p > 0.5 ? 'block it.' : 'deliver it.') + (st.extra.length ? ' It has learned from ' + st.extra.length + (st.extra.length === 1 ? ' correction.' : ' corrections.') : '') + '</p>' +
          '<div class="lf-panel-title">How spam-like each word is</div>' + r.rows.map(function (x) { return bar(esc(x[0]), x[1]); }).join('');
      }
    }
    function changed() { st.tested = false; st.note = ''; draw(); }
    function teach(k) { return function () { if (ready() && words(st.text).length) { st.extra.push([k, st.text]); draw(); } }; }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-bayes lf-build' }, c: [
      title('Step 1. Write a list of blocked words'),
      { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: 'Block any message that contains one of these' }, { t: 'input', a: { type: 'text', class: 'lf-nb-list', value: st.list, oninput: function (e) { st.list = e.target.value; changed(); } } }] },
      title('Step 2. Train a filter by labelling examples'),
      { t: 'div', c: ORDER.map(function (i) {
        return { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: TRAIN[i][1] },
          { t: 'select', a: { class: 'lf-nb-l' + i, onchange: function (e) { st.labels[i] = e.target.value; st.extra = []; changed(); } }, c: [['', 'not used'], ['spam', 'spam'], ['ham', 'real mail']].map(function (o) { return { t: 'option', a: { value: o[0] }, c: o[1] }; }) }] }; }) },
      title('Step 3. Test both on new mail'),
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        button('Test on new mail', function () { st.tested = true; st.note = ''; draw(); }, true),
        button('Give me a hint', function () {
          var g = goals();
          st.note = noteBox('Hint', !ready() ? 'Go to step 2 and label a few examples of each kind. The filter needs both, or it has nothing to compare.' : g[1].ok ? 'Your trained filter gets all eight right.' : g[1].hint); st.tested = true; draw(); }),
        button('Show a solution', function () { TRAIN.forEach(function (d, i) { st.labels[i] = d[0]; }); st.extra = []; st.tested = true; st.note = noteBox('One solution', 'label all eight examples correctly. No single word decides any more. &quot;Free&quot; still counts toward spam, but &quot;review&quot;, &quot;project&quot; and &quot;timeline&quot; count against it by more, so your colleague gets through.'); draw(); }),
        button('Start over', function () { st.labels = {}; st.extra = []; st.list = 'free, prize, click, loans'; $('.lf-nb-list').value = st.list; changed(); })] },
      { t: 'div', a: { class: 'lf-nb-note', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-nb-result', 'aria-live': 'polite' }, c: '' },
      title('Look inside: score a message and correct the filter'),
      { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: 'Type any message' }, { t: 'textarea', a: { rows: 2, oninput: function (e) { st.text = e.target.value; draw(); } }, c: st.text }] },
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [button('This is spam', teach('spam')), button('This is real mail', teach('ham'))] },
      { t: 'div', a: { class: 'lf-nb-inside' }, c: '' }
    ] });
    draw();
  });

  // ====================================================================
  // 4. Three classic learners on the same points
  // ====================================================================
  var START_PTS = [[-0.7, 0.6, 1], [-0.5, 0.8, 1], [-0.3, 0.4, 1], [-0.8, 0.2, 1], [0.6, 0.9, 1], [-0.2, 0.9, 1], [0.25, 0.45, 1],
    [0.6, -0.5, 0], [0.4, -0.2, 0], [0.8, -0.8, 0], [0.2, -0.7, 0], [0.8, 0.3, 0], [-0.1, -0.4, 0], [0.5, -0.9, 0]];
  function knn(pts, x, y) {
    var d = pts.map(function (p) { return [(p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y), p[2]]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 3);
    return d.reduce(function (a, b) { return a + b[1]; }, 0) / d.length;
  }
  function gini(ps) { if (!ps.length) return 0; var p = ps.filter(function (q) { return q[2]; }).length / ps.length; return 2 * p * (1 - p); }
  function grow(ps, depth) {
    var p1 = ps.length ? ps.filter(function (q) { return q[2]; }).length / ps.length : 0.5;
    if (depth === 0 || ps.length < 2 || p1 === 0 || p1 === 1) return { leaf: p1 };
    var best = null;
    [0, 1].forEach(function (ax) {
      ps.forEach(function (q) {
        var th = q[ax], L = ps.filter(function (r) { return r[ax] <= th; }), R = ps.filter(function (r) { return r[ax] > th; });
        if (!L.length || !R.length) return;
        var g = (L.length * gini(L) + R.length * gini(R)) / ps.length;
        // Put the split halfway to the next point, so no point sits on the boundary.
        var next = Math.min.apply(null, R.map(function (r) { return r[ax]; }));
        if (!best || g < best.g) best = { g: g, ax: ax, th: (th + next) / 2, L: L, R: R };
      });
    });
    if (!best) return { leaf: p1 };
    return { ax: best.ax, th: best.th, l: grow(best.L, depth - 1), r: grow(best.R, depth - 1) };
  }
  function treeAt(t, x, y) { while (t.leaf == null) t = (t.ax ? y : x) <= t.th ? t.l : t.r; return t.leaf; }
  function treeText(t, pad) {
    pad = pad || '';
    if (t.leaf != null) return (t.leaf >= 0.5 ? 'genuine' : 'fraud') + '\n';
    return 'is "' + (t.ax ? 'usual for customer' : 'amount') + '" ' + Math.round((t.th + 1.2) / 2.4 * 100) + ' or less?\n' +
      pad + '  yes: ' + treeText(t.l, pad + '  ') + pad + '  no: ' + treeText(t.r, pad + '  ');
  }
  // A linear classifier trained to keep a margin (hinge loss), in the spirit of a support vector machine.
  function linear(pts) {
    var w = [0, 0], b = 0, lam = 0.01;
    for (var ep = 1; ep <= 400; ep++) {
      var eta = 1 / (lam * ep * 20 + 10);
      pts.forEach(function (p) {
        var yv = p[2] ? 1 : -1, m = yv * (w[0] * p[0] + w[1] * p[1] + b);
        w[0] -= eta * (lam * w[0] - (m < 1 ? yv * p[0] : 0)); w[1] -= eta * (lam * w[1] - (m < 1 ? yv * p[1] : 0)); b += eta * (m < 1 ? yv : 0);
      });
    }
    return function (x, y) { return 1 / (1 + Math.exp(-4 * (w[0] * x + w[1] * y + b))); };
  }
  // Payments that arrived later. No method gets to learn from these.
  var LATER = [[-0.6, 0.3, 1], [-0.9, -0.1, 1], [-0.1, 0.5, 1], [0.4, 0.8, 1], [0, 0.2, 1], [-0.5, 0, 1],
    [0.5, -0.1, 0], [0.9, 0.1, 0], [0.3, -0.5, 0], [0, -0.6, 0], [0.7, -0.3, 0], [0.4, 0.05, 0]];
  // The hand-written alternative: one limit on the amount, and nothing else.
  var LIMIT = 0.15;
  onLab('classic', function (el) {
    var st = { method: 0, left: -0.2, right: -0.2, tested: false, note: '', cls: 1, pts: START_PTS.map(function (p) { return p.slice(); }), depth: 5 };
    var cv;
    var NAMES = ['Your line', 'Fixed limit', 'Nearest neighbors', 'Decision tree', 'Margin line (SVM-style)'];
    function render() {
      var f, info = '';
      if (st.method === 0) { f = function (x, y) { return y >= st.left + (st.right - st.left) * (x + 1.2) / 2.4 ? 1 : 0; }; info = 'Everything above your line is approved.'; }
      else if (st.method === 1) { f = function (x) { return x <= LIMIT ? 1 : 0; }; info = 'Block every payment over a set amount. It ignores everything else we know about the customer.'; }
      else if (st.method === 2) { f = function (x, y) { return knn(st.pts, x, y); }; info = 'A new payment takes the vote of the three past payments most like it. There is no training, only memory.'; }
      else if (st.method === 3) { var t = grow(st.pts, st.depth); f = function (x, y) { return treeAt(t, x, y); }; info = 'It works out its own yes or no questions, one measurement at a time, so its regions are boxes. You can read its reasoning below.'; el.querySelector('.lf-cl-tree').textContent = treeText(t); }
      else { f = linear(st.pts); info = 'One straight line, like yours, but placed by the method to leave as much room as it can on each side.'; }
      el.querySelector('.lf-cl-tree').hidden = st.method !== 3;
      var W = cv.width, H = cv.height, ctx = cv.getContext('2d'), img = ctx.createImageData(W, H);
      for (var py = 0; py < H; py += 4) for (var px = 0; px < W; px += 4) {
        var v = f((px / W) * 2.4 - 1.2, 1.2 - (py / H) * 2.4) >= 0.5 ? 1 : 0;
        for (var dy = 0; dy < 4; dy++) for (var dx = 0; dx < 4; dx++) { var i = ((py + dy) * W + px + dx) * 4; img.data[i] = v ? 196 : 250; img.data[i + 1] = v ? 232 : 250; img.data[i + 2] = v ? 210 : 250; img.data[i + 3] = 255; }
      }
      ctx.putImageData(img, 0, 0);
      st.pts.forEach(function (p) {
        ctx.beginPath(); ctx.arc(((p[0] + 1.2) / 2.4) * W, ((1.2 - p[1]) / 2.4) * H, 7, 0, Math.PI * 2);
        ctx.fillStyle = p[2] ? '#038E43' : '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = p[2] ? '#038E43' : '#777'; ctx.stroke();
      });
      if (st.tested) LATER.forEach(function (p) {
        ctx.beginPath(); ctx.rect(((p[0] + 1.2) / 2.4) * W - 5, ((1.2 - p[1]) / 2.4) * H - 5, 10, 10);
        ctx.fillStyle = p[2] ? '#038E43' : '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = p[2] ? '#038E43' : '#777'; ctx.stroke();
      });
      var later = LATER.filter(function (p) { return (f(p[0], p[1]) >= 0.5 ? 1 : 0) === p[2]; }).length;
      var right = st.pts.filter(function (p) { return (f(p[0], p[1]) >= 0.5 ? 1 : 0) === p[2]; }).length;
      el.querySelector('.lf-cl-info').innerHTML = '<p><strong>' + NAMES[st.method] + ':</strong> ' + info + '</p><p>Past payments right: <strong>' + right + ' of ' + st.pts.length + '</strong><br>New payments right: <strong>' + (st.tested ? later + ' of ' + LATER.length : 'not tested yet') + '</strong>';
      st.goals = [
        { ok: right >= st.pts.length - 1, hint: 'Start with the past payments. The line has to slope, because a large payment needs to look more usual than a small one before you approve it. Raise the right end.' },
        { ok: later >= LATER.length - 1, hint: 'The past payments are nearly all right, but some new ones fall on the wrong side. Move the line toward the middle of the gap, so it does not run close to either group.' }];
      el.querySelector('.lf-cl-note').innerHTML = st.note;
    }
    function pick(i) { el.querySelectorAll('.lf-cl-methods button')[i].click(); }
    function slide(label, key) {
      return { t: 'label', a: { class: 'lf-field' }, c: [{ t: 'span', c: label },
        { t: 'input', a: { type: 'range', class: 'lf-cl-' + key, min: -1.2, max: 1.2, step: 0.05, value: st[key], oninput: function (e) { st[key] = +e.target.value; st.note = ''; st.tested = false; if (st.method !== 0) pick(0); else render(); } } }] };
    }
    function put(a, b) { st.left = a; st.right = b; el.querySelector('.lf-cl-left').value = a; el.querySelector('.lf-cl-right').value = b; }
    bw.mount(el, { t: 'div', a: { class: 'lf-panel lf-classic lf-build' }, c: [
      title('Step 1. Draw your line'),
      { t: 'div', a: { class: 'lf-two' }, c: [slide('Height of the line for small amounts', 'left'), slide('Height of the line for large amounts', 'right')] },
      title('Step 2. Test it, then compare the other methods'),
      { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
        button('Test on new payments', function () { st.tested = true; st.note = ''; render(); }, true),
        button('Give me a hint', function () { pick(0); st.tested = true; render(); st.note = noteBox('Hint', firstHint(st.goals)); render(); }),
        button('Show a solution', function () { put(-0.65, 0.8); st.pts = START_PTS.map(function (p) { return p.slice(); }); pick(0); st.tested = true; st.note = noteBox('One solution', 'a line that rises from left to right, through the middle of the gap. The larger the payment, the more usual it has to look before it is approved. Pick Margin line below to see a method find nearly the same line by itself.'); render(); }),
        button('Start over', function () { put(-0.2, -0.2); st.pts = START_PTS.map(function (p) { return p.slice(); }); pick(0); st.tested = false; st.note = ''; render(); })] },
      { t: 'div', a: { class: 'lf-cl-note', 'aria-live': 'polite' }, c: '' },
      { t: 'div', a: { class: 'lf-row lf-cl-methods' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Method' },
        LF.chips(NAMES, function (it, i) { st.method = i; st.note = ''; render(); }, { active: 0, toggle: true })] },
      { t: 'div', a: { class: 'lf-nn-grid' }, c: [
        { t: 'canvas', a: { width: 300, height: 300, class: 'lf-nn-cv lf-cl-cv', 'aria-label': 'Past card payments by amount, left to right, and how usual they are for the customer, bottom to top. The region each method would approve is shaded green.' } },
        { t: 'div', c: [{ t: 'div', a: { class: 'lf-cl-info', 'aria-live': 'polite' }, c: '' }, { t: 'pre', a: { class: 'lf-cl-tree', hidden: 'hidden' }, c: '' }] }
      ] },
      { t: 'p', a: { class: 'lf-note' }, c: 'Left to right: small to large amount. Bottom to top: unusual to usual for this customer. Green was genuine and white was fraud. Circles are past payments and squares are new ones. The method approves anything in the green area.' },
      title('Step 3. Add an odd payment'),
      { t: 'div', a: { class: 'lf-row' }, c: [
        button('Add one odd payment', function () { if (!st.pts.some(function (p) { return p[3]; })) st.pts.push([0.3, -0.45, 1, 1]); render(); }, true),
        button('Remove added payments', function () { st.pts = START_PTS.map(function (p) { return p.slice(); }); render(); })] },
      { t: 'div', a: { class: 'lf-row' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: 'Or click the chart to add' },
        LF.chips(['A genuine payment', 'A fraud'], function (it, i) { st.cls = i === 0 ? 1 : 0; }, { active: 0, toggle: true })] }
    ] });
    cv = el.querySelector('canvas');
    cv.addEventListener('click', function (e) {
      var r = cv.getBoundingClientRect();
      st.pts.push([((e.clientX - r.left) / r.width) * 2.4 - 1.2, 1.2 - ((e.clientY - r.top) / r.height) * 2.4, st.cls]); render();
    });
    render();
  });
})();
