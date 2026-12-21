---
title: "Lab: What the Model May Do"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Decide which tools run by themselves and which need a person, write the check that stops bad requests, and follow a tool call message by message."
keywords: [tool calling demo, function calling example, tool_calls JSON, JSON Schema validation, human approval AI]
---

# Lab: What the Model May Do

This lab goes with [Article {{n}}: Tool Calling](index.html). It has two experiments set in an online store, where an assistant can look up orders and refund them. Each takes about three minutes.

**What you will do:**

* **Decide what needs a person** - and what can simply run.
* **Write the check** - that stops a bad request before it reaches the order system.

Both have a hint and a worked solution. The checks are real code running in your browser. The model's requests were written for the lab.

## 1. Decide what needs a person

You will be setting the rules for *tool calling*, where a model asks an application to look something up or do something, and the application decides whether to do it.

**The problem:** the assistant can look up an order and issue a refund. Ask a person about everything and customers wait. Ask about nothing and money moves because a model said so. The order system is also slow sometimes.

**What you control:**

* **A rule for each tool** - run it, ask a person first, or never.
* **Trying again** - how many times, when the order system does not answer.

**What to do:**

1. **Press "Try four customers"** and see who is unhappy.
2. **Change the rules** until all three goals are met.

<!-- lab: approve -->

**What it showed:** the model only asks. A useful question for each tool is what happens if it runs by mistake. Looking up an order does no harm, and a refund might.

## 2. Check what the model asked for

You will be writing a *schema check*, plain code that compares a request with the format a tool expects.

**The problem:** the model writes its requests as text, and text can be wrong. A decimal point slips, an amount goes missing, or a customer hides a command in an order number. The order system will act on whatever it is given.

**What you control:**

* **Three rules** - what an order number and an amount must look like.
* **The largest refund** - anything above it is refused.

**What to do:**

1. **Press "Check seven requests"** with no rules, and see what gets through.
2. **Add rules and move the limit** until both goals are met.

<!-- lab: check -->

**What it showed:** four simple rules caught every bad request, and none needed AI. They check that a request has the right shape. Whether this person may have a refund is another question, covered in Article {{n:security-permissions-policy}}.

### Follow the messages

Every arrow here is one message between the customer, the application, the model and the order system. Press Next message to step through, and click "Show" to see exactly what was sent.

<!-- lab: loop -->
