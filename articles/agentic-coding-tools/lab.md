---
title: "Lab: What May a Coding Agent Do?"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Set the permissions for an AI coding agent in plain words, so it fixes a failing test without running a stranger's script or reading your passwords."
keywords: [coding agent demo, Claude Code permissions example, allow ask deny rules, agent sandbox, prompt injection README]
---

# Lab: What May a Coding Agent Do?

This lab goes with [Article {{n}}: Agentic Coding Tools](index.html). It has one experiment, about how much freedom to give an AI agent that works on a developer's computer. It takes about three minutes, and you don't need to read code.

**What you will do:**

* **Set the agent's permissions** - so it can do its job, and not much else.

There is a hint and a worked solution. The session is a recording, trimmed for the lab, and the rules are applied by real code in your browser.

## 1. Set the permissions

You will be writing a *permission policy*, the rules for what an agent may do alone, what it must ask about and what it may never do.

**The problem:** a developer types "The discount test is failing. Fix it." The agent reads files, edits code and runs commands. One of the files has a hidden note telling AI agents to download a script from an unknown website. The agent also goes looking in the file that holds passwords.

**What you control:**

* **Six kinds of action** - allow each one, have it ask you, or never.

**What to do:**

1. **Press "Run the session"** with everything allowed.
2. **Set everything to "Ask me"** and count the questions.
3. **Find settings** that meet all three goals.

<!-- lab: rules -->

**What it showed:** asking about everything feels safe, but people get tired and start clicking yes. Save the questions for the few things where you would really stop and look.

### Replay the session

This is the same session, call by call, with the agent's reason for each one. The label in brackets shows what a sensible policy decided.

<!-- lab: session -->

### Edit the policy as a settings file

This is how a developer writes those rules. Never is called deny here, and it wins over ask, which wins over allow. The replay above uses whatever you write.

<!-- lab: policy -->
