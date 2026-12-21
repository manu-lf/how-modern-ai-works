---
title: "Lab: Two Agents and a Task"
description: "Interactive lab for Article {{n}} of How Modern AI Works. A travel agent hands a scheduling task to a calendar agent over A2A. Step through the agent card, SendStreamingMessage, streamed status, an input-required question and the completed artifact, then check an agent card for trust problems."
keywords: [A2A demo, agent card example, A2A task states, input-required, multi-agent protocol example]
---

# Lab: Two Agents and a Task

This lab goes with [Article {{n}}: A2A](index.html). A2A, the Agent2Agent protocol, is how one AI agent hands work to another agent that someone else runs, possibly at another company. The two agents do not share memory or tools. They exchange a task, follow its state, and swap messages until it is done.

**What you will do:**

* **Hand off a task between two agents** - from finding the other agent to getting the finished result, including a question it asks you halfway.
* **Check an agent's card before trusting it** - the way you would check a vendor before sending them work.

The two agents are simulated on this page. The messages follow the A2A 1.0 specification, using its JSON-RPC format, and the agent card checks are real code. Nothing is sent anywhere.

## 1. Hand off a task

You will be handing a job from one AI agent to another using *A2A*, a protocol that lets agents run by different companies exchange tasks.

A person asks their travel agent to set up a one-hour meeting with Dana, Lee and Pat next week. The travel agent cannot see company calendars, but the company's calendar agent can. So the travel agent delegates.

There are three columns: the person, the travel agent and the calendar agent. Press the step button (it starts as "Fetch the agent card" and changes with each step) to move the handoff forward. Click "Show..." on any message to see its JSON. The Task state box shows where the task is right now.

<!-- lab: task -->

What to notice:

* **The agent card comes first** - the travel agent reads what the calendar agent can do, and how to authenticate, before sending anything.
* **The task has a state** - submitted, working, input required, then completed. Each change arrives as a streamed event.
* **The remote agent can ask a question** - when it needs morning or afternoon, the stream ends and the task waits. You answer for the travel agent, and the answer goes to the same task.
* **The result is an artifact** - a structured booking, not just a sentence.

Run it again and press Cancel the task when the question appears. A task can end without a result, and both sides know it.

## 2. Check an agent card

You will be checking an *agent card*, the description an agent publishes about who runs it, what it can do and how to sign in to it.

Every A2A agent publishes a card at a well-known address: who runs it, where to reach it, what it can do and how to authenticate. Before sending work to an agent, read its card. The checks on the right are the questions a careful team would ask.

Pick one of the two cards, or edit the JSON yourself, and watch the checks update.

<!-- lab: card -->

Things to try:

* **Pick the unknown look-alike** - see how many checks fail, even though it claims the same skill.
* **Delete `securityRequirements` from the company card** - "Requires authentication" fails, which means anyone can call it, and it cannot tell who is asking.
* **Change the URL to `http://`** - an unencrypted endpoint fails too.
