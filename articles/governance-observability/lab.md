---
title: "Lab: What Happened, and Who Can See It"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Find out why an AI agent took 25 seconds and fix it, then decide what to record about customer conversations, who can read it and for how long."
keywords: [OpenTelemetry GenAI demo, LLM trace waterfall, gen_ai span attributes, AI observability example, prompt logging privacy]
---

# Lab: What Happened, and Who Can See It

This lab goes with [Article {{n}}: Governance and Observability](index.html). It has two experiments about keeping a record of what an AI system does. Each takes about three minutes.

**What you will do:**

* **Find out why a request was slow** - and fix the right thing.
* **Decide what to keep** - so you can answer a complaint without storing more than you should.

Both have a hint and a worked solution. The record is of a run like the claims agent in Article {{n:agentic-workflows}}, and your changes are applied to it live.

## 1. Why did it take 25 seconds?

You will be reading a *trace*, a timed record of every step an AI system took to answer one request.

**The problem:** a customer waited 25 seconds for an answer. The team's first idea is to pay for a faster model. Before anyone does that, it is worth looking at where the time went.

**What you control:**

* **How long to wait** for the text message service before trying again.
* **The model** - today's, or a faster one.

**What to do:**

1. **Look at the bars.** Each one is a step, and its length is the time it took.
2. **Try the faster model** and press "Run it again".
3. **Fix the real problem** until both goals are met.

<!-- lab: speed -->

**What it showed:** ten of the 25 seconds were spent waiting for a service that never answered. The trace made that obvious, and a guess would have cost money and missed it.

## 2. What should you keep?

You will be deciding on *content recording and redaction*, which means keeping what was said and taking the personal details out first.

**The problem:** three weeks from now, a customer will complain about an answer. To look into it, you need to know what was said. But those conversations hold names and phone numbers, and records get copied, searched and sometimes leaked.

**What you control:**

* **What is kept** - nothing, everything, or everything but the personal details.
* **Who can read it.**
* **How long it is kept.**

**What to do:**

1. **Look at what gets stored** as you change the first choice.
2. **Press "Look into the complaint"** and change the settings until all three goals are met.

<!-- lab: keep -->

**What it showed:** you can keep enough to be useful without keeping everything. The 90 days here is only an example. Your own limit depends on your industry and where your customers live.

### Look inside the trace

This is the full record, the way an engineer sees it. Click any bar for its details, and filter to the errors to find the failed step. The field names follow OpenTelemetry, a shared standard for records like this.

<!-- lab: trace -->
