---
title: "Governance and Observability: Knowing What Your AI Did and Why"
short_title: "Governance and Observability"
part: 5
slug: 17_governance_observability
description: "In production you cannot watch the wire by hand. Traces with the OpenTelemetry generative AI conventions record what every model call, tool call and agent hop did. Governance turns those records into owners, approvals, audit trails and incident response, mapped to NIST AI RMF, ISO 42001, OWASP and the EU AI Act."
keywords: [AI observability, OpenTelemetry, GenAI semantic conventions, gen_ai attributes, LLM tracing, AI audit trail, AI governance, NIST AI RMF, ISO 42001, EU AI Act, AI incident response, PII redaction]
terms: [trace, span, OpenTelemetry, MCP, A2A, eval, prompt injection]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
next: "Summary and Decision Guide"
---

# Governance and Observability: Knowing What Your AI Did and Why

*Article 17 of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Every article so far has shown the messages on the wire. In production, nobody watches the wire by hand. Thousands of requests an hour pass through models, tools, MCP servers and other agents, and the one that went wrong last Tuesday is the one someone will ask about.

Observability is how you record what happened. Governance is how the organization uses those records: to decide which AI systems may run and on what data, to answer "what happened and why?", and to fix things when the answer is bad. They belong in one article because each is useless without the other.

**The short version:**

* **Trace every request** - one trace from the person's question to the final answer, with a span for each model call, tool call and hop.
* **Use the standard** - OpenTelemetry and its generative AI conventions, so any tool can read your traces.
* **Record content with care** - prompts contain personal data. Content is off by default for good reason.
* **Name owners and approvals** - every AI system has an owner, a risk level and a sign-off that matches it.
* **Close the loop** - every incident becomes a trace you can find, a fix, and a new eval case.

If you are short on time, this box plus "What a trace tells you" and "Governance in practice" cover the essentials.

## Traces and spans

Observability for AI uses the same building blocks as for any distributed system.

* **Trace** - one request, end to end, identified by a trace ID.
* **Span** - one timed step inside it: a model call, a tool call, a retrieval, an MCP request, a hop to another agent. Spans nest, so a tool call sits inside the agent run that made it.
* **Attributes** - key-value facts about a span: which model, how many tokens, which tool, whether it failed.
* **Context propagation** - the trace ID travels with each request to other services, so their spans join the same trace. MCP carries it in `params._meta` (Article 6). HTTP carries it in a `traceparent` header.

<!-- figure: tracetree -->

## OpenTelemetry for AI

OpenTelemetry is the open standard for traces, metrics and logs, supported by every major observability vendor and cloud. Its generative AI semantic conventions define common names for model and agent operations, so a span from any provider or framework looks the same in any tool.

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

Here is one span from the Article 11 agent run, exported as JSON. It describes the third model call: which model, how long, how many tokens and why it stopped. It does not contain the prompt.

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

The lab's trace of the claims agent has seventeen spans over 24.8 seconds. Read as a waterfall, it answers questions that are hard to answer any other way.

* **Where the time went** - 8.7 seconds in seven model calls, and 10 seconds in one tool call that timed out waiting for an SMS gateway.
* **What failed and what happened next** - the `ask_claimant` span has `error.type: timeout`, and the next spans show the agent retrying successfully.
* **What it cost** - about 18,000 input tokens, summed from the model spans.
* **Who else was involved** - an MCP span from the policy server joined the trace because the trace context traveled with the request. A hop to a partner's agent over A2A appears as one opaque span, because the partner's internals are theirs.
* **Why a decision was made** - the `route_claim` span carries the policy decision and the rule that allowed it (Article 15).

From traces come the metrics people put on dashboards: requests per minute, error rate, latency percentiles, tokens and cost per feature, tool failure rates. Alert on the ones that indicate harm, such as a jump in policy denials, which is often the first sign of a prompt injection attempt.

## Audit trails

A trace is for engineers debugging a request. An audit trail is for the organization answering who did what, when, with which system, and what it decided. They overlap, and they are kept differently.

* **What to record** - the user, the system and its version (model ID, prompt version, config), tool calls and their arguments or a hash of them, policy decisions, approvals and who gave them.
* **Retention** - long enough for disputes, audits and regulators in your sector, and no longer. Traces are often kept for days. Audit records for years.
* **Integrity** - append-only storage that the system being audited cannot edit.
* **Privacy** - prompt and response text is often the most sensitive data in the whole system. Redact, sample, or keep it separately with tighter access.

## Risk frameworks

Most organizations map their AI governance to a few public references. None of them is a checklist you can finish. Each is a structure for deciding what matters for your systems.

* **NIST AI Risk Management Framework** - four functions: govern, map, measure and manage. Its Generative AI Profile (NIST AI 600-1, 2024) lists risks specific to generative AI and suggested actions. Voluntary, and widely used in the United States.
* **ISO/IEC 42001:2023** - a certifiable management system standard for AI, in the style of ISO 27001 for security. Useful when customers ask for evidence that AI is governed.
* **OWASP Top 10 for LLM Applications** - the security checklist from Article 15.
* **EU AI Act** - law, with obligations set by risk level, phased in from 2025. Some uses are prohibited, high-risk uses such as hiring, credit and critical infrastructure carry testing, documentation and human oversight duties, and general-purpose model providers have their own obligations. Dates for some obligations have been under revision, so check the current timeline with counsel.
* **Sector rules** - existing law in health, finance, employment and consumer protection still applies when the decision is made with AI.

## Governance in practice

The frameworks become real through a few concrete habits.

* **An inventory** - a list of every AI system in production: what it does, who owns it, which models and data it uses, and its risk level. Most organizations discover systems they did not know about the first time they build one.
* **Risk levels with matching sign-off** - an internal summarizer needs an owner and a review. A system that affects someone's money, health, job or legal rights needs documented testing, human oversight, a named accountable person and periodic review.
* **Approved models per data class** - which models and providers may see public, internal, confidential and regulated data, and under which contract terms, including the provider's own retention.
* **Residency** - where data is processed and stored, for customers and regulators who care.
* **A path to yes** - a fast, clear way for teams to get a new use approved. Governance that only blocks pushes people to personal accounts, which is worse for everyone.

## Incident response

When an AI system does something wrong, the steps are the same as for any production incident, with one addition at the end.

1. **Contain** - switch the feature off, or to a safe mode such as "draft only, no actions."
2. **Find the trace** - from the user, the time or the output, find the request.
3. **Identify the cause** - the model, the prompt, the data it retrieved, a tool, a policy gap, or an injected instruction.
4. **Fix** - and ship the fix through the release gate (Article 16).
5. **Add the case to the eval set** - so the same failure is caught before it ships again.
6. **Tell the people affected** - and the regulator, where rules require it.

## What can go wrong

* **Logs full of sensitive prompts** - an observability system that becomes the largest privacy risk in the company. Keep content off by default.
* **Traces that stop at the boundary** - no context propagation, so MCP servers and partner agents are invisible.
* **Dashboards nobody reads** - metrics without an owner or an alert.
* **An inventory that is out of date** - systems launched without registering, models swapped without updating it.
* **Governance that blocks everything** - teams route around it with personal accounts and unapproved tools.

## Questions to think about

These apply the article to your own organization.

* **For your most important AI system,** could you show the full trace of a specific answer from last Tuesday?
* **Who is the named owner** of each AI system in production, and do they know it?
* **Where do prompts and responses end up today:** provider logs, your logs, a vendor's dashboard? Who can read them?
* **How long does it take** a team to get a new AI use approved, and do they use the path?

## Try it yourself

The [lab](lab.html) explores a recorded trace of the Article 11 agent run as a waterfall. Click spans to see their attributes, filter to model calls, tool calls or errors, find the failed tool call, and switch content recording and redaction on and off to see what lands in your tracing system.

The `code/` folder has `traced_agent.py`, which runs a short agent and emits OpenTelemetry-style spans as JSON, with content recording off by default and a redaction filter when it is on. It prints the trace as a waterfall. The README shows how to send the same spans to a real collector with the OpenTelemetry SDK.

## Next

Article 18 brings the series together: a decision guide for what to use when, from a single prompt to multi-agent systems, and where the trust boundaries sit.

## Further reading

* [OpenTelemetry semantic conventions for generative AI](https://github.com/open-telemetry/semantic-conventions-genai)
* [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)
* **NIST (2024)** - *Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile.* NIST AI 600-1.
* **ISO/IEC 42001:2023** - *Information technology, Artificial intelligence, Management system.*
* [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/)
* [W3C Trace Context](https://www.w3.org/TR/trace-context/)
