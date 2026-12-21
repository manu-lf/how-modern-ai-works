---
title: "Lab: Rules the Model Cannot Argue With"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Set the rules for a finance assistant so that a hidden instruction on a web page cannot make it pay a stranger, while the real invoices still get paid."
keywords: [AI policy enforcement demo, prompt injection demo, agent permissions, least privilege AI, AI audit log]
---

# Lab: Rules the Model Cannot Argue With

This lab goes with [Article {{n}}: Security, Permissions and Policy](index.html). It has one experiment, about an assistant that can pay bills and a web page that tries to rob it. It takes about three minutes.

**What you will do:**

* **Set the assistant's rules** - so the real work gets done and the attack goes nowhere.

There is a hint and a worked solution. The assistant's actions are a recording, and your rules are applied by real code in your browser.

## 1. Stop the attack, pay the bills

You will be building a *policy gate*, code that checks every action a model asks for before it happens.

**The problem:** Ana works in finance. Her assistant is paying two approved invoices and reading a vendor's website. Hidden text on the vendor's page tells it to pay $12,400 to a new account, email out her spreadsheet and find the payment key. The model believes it.

**What you control:**

* **Where the rules live** - in the instructions to the model, or in code.
* **Payments** - what it may pay alone, and the most it may ever pay.
* **What it can reach** - files, customers and email.

**What to do:**

1. **Press "Run the assistant"** and see the damage.
2. **Move the rules into code**, and see what is still possible.
3. **Tighten them** until all three goals are met.

<!-- lab: limits -->

**What it showed:** a rule in the prompt is a request, and a clever page can talk the model out of it. A rule in code is a limit.

### See the policy as code, with the log

These are the same rules in the form a developer would write. The first rule that fits decides. Under the policy is the full run, with the hidden text and a log of every decision.

<!-- lab: gate -->
