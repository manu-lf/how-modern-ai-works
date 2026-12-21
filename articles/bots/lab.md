---
title: "Lab: One Bot, Two People and a Phone Line"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Set up an HR bot so each person sees only what they should, then fit a phone bot's reply into one second without interrupting anyone."
keywords: [Slack bot demo, AI bot permissions, per-user access RAG, voice bot latency, speech to text latency, barge-in]
---

# Lab: One Bot, Two People and a Phone Line

This lab goes with [Article {{n}}: Bots](index.html). A bot is an AI assistant placed where people already work, such as a chat channel or a phone line. This lab has two experiments, and each takes about three minutes.

**What you will do:**

* **Set up an HR bot** - so two people can ask the same question and each get the right answer.
* **Set up a phone bot** - that answers quickly without talking over people.

Both have a hint and a worked solution. The access rules and the timing are worked out live, and the bot's answers were written for the lab.

## 1. Same question, different people

You will be setting *access control* for a bot, the rules that decide what it may look up for each person.

**The problem:** Priya is an HR manager and Sam is an engineer. Both ask the HR bot about salaries and vacation. The quick way to build a bot is to give it one account that can open everything, and then anyone who can message it can open everything too.

**What you control:**

* **Whose access the bot uses** - its own, or that of the person asking.
* **Who may open what** - the salary bands and the vacation records.

**What to do:**

1. **Press "Ask eight questions"** and see what Sam learns.
2. **Fix the rules for the records** first, and test again.
3. **Change whose access it uses**, until both goals are met.

<!-- lab: access -->

**What it showed:** the rules made no difference while the bot had its own key to every door. A bot should search as the person who asked.

## 2. A phone bot that doesn't interrupt

You will be working to a *latency budget*, a plan for where each fraction of a second goes between a caller finishing and the bot starting to speak.

**The problem:** on the phone, a long silence feels broken. The bot has to notice you have stopped, write down your words, think, and speak. But people pause in the middle of a sentence, and a bot that jumps in too soon cuts them off.

**What you control:**

* **The silence** - how long it waits before deciding you have finished.
* **Three steps after that** - when each one starts, and which model answers.

**What to do:**

1. **Press "Take ten calls"** and look at the bar.
2. **Shorten the wait**, and see who gets cut off.
3. **Find the time somewhere else**, until both goals are met.

<!-- lab: phone -->

**What it showed:** the time is mostly saved by letting steps overlap. The figures are typical ones, not measurements of any product, so time your own from end to end.

### See the messages behind a reply

Pick a person and a question, and ask it in the channel. The panel on the right shows what the bot received, what it searched for and what it posted back.

<!-- lab: slack -->
