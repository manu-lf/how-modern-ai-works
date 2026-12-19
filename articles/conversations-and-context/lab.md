---
title: "Lab: Context, Cost and Structure"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Step through four turns of a conversation and watch the messages array and token bill grow, estimate the cost of a long conversation, and compare free text, JSON by request and schema-enforced output."
keywords: [context replay demo, LLM token cost calculator, conversation history tokens, structured output demo, JSON Schema validation, prompt caching]
---

# Lab: Context, Cost and Structure

This lab goes with [Article {{n}}: Conversations and Context](index.html). A model remembers nothing between requests. To hold a conversation, the application sends the whole history every time, which is why long chats get slow and expensive. Everything runs in your browser. The model answers are examples written for this lab, in the same shape a real API returns.

**What you will do:**

* **Step through a four-turn conversation** - and see how much is sent again on every turn.
* **Estimate the cost of a long conversation** - with and without a pasted document and caching.
* **Get structured data out of a model** - three ways, checked by a real validator.

## 1. Watch the array grow

These are the four turns from the article. Step through them. The highlighted lines are new on each turn, and everything else is being sent again.

<!-- lab: turns -->

Watch the size of each request. Every one is bigger than the one before, even when the new question is only a few words.

## 2. What a long conversation costs

Set the size of a typical turn, how many turns there are, and whether a document is pasted at the start. The bars show how big each request is. The totals show what the whole conversation sends.

<!-- lab: cost -->

The cache figure assumes cached tokens are billed at 10 percent of the normal price, which is in the range providers charge. Check your provider's current pricing before using these numbers for a budget.

## 3. Getting structure out

The application wants action items from some meeting notes, so it can create tickets. Pick how it asks. The validator on the right is real: it runs on the answer text the same way application code would.

<!-- lab: structure -->

The third answer passes because the provider enforced the schema. Notice the validator still checks one thing the schema cannot: whether the dates are real dates.
