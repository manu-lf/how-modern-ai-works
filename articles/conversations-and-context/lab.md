---
title: "Lab: What to Send, What It Costs"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Choose what to send again so a model can finish a job, bring down the bill for a long conversation, and get an answer in a format software can use."
keywords: [context replay demo, LLM token cost calculator, conversation history tokens, structured output demo, JSON Schema validation, prompt caching]
---

# Lab: What to Send, What It Costs

This lab goes with [Article {{n}}: Conversations and Context](index.html). It has three experiments, about three minutes each, on the practical side of talking to a model: what to send it, what that costs, and how to get back something software can use.

**What you will do:**

* **Help a forgetful model finish a job** - by choosing what to send it again.
* **Bring down the bill** - for a long conversation about a contract.
* **Turn meeting notes into tickets** - and see why asking nicely is not enough.

If you get stuck, the first two have a hint and a worked solution. Everything runs in your browser. The model's answers were written for this lab, in the form a real one returns.

## 1. Help a forgetful model finish a job

You will be choosing the *context* for a request, everything the model gets to read before it answers.

**The problem:** a project manager has been chatting about a statement of work. The fourth message says "Rewrite it using our company template." The model has no idea what "it" is, because it remembers nothing between messages. The application has to send back whatever matters, and every word costs money.

**What you control:**

* **What goes along with the message** - four earlier parts of the chat, and a template.

**What to do:**

1. **Press "Send the request"** with nothing ticked.
2. **Tick what the model needs** and send it again, until all four goals are met.

<!-- lab: remember -->

**What it showed:** the memory in a chat is something the application does. Many tools send everything again, which works until the conversation gets long.

### See what sending everything looks like

If you are curious, this steps through the same four messages when the application sends the whole history each time. Press Next and watch the request grow.

<!-- lab: turns -->

## 2. Bring down the bill

You will be cutting the cost of a long conversation using *prompt caching*, where the provider charges less for text it has already processed.

**The problem:** someone pastes in a long contract and asks thirty questions. The contract is sent again every time. Sending less of it, or forgetting older messages, makes the answers worse.

**What you control:**

* **The contract** - all of it, a summary, or none.
* **Earlier messages** - all, or only the last five turns.
* **Caching** - on or off.

**What to do:**

1. **Change the settings** until all three goals are met.
2. **With caching on, pick "Only the last five turns"** and look closely at the bill.

<!-- lab: cost -->

**What it showed:** text that stays the same from one request to the next is cheap to send again. The sliders let you try a conversation of your own.

## 3. Turn meeting notes into tickets

You will be getting *structured output* from a model, an answer in a fixed format that other software can use directly.

**The problem:** you want each action item from a meeting to become a ticket. A model finds them easily, but it writes for people, and the ticket system needs exactly the right fields every time.

**What you control:**

* **How you ask** - just ask, describe the format, or have the provider enforce it.
* **The rescue** - a tick box that tries to clean up the answer.

**What to do:**

1. **Pick each way of asking** and see whether tickets are created.
2. **On "Describe the format", tick the rescue box** and see what still goes wrong.

<!-- lab: structure -->

**What it showed:** describing a format works most of the time, which is not enough for software. Enforcing it fixes the format, not the facts, so the dates are still checked.
