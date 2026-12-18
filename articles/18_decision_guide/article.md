---
title: "Summary and Decision Guide: Choosing the Right AI Pattern"
short_title: "Summary and Decision Guide"
part: 5
slug: 18_decision_guide
description: "The series in one place: what each layer adds, what it costs, where the trust boundaries sit, and how to choose. A comparison table, ten common starting points, the questions leaders should ask about any AI system, and the anti-patterns builders should avoid."
keywords: [AI decision guide, choosing AI architecture, RAG vs agents, workflow vs agent, AI patterns comparison, AI trust boundaries, AI vendor questions, AI anti-patterns, AI system review]
terms: [retrieval-augmented generation, agent, MCP, prompt injection, eval, policy enforcement point]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
---

# Summary and Decision Guide: Choosing the Right AI Pattern

*Article 18 of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Seventeen articles, one idea repeated. A model predicts text. Everything useful is built around it by ordinary software that decides what goes in, what comes out, and what is allowed to happen. Retrieval, tools, MCP, skills, bots, workflows and agents are all ways of arranging that software.

This article puts the pieces side by side so you can pick the simplest one that does the job, see where each one needs guarding, and ask the right questions of any AI system, whether your team built it or a vendor is selling it.

**The short version:**

* **Start at the bottom of the ladder** - most problems need less machinery than the demo suggests.
* **Every rung adds reach, and reach needs guarding** - each new capability is also a new way in.
* **Three habits apply everywhere** - evals before changes, policy in code, and traces in production.
* **Ask the same six questions of every system** - what can it touch, who checks it, how do you know it works, what happens when the model changes, can you show a trace, and who owns it?

## The ladder

Each article added one capability on top of the ones before. Read from the bottom up, it is also the order to consider them in.

<!-- figure: ladder -->

* **Chat** (Article 1) - a prediction from a prompt. Useful for drafting, explaining and brainstorming.
* **Context** (2) - the application decides what the model sees: the conversation, your instructions, a pasted document.
* **RAG** (3) - retrieval-augmented generation: your documents, searched and added per question, with citations.
* **Multimodal** (4) - images, scans, PDFs and audio in the same messages array.
* **Tools** (5) - the model asks, software acts. Live data and real actions, behind your checks.
* **MCP** (6) - a standard plug, so one connector works in many AI applications.
* **Skills** (7) - packaged know-how, loaded only when a task needs it.
* **Bots** (8) - the same loop, brought to Slack, Teams, email and the phone.
* **A2A** (9) - handing a task to another agent, possibly another company's.
* **Workflows** (10) - a fixed path, drawn in advance, with model steps inside it.
* **Agents** (11) - the model chooses the path, inside limits.

Articles 12 to 17 are about using and running all of these: coding agents, testing, checking intent, security, release engineering and governance.

## Comparison

| Pattern | Adds | Complexity | Cost per task | Main risk | Key control |
|---|---|---|---|---|---|
| Chat with good context | Clear instructions, your data pasted in | Low | Low | Wrong or stale answer | A person reads it |
| RAG | Your documents at scale | Medium | Low to medium | Retrieval misses, leaks across permissions | Filter by user at search time |
| Tool calling | Live data and actions | Medium | Medium | Excessive agency | Validate, authorize, approve in code |
| Deterministic workflow | A reliable multi-step process | Medium | Predictable | A confident wrong branch | Thresholds and review steps |
| Agent | Handles the unplanned | High | Variable | Loops, cost, injected instructions | Step limits, budgets, policy gate |
| Multi-agent (A2A) | Work across teams and companies | High | Variable | Trust and data crossing boundaries | Approved registry, narrow tokens |

Two rows deserve a second look. A deterministic workflow is not the timid option. For most business processes it is the right one: cheaper, testable and explainable. And an agent is not a more advanced workflow. It is a different trade, flexibility for predictability, and it should be used where that trade pays.

## Trust boundaries

Draw any AI system and mark every place where text enters that you did not write. Those are the trust boundaries.

<!-- figure: trustmap -->

* **The user's message** - may be a mistake, may be an attack.
* **Retrieved documents** - anyone who can edit a wiki page can put words in front of the model (Article 3).
* **Tool results** - web pages, emails, tickets and database rows can all carry instructions (Article 5).
* **Skills, plugins and MCP servers** - code and text from outside, running with your access (Articles 6 and 7).
* **Other agents** - results from an agent you do not run (Article 9).

Any of these can carry prompt injection. The defense is the same at every one: treat the text as data, keep it away from anything it could misuse, and put every action behind a policy enforcement point in code that the model cannot talk past (Article 15). Then watch for the dangerous combination of private data, untrusted content and a way to send data out, and break it where you can.

## If you are building X, start with Y

Ten common starting points, with the simplest pattern that usually works and the article that covers it.

* **Internal Q&A over policies and documents** - RAG with per-user access filters and citations (3).
* **Invoice, claim or form processing** - multimodal extraction into a schema, inside a deterministic workflow with a review step (4, 10).
* **Customer support assistant** - RAG plus read-only tools, with approval or hard limits on refunds and account changes (3, 5).
* **A Slack or Teams helper** - a bot that acts as the asking user and replies privately when the answer is personal (8).
* **Connecting AI to many internal systems** - one reviewed, scoped MCP server per system, shared across AI applications (6).
* **Repeatable team know-how** - skills for the tasks your people repeat with long copied prompts, with owners and review dates (7).
* **High-volume back-office process** - a deterministic workflow with confidence thresholds and human review (10).
* **Messy, varied cases** - a workflow for the routine majority, with one agentic step for the rest, a step limit and a recommendation rather than an action (10, 11).
* **Engineering productivity** - a coding agent with an instructions file, a permission policy and a sandbox (12).
* **Test generation** - generate tests, then measure them with mutation testing, and ask for tests that kill the survivors (13).

## For leaders

Six questions to ask a team or a vendor about any AI system. A good answer to each is short and specific. A long answer to any of them is a finding.

* **What can it touch?** - which data, which systems and which actions. Read-only or able to change things?
* **Who checks it?** - which actions need a person, and which rules are enforced in code rather than in the prompt?
* **How do you know it works?** - the eval set: how many real cases, which are critical, and the latest score.
* **What happens when the model changes?** - pinned versions, a release gate and a tested rollback.
* **Can you show me a trace?** - of one real request, end to end, including tool calls.
* **Who owns it?** - a named person, who knows they own it.

A few more for systems that act on their own or face customers:

* **What is the worst single action it could take,** and what stops it?
* **Whose identity does it use** when it calls other systems?
* **What does it cost per task,** on average and in the worst case?

## For builders

Anti-patterns that came up again and again across the series, with the article that has the fix.

* **Rules in the prompt** - instead of in code (15).
* **One shared service account** - instead of the user's identity (8, 15).
* **An agent where a workflow would do** - paying in cost and unpredictability for flexibility you do not need (10, 11).
* **No eval set** - judging changes by trying three examples by hand (14, 16).
* **Moving model aliases in production** - instead of pinned versions upgraded on purpose (16).
* **Trusting tool results and documents** - as if retrieved text could not contain instructions (3, 5, 15).
* **Logging everything** - including personal data nobody needed (17).
* **Tests that cannot fail** - green builds that protect nothing (13).
* **Asking about everything** - approval prompts so frequent that people stop reading them (12, 15).

## Where this is heading

The foundations in this series change slowly, even as models and products change monthly. Three trends are worth watching.

* **Standards are consolidating** - MCP, A2A and the Agent Skills format now share one neutral home in the Agentic AI Foundation, and the OpenTelemetry conventions for AI are maturing. Building on them is getting safer.
* **Agents are moving from demos to operations** - which moves the hard problems from "can it do this?" to permissions, cost control, evals and audit, the subjects of Articles 14 to 17.
* **Security is the open problem** - prompt injection has no complete fix in the model. Systems that assume some attacks will get through, and limit what they can reach, will age well.

The model will keep getting better. The questions in this article will stay the same.

## Questions to think about

These bring the series back to your own organization.

* **Which rung of the ladder** are your most valuable AI uses on today, and would a lower rung serve as well?
* **Which of your AI systems** could you answer all six leader questions for, today?
* **Where are your trust boundaries,** and which of them have a control in code?
* **What is the next task** your people repeat every week that one of these patterns would take off their plate?

## Try it yourself

The [lab](lab.html) is a short decision tree. Answer a few questions about what you are building and it recommends a pattern, what to start with and what to watch for, with links back to the articles.

The `code/` folder has `review_card.py`, which turns answers to the leader questions into a one-page review card in Markdown for any AI system, and flags missing or weak answers. A filled-in example for the claims workflow is included, with one missing answer and one weak one.

## Further reading

The further reading lists in each article are the best next step. Five sources cover most of the ground:

* [Anthropic: Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
* [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/)
* [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)
* [Model Context Protocol specification](https://modelcontextprotocol.io/specification/2026-07-28)
* [OpenTelemetry semantic conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai)
