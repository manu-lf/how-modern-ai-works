---
title: "Lab: Handing Work to Another Agent"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Choose what to send when one AI agent hands a job to another, then read five agent cards and decide which ones to trust."
keywords: [A2A demo, agent card example, A2A task states, input-required, multi-agent protocol example]
---

# Lab: Handing Work to Another Agent

This lab goes with [Article {{n}}: A2A](index.html). It has two experiments about one AI agent giving work to another that somebody else runs. Each takes about three minutes.

**What you will do:**

* **Hand over a job** - with everything the other agent needs, and nothing else.
* **Decide who to trust** - from what five agents say about themselves.

Both have a hint and a worked solution. The agents are simulated in your browser, and the checks on the cards are real code.

## 1. Hand over a job

You will be sending work from one agent to another using *A2A*, the Agent2Agent protocol, a shared way for agents run by different teams or companies to exchange jobs.

**The problem:** your travel agent needs an hour with Dana, Lee and Pat, and only the company's calendar agent can see their calendars. The calendar agent knows nothing about you. Tell it too little and it has to stop and ask. Tell it too much and it holds things it should not.

**What you control:**

* **What goes with the job** - six things you could send.

**What to do:**

1. **Press "Hand over the job"** and see what comes back.
2. **Change what you send** until both goals are met.

<!-- lab: handover -->

**What it showed:** it is much like briefing a contractor. A2A lets the other agent ask a question partway through, but a good brief means it rarely has to.

## 2. Decide who to trust

You will be reading *agent cards*, the short description each agent publishes about who runs it, what it does and how to sign in.

**The problem:** five agents offer to help with meetings. Each one wrote its own card, so a card can say anything. One of these is only pretending to be your company's.

**What you control:**

* **Your decision on each card** - send it work, or refuse.

**What to do:**

1. **Read the address on each card**, from the right hand end of the name.
2. **Compare what it asks for** with what its job needs.
3. **Decide on all five**, then press "Check my decisions".

<!-- lab: trust -->

**What it showed:** the name and description tell you the least. The address, the sign-in and the access it asks for are harder to fake. Checks like these can run by themselves before any work is sent.

### Follow one handoff

This steps through a complete handoff, including a question from the calendar agent halfway. Press the button to move forward, and click "Show" to read any message.

<!-- lab: task -->
