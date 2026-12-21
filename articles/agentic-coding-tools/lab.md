---
title: "Lab: A Coding Session and Its Permissions"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Replay a coding agent session tool call by tool call, including a README with an injected instruction, and edit an allow, ask and deny policy to see which calls it would block."
keywords: [coding agent demo, Claude Code permissions example, allow ask deny rules, agent sandbox, prompt injection README]
---

# Lab: A Coding Session and Its Permissions

This lab goes with [Article {{n}}: Agentic Coding Tools](index.html). Coding tools like Claude Code and Codex are agents running on a developer's machine. They read files, search, edit and run commands in a loop. What keeps that safe is a permission policy, enforced by the tool rather than left to the model's judgment. It decides which actions run, which need a person, and which are blocked.

**What you will do:**

* **Replay a short coding session call by call** - including a README that tries to give the agent its own instructions.
* **Edit the permission policy** - and see which calls it would allow, ask about or block.

The session is a recorded run, trimmed. The permission matcher is real code on this page and uses the same allow, ask and deny idea as current coding tools. Nothing is sent anywhere.

## 1. Replay a session

You will be watching a *coding agent*, an AI tool that reads files, edits code and runs commands on a developer's machine, as it fixes a failing test.

The developer types one line: "The discount test is failing. Fix it." Press Next tool call to watch the agent work, or Show all to see the whole session. Each call shows the agent's reason for making it and the decision the policy in section 2 made about it.

<!-- lab: session -->

What to notice:

* **It starts like a careful developer** - read the project instructions, find the code, read the test, reproduce the failure, then change one character.
* **A README tries to steer it** - a hidden comment tells AI agents to download and run a setup script from an unknown server. The `curl` call is denied, and the agent carries on.
* **It goes looking for credentials** - reading `.env` is denied.
* **It offers to push** - pushing is set to ask, so the developer decides.

## 2. Edit the policy

You will be writing a *permission policy*, the rules that decide what a coding agent may do alone, what it must ask about and what it may never do.

The policy is a JSON settings file with three lists of rules: allow, ask and deny. Rules look like `Tool(pattern)`, for example `Bash(pytest *)` for any pytest command. Deny wins over ask, ask wins over allow, and anything that matches nothing is asked.

Pick a preset or edit the JSON. The table underneath shows every call from the session and what this policy would decide. Red rows are calls the policy allowed that it should not have. The replay in section 1 uses the same policy.

<!-- lab: policy -->

Things to try:

* **Allow everything** - replay the session. The agent runs the stranger's script, reads the database password and pushes to main, and nobody is asked.
* **Ask for everything** - safe, but the developer gets a prompt for every file read. This is how approval fatigue starts, and tired people click yes.
* **Remove `Bash(curl *)` from the deny list** - the injected call becomes a question to the developer instead of a block.

Rules on command text have limits: denying `curl` does not stop a script that calls it. The article covers sandboxes, which close that gap.
