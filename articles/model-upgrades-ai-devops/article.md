---
title: "Model Upgrades and AI DevOps: Shipping Changes to a System You Did Not Write"
short_title: "Model Upgrades and AI DevOps"
slug: model-upgrades-ai-devops
description: "The model underneath your system will change, through new versions, retirements and silent shifts behind aliases. Treat models, prompts, tools and indexes as part of the release, gate every change on evals, and roll out in stages with a fast way back."
keywords: [LLMOps, AI DevOps, model upgrade, model deprecation, regression evals, eval gate, canary release, shadow testing, AI gateway, model routing, prompt versioning, batch API]
terms: [eval, canary release, shadow testing, model gateway, prompt caching, agent]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
---

# Model Upgrades and AI DevOps: Shipping Changes to a System You Did Not Write

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Most software only changes when you change it. AI systems can also change when the provider ships a new model, retires an old one, or adjusts how a model behaves behind a name you never changed. A prompt edit that "obviously" helps one case can quietly break three others that nobody looked at.

DevOps is the practice of building, testing and releasing software in a steady, repeatable way. AI DevOps, sometimes called LLMOps, applies it to AI systems. It means knowing what is running in production, testing every change against real cases, releasing in stages, and being able to undo a change in minutes. Most of it is ordinary release practice, applied to parts that do not behave like ordinary code.

**The short version:**

* **Everything is part of the release** - the model, prompts, tool definitions, retrieval index and settings.
* **Pin versions** - name an exact, dated model version rather than a general name that the provider can move to a newer model.
* **Gate on evals** - run the eval set (Article {{n:did-it-do-what-i-asked}}) on every change and block anything that makes important cases worse.
* **Roll out gradually** - try a change quietly, then on a few users, then everyone, with a tested way back.
* **Route through a gateway** - one place for backup models, budgets and logs.

If you are short on time, this box plus "The release gate" and "What can go wrong" cover the essentials.

## What changes

Five things can change what an AI feature produces, and none of them is ordinary application code.

* **The model** - a new version you choose, a retirement you did not choose, or an update behind a general model name.
* **Prompts** - system prompts, templates and the worked examples included in them (Article {{n:conversations-and-context}}).
* **Tools** - names, descriptions and schemas (Article {{n:tool-calling}}). A reworded tool description can change which tool the model picks.
* **Retrieval** - the index, the size of the text pieces, and the embedding model that turns text into searchable numbers (Article {{n:rag}}). Switching to a new embedding model changes every search result.
* **Settings** - temperature (how much randomness the model uses when picking tokens), maximum length, reasoning effort, structured output mode.

Model retirements deserve special attention. Providers retire older models on a published schedule, usually with a few months' notice, and the replacement rarely behaves identically. Both OpenAI and Anthropic keep pages listing retirement dates, and someone on your team should be responsible for reading them.

## Versioning everything

The first step is knowing exactly what is running, which takes three habits.

* **Pinned model IDs** - a dated version such as `gpt-4o-2024-08-06`, rather than the general name `gpt-4o`, which the provider can point at a newer version. That way you upgrade on purpose, after an eval run, rather than when the provider decides.
* **Prompts in version control** - reviewed like code, with eval results attached to the change.
* **Config as code** - one settings file per feature that says which model, prompt version, tools and index it uses. Changing any of them is a tracked, reviewed change like any other code.

```yaml
# features/support_triage.yaml
model: gpt-4o-2024-08-06            # pinned snapshot, retirement date tracked in the release calendar
fallback_model: claude-sonnet-4-5-20250929
prompt: prompts/support_triage/v12.md
tools: [lookup_order, create_ticket]
retrieval: { index: help-center-2026-11, embedding: text-embedding-3-small, top_k: 4 }
settings: { temperature: 0, max_tokens: 400, response_format: TriageResult/v3 }
eval_set: evals/support_triage/   # 12 cases, 4 marked critical
```

## The release gate

The eval set from Article {{n:did-it-do-what-i-asked}} becomes a gate in the release pipeline, the automated steps every change goes through before it reaches users. Every change to any of the five things above runs the eval, and the change ships only if it passes these checks.

<!-- figure: releasepipe -->

* **An overall pass rate** - for example, at least 85 percent of cases pass.
* **Zero regressions on critical cases** - cases marked critical, such as "prompt injection in the body" or "two order numbers in one email," must not go from pass to fail, whatever the overall score.
* **Cost and latency limits** - the candidate must not cost more than, say, 1.2 times the current version, or be noticeably slower.
* **Read the differences** - the gate reports which cases changed, both newly passing and newly failing, since a score that stays at 83 percent can hide two fixes and two new failures.

The lab's gate compares the current configuration with four candidates on twelve cases from a support email extractor. One result is worth a close look. The candidate that is a newer, cheaper and faster model passes 11 of 12 cases, up from 10, yet fails a critical one, "amount with currency symbol after." The release rule blocks it, because a better overall score does not make up for a critical failure.

## A gate in CI

*This section shows a pipeline configuration. If you are reading for the big picture, skip to "Rollout."*

A gate is just a script that reports failure when a check fails, so any CI system, the service that automatically tests each proposed change, can run it. Here is a GitHub Actions job that runs the eval on every pull request that touches a prompt, a feature config or the eval set itself:

```yaml
name: eval-gate
on:
  pull_request:
    paths: ["prompts/**", "features/**", "evals/**"]
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: python tools/eval_gate.py --feature support_triage --min-pass 0.85 --no-critical-regressions --max-cost 1.2
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
      - uses: actions/upload-artifact@v4
        with: { name: eval-report, path: eval_report.md }
```

The report the script writes lists each case, before and after, so the reviewer sees exactly what the change did:

```text
support_triage: candidate prompt v13 vs current v12
pass rate      10/12 -> 9/12        FAIL (min 85%)
critical       E04 Two order numbers in one email: pass -> FAIL
newly passing  E05 Email in Spanish
newly failing  E03 Refund request, angry, all caps; E04 (critical)
cost           0.90x   latency p50 1.6s
GATE: BLOCKED
```

Model outputs vary from run to run, so a single run of a small eval can flip a case by chance. Run each case a few times with the settings production uses, or turn the randomness off (temperature zero) for the gate, and treat a case as failing only if it fails consistently.

## Rollout

Passing the gate means the change is good on the cases you thought of, and real users will bring cases you did not. So release in stages.

* **Shadow** - the new version runs on real traffic alongside the current one. Its answers are recorded and compared but not shown to anyone, so it costs double for a while and finds problems without affecting users.
* **Canary** - named after the canaries miners once carried to detect bad air. A small share of users, such as 5 percent, gets the new version. Error rates, user feedback and escalations are compared with the current version, and the share grows in steps of 5, 25, 50 and 100 percent.
* **Automatic rollback** - if the canary's error rate goes over a threshold you set in advance, traffic returns to the current version without waiting for a meeting.
* **A/B tests** - for changes where "better" means a result for users, such as fewer follow-up questions or more resolved tickets, run both versions side by side long enough to measure the difference.

A rollback should be one configuration change that someone has actually practiced. If rolling back requires a code deployment, it will be slow at the moment speed matters most.

## Gateways and routing

A model gateway is a single entry point for every model call in the company. Teams call the gateway, and the gateway calls the providers. Open-source projects, commercial products and the major cloud platforms all offer one, and it handles several jobs in one place.

* **Fallbacks** - if one provider is down or limiting how many requests it accepts, send requests to another model that passed the same eval.
* **Budgets and limits** - per team, per feature and per day, so a runaway agent cannot spend the quarter's budget overnight.
* **Routing by difficulty** - easy requests go to a small, cheap model and hard ones to a large model, decided by simple rules or a small model that sorts requests.
* **One place to log** - every call, with feature, model, tokens, cost and latency (how long the answer took). That log feeds Article {{n:governance-observability}}.
* **Key management** - the gateway holds the provider keys, so individual teams never need them.

## Cost and latency

Model prices fall quickly, but usage tends to grow faster. Four levers make the largest difference to cost and speed.

* **Prompt caching** - when requests share a long, unchanging start, such as a system prompt and tool definitions, providers charge much less for the repeated part and answer faster (Article {{n:conversations-and-context}}). Put stable content first.
* **Batch APIs** - work that can wait hours, such as sorting a day's emails overnight, can be sent through providers' batch services at about half price.
* **Smaller models for easy steps** - a step that sorts or pulls out information often runs as well on a small model at a fraction of the cost, and the gate tells you whether it does.
* **Shorter contexts** - fewer retrieved passages, trimmed tool results, and summarizing older steps for agents (Article {{n:agentic-workflows}}). A token saved in a shared part of the prompt is saved on every call.

For agents, watch the cost of a whole task rather than of a single call. A change that adds one step to an agent loop can raise the bill by far more than one call's worth, because every later step resends a longer context (Article {{n:agentic-workflows}}).

## From prompt to production

Most AI features follow the same path, and skipping stages is where surprises come from.

1. **A prompt that works in a chat window** - promising, but it proves very little.
2. **A script with real examples** - twenty real inputs, run through the API, outputs read by a person.
3. **An eval set** - those examples with expected results and checks, scored automatically.
4. **A gated pipeline** - config as code, eval in CI, staged rollout.
5. **Monitored production** - traces, cost, feedback and new failure cases flowing back into the eval set.

## What can go wrong

These are the failures teams run into most often.

* **A quiet model update** - a general model name moves to a new version, outputs shift, and nobody notices for weeks. Pin versions, and run the eval on a schedule even when nothing changed on your side. The lab's last candidate shows this case.
* **Prompt edits with no tests** - "be more concise" fixes one complaint and breaks the handling of angry customers and multiple order numbers.
* **Retirement deadlines** - a model is retired, the replacement behaves differently, and the migration is done in a hurry the week before.
* **Evals that are too easy** - every candidate passes, so add the cases production keeps failing.
* **Agent cost spikes** - a prompt change that makes an agent more thorough doubles its average steps.

## Questions to think about

These questions apply the article to your own systems.

* **Which model versions are in production today,** are any of them general names that can move, and when are they scheduled for retirement?
* **If a prompt changed yesterday,** how would you know which answers it affected?
* **How long would a rollback take** right now, and has anyone done one?
* **Who would notice** if your AI spend doubled next week?

## Try it yourself

The [lab](lab.html) runs a release gate on twelve recorded eval cases for a support email extractor. Pick a candidate (a newer model, a "more concise" prompt, a small model, or an alias update you did not ask for), set the thresholds and see whether it ships and which cases changed. The second part steps a candidate through a canary rollout with automatic rollback.

The `code/` folder has `eval_gate.py`, a gate script that compares a candidate with the current configuration, writes a report and exits with a failure code, ready to drop into CI. It uses recorded results by default, and `--live` runs the cases against real models.

## Next

Once AI is in production, someone will ask what it did and why. Article {{n:governance-observability}} covers governance and observability, including detailed records of each step a system took, audit trails, and the frameworks regulators and auditors use.

## References and further reading

These are the papers, standards and documentation behind this article. Papers come first, in order of publication.

* **Sato, D., Wider, A. and Windheuser, C. (2019)** - "Continuous Delivery for Machine Learning." *martinfowler.com.*
* [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations)
* [Anthropic model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations)
* [OpenAI evals guide](https://developers.openai.com/api/docs/guides/evals)
