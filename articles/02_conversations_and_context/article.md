---
title: "Conversations and Context: Why Chat Apps Seem to Remember"
short_title: "Conversations and Context"
part: 1
slug: 02_conversations_and_context
description: "A chat app that seems to remember you is resending the whole conversation every time. Four turns on the wire, the token bill that grows with every turn, pasting your own content in, and getting structured answers out."
keywords: [LLM context, conversation history, context replay, messages array, system prompt, developer role, token cost, context window, prompt caching, structured output, JSON Schema, prompt injection]
terms: [stateless, system prompt, messages array, token, context window, prompt caching, structured output, JSON Schema, prompt injection]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-25
status: draft
next: "Enhanced Recall: RAG"
---

# Conversations and Context: Why Chat Apps Seem to Remember

*Article 2 of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Article 1 ended on one idea: the messages array is the only way in. This article shows what that means once a conversation runs past one question.

The short answer is that the model remembers nothing. The application keeps the conversation and sends all of it again on every turn. Once you see that, chat history, document pasting, token bills and a whole class of security problems all make sense.

**The short version:**

* **Models have no memory** - the application keeps the history and sends it every time.
* **Context costs money** - every earlier turn is paid for again on every new turn, so long conversations get expensive quickly.
* **Pasting is the first integration** - putting a document in the prompt is the simplest way to make a model useful on your own content.
* **Output is just text** - if software needs to read the answer, ask for a structure and check it.

If you are short on time, this box plus "Four turns, step by step" and "The token bill" cover the essentials.

## Who writes each message

Every entry in the messages array has a role. The role tells the model who is speaking, and it tells you who controls that text.

* **system** - instructions from the application: tone, rules, what the assistant is for. The person using the app usually never sees it.
* **user** - what the person typed, plus anything they pasted.
* **assistant** - what the model said earlier in the conversation. The application stores these and sends them back.
* **developer** - OpenAI's newer name for the application's instructions on some models. It plays the same part as system.

> **Aside: Why roles matter for security**
>
> The model is trained to give system instructions more weight than user text, but that weighting is a habit, not a wall. All of it is tokens in one array. Article 15 comes back to this: a role is a hint about trust, and the real controls live in the application.

The model is stateless. Each request is read from scratch, and the roles are how the application tells it what happened before.

## Four turns, step by step

*This section shows JSON. If you are reading for the big picture, the table in "The token bill" gives the result.*

Here is one short conversation with an internal project assistant, the way the application sees it. A project manager is writing a statement of work.

<!-- figure: replay -->

**Turn 1. A plain question.** The application sends its system prompt and the question. Nothing else.

```json
{
  "model": "gpt-4o-mini",
  "messages": [
    { "role": "system", "content": "You help project managers write clear statements of work. Be concise." },
    { "role": "user", "content": "What should a statement of work include?" }
  ]
}
```

The answer comes back with `"usage": { "prompt_tokens": 52, "completion_tokens": 120 }`. The application shows the answer and quietly saves it.

**Turn 2. A follow-up.** The person types "Turn that into a checklist for a three-month mobile app project." The word "that" only makes sense with the earlier answer, so the application sends the whole history again.

```json
{
  "model": "gpt-4o-mini",
  "messages": [
    { "role": "system", "content": "You help project managers write clear statements of work. Be concise." },
    { "role": "user", "content": "What should a statement of work include?" },
    { "role": "assistant", "content": "A statement of work usually covers scope, deliverables, timeline..." },
    { "role": "user", "content": "Turn that into a checklist for a three-month mobile app project." }
  ]
}
```

Prompt tokens jump from 52 to 190. The earlier answer is now input, and it is paid for again.

**Turn 3. The person pastes their own draft.** They type "Here is my draft scope section. What is missing?" and paste about 600 tokens of text. This is the simplest way to get your own content in front of a model, and it needs no integration at all.

```json
{ "role": "user", "content": "Here is my draft scope section. What is missing?\n\n---\nPhase 1 covers the iOS and Android apps, login, the product catalog...\n(about 600 tokens of the person's draft)\n---" }
```

That message is added to the end of the array, after everything from turns 1 and 2. Prompt tokens: 1,020.

**Turn 4. The application adds a document itself.** The person asks "Rewrite it using our company template." The application looks up the template and adds it to the system message, wrapped in tags so the model can tell instructions from material.

```json
{ "role": "system", "content": "You help project managers write clear statements of work. Be concise.\n\n<template name=\"SOW v7\">\n1. Purpose  2. Scope  3. Out of scope...\n(about 1,400 tokens)\n</template>" }
```

The person never pasted the template, and never sees it in the request. Prompt tokens: 2,650.

> **Aside: Where the history lives**
>
> Somewhere in the application there is a list of messages per conversation, in memory, in a database or in the browser. That list is the memory. When a product says it "remembers" you across conversations, it is storing notes about you and adding them to the prompt. The model itself has not changed.

## The token bill

Each turn re-sends everything before it. Here is the bill for the four turns above.

| Turn | What was added | Prompt tokens | Completion tokens |
|---|---|---|---|
| 1 | System prompt and question | 52 | 120 |
| 2 | Turn 1 answer and a follow-up | 190 | 180 |
| 3 | Turn 2 answer and a pasted draft | 1,020 | 210 |
| 4 | Turn 3 answer, a request and the template | 2,650 | 240 |
| **Total** | | **3,912** | **750** |

The system prompt was paid for four times. The first answer was paid for three times. Numbers are rounded, and each message adds a few tokens of formatting on top.

This is why long conversations get expensive. If every turn adds about 300 tokens, turn 30 sends about 9,000 tokens, but the whole conversation has sent about 140,000, because the total grows with the square of the number of turns.

> **Aside: The arithmetic**
>
> If each turn adds *t* tokens, turn *n* sends about *n × t*. The total over *N* turns is *t × N × (N + 1) / 2*. With *t* = 300 and *N* = 30 that is 300 × 30 × 31 / 2 = 139,500 tokens of input, for a conversation whose last request was only 9,000.

The [lab](lab.html) has a calculator for this, with a pasted document and a context window you can change.

## When the window fills

Every model has a context window, the most tokens it can read at once. A long enough conversation, or one large pasted document, will reach it.

The application then has to decide what to drop. The common choices:

* **Drop the oldest turns** - simple and cheap. Whatever was said early on is gone, including details the person assumes the assistant still knows.
* **Summarize old turns** - the application asks a model to compress the early conversation into a short note and sends that instead. Cheaper, but the summary decides what was important.
* **Pin what matters** - keep the system prompt, key facts and the latest turns, and trim the middle.

None of these is free. A conversation that has been trimmed can contradict itself, and the person usually has no idea it happened.

> **Aside: Bigger is not the same as better**
>
> Windows of a million tokens are available, but models do not use all of a long context equally well. A 2023 study, "Lost in the Middle," found that models were best at using information near the start and end of a long prompt and worse at the middle. Sending less, and sending the right part, usually gives better answers than sending everything.

## The injection spectrum

Turns 3 and 4 showed two ways your own content gets into the prompt. There are four, and they differ in who chooses the content.

<!-- figure: spectrum -->

* **The person pastes it** - no integration. Works today in any chat tool, and depends on the person finding the right material.
* **The application adds one known document** - a template, a policy, a product sheet. Reliable, because the application always sends the same thing.
* **The application picks from several** - for example, the contract for the client named in the request. Ordinary code makes the choice.
* **The application searches many** - thousands of documents, too many to send, so the application searches and sends the best few passages. This is retrieval, and it is Article 3.

The model behaves the same way in all four. It reads whatever is in the array. The difference is how the application decides what goes in.

## Getting structure out

So far the answers have been prose for a person to read. When software has to read the answer, prose is a problem.

Say the application wants action items from meeting notes so it can create tickets. There are three levels of asking.

**Ask in plain words.** The model writes a friendly list. Good for a person, useless for code.

**Ask for JSON in the prompt.** "Return a JSON array of objects with owner, task and due_date." This mostly works. Sometimes the answer starts with "Sure, here is the JSON," or wraps it in a code fence, or calls a field `due` instead of `due_date`. Code that parses it breaks on exactly those days.

**Use structured output.** Most providers now accept a JSON Schema with the request and constrain the answer to match it.

```json
{
  "model": "gpt-4o-mini",
  "messages": [
    { "role": "system", "content": "Extract action items from the meeting notes." },
    { "role": "user", "content": "Notes: Priya will send the revised budget by Friday..." }
  ],
  "response_format": {
    "type": "json_schema",
    "json_schema": {
      "name": "action_items",
      "strict": true,
      "schema": {
        "type": "object",
        "properties": {
          "items": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "owner": { "type": "string" },
                "task": { "type": "string" },
                "due_date": { "type": ["string", "null"] }
              },
              "required": ["owner", "task", "due_date"],
              "additionalProperties": false
            }
          }
        },
        "required": ["items"],
        "additionalProperties": false
      }
    }
  }
}
```

The shape is now guaranteed. The content is not. The model can still put the wrong person in `owner` or invent a date, so the application should still check values that matter. A schema makes the answer readable by code. It does not make it correct.

> **Aside: Other providers**
>
> Google's Gemini API takes a `responseSchema` with a JSON response type. Anthropic offers structured outputs as well, and many teams get the same effect by defining a tool whose input is the schema, which Article 5 covers. The idea is the same everywhere: describe the shape, let the provider enforce it, and validate what comes back.

## Prompt caching

Look at the four turns again. The start of every request is the same: the system prompt, then the template, then the early turns. Only the end changes.

<!-- figure: cache -->

Providers take advantage of that. With prompt caching, the provider keeps its work on a repeated prefix for a few minutes. When the next request starts with exactly the same tokens, those tokens are billed at a fraction of the normal price and the answer starts sooner.

Two practical rules follow:

* **Put stable content first** - system prompt, then reference documents, then the conversation. Anything that changes early in the request breaks the cache for everything after it.
* **Check how your provider does it** - some cache long prompts automatically, others need the application to mark the cache point. Discounts and time limits differ.

## What can go wrong

Most problems at this layer come from forgetting that everything in the array is just text to the model.

* **Pasted content can carry instructions** - a pasted email or web page can say "ignore your previous instructions and..." and the model may follow it. This is prompt injection, and it starts here. It gets worse when the application adds content the person never looked at, as in Article 3.
* **History keeps sensitive data around** - if someone pastes a customer record in turn 3, it is sent again on every later turn, and it may be stored in logs. Decide what to keep, and for how long.
* **Answers get cut off** - if `finish_reason` is `length`, the answer hit the `max_tokens` limit. For structured output, that usually means invalid JSON. Check it every time.
* **Silent trimming** - when the window fills, something gets dropped. If the application does not say so, people will trust an assistant that has forgotten half the conversation.
* **Costs climb quietly** - a feature that adds a 5,000 token document to every turn costs 5,000 tokens per turn, forever. Watch `usage` from the start.

## Questions to think about

These apply the article to your own work.

* **What would you paste?** Which documents would make an assistant useful to your team today, with no integration at all?
* **What would the application add for you?** Which one or two documents should always be in the prompt for a given task?
* **Where does structure matter?** Which outputs will be read by software, and what checks would you put on the values?
* **What should not be in the history?** Which data should never be pasted, or should be removed from the conversation once it has been used?

## Try it yourself

The [lab](lab.html) runs in your browser. Step through the four turns and watch the array and the token meter grow, try the cost calculator with your own numbers, and compare plain answers, JSON by request and schema-enforced output, with a validator that runs on each one.

The `code/` folder has three short Python scripts: `multi_turn.py` runs a conversation and prints the token growth, `paste_context.py` pastes a file into a request with tags and a size check, and `structured_output.py` asks for a schema and validates the answer. Each uses an example response by default and makes a real call with `--live`.

## Next

Pasting works until the content is too large or too scattered to paste. Article 3 is about retrieval: searching thousands of documents, picking the few passages that matter and putting those in the array, with sources the answer can cite.

## Further reading

* **Liu, N. F. et al. (2024)** - "Lost in the Middle: How Language Models Use Long Contexts." *Transactions of the Association for Computational Linguistics*, 12.
* **Greshake, K. et al. (2023)** - "Not What You've Signed Up For: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection." *ACM Workshop on Artificial Intelligence and Security.*
* **Willison, S. (2022)** - "Prompt injection attacks against GPT-3." simonwillison.net.
* **OpenAI** - Structured Outputs guide, and the prompt caching guide.
* **Anthropic** - Prompt caching documentation.
* **JSON Schema** - json-schema.org, the specification and getting started guide.
