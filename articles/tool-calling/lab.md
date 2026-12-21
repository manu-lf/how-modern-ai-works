---
title: "Lab: The Tool Loop"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Step through a tool call message by message, validate arguments against a JSON Schema, require approval, and inject a failure to watch the model recover."
keywords: [tool calling demo, function calling example, tool_calls JSON, JSON Schema validation, human approval AI]
---

# Lab: The Tool Loop

This lab goes with [Article {{n}}: Tool Calling](index.html). It shows the idea the whole article rests on, which is that the model never runs anything itself. It asks for a tool by name, and the application decides whether to run it, runs it, and sends the result back.

**What you will do:**

* **Follow one question message by message** - who sends what to whom, and where the application gets to say no.
* **Try to break the arguments** - send the tool bad input and watch the schema check stop it.

The model replies are written for this lab, in the same shape a real API returns. The validator, the approval gate and the order lookup are real code running on this page. Nothing is sent anywhere.

## 1. One question, every message

You will be following a question through *tool calling*, the way a model asks an application to look something up or do something for it.

There are four columns: the person, the application, the model and the order system. Each arrow is one message. Notice that the model and the order system never talk to each other directly.

To use it:

1. **Pick a question** - start with "Where is order 4417?".
2. **Press Next message** - one arrow at a time. Click "Show..." on any arrow to see the exact JSON.
3. **Press Start over** - and try another question or switch on a setting.

<!-- lab: loop -->

Things to try:

* **"Where are orders 4417 and 5120?"** - the model asks for two tool calls in one response, and the application runs both.
* **"What is your return policy?"** - no tool is needed, so the model just answers. Having tools does not mean using them.
* **"Refund order 4417" with approval on** - the run stops and waits for a person. Press Deny and see how the model explains it. Then switch approval off and notice that money moves with nobody checking.
* **"Order system fails the first time"** - the error goes back to the model as an ordinary result, and it tries again. The application, not the model, caps the retries.

Count the requests to the model in the stats. One question with one tool is already two model calls.

## 2. Check the arguments

You will be trying to get bad input past a *schema check*, plain code that compares what the model asked for with the format a tool expects.

When the model asks for a tool, it writes the arguments as text. That text can be wrong, incomplete or, if someone has slipped instructions into the conversation, hostile. So the application checks it against the tool's schema before anything runs.

To use it, pick a tool, edit the JSON on the left, and watch the three checks on the right update as you type.

<!-- lab: validate -->

Things to try:

* **A hostile value** - set `"order_id": "4417; DROP TABLE orders"`, a classic attempt to slip a database command into a form field. The format check fails, so the tool never runs.
* **A missing field** - delete `order_id` entirely.
* **A refund that is too large** - pick `issue_refund` and raise the amount above 500, the most the schema allows.

A passing schema check means the arguments have the right shape. Whether the person is allowed to do this is a separate check, covered in Article {{n:security-permissions-policy}}.
