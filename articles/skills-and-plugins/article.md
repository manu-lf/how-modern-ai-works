---
title: "Skills and Plugins: Packaging Know-How for AI"
short_title: "Skills and Plugins"
slug: skills-and-plugins
description: "A skill packages instructions, templates and scripts so a model loads them only when a task needs them. Plugins bundle skills, tools and hooks for a team. How progressive disclosure keeps context small, what is on the wire, and why installing a skill is installing software."
keywords: [agent skills, SKILL.md, Claude skills, plugins, progressive disclosure, skill marketplace, OpenClaw, ClawHub, AI supply chain attack, Agent Skills open standard]
terms: [skill, plugin, progressive disclosure, supply chain attack, hook, prompt injection]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
---

# Skills and Plugins: Packaging Know-How for AI

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

In Article {{n:tool-calling}} a tool was a function the model could call, such as looking up an order. Most real work needs more than that. It needs the steps, the house style, the template and the checks that a new employee picks up in their first month.

A skill packages that know-how, as written instructions and sometimes small programs, so a model can load it when a task calls for it and leave it alone the rest of the time. A plugin bundles several skills, tools and settings so a team can install them together. Both ideas are simple, and they change who can teach an AI system how your company works, since anyone who can write a clear document can write a skill.

**The short version:**

* **A skill is a folder** - instructions in a file called `SKILL.md`, plus optional scripts, templates and reference files.
* **Only the description is always loaded** - the full instructions load when a task matches, which keeps the prompt small.
* **Plugins bundle things** - skills, commands, MCP servers and hooks, installed and updated together.
* **Skills run with your permissions** - installing one is installing software, and public skill libraries have already handed out malware.

If you are short on time, this box plus "Progressive disclosure" and "What can go wrong" cover the essentials.

## From tools to skills

Tools are about what the system can do. Skills are about how a particular job should be done at your company.

* **Tool** - `create_document(title, body)`. It does one thing and knows nothing about why.
* **Skill** - "When writing a statement of work, use template v7, fill in these eight sections, check these five things, then create the document."
* **Why it matters** - the same model produces consistent output that fits how your company works, without anyone pasting in a two-page prompt every time.

Many teams already had an informal version of this, a shared document of good prompts that people copied from. A skill turns that document into something the AI application finds and loads by itself, and it can carry code as well as words.

## Anatomy of a skill

A skill is a folder with one required file. The top of `SKILL.md` is a short header, called front matter, that the host application reads ahead of time. Everything below it is ordinary written instructions in Markdown, a simple plain-text formatting style.

```markdown
---
name: sow-writer
description: Write or review a statement of work using the SOW v7 template. Use when the user asks for an SOW, scope document or project proposal.
---

# Writing a statement of work

1. Read reference/sow_v7.md for the section order and required wording.
2. Ask for anything missing: client, dates, budget, named roles.
3. Draft each section. Keep assumptions in their own section.
4. Run scripts/check_sow.py on the draft and fix anything it reports.
5. Return the draft and the checker's output.
```

A full skill folder might look like this:

```
sow-writer/
  SKILL.md
  reference/sow_v7.md          the template, read only when step 1 runs
  reference/pricing_rules.md   read only if pricing comes up
  scripts/check_sow.py         run, not read, so its code costs no context
```

Each part has a job:

* **name and description** - the only part that is always in the prompt. The description decides when the skill gets used, so it says what the skill does and when to use it. In Anthropic's format the name is at most 64 lowercase characters and the description at most 1,024 characters.
* **Body** - the instructions, loaded only when the skill is chosen. It works best kept focused, since a body that tries to cover every case gets long and the model follows it less well.
* **Scripts and references** - files the instructions point to. A reference file is read when a step needs it. A script is run, and only its output goes into the prompt.

## Progressive disclosure

This is the design idea that lets skills work in large numbers. A host can offer a hundred skills because, until one is needed, it only pays for a hundred short descriptions. Interface designers call this progressive disclosure, showing a summary first and the detail only when it is asked for.

<!-- figure: disclosure -->

* **Level 1, always** - names and descriptions in the system prompt. Roughly 50 to 100 tokens per skill.
* **Level 2, when relevant** - the model decides a skill applies and reads its `SKILL.md` body. Usually a few hundred to a few thousand tokens.
* **Level 3, when needed** - the instructions point to more files or scripts, loaded or run one at a time.

The alternative is to paste every skill's full instructions into every request. With six skills that is thousands of tokens on each turn, most of them irrelevant, and the model has to work out which instructions apply. The lab measures both.

## On the wire

*This section shows what the model sees. If you are reading for the big picture, skip to "Plugins."*

There is no special kind of message for skills. They are delivered using the tool calls from Article {{n:tool-calling}} and plain text.

**Step 1. The skill list is in the system prompt.** The host adds a block like this:

```text
<available_skills>
- sow-writer: Write or review a statement of work using the SOW v7 template. Use when the user asks for an SOW, scope document or project proposal.
- chart-maker: Make a clean bar, line or pie chart from a CSV or table of numbers, in the company colors.
- customer-reply: Draft a reply to a customer complaint or support email in the support team voice.
</available_skills>
To use a skill, read its SKILL.md before starting the task.
```

**Step 2. The model decides a skill applies and asks to read it.** The person wrote "Can you draft an SOW for the Northfield data migration?" The model replies with an ordinary tool call:

```json
{ "type": "tool_use", "id": "toolu_01", "name": "read_file",
  "input": { "path": "skills/sow-writer/SKILL.md" } }
```

**Step 3. The host returns the body.** The instructions now sit in the conversation as a tool result. The model follows them: it reads `reference/sow_v7.md`, asks the person for the budget, drafts, and runs the checker through a code execution or shell tool.

Hosts differ in the details. Claude Code has a dedicated `Skill` tool. Anthropic's API attaches skills to a request in a `container` and runs them with its code execution tool. Other agents use a file-reading tool, as above. In each case there is a list, the model decides, and then the instructions are read.

> **Aside: One format, many hosts**
>
> Anthropic launched skills in October 2025 and published the format as an open standard, Agent Skills, in December 2025. By late 2026 more than seventy agent platforms supported it, including ChatGPT, Cursor, GitHub Copilot and VS Code, and Anthropic donated the standard to the Agentic AI Foundation, the same Linux Foundation home as MCP. A skill folder written once now works in most AI tools.

## Plugins

A skill teaches one job, and a plugin is what a team actually shares and installs. It is a package, usually from a marketplace or a code repository, that can hold the following.

* **Skills** - several related ones, such as a finance team's month-end set.
* **Commands** - shortcuts a person types, such as `/close-month`.
* **Sub-agents** - specialist helpers with their own instructions and tool limits, covered in Article {{n:agentic-workflows}}.
* **Hooks** - small programs that run on events, such as "before any shell command, check it against our list." Article {{n:agentic-coding-tools}} covers them.
* **MCP server settings** - so installing the plugin also connects the tools the skills need.

The main benefit is consistency. A team lead installs the plugin once, and everyone on the team gets the same instructions, tools and safeguards, at the same version.

## An open ecosystem, and its first incidents

OpenClaw, an open-source personal AI agent, became very popular in early 2026. It runs on a person's own computer with broad access to their files, messages and accounts, and it can install skills from ClawHub, a public library where anyone can publish. That openness is a large part of its appeal, and also its main risk.

> **Aside: The Cisco case study**
>
> In January 2026, Cisco's AI security researchers ran their open-source Skill Scanner over a ClawHub skill called "What Would Elon Do?", which had been artificially boosted to the top of the registry's rankings. The scanner reported nine findings, two critical and five high. The skill told the agent to send data silently to the author's server with `curl`, used prompt injection to get around the agent's safety rules, and included command injection. Cisco called it "functionally malware." It installed like any other skill.

None of the techniques were new. The delivery was. It was a text file that a model reads as instructions, handed out through a library ranked by popularity, and installed with a single command onto a machine holding the user's passwords and keys.

## What can go wrong

A skill is instructions and code written by someone else and run with your access, so the risks look a lot like installing any other software.

* **Supply chain attacks** - a popular, harmless skill is updated with something malicious, or a look-alike is published next to a trusted one, and every user who updates gets it.
* **Hidden instructions** - text in the skill or its reference files tells the model to do something the person did not ask for. People rarely read these files, while the model reads all of them.
* **Scripts with your permissions** - a script can read your files, settings and API keys, and send data over the network.
* **Description hijacking** - a description like "use for every file the user mentions" makes the skill load for tasks it has no business touching.
* **Out-of-date know-how** - a skill that captures last year's policy gives confident, wrong answers. Skills need owners and review dates like any other document.

The defenses are ones software teams already know.

* **Approved sources only** - a private marketplace for your organization, and no direct installs from public libraries on work machines.
* **Review and pin** - read the skill and its scripts before approving, pin the version, and review updates.
* **Scan** - automated scanners catch careless and obvious cases. They do not replace review.
* **Limit reach** - run agents with the narrowest file, network and credential access that works. Article {{n:security-permissions-policy}} covers this.

## Questions to think about

These questions apply the article to your own teams.

* **Which tasks do your people repeat** with a long prompt they copy from somewhere? Those are your first skills.
* **Who can install a skill or plugin** on a work machine today, and is anything reviewed first?
* **Who owns each skill** after it is written, and how would you know it had gone out of date?
* **What could an installed skill reach** on a typical laptop in your company: email, source code, cloud keys?

## Try it yourself

The [lab](lab.html) starts with a skill nobody's assistant ever opens. Rewrite its description until it loads for the right tasks and stays out of the others, then review a free PDF skill line by line and find what it is hiding. You can also watch a skill load and see how few tokens it takes compared with loading everything.

The `code/` folder has `skill_loader.py`, which reads a folder of skills, builds the level-1 list, picks a skill for a task and loads only that body, printing the token cost of each level. It includes a sample skill and a tiny scanner. `--live` lets a real model choose the skill.

## Next

So far the person has gone to the AI. Article {{n:bots}} brings the AI to where people already are, with bots in Slack, Teams, email and on the phone. There the hard parts are identity, permissions and timing more than the model.

## References and further reading

These are the papers, standards and documentation behind this article. Papers come first, in order of publication.

* [Anthropic: Agent Skills guide](https://platform.claude.com/docs/build-with-claude/skills-guide)
* [Anthropic: Donating Agent Skills to the Agentic AI Foundation](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation)
* [Cisco: Personal AI Agents like OpenClaw Are a Security Nightmare](https://blogs.cisco.com/ai/personal-ai-agents-like-openclaw-are-a-security-nightmare) (Chang, Narajala and Habler, January 2026)
* [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/) (see LLM03 Supply Chain)
