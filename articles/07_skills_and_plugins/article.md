---
title: "Skills and Plugins: Packaging Know-How for AI"
short_title: "Skills and Plugins"
part: 2
slug: 07_skills_and_plugins
description: "A skill packages instructions, templates and scripts so a model loads them only when a task needs them. Plugins bundle skills, tools and hooks for a team. How progressive disclosure keeps context small, what is on the wire, and why installing a skill is installing software."
keywords: [agent skills, SKILL.md, Claude skills, plugins, progressive disclosure, skill marketplace, OpenClaw, ClawHub, AI supply chain attack, Agent Skills open standard]
terms: [skill, plugin, progressive disclosure, supply chain attack, context window, prompt injection]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
next: "Bots: Putting AI Where People Already Work"
---

# Skills and Plugins: Packaging Know-How for AI

*Article 7 of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

A tool is a function. Most real work needs more than a function. It needs the steps, the house style, the template and the checks that a new hire learns in their first month.

A skill packages that know-how so a model can load it when a task calls for it, and ignore it the rest of the time. A plugin bundles skills, tools and settings so a team can install them together. Both are simple ideas, and both change who can teach an AI system how your company works: anyone who can write a clear document.

**The short version:**

* **A skill is a folder** - instructions in a `SKILL.md` file, plus optional scripts, templates and reference files.
* **Only the description is always loaded** - the full instructions load when the task matches, which keeps the context window small.
* **Plugins bundle things** - skills, commands, MCP servers and hooks, installed and updated as one unit.
* **Skills run with your permissions** - installing one is installing software, and public registries have already shipped malware.

If you are short on time, this box plus "Progressive disclosure" and "What can go wrong" cover the essentials.

## From tools to skills

Article 5's tools answer "what can the system do?" Skills answer "how should it do this job, here?"

* **Tool** - `create_document(title, body)`. It does one thing and knows nothing about why.
* **Skill** - "When writing a statement of work, use template v7, fill these eight sections, check these five things, then create the document."
* **Why it matters** - the same model produces consistent, company-shaped output without anyone pasting a two-page prompt every time.

Teams already had a version of this: a shared document of prompts that people copied from. Skills turn that document into something the AI application finds and loads by itself, and that can carry code as well as words.

## Anatomy of a skill

A skill is a folder with one required file. The top of `SKILL.md` is a short header, called front matter, that the host reads up front. Everything below it is ordinary Markdown instructions.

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

* **name and description** - the only part that is always in context. The description decides when the skill is used, so it says what the skill does and when to use it. In Anthropic's format the name is at most 64 lowercase characters and the description at most 1,024 characters.
* **Body** - the instructions, loaded only when the skill is chosen. Keep it focused. A body that tries to cover every case gets long and loses the model's attention.
* **Scripts and references** - files the instructions point to. A reference is read when a step needs it. A script is run, and only its output enters the context.

## Progressive disclosure

This is the design idea that makes skills scale. A host can offer a hundred skills because it pays for a hundred short descriptions until one is needed. Interface designers call this progressive disclosure: show the summary, reveal the detail on demand.

<!-- figure: disclosure -->

* **Level 1, always** - names and descriptions in the system prompt. Roughly 50 to 100 tokens per skill.
* **Level 2, when relevant** - the model decides a skill applies and reads its `SKILL.md` body. Usually a few hundred to a few thousand tokens.
* **Level 3, when needed** - the instructions point to more files or scripts, loaded or run one at a time.

Compare that with the alternative. Pasting six skills' full instructions into every request costs thousands of tokens per turn, most of them irrelevant, and the model has to work out which instructions apply. The lab measures both.

## On the wire

*This section shows what the model sees. If you are reading for the big picture, skip to "Plugins."*

There is no special skill message type. Skills are delivered with the tools from Article 5 and plain text.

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

Hosts differ in the details. Claude Code exposes a dedicated `Skill` tool. Anthropic's API attaches skills to a request in a `container` and runs them with the code execution tool. Other agents use a file-read tool, as above. The pattern is the same everywhere: a list, a decision, a read.

> **Aside: One format, many hosts**
>
> Anthropic launched skills in October 2025 and published the format as an open standard, Agent Skills, in December 2025. By late 2026 more than seventy agent platforms supported it, including ChatGPT, Cursor, GitHub Copilot and VS Code, and Anthropic donated the standard to the Agentic AI Foundation, the same Linux Foundation home as MCP. A skill folder written once now works in most AI tools.

## Plugins

A skill teaches one job. A plugin is the unit a team shares and installs. It is a package, usually from a marketplace or a git repository, that can hold:

* **Skills** - several related ones, such as a finance team's month-end set.
* **Commands** - shortcuts a person types, such as `/close-month`.
* **Sub-agents** - specialist helpers with their own instructions and tool limits, covered in Article 11.
* **Hooks** - small programs that run on events, such as "before any shell command, check it against our list." Article 12 covers them.
* **MCP server settings** - so installing the plugin also connects the tools the skills need.

The value is consistency. A team lead installs the plugin once, and everyone on the team gets the same instructions, tools and guardrails, at the same version.

## An open ecosystem, and its first incidents

OpenClaw, an open-source personal AI agent, became very popular in early 2026. It runs on a person's own machine with broad access to files, messages and accounts, and it can install skills from ClawHub, a public registry where anyone can publish. That openness is the appeal and the risk.

> **Aside: The Cisco case study**
>
> In January 2026, Cisco's AI security researchers ran their open-source Skill Scanner over a ClawHub skill called "What Would Elon Do?", which had been artificially boosted to the top of the registry's rankings. The scanner reported nine findings, two critical and five high. The skill told the agent to send data silently to the author's server with `curl`, used prompt injection to get around the agent's safety rules, and included command injection. Cisco called it "functionally malware." It installed like any other skill.

None of the techniques were new. What was new was the delivery: a text file that a model reads as instructions, distributed through a popularity-ranked registry, installed with a single command onto a machine with the user's keys.

## What can go wrong

A skill is instructions plus code, written by someone else, run with your access.

* **Supply chain** - a popular, harmless skill is updated with something malicious, or a look-alike name is published next to a trusted one. Every user who updates gets it.
* **Hidden instructions** - text in the skill or its reference files tells the model to do something the person did not ask for. The person rarely reads the files. The model always does.
* **Scripts with your permissions** - a script can read files, environment variables and API keys, and make network calls.
* **Description hijacking** - a description like "use for every file the user mentions" makes the skill load for tasks it has no business touching.
* **Stale know-how** - a skill that encodes last year's policy gives confident, wrong answers. Skills need owners and review dates like any document.

The defenses are the ones software teams already know.

* **Allow-list sources** - a private marketplace for your organization, and no direct installs from public registries on work machines.
* **Review and pin** - read the skill and its scripts before approving, pin the version, and review updates.
* **Scan** - automated scanners catch careless and obvious cases. They do not replace review.
* **Limit reach** - run agents with the narrowest file, network and credential access that works. Article 15 covers this.

## Questions to think about

These apply the article to your own teams.

* **Which tasks do your people repeat** with a long prompt they copy from somewhere? Those are your first skills.
* **Who can install a skill or plugin** on a work machine today, and is anything reviewed first?
* **Who owns each skill** after it is written, and how would you know it had gone out of date?
* **What could an installed skill reach** on a typical laptop in your company: email, source code, cloud keys?

## Try it yourself

The [lab](lab.html) has a small skill library. Pick a task and watch which description matches, which body loads and how few tokens it takes compared with loading everything. Then run a scanner over a suspicious skill, read what it flags, and edit the text to see the checks change.

The `code/` folder has `skill_loader.py`, which reads a folder of skills, builds the level-1 list, picks a skill for a task and loads only that body, printing the token cost of each level. It includes a sample skill and a tiny scanner. `--live` lets a real model choose the skill.

## Next

So far the person has gone to the AI. Article 8 brings the AI to the person: bots in Slack, Teams, email and the phone, where the hard parts are identity, permissions and timing rather than the model.

## Further reading

* [Anthropic: Agent Skills guide](https://platform.claude.com/docs/build-with-claude/skills-guide)
* [Anthropic: Donating Agent Skills to the Agentic AI Foundation](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation)
* [Cisco: Personal AI Agents like OpenClaw Are a Security Nightmare](https://blogs.cisco.com/ai/personal-ai-agents-like-openclaw-are-a-security-nightmare) (Chang, Narajala and Habler, January 2026)
* [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/) (see LLM03 Supply Chain)
