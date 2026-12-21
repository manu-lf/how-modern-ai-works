---
title: "Lab: Reading a Trace"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Explore a recorded OpenTelemetry trace of an agent run: a waterfall of model calls, tool calls and an MCP hop, span attributes in the generative AI conventions, a failed call to find, and what prompt recording adds."
keywords: [OpenTelemetry GenAI demo, LLM trace waterfall, gen_ai span attributes, AI observability example, prompt logging privacy]
---

# Lab: Reading a Trace

This lab goes with [Article {{n}}: Governance and Observability](index.html). When an AI system misbehaves in production, the first question is what actually happened: which model calls, which tools, in what order, how long each took and what failed. A trace answers that. It records one request end to end as a tree of timed steps called spans.

**What you will do:**

* **Read one agent run as a waterfall** - and find the step that failed.
* **Switch on content recording** - and see why personal data has to be redacted before it is stored.

The trace is recorded from a run like Article {{n:agentic-workflows}}'s agent. The waterfall, the filters and the redaction are real code on this page. Nothing is sent anywhere.

## 1. The waterfall

You will be investigating a failure using a *trace*, a timed record of every step an AI system took to answer one request.

Each bar is a span. Its position shows when it started, and its length shows how long it took. Indented bars ran inside the bar above them: the whole request at the top, then model calls and tool calls, then calls to other servers and agents inside those tools.

To use it:

1. **Click any bar** - the panel shows its attributes: the model, token counts, the tool, the policy decision, the server it called.
2. **Use the filter** - show only model calls, only tool calls and hops to other systems, or only errors.
3. **Switch on "Record prompt and response content"** - then click a chat span to see what recording adds.

<!-- lab: trace -->

Things to try:

* **Filter to Errors** - one tool call timed out after 10 seconds. Look just below it for the retry that succeeded.
* **Click the model spans in order** - the input token count grows with each one, because each call resends the whole conversation. This is where an agent's cost comes from.
* **Find the hops** - one tool goes through an MCP server, another hands work to a partner's agent over A2A. Both appear in the same trace.
* **Record content, then switch off redaction** - the claimant's name, phone number and email appear in the stored trace. With redaction on, they are replaced before export.

Content recording is off by default in the OpenTelemetry conventions, and for good reason. Traces are kept, copied and searched by many people. Attribute names follow the OpenTelemetry generative AI semantic conventions (development status, November 2026). Prompt and response content, when switched on, is recorded as an event linked to the model span, not on the span itself.
