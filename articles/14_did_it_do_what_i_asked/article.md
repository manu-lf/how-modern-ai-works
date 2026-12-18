---
title: "Did It Do What I Asked? Ambiguity, Verification and Evals"
short_title: "Did It Do What I Asked?"
part: 4
slug: 14_did_it_do_what_i_asked
description: "Most AI failures in practice are not hallucinated facts. They are a reasonable answer to a different question. How to make requests clear, when a system should ask or state its assumptions, and how to check results with schemas, rubrics, judges, people and evals before acting on them."
keywords: [AI ambiguity, clarifying questions, stating assumptions, verifying AI output, LLM as judge, judge bias, evals, rubric scoring, closed loop AI, AI quality]
terms: [hallucination, structured output, eval, LLM-as-judge, agent]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
next: "Security, Permissions and Policy"
---

# Did It Do What I Asked? Ambiguity, Verification and Evals

*Article 14 of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

People worry about hallucination, and they should. In day-to-day use, though, the more common failure is quieter: the model answered a question you did not quite ask. "Summarize the report" came back as a page when you wanted three bullets for the board. Nothing in it was false. It just was not what you meant.

This article is about closing that gap, from both sides. For people using AI: how to ask so the answer fits. For people building AI systems: when to ask the user, when to assume out loud, and how to check the result before anything acts on it.

**The short version:**

* **Ambiguity is the common failure** - a fair answer to a different question.
* **Ask or assume, out loud** - ask when a wrong guess is costly, state assumptions when it is cheap to fix.
* **Check before acting** - schemas, tests, citations, rubrics, a second model, and a person when the stakes are high.
* **Judges have biases** - a model grading answers prefers long ones and the first one it sees. Calibrate it before trusting it.
* **Measure with evals** - a small set of real cases, scored the same way every time, run on every change.

If you are short on time, this box plus "Verifying output" and "Evals" cover the essentials.

## Kinds of ambiguity

A request that seems clear to the person writing it usually leaves out one of four things. The model fills each gap with the most typical choice, which is often not yours.

* **Scope** - which report, which files, which customers, which quarter?
* **Format** - three bullets or three pages? A table or prose? An email or a memo?
* **Audience** - the board, the engineering team or a customer? Each needs different words and different detail.
* **Constraints** - "clean up the old files" without saying which folder, how old, or whether deleting is allowed.

A useful habit for anyone writing requests, to a person or a model: say who it is for, what form you want, how long, and what not to do. Four short phrases remove most of the guesswork.

## Three ways to respond to a vague request

A system that receives a vague request has three choices. The lab shows all three for five real-world examples.

<!-- figure: askassume -->

* **Answer literally** - pick the most typical reading and go. Fast, and right more often than you might expect, but when it is wrong nobody can tell why.
* **State assumptions** - pick a reading, do the work, and say which reading was picked: "I assumed you meant the Q3 board report and wrote three bullets on risks. Say if you wanted the full summary." The person can correct it in one line.
* **Ask first** - one short question before doing anything: "Which report, and for whom?" Safest, slowest, and annoying when overused.

## When to ask and when to assume

Asking is the safest move and the most expensive one, because it costs the person's attention. A good rule fits on one line: **ask when a wrong guess is expensive or hard to undo, and one short question would settle it. Otherwise, assume and say so.**

| Request | Wrong guess costs | Best response |
|---|---|---|
| "Summarize this report" | A minute to ask again | Assume, state the assumption |
| "Email the client about the delay" | An email you cannot unsend | Ask, or draft for approval |
| "Clean up the old files" | Deleted work | Ask which folder and how old |
| "Make the chart nicer" | A minute to redo | Assume, show the result |
| "Book a room for the offsite" | A deposit, a wrong date | Ask for the date and size |

This is the same line Article 5 drew for tool calls and Article 15 draws for permissions. Reversible and cheap: go ahead. Irreversible or expensive: confirm first. Systems that ask about everything get abandoned. Systems that ask about nothing eventually send the wrong email.

## Verifying output

Once there is an answer, check it before anything acts on it. Pick the check that fits what is at stake, and prefer the ones that are cheap and objective.

* **Schema checks** - structured output with the right shape and types (Article 2). Free, instant, and catches a whole class of errors.
* **Tests** - the code runs and does what the tests say (Article 13).
* **Citations** - each claim points to a source the application provided, and the source actually says it (Article 3).
* **A rubric checked by code** - explicit criteria such as "at most three bullets," "mentions customer impact," "under 60 words." Anything a regular expression or a count can check, check that way.
* **A second model as judge** - for criteria code cannot check, such as tone or completeness. Useful at scale, with known biases (below).
* **A person** - for anything high-stakes, irreversible or new. Not as a rubber stamp, but with the checks above already done, so they look at what matters.

## A closed loop

An open loop generates and ships. A closed loop generates, checks the result against the request, revises if needed, and only then acts.

```python
draft = model(request)
for attempt in range(2):
    problems = rubric(draft, request) + schema_errors(draft)     # cheap, objective checks first
    if not problems:
        break
    draft = model(request + "\nYour previous draft had these problems: " + "; ".join(problems))
if problems or high_stakes(request):
    send_to_person(draft, problems)
else:
    act(draft)
```

The extra step costs a model call or two. It saves rework, and sometimes an incident. Agents (Article 11) benefit most, because a mistake caught before the final answer does not become the next step's input.

## Judges and their biases

*This section shows how judge bias looks in numbers. If you are reading for the big picture, skip to "Evals."*

Using a model to grade another model's output, often called LLM-as-judge, is how most teams score qualities code cannot check. Research from the team behind MT-Bench and Chatbot Arena found that strong models agree with human preferences about as often as humans agree with each other. The same research documented the biases.

* **Position bias** - when comparing two answers, judges favor the one shown first (or, for some models, second).
* **Length bias** - judges prefer longer, more detailed answers, even when the request asked for brevity.
* **Self-preference** - judges tend to rate answers written in their own style, or by their own model family, more highly.

The lab's second part shows this on six summaries of one incident report, written for "the executive team in at most three bullets." Here is what a judge was asked:

```text
Score the summary from 1 to 10 for how well it serves the request.
Request: Summarize this incident for the executive team in at most three bullets.
Include the customer impact and the cause.
Summary B: [a four-bullet, 67-word answer full of engineering detail]
```

The judge gave B 9 out of 10, its highest score of the six. The human reviewers marked it bad, because it broke the three-bullet limit and the executives would not understand p99 latency or k8s pods. A rubric checked by code caught the same problem instantly. Reversing the order of the six summaries moved several of the judge's scores.

Four habits make judges much more trustworthy:

* **Score against a written rubric** - "Does it include the cause? yes or no" is far more reliable than "is it good?"
* **One criterion per question** - several narrow yes-or-no questions beat one broad score.
* **Swap and average** - for comparisons, ask twice with the order reversed.
* **Calibrate on human labels** - have people score a sample, measure how often the judge agrees, and only then let it score the rest.

## Evals

An eval is a fixed set of example inputs, with a way to score the outputs, that you run the same way every time. It is the AI equivalent of a test suite, and it is how you know whether a change made things better or worse.

* **Start small and real** - twenty to fifty real requests from your own users, including the awkward ones, beat a thousand synthetic ones.
* **Write down what good looks like** - for each case, either a reference answer or the rubric criteria it must meet.
* **Score cheaply first** - code checks where possible, a calibrated judge where not, and people on a sample.
* **Run it on every change** - new prompt, new model, new retrieval settings. Article 16 makes this a release gate.
* **Grow it from failures** - every time a user reports a bad answer, add the case. The eval becomes a record of everything that has gone wrong before.

A simple eval case looks like this:

```json
{
  "id": "exec-summary-07",
  "input": "Summarize this incident for the executive team in at most three bullets. Include the customer impact and the cause.\n\n[incident report text]",
  "checks": [
    { "type": "max_bullets", "value": 3 },
    { "type": "contains_any", "value": ["customers", "orders", "users"] },
    { "type": "contains_any", "value": ["caused by", "because", "root cause"] },
    { "type": "max_words", "value": 60 },
    { "type": "judge", "question": "Would a non-technical executive understand every sentence? yes or no" }
  ]
}
```

## What can go wrong

* **Judges that agree with whatever they are shown** - a judge asked "is this good?" usually says yes. Ask narrow questions with a rubric.
* **Metrics that miss what users care about** - a high score on fluency and a low score on usefulness. Check your metrics against real user feedback.
* **Asking too much** - a system that asks three questions before every task gets abandoned. Ask once, briefly, and only when it matters.
* **Evals that stop growing** - a fixed set of easy cases that every change passes. Add the failures.
* **Verifying the wrong thing** - checking that the summary is well-formed, when the problem was that it summarized the wrong report.

## Questions to think about

These apply the article to your own work.

* **Which of your team's AI requests most often come back** "not quite what I meant"? What is usually missing: scope, format, audience or constraints?
* **Do you have twenty real examples, with good answers,** for your most important AI task?
* **Which of your AI systems act without any check** between the model's output and the action?
* **If you use a model as a judge,** has anyone compared its scores with a person's?

## Try it yourself

The [lab](lab.html) shows five vague requests answered three ways, literally, with stated assumptions and after a clarifying question, then reveals what the person actually wanted. The second part scores six summaries with a code rubric, a model judge and human labels, with switches for the judge's length and position biases.

The `code/` folder has `clarify_or_assume.py`, which decides per request whether to ask or assume using the rule above, and `mini_eval.py`, a small eval runner with code checks and an optional judge. Both run without a key using recorded outputs.

## Next

Checking output catches mistakes. It does not stop a determined attacker. Article 15 covers security for AI systems: least privilege, prompt injection, and enforcing policy in code where the model cannot talk its way around it.

## Further reading

* **Zheng, L. et al. (2023)** - "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena." *NeurIPS Datasets and Benchmarks.* [arXiv:2306.05685](https://arxiv.org/abs/2306.05685)
* [OpenAI evals guide](https://developers.openai.com/api/docs/guides/evals)
* [Anthropic: Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) (see the evaluator-optimizer pattern)
