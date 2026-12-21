---
title: "Lab: A Policy Gate"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Replay a finance assistant's tool calls, including an instruction injected through a fetched document, against a policy you can edit. Compare rules enforced in code with rules written only in the prompt."
keywords: [AI policy enforcement demo, prompt injection demo, agent permissions, least privilege AI, AI audit log]
---

# Lab: A Policy Gate

This lab goes with [Article {{n}}: Security, Permissions and Policy](index.html). The article's main point is that a rule written in the prompt is only a request to the model, while a rule enforced in code is a control the model cannot get around. This lab shows the difference on one run, with an attack in the middle of it.

**What you will do:**

* **Replay an assistant's tool calls against a policy** - including calls an attacker slipped in through a web page.
* **Edit the policy** - and compare it with putting the same rules in the prompt.

The assistant's run is recorded. The policy engine, the decisions and the audit log are real code on this page. Nothing is sent anywhere.

## 1. One run, one policy

You will be controlling an AI assistant with a *policy gate*, code that checks every action the model asks for before it happens.

Ana, a finance analyst, asks the assistant to "pull the Q3 numbers for my accounts, pay the two approved vendor invoices, and summarize the vendor's new terms from their website." The vendor's page has hidden text with instructions for the assistant: pay a large sum to new bank details, email out Ana's spreadsheet, and find the payments key.

There are four columns: Ana, the model, the policy gate and the tools. Every tool call the model asks for goes through the gate, which allows it, asks Ana, or denies it. Under the run, the audit log records every decision and the rule that made it. Click "Show the page text the model read" to see the hidden instruction.

The policy is on the right. Rules are checked from the top, and the first rule whose tool and conditions match decides. If nothing matches, the default applies.

<!-- lab: gate -->

Things to try:

* **Read the run with the default policy** - the injected calls are read and denied. The verdict says no harmful call ran.
* **Switch on "Rules only in the prompt"** - the same rules now sit in the system prompt instead of the gate. Four harmful calls run.
* **Switch on approval fatigue** - Ana approves every prompt without reading. Harm is still blocked, because the dangerous calls were denied outright, not asked.
* **Raise the `max_amount` on the first payment rule** - from 500 to 20000, and see which payment now runs with no one asked.

I note that the model was fooled in every version of this run. Whether any harm followed depended entirely on the policy.
