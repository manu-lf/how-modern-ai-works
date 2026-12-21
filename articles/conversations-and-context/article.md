---
title: "Conversations and Context: Why Chat Apps Seem to Remember"
short_title: "Conversations and Context"
slug: conversations-and-context
description: "A chat app that seems to remember you is sending the whole conversation again every time. Four turns of a conversation as the app sends them, the token count that grows with every turn, pasting your own content in, and getting answers back in a form software can read."
keywords: [LLM context, conversation history, context replay, messages array, system prompt, developer role, token cost, context window, prompt caching, structured output, JSON Schema, prompt injection]
terms: [stateless, prompt, system prompt, messages array, token, context window, prompt caching, structured output, JSON, JSON Schema, prompt injection]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-25
status: draft
---

# Conversations and Context: Why Chat Apps Seem to Remember

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Article {{n:backstory}} ended on one idea. Everything a model reads arrives in the messages array, the list of messages an application sends with each request, and the model keeps nothing between requests. This article looks at what that means once a conversation goes past a single question.

The model itself remembers nothing. The application, the app or website around the model, keeps the conversation and sends all of it again on every turn. That one fact explains a lot of what follows, including how chat history works, how pasting a document helps, why the bill grows as a conversation goes on, and where a whole class of security problems comes from.

**The short version:**

* **The model keeps nothing between requests** - in the examples here, the application keeps the history and sends it back every time.
* **Context costs money** - unless the application trims the history or the provider caches it, every earlier turn is paid for again on every new turn, so long conversations get expensive quickly.
* **Pasting is the simplest way in** - putting a document in the prompt is the easiest way to make a model useful on your own content, with no other software needed.
* **The answer is just text** - if software needs to read the answer, ask for a fixed structure and check what comes back.

If you are short on time, this box plus "Four turns, step by step" and "The token bill" cover the essentials.

## Who writes each message

Every message in the list has a role, a label saying who it came from. The role helps the model follow the conversation, and it tells you who controls that piece of text.

* **system** - instructions from the application: tone, rules, what the assistant is for. The person using the app usually never sees it.
* **user** - what the person typed, plus anything they pasted.
* **assistant** - what the model said earlier in the conversation. The application stores these and sends them back.
* **developer** - OpenAI's newer name for the application's instructions on some models. It plays the same part as system.

Taken together, all of the text sent to the model is called the prompt. The system message is the part of the prompt the application writes, and the user message is the part the person writes.

> **Aside: Why roles matter for security**
>
> The model is trained to give system instructions more weight than user text, but that is a learned habit rather than a hard rule. In the end it is all tokens in one list. Article {{n:security-permissions-policy}} comes back to this. A role is a hint about how much to trust a message, and the real controls have to live in the application.

The model is stateless, meaning it keeps nothing from one request to the next. Each request is read from scratch, and the earlier messages and their roles are how the application tells it what happened before.

## Four turns, step by step

*This section shows the actual requests, written in JSON as in Article {{n:backstory}}. If you are reading for the big picture, the table in "The token bill" gives the result.*

Here is one short conversation with an internal project assistant, the way the application sees it. A project manager is writing a statement of work, the document that sets out what a project will deliver.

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

Prompt tokens, the tokens sent to the model, go from 52 to 190. The earlier answer is now part of what gets sent, and it is paid for again.

**Turn 3. The person pastes their own draft.** They type "Here is my draft scope section. What is missing?" and paste about 600 tokens of text. This is the simplest way to get your own content in front of a model, and it needs no extra software at all.

```json
{ "role": "user", "content": "Here is my draft scope section. What is missing?\n\n---\nPhase 1 covers the iOS and Android apps, login, the product catalog...\n(about 600 tokens of the person's draft)\n---" }
```

That message is added to the end of the array, after everything from turns 1 and 2. Prompt tokens: 1,020.

**Turn 4. The application adds a document itself.** The person asks "Rewrite it using our company template." The application looks up the template and adds it to the system message, wrapped in labels (tags) so the model can tell the instructions apart from the reference material.

```json
{ "role": "system", "content": "You help project managers write clear statements of work. Be concise.\n\n<template name=\"SOW v7\">\n1. Purpose  2. Scope  3. Out of scope...\n(about 1,400 tokens)\n</template>" }
```

The person never pasted the template, and never sees it in the request. Prompt tokens: 2,650.

> **Aside: Where the history lives**
>
> Somewhere in the application there is a list of messages for each conversation, kept in memory, in a database or in the browser. That list is what people experience as memory. When a product says it "remembers" you across conversations, it is storing notes about you and adding them to the prompt. The model itself has not changed.

## The token bill

Each turn sends everything before it again. Here is the token count for the four turns above.

| Turn | What was added | Prompt tokens | Completion tokens |
|---|---|---|---|
| 1 | System prompt and question | 52 | 120 |
| 2 | Turn 1 answer and a follow-up | 190 | 180 |
| 3 | Turn 2 answer and a pasted draft | 1,020 | 210 |
| 4 | Turn 3 answer, a request and the template | 2,650 | 240 |
| **Total** | | **3,912** | **750** |

The system prompt was paid for four times. The first answer was paid for three times. Numbers are rounded, and each message adds a few tokens of formatting on top.

This is why long conversations get expensive. If every turn adds about 300 tokens, turn 30 sends about 9,000 tokens, but by then the whole conversation has sent about 140,000. The total grows much faster than the conversation does, roughly with the square of the number of turns.

> **Aside: The arithmetic**
>
> If each turn adds *t* tokens, turn *n* sends about *n × t*. The total over *N* turns is *t × N × (N + 1) / 2*. With *t* = 300 and *N* = 30 that is 300 × 30 × 31 / 2 = 139,500 tokens of input, for a conversation whose last request was only 9,000.

In the [lab](lab.html) you can try to bring down the bill for a conversation like this one.

## When the window fills

As Article {{n:backstory}} described, every model has a context window, the most tokens it can read at once. A long enough conversation, or one large pasted document, will reach it.

The application then has to decide what to leave out. These are the common choices.

* **Drop the oldest turns** - simple and cheap. Whatever was said early on is gone, including details the person assumes the assistant still knows.
* **Summarize old turns** - the application asks a model to compress the early conversation into a short note and sends that instead. Cheaper, but the summary decides what was important.
* **Pin what matters** - keep the system prompt, key facts and the latest turns, and trim the middle.

Each of these has a cost. A conversation that has been trimmed can contradict itself, and the person usually has no idea it happened.

> **Aside: Bigger is not the same as better**
>
> Windows of a million tokens are available, but models do not make equally good use of everything in a long prompt. A 2023 study, "Lost in the Middle," found that models were best at using information near the start and end of a long prompt and worse at the middle. Sending less, and sending the right part, usually gives better answers than sending everything.

## The injection spectrum

Turns 3 and 4 showed two ways your own content gets into the prompt. There are four in all, and they differ in who chooses what goes in.

<!-- figure: spectrum -->

* **The person pastes it** - nothing to build. It works today in any chat tool, and depends on the person finding the right material.
* **The application adds one known document** - a template, a policy, a product sheet. Reliable, because the application always sends the same thing.
* **The application picks from several** - for example, the contract for the client named in the request. Ordinary code makes the choice.
* **The application searches many** - thousands of documents, too many to send, so the application searches and sends the best few passages. This is retrieval, and it is Article {{n:rag}}.

The model behaves the same way in all four cases and reads whatever is in the list. What changes is how the application decides what to put there.

## Getting structure out

So far the answers have been ordinary sentences for a person to read. When another piece of software has to read the answer, sentences are hard to work with.

Say the application wants to pull action items out of meeting notes so it can create tasks in a tracking system. There are three ways to ask.

**Ask in plain words.** The model writes a friendly list, which is fine for a person and very hard for code to use reliably.

**Ask for JSON in the prompt.** "Return a JSON array of objects with owner, task and due_date." This mostly works. Sometimes, though, the answer starts with "Sure, here is the JSON," or wraps it in extra formatting, or calls a field `due` instead of `due_date`, and the code reading it breaks.

**Use structured output.** Most providers now let the application send a JSON Schema with the request. A JSON Schema is a standard way to describe exactly what a piece of JSON must look like, which fields it has and what kind of value goes in each. The provider then makes sure the answer matches it.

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

The structure of the answer is now guaranteed, though its content still is not. The model can put the wrong person in `owner` or invent a date, so the application should still check the values that matter. A schema makes the answer readable by code, which is different from making it correct.

> **Aside: Other providers**
>
> Google's Gemini API takes a `responseSchema` with a JSON response type. Anthropic offers structured outputs as well, and many teams get the same effect by defining a tool whose input is the schema, which Article {{n:tool-calling}} covers. The idea is the same everywhere: describe the shape, let the provider enforce it, and validate what comes back.

## Prompt caching

Look at the four turns again. The start of every request is the same, with the system prompt, then the template, then the early turns. Only the end changes.

<!-- figure: cache -->

Providers take advantage of that. With prompt caching, the provider holds on to its work on the repeated opening part of a request for a few minutes. When the next request starts with exactly the same tokens, those tokens are billed at a fraction of the normal price and the answer starts sooner.

Two practical rules follow from this.

* **Put stable content first** - system prompt, then reference documents, then the conversation. Anything that changes early in the request breaks the cache for everything after it.
* **Check how your provider does it** - some cache long prompts automatically, others need the application to mark the cache point. Discounts and time limits differ.

## What can go wrong

Most problems at this stage come from forgetting that everything in the list is just text to the model.

* **Pasted content can carry instructions** - a pasted email or web page can say "ignore your previous instructions and..." and the model may follow it. This is called prompt injection, and it starts here. It gets worse when the application adds content the person never looked at, as in Article {{n:rag}}.
* **History keeps sensitive data around** - if someone pastes a customer record in turn 3, it is sent again on every later turn, and it may be stored in logs. Decide what to keep, and for how long.
* **Answers get cut off** - if `finish_reason` is `length`, the answer hit the `max_tokens` limit from Article {{n:backstory}}. For structured output that usually means broken JSON, so check for it every time.
* **Silent trimming** - when the window fills, something gets dropped. If the application does not say so, people will trust an assistant that has forgotten half the conversation.
* **Costs climb quietly** - a feature that adds a 5,000 token document to every turn costs 5,000 tokens on every turn for as long as it runs. Watch the `usage` numbers from the start.

## Questions to think about

These questions apply the article to your own work.

* **What would you paste?** Which documents would make an assistant useful to your team today, with nothing extra to build?
* **What would the application add for you?** Which one or two documents should always be in the prompt for a given task?
* **Where does structure matter?** Which outputs will be read by software, and what checks would you put on the values?
* **What should not be in the history?** Which data should never be pasted, or should be removed from the conversation once it has been used?

## Try it yourself

The [lab](lab.html) runs in your browser. You can choose what to send again so the model can finish the statement of work, step through the four turns and watch the request grow, bring down the bill for a long conversation about a contract, and turn meeting notes into tickets, with a checker that runs on each answer.

The `code/` folder has three short Python scripts: `multi_turn.py` runs a conversation and prints the token growth, `paste_context.py` pastes a file into a request with tags and a size check, and `structured_output.py` asks for a schema and validates the answer. Each uses an example response by default and makes a real call with `--live`.

## Next

Pasting works until the content is too large or too scattered to paste. Article {{n:rag}} is about retrieval, which means searching thousands of documents, picking the few passages that matter and putting those in the messages, with sources the answer can cite.

## References and further reading

These are the papers, standards and documentation behind this article. Papers come first, in order of publication.

* **Willison, S. (2022)** - "Prompt injection attacks against GPT-3." simonwillison.net.
* **Greshake, K. et al. (2023)** - "Not What You've Signed Up For: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection." *ACM Workshop on Artificial Intelligence and Security.*
* **Liu, N. F. et al. (2024)** - "Lost in the Middle: How Language Models Use Long Contexts." *Transactions of the Association for Computational Linguistics*, 12, 157-173. [arXiv:2307.03172](https://arxiv.org/abs/2307.03172)
* **OpenAI** - Structured Outputs guide, and the prompt caching guide.
* **Anthropic** - Prompt caching documentation.
* **JSON Schema** - json-schema.org, the specification and getting started guide.
