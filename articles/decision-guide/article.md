---
title: "Summary and Decision Guide: Choosing the Right AI Pattern"
short_title: "Summary and Decision Guide"
slug: decision-guide
description: "The series in one place: what each layer adds, what it costs, where the trust boundaries sit, and how to choose. A comparison table, ten common starting points, the questions leaders should ask about any AI system, and the anti-patterns builders should avoid."
keywords: [AI decision guide, choosing AI architecture, RAG vs agents, workflow vs agent, AI patterns comparison, AI trust boundaries, AI vendor questions, AI anti-patterns, AI system review]
terms: [retrieval-augmented generation, agent, MCP, prompt injection, eval, policy enforcement point]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
---

# Summary and Decision Guide: Choosing the Right AI Pattern

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Across the series one idea kept coming back. A model takes tokens in and predicts the tokens that come next. Everything useful is built around it by ordinary software that decides what goes in, what comes out, and what is allowed to happen. Retrieval, tools, MCP, skills, bots, workflows and agents are all different ways of arranging that software.

This article puts the pieces side by side, so you can pick the simplest one that does the job, see where each one needs guarding, and ask useful questions of any AI system, whether your team built it or a vendor is selling it.

**The short version:**

* **Start at the bottom of the ladder** - most problems need less machinery than the demo suggests.
* **Each step up adds reach** - and each new capability is also a new way for mistakes or attackers to get in.
* **Three habits apply everywhere** - run evals before changes, enforce rules in code, and keep traces in production.
* **Ask the same six questions of every system** - what can it touch, who checks it, how do you know it works, what happens when the model changes, can you show a trace, and who owns it?

## The ladder

Each article added one capability on top of the ones before. Read from the bottom up, the list is also the order to consider them in, starting with the simplest. It is not a maturity scale. A careful retrieval system can be harder to build well than a simple agent, and many good systems use only one or two of these steps, combined as needed.

<!-- figure: ladder -->

* **Chat** (Article {{n:backstory}}) - the model continues a prompt. Useful for drafting, explaining and brainstorming.
* **Context** ({{n:conversations-and-context}}) - the application decides what the model sees, such as the conversation so far, your instructions or a pasted document.
* **RAG** ({{n:rag}}) - retrieval-augmented generation, where your documents are searched for each question and the relevant passages are added to the prompt, with citations.
* **Multimodal** ({{n:multimodal}}) - images, scans, PDFs and audio, turned into tokens and sent alongside the text.
* **Tools** ({{n:tool-calling}}) - the model writes a request and your software decides whether to carry it out, which brings live data and real actions behind your checks.
* **MCP** ({{n:mcp}}) - a standard way to offer tools, so one connector works in many AI applications.
* **Skills** ({{n:skills-and-plugins}}) - packaged know-how, loaded only when a task needs it.
* **Bots** ({{n:bots}}) - the same loop, brought to Slack, Teams, email and the phone.
* **A2A** ({{n:a2a}}) - handing a task to another agent, possibly another company's.
* **Workflows** ({{n:deterministic-workflows}}) - a fixed path, drawn in advance, with model steps inside it.
* **Agents** ({{n:agentic-workflows}}) - the model chooses the path, inside limits.

Articles {{n:agentic-coding-tools}} to {{n:governance-observability}} are about using and running all of these: coding agents, testing, checking intent, security, release engineering and governance.

## Comparison

| Pattern | Adds | Complexity | Cost per task | Main risk | Key control |
|---|---|---|---|---|---|
| Chat with good context | Clear instructions, your data pasted in | Low | Low | Wrong or stale answer | A person reads it |
| RAG | Your documents at scale | Medium | Low to medium | Retrieval misses, leaks across permissions | Filter by user at search time |
| Tool calling | Live data and actions | Medium | Medium | Excessive agency | Validate, authorize, approve in code |
| Deterministic workflow | A reliable multi-step process | Medium | Predictable | A confident wrong branch | Thresholds and review steps |
| Agent | Handles the unplanned | High | Variable | Loops, cost, injected instructions | Step limits, budgets, policy gate |
| Multi-agent (A2A) | Work across teams and companies | High | Variable | Trust and data crossing boundaries | Approved registry, narrow tokens |

Two rows deserve a second look. A deterministic workflow, where the steps are fixed in advance, is often seen as the cautious choice, but for most business processes it is the right one, since it is cheaper, easier to test and easier to explain. An agent gives up some predictability in exchange for flexibility, and it is worth using where that flexibility is actually needed.

## Trust boundaries

If you draw any AI system and mark every place where text you did not write comes in, those marks are its trust boundaries.

<!-- figure: trustmap -->

* **The user's message** - which may contain a mistake or an attack.
* **Retrieved documents** - anyone who can edit a wiki page can put words in front of the model (Article {{n:rag}}).
* **Tool results** - web pages, emails, tickets and database rows can all carry instructions (Article {{n:tool-calling}}).
* **Skills, plugins and MCP servers** - code and text from outside, running with your access (Articles {{n:mcp}} and {{n:skills-and-plugins}}).
* **Other agents** - results from an agent you do not run (Article {{n:a2a}}).

Any of these can carry prompt injection, hidden instructions aimed at the model. The defense is the same at each one. Treat the text as data, keep it away from anything it could misuse, and put every action behind a policy check in code that the model cannot talk its way past, the policy enforcement point from Article {{n:security-permissions-policy}}. Then watch for the dangerous combination of private data, untrusted content and a way to send data out, and break it up where you can.

## If you are building X, start with Y

Ten common starting points, with the simplest pattern that usually works and the article that covers it.

* **Internal Q&A over policies and documents** - RAG with per-user access filters and citations ({{n:rag}}).
* **Invoice, claim or form processing** - read the document with a multimodal model into fixed fields, inside a deterministic workflow with a review step ({{n:multimodal}}, {{n:deterministic-workflows}}).
* **Customer support assistant** - RAG plus read-only tools, with approval or hard limits on refunds and account changes ({{n:rag}}, {{n:tool-calling}}).
* **A Slack or Teams helper** - a bot that acts as the asking user and replies privately when the answer is personal ({{n:bots}}).
* **Connecting AI to many internal systems** - one reviewed, scoped MCP server per system, shared across AI applications ({{n:mcp}}).
* **Repeatable team know-how** - skills for the tasks your people repeat with long copied prompts, with owners and review dates ({{n:skills-and-plugins}}).
* **High-volume back-office process** - a deterministic workflow with confidence thresholds and human review ({{n:deterministic-workflows}}).
* **Messy, varied cases** - a workflow for the routine majority, with one agent step for the rest that has a step limit and makes a recommendation rather than taking an action ({{n:deterministic-workflows}}, {{n:agentic-workflows}}).
* **Engineering productivity** - a coding agent with an instructions file, a permission policy and a sandbox to run in ({{n:agentic-coding-tools}}).
* **Test generation** - generate tests, measure them with mutation testing, and ask for tests that catch what slipped through ({{n:ai-in-qa-and-testing}}).

## For leaders

Here are six questions to ask a team or a vendor about any AI system. A good answer to each is short and specific, and a long, vague answer to any of them is worth following up.

* **What can it touch?** - which data, which systems and which actions, and whether it can only read or can also change things.
* **Who checks it?** - which actions need a person, and which rules are enforced in code rather than in the prompt?
* **How do you know it works?** - the eval set, meaning how many real cases, which are critical, and the latest score.
* **What happens when the model changes?** - pinned versions, a release gate and a tested rollback.
* **Can you show me a trace?** - of one real request, end to end, including tool calls.
* **Who owns it?** - a named person, who knows they own it.

For systems that act on their own or face customers, a few more are worth asking.

* **What is the worst single action it could take,** and what stops it?
* **Whose identity does it use** when it calls other systems?
* **What does it cost per task,** on average and in the worst case?

## For builders

These are the common mistakes that came up again and again across the series, with the article that has the fix.

* **Rules in the prompt** - rather than enforced in code ({{n:security-permissions-policy}}).
* **One shared service account** - rather than acting as the user ({{n:bots}}, {{n:security-permissions-policy}}).
* **An agent where a workflow would do** - paying in cost and unpredictability for flexibility you do not need ({{n:deterministic-workflows}}, {{n:agentic-workflows}}).
* **No eval set** - judging changes by trying three examples by hand ({{n:did-it-do-what-i-asked}}, {{n:model-upgrades-ai-devops}}).
* **General model names in production** - rather than exact versions upgraded on purpose ({{n:model-upgrades-ai-devops}}).
* **Trusting tool results and documents** - as if retrieved text could not contain instructions ({{n:rag}}, {{n:tool-calling}}, {{n:security-permissions-policy}}).
* **Logging everything** - including personal data nobody needed ({{n:governance-observability}}).
* **Tests that cannot fail** - passing tests that protect nothing ({{n:ai-in-qa-and-testing}}).
* **Asking about everything** - approval prompts so frequent that people stop reading them ({{n:agentic-coding-tools}}, {{n:security-permissions-policy}}).

## Where this is heading

The foundations in this series change slowly, even as models and products change every month. I note three trends worth watching.

* **Standards are settling** - MCP, A2A and the Agent Skills format now share one neutral home in the Agentic AI Foundation, and the OpenTelemetry conventions for AI are maturing, so building on them is getting safer.
* **Agents are moving from demos into daily operations** - which moves the hard problems from "can it do this?" to permissions, cost control, evals and audit, the subjects of Articles {{n:did-it-do-what-i-asked}} to {{n:governance-observability}}.
* **Security is still open** - prompt injection has no complete fix inside the model, so systems that assume some attacks will get through, and limit what those attacks can reach, will hold up over time.

Models will keep improving, and I expect the questions in this article to stay useful for some time.

## Questions to think about

These bring the series back to your own organization.

* **Which rung of the ladder** are your most valuable AI uses on today, and would a lower rung serve as well?
* **For which of your AI systems** could you answer all six leader questions today?
* **Where are your trust boundaries,** and which of them have a control in code?
* **What task do your people repeat every week** that one of these patterns could take off their plate?

## Try it yourself

The [lab](lab.html) starts with five projects to match with the simplest approach that works. Then it asks a few questions about a project of your own and recommends a pattern, what to start with and what to watch for, with links back to the articles.

The `code/` folder has `review_card.py`, which turns answers to the leader questions into a one-page review card in Markdown for any AI system, and flags missing or weak answers. A filled-in example for the claims workflow is included, with one missing answer and one weak one.

## Key papers along the way

A handful of papers mark the turns in the story this series tells, from counting letters to agents. Each one is cited in full in the article listed.

* **1913, Markov** - counted letter pairs in *Eugene Onegin*, the first chain of the kind language models still use (Article {{n:backstory}}).
* **1948, Shannon** - "A Mathematical Theory of Communication," which founded information theory and built English-like text from probability chains (Article {{n:backstory}}).
* **1966, Weizenbaum** - ELIZA, the first well-known chatbot, built from rules with no learning at all (Article {{n:backstory}}).
* **1986, Rumelhart, Hinton and Williams** - backpropagation for networks with hidden layers, still how every model is trained (Articles {{n:backstory}} and {{n:transformers}}).
* **1990, Brown and colleagues at IBM** - statistical machine translation, learned from documents in two languages (Article {{n:transformers}}).
* **2013, Mikolov and colleagues** - word embeddings with structure, where meaning shows up as direction (Article {{n:transformers}}).
* **2014 and 2015, Sutskever, Bahdanau and colleagues** - neural translation, and the first attention (Article {{n:transformers}}).
* **2017, Vaswani and colleagues** - "Attention Is All You Need," the transformer (Article {{n:transformers}}).
* **2020, Lewis and colleagues** - retrieval-augmented generation (Article {{n:rag}}).
* **2021, Radford and colleagues** - CLIP, which put images and text in the same space (Article {{n:multimodal}}).
* **2023, Yao and colleagues** - ReAct, the reason-then-act loop behind most agents (Articles {{n:tool-calling}} and {{n:agentic-workflows}}).

## References and further reading

The reference lists in each article are the best next step, and these five sources cover most of the ground.

* [Anthropic: Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
* [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/)
* [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)
* [Model Context Protocol specification](https://modelcontextprotocol.io/specification/2026-07-28)
* [OpenTelemetry semantic conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai)
