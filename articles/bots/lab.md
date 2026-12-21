---
title: "Lab: One Bot, Two People, and a Phone Line"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Two people with different access ask a Slack bot the same questions, with and without per-user permissions, and a voice bot's latency budget you can tune stage by stage."
keywords: [Slack bot demo, AI bot permissions, per-user access RAG, voice bot latency, speech to text latency, barge-in]
---

# Lab: One Bot, Two People, and a Phone Line

This lab goes with [Article {{n}}: Bots](index.html). A bot is the same model and tool loop from earlier articles, placed where people already work: a chat channel, a website or a phone line. Two things change when you do that. Many people share one bot, so it has to know who is asking. And on the phone, every second of delay is heard.

**What you will do:**

* **Ask an HR bot the same questions as two different people** - and see what happens when the bot uses one shared account instead of each person's access.
* **Build a time budget for a voice bot** - stage by stage, against what callers notice.

The access filter and the timing math are real code on this page. The bot's answers are written for the lab. Nothing is sent anywhere.

## 1. Same question, different people

You will be testing an HR bot's *access control*, the rules that decide which documents each person may see.

This is a mock Slack channel, #ask-hr. Two people use it: Priya, an HR manager, and Sam, a software engineer. The bot searches four documents, and each has an access rule. Everyone can read the leave policy. Only HR can read salary bands. Each vacation balance can only be read by the person it belongs to.

To use it, pick who is asking and a question, then press Ask in #ask-hr. The panel "Behind the last reply" shows what the bot received from Slack, what it searched for, and what it posted back.

<!-- lab: slack -->

Things to try:

* **Sam asks for the senior engineer salary band** - the bot cannot find it, because Sam cannot see it.
* **Sam asks how many vacation days Priya has** - same result. Then ask "How many vacation days do I have left?" as each person.
* **Switch on the shared service account** - and ask Sam's questions again. The bot now searches with access to everything, and answers in a shared channel.

That last one is the most common bot mistake the article describes. The fix is to search as the person who asked.

## 2. The voice latency budget

You will be building a *latency budget*, a plan for where every fraction of a second goes between a caller finishing and the bot starting to speak.

On a phone call, the caller waits through every stage: noticing they stopped talking, turning speech into text, the model's first words, turning text back into speech, and the network in both directions. Each slider is one of those stages.

Move the sliders and watch the total time to first sound against the bands below it.

<!-- lab: voice -->

Things to try:

* **Shorten the end-of-speech wait** - it is often the biggest single cost. Too short, though, and the bot interrupts people who pause to think.
* **Switch on a speech-to-speech model** - the transcription and voice stages fold into the model, and the total drops.

The ranges are typical published figures, not measurements of any one product. Measure your own stack end to end.
