// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
/*
 * lab.js
 *   #lab-match        match five projects to the simplest approach that works
 *   #lab-tree         find an approach for a project of your own
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);

  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }

  // Articles by slug. Numbers and titles come from the series order (assets/js/lf-series-data.js).
  var SERIES = window.LF_SERIES || [];
  function art(slug) { for (var i = 0; i < SERIES.length; i++) if (SERIES[i].slug === slug) return SERIES[i]; return { slug: slug, n: '', title: slug }; }

  // Nodes: questions have options pointing to other node ids. Results have a recommendation.
  var TREE = {
    start: { q: 'What should the AI do?', opts: [
      ['Answer questions or write text', 'text'], ['Take actions in other systems', 'act'], ['Work inside Slack, Teams, a website or the phone', 'bot'],
      ['Help my team write or test code', 'code'], ['Hand work to another team\'s or company\'s agent', 'r_a2a']] },
    text: { q: 'Does it need your company\'s own information?', opts: [['Yes', 'docs'], ['No, general knowledge is fine', 'media']] },
    docs: { q: 'How much, and how often does it change?', opts: [['One or a few documents per task', 'r_paste'], ['Many documents, updated often', 'r_rag']] },
    media: { q: 'Are the inputs images, scans, PDFs or audio?', opts: [['Yes', 'r_mm'], ['No, just text', 'r_chat']] },
    act: { q: 'Are the steps known in advance?', opts: [['Yes, it is a process we could draw', 'volume'], ['Mostly, with messy exceptions', 'r_hybrid'], ['No, it varies a lot', 'undo']] },
    volume: { q: 'Is it high volume, regulated or audited?', opts: [['Yes', 'r_workflow'], ['No, it is a small helper', 'many']] },
    many: { q: 'How many systems does it need to reach?', opts: [['One or two', 'r_tools'], ['Many, across apps and teams', 'r_mcp']] },
    undo: { q: 'If it takes a wrong action, can that be undone easily?', opts: [['Yes', 'r_agent'], ['No: money, deletions, messages to customers', 'r_hybrid']] },
    bot: { q: 'Will people see different data depending on who they are?', opts: [['Yes', 'r_bot_id'], ['No, everyone sees the same public answers', 'r_bot']] },
    code: { q: 'Writing code or checking it?', opts: [['Writing and changing code', 'r_coding'], ['Generating tests or reviewing', 'r_qa']] },

    r_chat: { r: 'Chat with good context and structured output', why: 'A clear system prompt, the right examples and a schema for the answer solve more than people expect.', start: 'Write the prompt, collect 20 real examples, and check the output shape with a schema.', watch: 'Confident wrong answers. Ask for sources or assumptions.', arts: ['backstory', 'conversations-and-context', 'did-it-do-what-i-asked'] },
    r_paste: { r: 'Paste the documents into context', why: 'If the material fits in the window, retrieval adds complexity you do not need.', start: 'Put the documents in the prompt with clear delimiters. Use prompt caching if they repeat.', watch: 'Token cost as documents grow, and instructions hidden in pasted text.', arts: ['conversations-and-context', 'did-it-do-what-i-asked', 'security-permissions-policy'] },
    r_rag: { r: 'Retrieval-augmented generation (RAG)', why: 'Search finds the right passages per question, and answers can cite them.', start: 'Hybrid search over chunked documents, with access filters applied before search.', watch: 'Stale documents, retrieval misses and leaks across permissions.', arts: ['rag', 'did-it-do-what-i-asked', 'security-permissions-policy', 'governance-observability'] },
    r_mm: { r: 'Multimodal extraction', why: 'Current models read images, scans and audio directly, without a separate OCR pipeline.', start: 'Extract into a JSON schema and validate the fields with code.', watch: 'Image token costs, and fields the model guessed. Check totals and dates.', arts: ['multimodal', 'conversations-and-context', 'deterministic-workflows'] },
    r_tools: { r: 'Tool calling with a policy check', why: 'The model asks for a function, and your code decides whether to run it.', start: 'Two or three narrow tools with strict schemas. Read-only first.', watch: 'Excessive agency. Approval for anything that changes money or data.', arts: ['tool-calling', 'security-permissions-policy', 'governance-observability'] },
    r_mcp: { r: 'MCP servers behind a host', why: 'One standard connector per system, reusable across AI applications.', start: 'Use reviewed MCP servers, scoped to the data the task needs.', watch: 'Tool poisoning, over-broad servers and context taken by tool lists.', arts: ['mcp', 'tool-calling', 'skills-and-plugins', 'security-permissions-policy'] },
    r_workflow: { r: 'A deterministic workflow with model steps', why: 'A fixed path is auditable, predictable in cost and easy to test.', start: 'Draw the process. Make each model step return a schema with a confidence score. Add a human review node.', watch: 'Thresholds nobody revisits, and confident wrong branches.', arts: ['deterministic-workflows', 'multimodal', 'model-upgrades-ai-devops', 'governance-observability'] },
    r_hybrid: { r: 'A workflow with one agentic step and human approval', why: 'Keep the reliable path for normal cases and let an agent handle the messy ones, with a person on anything irreversible.', start: 'Route low-confidence cases to an agent with read-only tools and a step limit. Writes go through approval.', watch: 'Cost per messy case, and approval fatigue.', arts: ['deterministic-workflows', 'agentic-workflows', 'security-permissions-policy'] },
    r_agent: { r: 'An agent with guardrails', why: 'When the steps vary and mistakes are cheap to undo, an agent handles what nobody planned for.', start: 'A small tool set, a step limit and a budget. Measure success over many runs.', watch: 'Loops, runaway cost and injected instructions in tool results.', arts: ['agentic-workflows', 'tool-calling', 'security-permissions-policy', 'did-it-do-what-i-asked'] },
    r_bot_id: { r: 'A bot that acts as the asking user', why: 'Same loop, but every search and tool call uses that person\'s permissions.', start: 'Map the platform user ID to your identity system before any retrieval.', watch: 'Shared service accounts, and private answers posted in shared channels.', arts: ['bots', 'rag', 'security-permissions-policy'] },
    r_bot: { r: 'A bot with public knowledge', why: 'With no per-user data, the main work is the conversation and handoff.', start: 'RAG over public content, thread-based sessions, and a clear handoff to a person.', watch: 'Injection from anyone who can post, and bots that talk too much.', arts: ['bots', 'rag', 'conversations-and-context'] },
    r_coding: { r: 'A coding agent with a permission policy', why: 'The agent reads, edits and runs tests in a loop. Safety comes from what it is allowed to run.', start: 'Write the project instructions file and an allow, ask and deny policy before the first session.', watch: 'Secrets in context, commands from injected text, and trusting the summary over the test output.', arts: ['agentic-coding-tools', 'security-permissions-policy', 'skills-and-plugins'] },
    r_qa: { r: 'AI-generated tests, measured by mutation testing', why: 'Generating tests is fast. Mutation testing shows whether they catch anything.', start: 'Generate tests from requirements, then run a mutation tool and fix the survivors.', watch: 'Tautological tests and tests that lock in current bugs.', arts: ['ai-in-qa-and-testing', 'did-it-do-what-i-asked', 'agentic-coding-tools'] },
    r_a2a: { r: 'Agent-to-agent delegation (A2A)', why: 'For tasks that take back-and-forth and time, owned by another team\'s agent.', start: 'Check the agent card, authenticate, and send only the data the task needs.', watch: 'Impersonation, over-delegation and loops between agents.', arts: ['a2a', 'security-permissions-policy', 'governance-observability'] }
  };

  onLab('tree', function (host) {
    var path = ['start'];
    function link(slug) { var a = art(slug); return { t: 'a', a: { href: '../' + a.slug + '/index.html' }, c: a.n + '. ' + a.title }; }
    function draw() {
      var id = path[path.length - 1], node = TREE[id];
      var crumbs = path.slice(0, -1).map(function (p, i) {
        var chosen = TREE[p].opts.filter(function (o) { return o[1] === path[i + 1]; })[0];
        return TREE[p].q + ' ' + (chosen ? chosen[0] : '');
      });
      var body;
      if (node.q) {
        body = [{ t: 'p', a: { class: 'lf-tree-q' }, c: node.q },
          { t: 'div', a: { class: 'lf-tree-opts' }, c: node.opts.map(function (o) {
            return { t: 'button', a: { type: 'button', class: 'lf-btn lf-btn-light lf-tree-opt', onclick: function () { path.push(o[1]); draw(); } }, c: o[0] };
          }) }];
      } else {
        body = [{ t: 'div', a: { class: 'lf-result lf-tree-result' }, c: [
          { t: 'h4', c: node.r },
          { t: 'p', c: node.why },
          { t: 'p', c: [{ t: 'strong', c: 'Start with: ' }, node.start] },
          { t: 'p', c: [{ t: 'strong', c: 'Watch for: ' }, node.watch] },
          { t: 'p', c: [{ t: 'strong', c: 'Read: ' }].concat(node.arts.reduce(function (acc, n, i) { if (i) acc.push(', '); acc.push(link(n)); return acc; }, [])) }
        ] },
        { t: 'p', a: { class: 'lf-note' }, c: ['Whatever you build: an eval set (', link('did-it-do-what-i-asked'), '), policy enforced in code (', link('security-permissions-policy'), '), pinned versions with a release gate (', link('model-upgrades-ai-devops'), ') and traces (', link('governance-observability'), ').'] }];
      }
      bw.mount(host, LF.panel(node.q ? 'Question ' + path.length : 'Recommendation', [
        crumbs.length ? { t: 'ol', a: { class: 'lf-path' }, c: crumbs.map(function (c) { return { t: 'li', c: c }; }) } : null,
        { t: 'div', c: body },
        { t: 'div', a: { class: 'lf-row lf-controls' }, c: [
          { t: 'button', a: { type: 'button', class: 'lf-btn lf-btn-light lf-back', disabled: path.length === 1, onclick: function () { path.pop(); draw(); } }, c: 'Back' },
          { t: 'button', a: { type: 'button', class: 'lf-btn lf-btn-light', disabled: path.length === 1, onclick: function () { path = ['start']; draw(); } }, c: 'Start over' }
        ] }
      ]));
    }
    draw();
  });

  // ------------------------------------------------------------------ 1. match five projects
  onLab('match', function (host) {
    var P = [['A good prompt', 'prompt'], ['Search your documents (RAG)', 'rag'], ['Read images, then check with code', 'image'], ['A fixed workflow with AI steps', 'flow'], ['An agent with limits', 'agent']];
    var J = [
      { t: 'Suggest a reply to a customer\'s email. Everything it needs is in the email.', want: 'prompt', why: 'Everything it needs is in front of it, so a good prompt is enough.' },
      { t: 'Answer staff questions from 4,000 policy pages that change every month.', want: 'rag', why: 'That is far too much to send each time, and it keeps changing. Search for the few pages that matter.' },
      { t: 'Get the totals from thousands of scanned invoices.', want: 'image', why: 'The input is a picture, and totals can be checked with arithmetic.' },
      { t: 'Handle 10,000 insurance claims a day, with a yearly audit.', want: 'flow', why: 'The steps are known, and an auditor will ask why each claim went the way it did.' },
      { t: 'Look into unusual support cases. No two go the same way, and it only reads.', want: 'agent', why: 'The steps cannot be planned ahead, and since it only reads, a wrong turn does no harm.' }];
    LF.exercise(host, {
      step1: 'Choose an approach for each project', step2: 'Check your choices', test: 'Check my choices',
      start: function () { return { a: ['agent', 'agent', 'agent', 'agent', 'agent'] }; },
      setup: function (st, set) { return J.map(function (j, i) { return LF.pick((i + 1) + '. ' + j.t, P, st.a[i], function (v) { st.a[i] = v; set({}); }); }); },
      goals: function (st) {
        var bad = J.filter(function (j, i) { return st.a[i] !== j.want; }), over = J.filter(function (j, i) { return st.a[i] === 'agent' && j.want !== 'agent'; });
        return [
          { ok: !bad.length, name: 'Pick the simplest approach that does each job', got: (J.length - bad.length) + ' of 5 fit.' + (bad.length ? ' Look again at number ' + (J.indexOf(bad[0]) + 1) + '.' : ''), hint: bad.length ? 'Number ' + (J.indexOf(bad[0]) + 1) + '. ' + bad[0].why : '' },
          { ok: !over.length && st.a[4] === 'agent', name: 'Use an agent only where the steps cannot be planned', got: over.length ? over.length + ' project' + (over.length === 1 ? ' has' : 's have') + ' an agent and could do without one.' : st.a[4] === 'agent' ? 'one project needed one.' : 'the unusual cases do need something that can change course.', hint: 'Could you draw the steps on a whiteboard today? Then it does not need an agent.' }];
      },
      done: 'Four of the five needed something simpler than an agent.',
      result: function (st) { return [LF.table(['Project', 'Your choice', 'Why'], J.map(function (j, i) { var ok = st.a[i] === j.want; return { cls: ok ? '' : 'is-bad', cells: [(i + 1) + '. ' + j.t, P.filter(function (p) { return p[1] === st.a[i]; })[0][0], ok ? j.why : 'There is a better fit.'] }; }))]; },
      solve: function (st) { st.a = J.map(function (j) { return j.want; }); },
      solution: 'a prompt, search, reading images, a fixed workflow, and an agent, in that order.'
    });
  });

  // Every path ends in a result. Used by the tests.
  window.LFLab18 = { TREE: TREE };
})();
