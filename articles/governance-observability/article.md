---
title: "Governance and Observability: Knowing What Your AI Did and Why"
short_title: "Governance and Observability"
slug: governance-observability
description: "In production you cannot watch the wire by hand. Traces with the OpenTelemetry generative AI conventions record what every model call, tool call and agent hop did. Governance turns those records into owners, approvals, audit trails and incident response, mapped to NIST AI RMF, ISO 42001, OWASP and the EU AI Act."
keywords: [AI observability, OpenTelemetry, GenAI semantic conventions, gen_ai attributes, LLM tracing, AI audit trail, AI governance, NIST AI RMF, ISO 42001, EU AI Act, AI incident response, PII redaction]
terms: [trace, span, OpenTelemetry, MCP, A2A, eval, prompt injection]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
---

# Governance and Observability: Knowing What Your AI Did and Why

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Every article so far has shown the actual messages passing between the application, the model and its tools. In production nobody reads those by hand. Thousands of requests an hour pass through models, tools, MCP servers and other agents, and the one that went wrong last Tuesday is the one someone will ask about.

Observability means recording what a system did in enough detail to understand it later. Governance is how the organization uses those records, to decide which AI systems may run and on what data, to answer "what happened and why?", and to fix things when the answer is bad. I cover them together because each depends on the other.

**The short version:**

* **Trace every request** - keep one record, a trace, from the person's question to the final answer, with a timed entry for each model call and tool call along the way.
* **Use the standard** - OpenTelemetry and its naming rules for AI, so most monitoring tools can read your traces, keeping in mind that the AI rules are still settling.
* **Record content with care** - prompts often contain personal data, which is why recording them is off by default.
* **Name owners and approvals** - every AI system has an owner, a risk level and a sign-off that matches it.
* **Close the loop** - every incident should end with a trace you can find, a fix, and a new eval case.

If you are short on time, this box plus "What a trace tells you" and "Governance in practice" cover the essentials.

## Traces and spans

Observability for AI uses the same building blocks as for any system made of many services talking to each other.

* **Trace** - one request, end to end, identified by a trace ID.
* **Span** - one timed step inside the trace, such as a model call, a tool call, a search, an MCP request or a hand-off to another agent. Spans nest, so a tool call sits inside the agent run that made it.
* **Attributes** - labeled facts about a span, such as which model, how many tokens, which tool and whether it failed.
* **Context propagation** - the trace ID is passed along with each request to other services, so their spans join the same trace. MCP carries it in `params._meta` (Article {{n:mcp}}), and ordinary web requests carry it in a `traceparent` header.

<!-- figure: tracetree -->

## OpenTelemetry for AI

OpenTelemetry is the open standard for traces, measurements and logs, supported by every major monitoring vendor and cloud. Its "semantic conventions" for generative AI are agreed names for model and agent steps, so that a span from one provider or framework can be read by any tool that follows the same version. They are still being settled, so support varies between tools and releases. Here are the main ones.

* **Span names** - `chat gpt-4o-2024-08-06` for a model call, `execute_tool lookup_policy` for a tool, `invoke_agent claims-agent` for an agent run, `tools/call lookup_policy` for an MCP request.
* **Model attributes** - `gen_ai.operation.name`, `gen_ai.provider.name`, `gen_ai.request.model`, `gen_ai.response.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.response.finish_reasons`.
* **Agent and tool attributes** - `gen_ai.agent.name`, `gen_ai.agent.id`, `gen_ai.tool.name`, `gen_ai.tool.call.id`.
* **MCP attributes** - `mcp.method.name` and `mcp.protocol.version`, from a dedicated set of MCP conventions.
* **Errors** - the general `error.type` attribute and a span status of error.

> **Aside: Conventions are still moving**
>
> The generative AI conventions are marked as in development, and names have changed between releases. In 2026 they moved to their own repository, `open-telemetry/semantic-conventions-genai`, and the older pages on opentelemetry.io now point there. Use your framework's or provider's instrumentation where you can, so upgrades follow the standard instead of your own spelling.

## One model call on the wire

*This section shows the payloads. If you are reading for the big picture, skip to "What a trace tells you."*

Here is one span from the Article {{n:agentic-workflows}} agent run, exported as JSON. It describes the third model call: which model, how long, how many tokens and why it stopped. It does not contain the prompt.

```json
{
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "a3ce929d0e0e4736",
  "parent_span_id": "00f067aa0ba902b7",
  "name": "chat gpt-4o-2024-08-06",
  "kind": "CLIENT",
  "start_time": "2026-11-26T15:04:03.250Z",
  "end_time": "2026-11-26T15:04:04.650Z",
  "status": "OK",
  "attributes": {
    "gen_ai.operation.name": "chat",
    "gen_ai.provider.name": "openai",
    "gen_ai.request.model": "gpt-4o-2024-08-06",
    "gen_ai.response.model": "gpt-4o-2024-08-06",
    "gen_ai.usage.input_tokens": 2390,
    "gen_ai.usage.output_tokens": 88,
    "gen_ai.response.finish_reasons": ["tool_calls"]
  }
}
```

**Content is opt-in.** If you choose to record the prompt and response, the conventions put them on a separate event, `gen_ai.client.inference.operation.details`, linked to the span, with `gen_ai.input.messages` and `gen_ai.output.messages` attributes. Keeping content off the span itself means you can send spans to one place and content, if you keep it at all, to another with tighter access and shorter retention:

```json
{
  "name": "gen_ai.client.inference.operation.details",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "span_id": "a3ce929d0e0e4736",
  "attributes": {
    "gen_ai.input.messages": [ { "role": "user", "parts": [ { "type": "text", "content": "Claimant [REDACTED] ([REDACTED], [REDACTED]) says she slipped..." } ] } ],
    "gen_ai.output.messages": [ { "role": "assistant", "parts": [ { "type": "text", "content": "I will look up the policy..." } ], "finish_reason": "tool_calls" } ]
  }
}
```

## What a trace tells you

The lab's trace of the claims agent has seventeen spans over 24.8 seconds. Drawn as a waterfall, with each span as a bar on a timeline, it answers questions that are hard to answer any other way.

* **Where the time went** - 8.7 seconds in seven model calls, and 10 seconds in one tool call that timed out waiting for an SMS gateway.
* **What failed and what happened next** - the `ask_claimant` span has `error.type: timeout`, and the next spans show the agent retrying successfully.
* **What it cost** - about 18,000 input tokens, summed from the model spans.
* **Who else was involved** - an MCP span from the policy server joined the trace because the trace ID traveled with the request. A hand-off to a partner's agent over A2A (Article {{n:a2a}}) appears as one closed span, because what happens inside the partner's system is theirs to see.
* **Why a decision was made** - the `route_claim` span carries the policy decision and the rule that allowed it (Article {{n:security-permissions-policy}}).

Traces also feed the numbers people put on dashboards, such as requests per minute, error rate, response times, tokens and cost per feature, and tool failure rates. Set alerts on the ones that point to harm, such as a jump in policy denials, which is often the first sign of a prompt injection attempt (Article {{n:security-permissions-policy}}).

## Audit trails

A trace is for engineers working out what went wrong with a request. An audit trail is a permanent record for the organization, showing who did what, when, with which system, and what it decided. The two overlap, but they are kept differently.

* **What to record** - the user, the system and its version (model, prompt version, settings), tool calls and their arguments or a fingerprint of them, policy decisions, approvals and who gave them.
* **Retention** - long enough for disputes, audits and regulators in your sector, and no longer. Traces are often kept for days and audit records for years.
* **Integrity** - storage that can only be added to, and that the system being audited cannot edit.
* **Privacy** - prompt and response text is often the most sensitive data in the whole system. Redact, sample, or keep it separately with tighter access.

## Risk frameworks

Most organizations base their AI governance on a few public references. None of them is a checklist you can finish, and each is better read as a structure for deciding what matters for your own systems.

* **NIST AI Risk Management Framework** - from the US National Institute of Standards and Technology, organized around four activities, govern, map, measure and manage. Its Generative AI Profile (NIST AI 600-1, 2024) lists risks specific to generative AI and suggested actions. It is voluntary and widely used in the United States.
* **ISO/IEC 42001:2023** - an international standard for managing AI that a company can be certified against, similar to ISO 27001 for security. It is useful when customers ask for evidence that AI is governed.
* **OWASP Top 10 for LLM Applications** - the security checklist from Article {{n:security-permissions-policy}}.
* **EU AI Act** - European law, with obligations set by risk level and phased in from 2025. Some uses are prohibited, high-risk uses such as hiring, credit and critical infrastructure carry testing, documentation and human oversight duties, and general-purpose model providers have their own obligations. Dates for some obligations have been under revision, so check the current timeline with counsel.
* **Sector rules** - existing law in health, finance, employment and consumer protection still applies when the decision is made with AI.

## Governance in practice

The frameworks become real through a few concrete habits.

* **An inventory** - a list of every AI system in production, with what it does, who owns it, which models and data it uses, and its risk level. Most organizations find systems they did not know about the first time they build one.
* **Risk levels with matching sign-off** - an internal summarizer needs an owner and a review, while a system that affects someone's money, health, job or legal rights needs documented testing, human oversight, a named accountable person and periodic review.
* **Approved models per data class** - which models and providers may see public, internal, confidential and regulated data, and under which contract terms, including the provider's own retention.
* **Residency** - which country or region data is processed and stored in, for customers and regulators who care about that.
* **A path to yes** - a fast, clear way for teams to get a new use approved. When governance only blocks, people move to personal accounts, which is worse for everyone.

## Incident response

When an AI system does something wrong, the steps are the same as for any production incident, with one addition at the end.

1. **Contain** - switch the feature off, or to a safe mode such as "draft only, no actions."
2. **Find the trace** - from the user, the time or the output, find the request.
3. **Identify the cause** - the model, the prompt, the data it retrieved, a tool, a policy gap, or an injected instruction.
4. **Fix** - ship the fix through the release gate (Article {{n:model-upgrades-ai-devops}}).
5. **Add the case to the eval set** - so the same failure is caught before it ships again.
6. **Tell the people affected** - and the regulator, where rules require it.

## What can go wrong

Most of these are records that exist but do not help, or help the wrong people.

* **Logs full of sensitive prompts** - the monitoring system becomes the largest privacy risk in the company, so keep content off by default.
* **Traces that stop at the edge of your system** - the trace ID is not passed along, so MCP servers and partner agents are invisible.
* **Dashboards nobody reads** - numbers with no owner and no alert.
* **An inventory that is out of date** - systems launched without registering, models swapped without updating it.
* **Governance that blocks everything** - teams route around it with personal accounts and unapproved tools.

## Questions to think about

These questions apply the article to your own organization.

* **For your most important AI system,** could you show the full trace of a specific answer from last Tuesday?
* **Who is the named owner** of each AI system in production, and do they know it?
* **Where do prompts and responses end up today:** provider logs, your logs, a vendor's dashboard? Who can read them?
* **How long does it take** a team to get a new AI use approved, and do they use the path?

## Try it yourself

The [lab](lab.html) explores a recorded trace of the Article {{n:agentic-workflows}} agent run as a waterfall. Click spans to see their attributes, filter to model calls, tool calls or errors, find the failed tool call, and switch content recording and redaction on and off to see what lands in your tracing system.

The `code/` folder has `traced_agent.py`, which runs a short agent and emits OpenTelemetry-style spans as JSON, with content recording off by default and a redaction filter when it is on. It prints the trace as a waterfall. The README shows how to send the same spans to a real collector with the OpenTelemetry SDK.

## Next

Article {{n:decision-guide}} brings the series together, with a guide to choosing what to use when, from a single prompt to several agents working together, and where the lines of trust sit.

## References and further reading

These are the papers, standards and documentation behind this article. Papers come first, in order of publication.

* **NIST (2024)** - *Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile.* NIST AI 600-1.
* [OpenTelemetry semantic conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai)
* [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)
* **ISO/IEC 42001:2023** - *Information technology, Artificial intelligence, Management system.*
* [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/)
* [W3C Trace Context](https://www.w3.org/TR/trace-context/)
