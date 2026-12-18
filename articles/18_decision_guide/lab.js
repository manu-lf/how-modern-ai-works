/*
 * lab.js  (Article 18 lab)
 *   #lab-tree  a decision tree that recommends a pattern and links back to the articles
 *
 * Built with bitwrench.js and the shared series components (assets/js/lf-components.js).
 */
(function () {
  'use strict';
  var bw = window.bw;
  if (!bw || !window.LFComponents) return;
  var LF = window.LFComponents(bw);

  function onLab(name, fn) { var el = document.getElementById('lab-' + name); if (el) fn(el); }

  var ART = {
    1: ['01_what_ai_actually_does', 'What AI Actually Does'], 2: ['02_conversations_and_context', 'Conversations and Context'],
    3: ['03_rag_enhanced_recall', 'Enhanced Recall: RAG'], 4: ['04_multimodal', 'Seeing and Hearing'], 5: ['05_tool_calling', 'Tool Calling'],
    6: ['06_mcp', 'MCP'], 7: ['07_skills_and_plugins', 'Skills and Plugins'], 8: ['08_bots', 'Bots'], 9: ['09_a2a', 'A2A'],
    10: ['10_deterministic_workflows', 'Deterministic Workflows'], 11: ['11_agentic_workflows', 'Agentic Workflows'],
    12: ['12_agentic_coding_tools', 'Agentic Coding Tools'], 13: ['13_ai_in_qa_and_testing', 'AI in QA and Testing'],
    14: ['14_did_it_do_what_i_asked', 'Did It Do What I Asked?'], 15: ['15_security_permissions_policy', 'Security, Permissions and Policy'],
    16: ['16_model_upgrades_ai_devops', 'Model Upgrades and AI DevOps'], 17: ['17_governance_observability', 'Governance and Observability']
  };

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

    r_chat: { r: 'Chat with good context and structured output', why: 'A clear system prompt, the right examples and a schema for the answer solve more than people expect.', start: 'Write the prompt, collect 20 real examples, and check the output shape with a schema.', watch: 'Confident wrong answers. Ask for sources or assumptions.', arts: [1, 2, 14] },
    r_paste: { r: 'Paste the documents into context', why: 'If the material fits in the window, retrieval adds complexity you do not need.', start: 'Put the documents in the prompt with clear delimiters. Use prompt caching if they repeat.', watch: 'Token cost as documents grow, and instructions hidden in pasted text.', arts: [2, 14, 15] },
    r_rag: { r: 'Retrieval-augmented generation (RAG)', why: 'Search finds the right passages per question, and answers can cite them.', start: 'Hybrid search over chunked documents, with access filters applied before search.', watch: 'Stale documents, retrieval misses and leaks across permissions.', arts: [3, 14, 15, 17] },
    r_mm: { r: 'Multimodal extraction', why: 'Current models read images, scans and audio directly, without a separate OCR pipeline.', start: 'Extract into a JSON schema and validate the fields with code.', watch: 'Image token costs, and fields the model guessed. Check totals and dates.', arts: [4, 2, 10] },
    r_tools: { r: 'Tool calling with a policy check', why: 'The model asks for a function, and your code decides whether to run it.', start: 'Two or three narrow tools with strict schemas. Read-only first.', watch: 'Excessive agency. Approval for anything that changes money or data.', arts: [5, 15, 17] },
    r_mcp: { r: 'MCP servers behind a host', why: 'One standard connector per system, reusable across AI applications.', start: 'Use reviewed MCP servers, scoped to the data the task needs.', watch: 'Tool poisoning, over-broad servers and context taken by tool lists.', arts: [6, 5, 7, 15] },
    r_workflow: { r: 'A deterministic workflow with model steps', why: 'A fixed path is auditable, predictable in cost and easy to test.', start: 'Draw the process. Make each model step return a schema with a confidence score. Add a human review node.', watch: 'Thresholds nobody revisits, and confident wrong branches.', arts: [10, 4, 16, 17] },
    r_hybrid: { r: 'A workflow with one agentic step and human approval', why: 'Keep the reliable path for normal cases and let an agent handle the messy ones, with a person on anything irreversible.', start: 'Route low-confidence cases to an agent with read-only tools and a step limit. Writes go through approval.', watch: 'Cost per messy case, and approval fatigue.', arts: [10, 11, 15] },
    r_agent: { r: 'An agent with guardrails', why: 'When the steps vary and mistakes are cheap to undo, an agent handles what nobody planned for.', start: 'A small tool set, a step limit and a budget. Measure success over many runs.', watch: 'Loops, runaway cost and injected instructions in tool results.', arts: [11, 5, 15, 14] },
    r_bot_id: { r: 'A bot that acts as the asking user', why: 'Same loop, but every search and tool call uses that person\'s permissions.', start: 'Map the platform user ID to your identity system before any retrieval.', watch: 'Shared service accounts, and private answers posted in shared channels.', arts: [8, 3, 15] },
    r_bot: { r: 'A bot with public knowledge', why: 'With no per-user data, the main work is the conversation and handoff.', start: 'RAG over public content, thread-based sessions, and a clear handoff to a person.', watch: 'Injection from anyone who can post, and bots that talk too much.', arts: [8, 3, 2] },
    r_coding: { r: 'A coding agent with a permission policy', why: 'The agent reads, edits and runs tests in a loop. Safety comes from what it is allowed to run.', start: 'Write the project instructions file and an allow, ask and deny policy before the first session.', watch: 'Secrets in context, commands from injected text, and trusting the summary over the test output.', arts: [12, 15, 7] },
    r_qa: { r: 'AI-generated tests, measured by mutation testing', why: 'Generating tests is fast. Mutation testing shows whether they catch anything.', start: 'Generate tests from requirements, then run a mutation tool and fix the survivors.', watch: 'Tautological tests and tests that lock in current bugs.', arts: [13, 14, 12] },
    r_a2a: { r: 'Agent-to-agent delegation (A2A)', why: 'For tasks that take back-and-forth and time, owned by another team\'s agent.', start: 'Check the agent card, authenticate, and send only the data the task needs.', watch: 'Impersonation, over-delegation and loops between agents.', arts: [9, 15, 17] }
  };

  onLab('tree', function (host) {
    var path = ['start'];
    function link(n) { return { t: 'a', a: { href: '../' + ART[n][0] + '/index.html' }, c: n + '. ' + ART[n][1] }; }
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
        { t: 'p', a: { class: 'lf-note' }, c: ['Whatever you build: an eval set (', link(14), '), policy enforced in code (', link(15), '), pinned versions with a release gate (', link(16), ') and traces (', link(17), ').'] }];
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

  // Every path ends in a result. Used by the tests.
  window.LFLab18 = { TREE: TREE };
})();
