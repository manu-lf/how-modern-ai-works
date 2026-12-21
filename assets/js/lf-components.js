// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lf-components.js
 * Reusable bitwrench components for the "How Modern AI Works" series.
 *
 * Every component is a function that returns a TACO ({t, a, c, o}).
 * Interactive components expose a small public API on the element
 * (el.bw.<handle>) through o.handle and o.slots, so a lab updates the
 * part that changed instead of rebuilding the whole widget.
 *
 * The same file runs in two places:
 *   - Node (tools/build.mjs): term() and aside() are rendered to static
 *     HTML with bw.html() so tooltips and sidebars are in the page source.
 *   - Browser (labs): everything, mounted with bw.mount().
 *
 * Usage in the browser:  var LF = LFComponents(bw);
 * Usage in Node:         const LF = require('./lf-components.js')(bw);
 */
(function (root) {
  'use strict';

  function factory(bw) {
    var uid = 0;
    function nextId(prefix) { uid += 1; return prefix + '-' + uid; }

    // ------------------------------------------------------------ text helpers
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

    // Highlight one line of JSON. Returns trusted HTML (input is escaped).
    function highlightJson(code) {
      var re = /("(?:[^"\\]|\\.)*")(\s*:)?|(-?\b\d+(?:\.\d+)?\b)|\b(true|false|null)\b/g;
      var out = '', last = 0, m;
      while ((m = re.exec(code))) {
        out += esc(code.slice(last, m.index));
        if (m[1]) out += m[2] ? '<span class="j-key">' + esc(m[1]) + '</span>' + m[2] : '<span class="j-str">' + esc(m[1]) + '</span>';
        else if (m[3]) out += '<span class="j-num">' + m[3] + '</span>';
        else out += '<span class="j-lit">' + m[4] + '</span>';
        last = re.lastIndex;
      }
      return out + esc(code.slice(last));
    }
    function highlightHttpLine(line, i) {
      if (i === 0) { var v = line.match(/^(\w+)(.*)$/); return v ? '<span class="h-verb">' + esc(v[1]) + '</span>' + esc(v[2]) : esc(line); }
      var h = line.match(/^([\w-]+):(.*)$/);
      return h ? '<span class="h-head">' + esc(h[1]) + '</span>:' + esc(h[2]) : esc(line);
    }
    function linesHtml(text, lang, marks) {
      return String(text).split('\n').map(function (line, i) {
        var hit = (marks || []).some(function (mk) { return line.indexOf(mk) !== -1; });
        var html = lang === 'json' ? highlightJson(line) : lang === 'http' ? highlightHttpLine(line, i) : esc(line);
        return '<span class="lf-line' + (hit ? ' lf-hl' : '') + '">' + (html || ' ') + '</span>';
      }).join('\n');
    }

    // ------------------------------------------------------------ term (hover definition)
    // <span class="lf-term">word<span role="tooltip">definition</span></span>
    // Works on hover and on keyboard focus. No JavaScript needed.
    function term(word, definition) {
      var id = nextId('lf-tip');
      return {
        t: 'span', a: { class: 'lf-term', tabindex: 0, 'aria-describedby': id },
        c: [word, { t: 'span', a: { class: 'lf-tip', role: 'tooltip', id: id }, c: definition }]
      };
    }

    // ------------------------------------------------------------ aside (opt-in sidebar)
    // A closed <details> so readers choose to open it. contentHtml is trusted (from our own markdown).
    function aside(title, contentHtml, opts) {
      opts = opts || {};
      return {
        t: 'details', a: { class: 'lf-aside' + (opts.kind ? ' lf-aside-' + opts.kind : '') },
        c: [
          { t: 'summary', c: [{ t: 'span', a: { class: 'lf-aside-kicker' }, c: opts.kicker || 'Aside' }, ' ', title] },
          { t: 'div', a: { class: 'lf-aside-body' }, c: bw.raw(contentHtml) }
        ]
      };
    }

    // ------------------------------------------------------------ panel
    function panel(title, children, cls) {
      return { t: 'div', a: { class: 'lf-panel' + (cls ? ' ' + cls : '') }, c: [title ? { t: 'div', a: { class: 'lf-panel-title' }, c: title } : null].concat(children) };
    }

    // ------------------------------------------------------------ chips
    function chips(items, onPick, opts) {
      opts = opts || {};
      return {
        t: 'div', a: { class: 'lf-chips' },
        c: items.map(function (it, i) {
          var label = typeof it === 'string' ? it : it.label;
          return { t: 'button', a: { type: 'button', class: 'lf-chip' + (opts.active === i ? ' is-on' : ''),
            onclick: function (e) {
              if (opts.toggle) {
                var sibs = e.currentTarget.parentNode.querySelectorAll('.lf-chip');
                for (var k = 0; k < sibs.length; k++) sibs[k].classList.remove('is-on');
                e.currentTarget.classList.add('is-on');
              }
              onPick(it, i);
            } }, c: label };
        })
      };
    }

    // ------------------------------------------------------------ codeBlock
    // el.bw.setCode(text), el.bw.mark([substrings])
    function codeBlock(text, opts) {
      opts = opts || {};
      var lang = opts.lang || 'text';
      return {
        t: 'pre', a: { class: 'lf-code', 'data-lang': lang },
        c: { t: 'code', c: bw.raw(linesHtml(text, lang, opts.marks)) },
        o: {
          type: 'lf-code',
          state: { text: text, marks: opts.marks || [] },
          handle: {
            setCode: function (el, t, marks) {
              el._bw_state.text = t;
              if (marks) el._bw_state.marks = marks;
              el.querySelector('code').innerHTML = linesHtml(t, lang, el._bw_state.marks);
            },
            mark: function (el, marks) {
              el._bw_state.marks = marks || [];
              el.querySelector('code').innerHTML = linesHtml(el._bw_state.text, lang, el._bw_state.marks);
            }
          }
        }
      };
    }

    // ------------------------------------------------------------ chatLog
    // el.bw.add({who, label, text}), el.bw.clear()
    function bubble(m) {
      return { t: 'div', a: { class: 'lf-bubble lf-' + m.who }, c: [
        { t: 'span', a: { class: 'lf-who' }, c: m.label || (m.who === 'you' ? 'You' : 'Assistant') },
        { t: 'div', c: m.text }
      ] };
    }
    function chatLog(messages, opts) {
      opts = opts || {};
      return {
        t: 'div', a: { class: 'lf-chat-log' + (opts.short ? ' lf-chat-short' : ''), 'aria-live': 'polite' },
        c: (messages || []).map(bubble),
        o: {
          type: 'lf-chat',
          handle: {
            add: function (el, m) { bw.append(el, bubble(m)); el.scrollTop = el.scrollHeight; },
            clear: function (el) { bw.mount(el, []); }
          }
        }
      };
    }

    // ------------------------------------------------------------ barChart
    // items: [{label, value(0..1), text}] ; el.bw.update(items), el.bw.pick(label)
    function barRows(items) {
      var max = items.reduce(function (m, it) { return Math.max(m, it.value); }, 0) || 1;
      return items.map(function (it) {
        return { t: 'div', a: { class: 'lf-bar-row' + (it.cls ? ' ' + it.cls : ''), 'data-label': it.label }, c: [
          { t: 'code', a: { class: 'lf-bar-label' }, c: it.label },
          { t: 'div', a: { class: 'lf-bar-track' }, c: { t: 'div', a: { class: 'lf-bar-fill', style: 'width:' + Math.max(2, it.value / max * 100) + '%' } } },
          { t: 'span', a: { class: 'lf-bar-val' }, c: it.text }
        ] };
      });
    }
    function barChart(items) {
      return {
        t: 'div', a: { class: 'lf-bars' }, c: barRows(items || []),
        o: {
          type: 'lf-bars',
          handle: {
            update: function (el, list) { bw.mount(el, barRows(list)); },
            pick: function (el, label) {
              var rows = el.querySelectorAll('.lf-bar-row');
              for (var i = 0; i < rows.length; i++) rows[i].classList.toggle('is-picked', rows[i].getAttribute('data-label') === label);
            }
          }
        }
      };
    }

    // ------------------------------------------------------------ tokenMeter
    // segments: [{label, value, cls}] ; el.bw.update(segments, note)
    function meterSegs(segs) {
      var total = segs.reduce(function (s, x) { return s + x.value; }, 0) || 1;
      return segs.map(function (s) {
        var share = s.value / total;
        return { t: 'div', a: { class: 'lf-meter-seg ' + (s.cls || ''), style: 'width:' + (share * 100) + '%', title: s.label }, c: share >= 0.08 ? s.label : '' };
      });
    }
    function tokenMeter(segments, note) {
      return {
        t: 'div', a: { class: 'lf-meter-wrap' }, c: [
          { t: 'div', a: { class: 'lf-meter' }, c: meterSegs(segments) },
          { t: 'p', a: { class: 'lf-muted lf-meter-note' }, c: note || '' }
        ],
        o: {
          type: 'lf-meter',
          slots: { note: '.lf-meter-note' },
          handle: {
            update: function (el, segs, n) {
              bw.mount(el.querySelector('.lf-meter'), meterSegs(segs));
              if (n !== undefined) el.bw.setNote(n);
            }
          }
        }
      };
    }

    // ------------------------------------------------------------ stepper
    // A walkthrough with numbered steps, Back/Next, and a body you render.
    // opts.steps: [{title, ...}], opts.renderBody(step, index) -> TACO, opts.onStep(step, index, el)
    // el.bw.go(i), el.bw.next(), el.bw.prev(). Publishes 'lf:step' with {id, index}.
    function stepper(opts) {
      var steps = opts.steps;
      return {
        t: 'div', a: { class: 'lf-stepper' },
        o: {
          type: 'lf-stepper',
          state: { i: 0 },
          render: function (el, st) {
            var s = steps[st.i];
            bw.mount(el, { t: 'div', c: [
              opts.header ? opts.header() : null,
              { t: 'ol', a: { class: 'lf-steps' }, c: steps.map(function (w, i) {
                return { t: 'li', a: { class: i === st.i ? 'is-current' : (i < st.i ? 'is-done' : '') },
                  c: { t: 'button', a: { type: 'button', onclick: function () { el.bw.go(i); } }, c: (i + 1) + '. ' + w.title } };
              }) },
              { t: 'div', a: { class: 'lf-step-body' }, c: [
                { t: 'h3', c: 'Step ' + (st.i + 1) + ' of ' + steps.length + ': ' + s.title },
                opts.renderBody(s, st.i)
              ] },
              { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
                { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', disabled: st.i === 0, onclick: function () { el.bw.prev(); } }, c: 'Back' },
                { t: 'button', a: { class: 'lf-btn', type: 'button', disabled: st.i === steps.length - 1, onclick: function () { el.bw.next(); } }, c: 'Next' },
                { t: 'button', a: { class: 'lf-btn lf-btn-light', type: 'button', onclick: function () { el.bw.go(0); } }, c: 'Start over' }
              ] }
            ] });
            if (opts.onStep) opts.onStep(s, st.i, el);
          },
          handle: {
            go: function (el, i) {
              var st = el._bw_state;
              st.i = Math.max(0, Math.min(steps.length - 1, i));
              bw.refresh(el);
              bw.pub('lf:step', { id: opts.id, index: st.i });
            },
            next: function (el) { el.bw.go(el._bw_state.i + 1); },
            prev: function (el) { el.bw.go(el._bw_state.i - 1); }
          }
        }
      };
    }


    // ------------------------------------------------------------ legend
    // items: [{label, color}]
    function legend(items) {
      return { t: 'div', a: { class: 'lf-legend' }, c: items.map(function (it) {
        return { t: 'span', c: [{ t: 'i', a: { style: 'background:' + it.color } }, it.label] };
      }) };
    }

    // ------------------------------------------------------------ checkList
    // A list of checks that pass, fail or are not run yet.
    // items: [{label, ok (true|false|null), detail}] ; el.bw.update(items)
    function checkRows(items) {
      return items.map(function (it) {
        return { t: 'li', a: { class: it.ok === true ? 'is-pass' : it.ok === false ? 'is-fail' : '' },
          c: [it.label, it.detail ? { t: 'small', c: it.detail } : null] };
      });
    }
    function checkList(items) {
      return {
        t: 'ul', a: { class: 'lf-checks' }, c: checkRows(items || []),
        o: { type: 'lf-checks', handle: { update: function (el, list) { bw.mount(el, checkRows(list)); } } }
      };
    }

    // ------------------------------------------------------------ rangeField
    // A labelled slider whose current value shows next to the label.
    // opts: {min, max, step, value, format(v)} ; onInput(value)
    function rangeField(label, opts, onInput) {
      var fmt = opts.format || String;
      return {
        t: 'label', a: { class: 'lf-range' }, c: [
          { t: 'span', c: [label, ': ', { t: 'strong', a: { class: 'lf-range-val' }, c: fmt(opts.value) }] },
          { t: 'input', a: { type: 'range', min: opts.min, max: opts.max, step: opts.step || 1, value: opts.value, 'aria-label': label,
            oninput: function (e) {
              var v = parseFloat(e.target.value);
              e.target.parentNode.querySelector('.lf-range-val').textContent = fmt(v);
              onInput(v);
            } } }
        ]
      };
    }

    // ------------------------------------------------------------ timeline (message lanes)
    // A sequence of messages between lanes, like a sequence diagram that reads on a phone.
    // lanes: ['User', 'Host', 'Model'] ; items: [{from, to, label, body, lang, note, cls}]
    // el.bw.add(item), el.bw.set(items), el.bw.clear(), el.bw.open(index)
    function tlRow(lanes, it, idx) {
      var a = lanes.indexOf(it.from), b = lanes.indexOf(it.to);
      if (a < 0) a = 0;
      if (b < 0) b = a;
      var lo = Math.min(a, b), hi = Math.max(a, b);
      var dir = a === b ? 'is-self' : (b > a ? 'is-right' : 'is-left');
      return { t: 'li', a: { class: 'lf-tl-row' + (it.cls ? ' ' + it.cls : ''), 'data-i': idx }, c: [
        { t: 'div', a: { class: 'lf-tl-track', style: '--lanes:' + lanes.length }, c: [
          { t: 'div', a: { class: 'lf-tl-arrow ' + dir, style: 'grid-column:' + (lo + 1) + ' / ' + (hi + 2) + ';--span:' + (hi - lo + 1) }, c: { t: 'span', c: it.label } }
        ] },
        it.body ? { t: 'details', a: { class: 'lf-tl-body', open: !!it.open }, c: [
          { t: 'summary', c: it.note || 'Show the message' },
          codeBlock(it.body, { lang: it.lang || 'json' })
        ] } : (it.note ? { t: 'p', a: { class: 'lf-tl-note' }, c: it.note } : null)
      ] };
    }
    function timeline(lanes, items) {
      return {
        t: 'div', a: { class: 'lf-tl' }, c: [
          { t: 'div', a: { class: 'lf-tl-lanes', style: '--lanes:' + lanes.length }, c: lanes.map(function (l) { return { t: 'span', c: l }; }) },
          { t: 'ol', a: { class: 'lf-tl-list', 'aria-live': 'polite' }, c: (items || []).map(function (it, i) { return tlRow(lanes, it, i); }) }
        ],
        o: {
          type: 'lf-timeline',
          state: { n: (items || []).length },
          handle: {
            add: function (el, it) {
              var list = el.querySelector('.lf-tl-list');
              bw.append(list, tlRow(lanes, it, el._bw_state.n++));
              var last = list.lastElementChild;
              if (last && last.scrollIntoView && el.getAttribute('data-follow') === '1') last.scrollIntoView({ block: 'nearest' });
            },
            set: function (el, list) { el._bw_state.n = list.length; bw.mount(el.querySelector('.lf-tl-list'), list.map(function (it, i) { return tlRow(lanes, it, i); })); },
            clear: function (el) { el._bw_state.n = 0; bw.mount(el.querySelector('.lf-tl-list'), []); },
            open: function (el, i) { var d = el.querySelectorAll('.lf-tl-body')[i]; if (d) d.open = true; }
          }
        }
      };
    }

    // ------------------------------------------------------------ table
    // cols: ['Name', 'Value'] ; rows: [[cell, cell], ...] or [{cells:[...], cls}] ; el.bw.update(rows)
    function tableRows(rows) {
      return rows.map(function (r) {
        var cells = Array.isArray(r) ? r : r.cells;
        return { t: 'tr', a: { class: Array.isArray(r) ? '' : (r.cls || '') }, c: cells.map(function (c) { return { t: 'td', c: c }; }) };
      });
    }
    function table(cols, rows, cls) {
      return {
        t: 'div', a: { class: 'lf-tbl-wrap' }, c: { t: 'table', a: { class: 'lf-tbl' + (cls ? ' ' + cls : '') }, c: [
          { t: 'thead', c: { t: 'tr', c: cols.map(function (c) { return { t: 'th', c: c }; }) } },
          { t: 'tbody', c: tableRows(rows || []) }
        ] },
        o: { type: 'lf-table', handle: { update: function (el, list) { bw.mount(el.querySelector('tbody'), tableRows(list)); } } }
      };
    }

    // ------------------------------------------------------------ badge
    // kind: 'ok' | 'bad' | 'warn' | 'info' | ''
    function badge(text, kind) { return { t: 'span', a: { class: 'lf-badge' + (kind ? ' is-' + kind : '') }, c: text }; }

    // ------------------------------------------------------------ stats
    // items: [{value, label}] ; el.bw.update(items)
    function statRows(items) { return items.map(function (it) { return { t: 'div', a: { class: 'lf-stat' + (it.cls ? ' ' + it.cls : '') }, c: [{ t: 'b', c: String(it.value) }, { t: 'span', c: it.label }] }; }); }
    function stats(items) {
      return { t: 'div', a: { class: 'lf-stats' }, c: statRows(items || []),
        o: { type: 'lf-stats', handle: { update: function (el, list) { bw.mount(el, statRows(list)); } } } };
    }

    // ------------------------------------------------------------ toggle
    function toggle(label, checked, onChange) {
      return { t: 'label', a: { class: 'lf-toggle' }, c: [
        { t: 'input', a: { type: 'checkbox', checked: !!checked, onchange: function (e) { onChange(e.target.checked); } } },
        { t: 'span', c: label }
      ] };
    }

    // ------------------------------------------------------------ select
    function select(label, options, value, onChange) {
      return { t: 'label', a: { class: 'lf-select' }, c: [
        { t: 'span', c: label },
        { t: 'select', a: { onchange: function (e) { onChange(e.target.value); } }, c: options.map(function (o) {
          var v = typeof o === 'string' ? o : o.value, l = typeof o === 'string' ? o : o.label;
          return { t: 'option', a: { value: v, selected: v === value }, c: l };
        }) }
      ] };
    }

    // ------------------------------------------------------------ exercises
    // The pieces every lab exercise shares: a small heading, buttons, a list of goals
    // that were met or not, and a hint or solution note.
    // A goal is { ok, name, got, hint }. "got" says what happened, "hint" says what to try.
    function title(t) { return { t: 'div', a: { class: 'lf-panel-title' }, c: t }; }
    function button(label, onClick, main) { return { t: 'button', a: { class: 'lf-btn' + (main ? '' : ' lf-btn-light'), type: 'button', onclick: onClick }, c: label }; }
    function goalList(goals, done) {
      var n = goals.filter(function (g) { return g.ok; }).length, all = n === goals.length;
      return '<p><strong>' + (all ? (n === 1 ? 'Goal met.' : n === 2 ? 'Both goals met.' : 'All ' + n + ' goals met.') : n + ' of ' + goals.length + (goals.length === 1 ? ' goal met.' : ' goals met.')) + '</strong>' + (all && done ? ' ' + done : '') + '</p><ul class="lf-checks">' +
        goals.map(function (g) { return '<li class="' + (g.ok ? 'is-pass' : 'is-fail') + '"><strong>' + (g.ok ? 'Met' : 'Not met') + ': ' + g.name + '</strong><small>' + g.got + '</small></li>'; }).join('') + '</ul>';
    }
    function firstHint(goals) { var f = goals.filter(function (g) { return !g.ok; })[0]; return f ? f.hint : 'Nothing to fix. All the goals are met.'; }
    function noteBox(kind, t) { return t ? '<p class="lf-note"><strong>' + kind + ':</strong> ' + t + '</p>' : ''; }

    // ------------------------------------------------------------ pick, tick
    // One choice from a few, and one on or off choice, each with a label.
    // pick options: [[label, value], ...]
    function pick(label, options, value, onPick) {
      return { t: 'div', a: { class: 'lf-row lf-pick' }, c: [{ t: 'span', a: { class: 'lf-label' }, c: label },
        chips(options.map(function (o) { return o[0]; }), function (_, i) { onPick(options[i][1]); },
          { active: options.map(function (o) { return o[1]; }).indexOf(value), toggle: true })] };
    }
    function tick(label, about, checked, onChange) {
      return { t: 'label', a: { class: 'lf-check-opt' }, c: [
        { t: 'input', a: { type: 'checkbox', checked: !!checked, onchange: function (e) { onChange(e.target.checked); } } },
        { t: 'span', c: [{ t: 'strong', c: label }, about ? ' - ' + about : ''] }] };
    }

    // ------------------------------------------------------------ exercise
    // The frame most lab experiments share: set something up, test it against goals,
    // then a hint or a worked solution. o:
    //   step1, step2, test   titles of the two steps, and the test button's label
    //   start()              a fresh state object
    //   setup(st, set)       the controls. set({key: value}) records a change;
    //                        set({key: value}, true) also redraws the controls
    //   live(st)             optional, shown under the controls and always up to date
    //   run(st)              optional, called when the reader presses the test button
    //   goals(st), done      see goalList
    //   result(st)           optional, shown under the goals
    //   solve(st), solution  puts a worked answer in st, and the sentence that explains it
    //   steps                true when each press adds to the last one, so a change does not
    //                        clear the result and a hint does not press the button
    function exercise(host, o) {
      var st = o.start(), tested = false, note = '';
      var $ = function (q) { return host.querySelector(q); };
      function set(patch, redraw) {
        for (var k in patch) st[k] = patch[k];
        if (!o.steps) tested = false;
        note = '';
        if (redraw) controls();
        show();
      }
      function controls() { bw.mount($('.lf-ex-setup'), o.setup(st, set)); }
      function show() {
        if (o.live) bw.mount($('.lf-ex-live'), o.live(st));
        $('.lf-ex-note').innerHTML = note;
        $('.lf-ex-goals').innerHTML = tested ? goalList(o.goals(st), o.done) : '<p>Not tested yet. Press ' + o.test + '.</p>';
        bw.mount($('.lf-ex-result'), tested && o.result ? o.result(st) : []);
      }
      function test() { if (o.run) o.run(st); tested = true; note = ''; if (o.steps) controls(); show(); }
      bw.mount(host, { t: 'div', a: { class: 'lf-panel lf-build' }, c: [
        title('Step 1. ' + o.step1),
        { t: 'div', a: { class: 'lf-ex-setup' }, c: '' },
        { t: 'div', a: { class: 'lf-ex-live' }, c: '' },
        title('Step 2. ' + o.step2),
        { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
          button(o.test, test, true),
          button('Give me a hint', function () { if (!tested && o.run && !o.steps) o.run(st); tested = true; note = noteBox('Hint', firstHint(o.goals(st))); show(); }),
          button('Show a solution', function () { o.solve(st); if (o.run && !o.steps) o.run(st); tested = true; note = noteBox('One solution', o.solution); controls(); show(); }),
          button('Start over', function () { st = o.start(); tested = false; note = ''; controls(); show(); })] },
        { t: 'div', a: { class: 'lf-ex-note', 'aria-live': 'polite' }, c: '' },
        { t: 'div', a: { class: 'lf-ex-goals', 'aria-live': 'polite' }, c: '' },
        { t: 'div', a: { class: 'lf-ex-result' }, c: '' }
      ] });
      controls(); show();
    }

    // Find the component element of a given o.type inside a host.
    function find(host, type) { return host.querySelector('.bw_is_component_' + type); }
    function findAll(host, type) { return Array.prototype.slice.call(host.querySelectorAll('.bw_is_component_' + type)); }

    return {
      esc: esc, highlightJson: highlightJson, linesHtml: linesHtml,
      term: term, aside: aside, panel: panel, chips: chips, codeBlock: codeBlock,
      chatLog: chatLog, barChart: barChart, tokenMeter: tokenMeter, stepper: stepper,
      legend: legend, checkList: checkList, rangeField: rangeField, find: find, findAll: findAll,
      timeline: timeline, table: table, badge: badge, stats: stats, toggle: toggle, select: select,
      title: title, button: button, goalList: goalList, firstHint: firstHint, noteBox: noteBox,
      pick: pick, tick: tick, exercise: exercise
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = factory;
  else root.LFComponents = factory;
})(typeof window !== 'undefined' ? window : this);
