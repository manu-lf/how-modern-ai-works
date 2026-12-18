---
title: "What AI Actually Does: From ELIZA to the Messages Array"
short_title: "What AI Actually Does"
part: 1
slug: 01_what_ai_actually_does
description: "How we got from human computers and rule-based expert systems to large language models, what an LLM really does when it answers you, and what one request and response look like on the wire."
keywords: [history of AI, ELIZA, expert systems, neural networks, large language models, LLM, tokens, next-token prediction, temperature, context window, hallucination, chat completions API, messages array]
terms: [expert system, neural network, transformer, token, vocabulary, temperature, context window, hallucination, HTTPS, JSON, system prompt, messages array]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-25
status: draft
next: "Conversations and Context"
---

# What AI Actually Does: From ELIZA to the Messages Array

*Article 1 of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Computing has always been about making it easier to hand work to machines. Language models moved that line further than anything before them, and they are easy to misread.

This article covers where AI came from, what a language model actually does when it answers you, and what one request looks like on the wire. Terms with a dotted underline have a definition on hover, and the shaded boxes are optional detail.

**The short version:**

* **What an LLM is** - software that predicts likely text, one small piece at a time. It is very good at drafting, summarizing and explaining. It does not look facts up.
* **Why it matters now** - plain language makes delegation possible. Search made people faster at finding things. AI lets people hand over parts of the planning and the work.
* **What to plan for** - answers need checking where accuracy matters, every request has a cost, and a model only knows its training plus what your software sends it.
* **Where the series goes** - context, tools and agents first, then two tracks: AI for your own work, and AI in production.

## A long arc

AI did not start in 2022. Each step below cut the effort needed to get a machine to do something.

<!-- figure: arc -->

* **Human computers (early 1900s)** - "computer" was a job title. People did the math by hand.
* **Electronic machines (1940s and 50s)** - ENIAC was fast, but every problem had to be wired or coded in detail.
* **Programming languages (1950s on)** - Fortran, C and Python made instructions easier to write. They still had to be exact.
* **Rules (1970s and 80s)** - experts' knowledge written down as if-then rules.
* **Learning from data (1990s to 2010s)** - models learned patterns from examples. Speech, handwriting and image recognition started to work.
* **Language models (2017 on)** - models that follow instructions written in plain language.

The last step is the different one. Before, a person turned a goal into exact instructions. Now you describe the goal and the system works out many of the steps.

## ELIZA: fluent is not the same as smart

In 1966 Joseph Weizenbaum at MIT built ELIZA, the first well-known chatbot. It imitated a therapist who reflects your words back to you.

```text
You:    I am worried about the project deadline.
ELIZA:  How long have you been worried about the project deadline?
```

It had no understanding at all. A rule matched "I am X" and filled in "How long have you been X?", swapping the pronouns. That is the whole trick.

> **Aside: The ELIZA effect**
>
> Weizenbaum was surprised by how people reacted. In *Computer Power and Human Reason* (1976) he describes his own secretary, who knew how the program worked, asking him to leave the room so she could talk to it in private.
>
> People read understanding into fluent text very easily. The effect is stronger today because the text is so much better.

The lesson still holds. A fluent answer and a correct answer are separate things, and checking the second one is an engineering job. You can try ELIZA, with its rules visible, in the [lab for this article](lab.html).

## Rules, then learning

The next two waves of AI took opposite approaches. One wrote the knowledge down by hand. The other learned it from examples.

### Rules and expert systems

An expert system captured specialist knowledge as rules. They were consistent and easy to explain (you can read the rule that fired), but brittle. They only worked when a problem could be fully described, and every new case meant another rule.

> **Aside: MYCIN**
>
> MYCIN, built at Stanford in the 1970s, recommended antibiotics for blood infections using a few hundred rules. In published evaluations it compared well with specialists. It was never used routinely, partly for practical reasons and partly over open questions about who was accountable when it was wrong.

These traits come back later. Deterministic workflows (Article 10) and policy enforcement (Article 15) are rule systems, wrapped around language models for exactly that consistency.

### Learning from data

The alternative was to show the machine examples and let it learn the pattern. The neural network made speech, handwriting and image recognition work well enough to ship in phones.

These models recognized things inside known categories ("this is a cat," "that sound is the word seven"). They needed lots of labeled data, and ordinary code around them decided what to do with the result.

> **Aside: From the author**
>
> I spent much of my early career on this side of the field, on speech and handwriting recognition at Motorola, Palm and HP, and later on computer vision in factories. Progress was steady and mostly invisible until it showed up as dictation, photo tagging and face unlock.

## 2017 and 2022

Two moments made language models mainstream.

In 2017 a Google team published "Attention Is All You Need," which introduced the transformer. Transformers made it practical to train very large models on very large amounts of text. Every major LLM today is built on that design.

In November 2022 OpenAI released ChatGPT. The model was not new. The interface was. Anyone could type a request and get back a draft, an analysis, a plan or code, and it reached an estimated hundred million users in about two months.

The bigger change is who does the work. I used this table in my talk at the Nepal AI conference earlier this year.

<!-- figure: delegation -->

| | Before the internet | Search era | AI era | Next |
|---|---|---|---|---|
| **Sets the goal** | People | People | People | People, increasingly with machines |
| **Gathers information and plans** | People | People, with search | Machines, with people reviewing | Machines |
| **Does the work** | People | People | Machines, with oversight | Machines |
| **Scales with** | Headcount | Headcount, faster | Delegation | Delegation and trust |

Search scaled knowledge. AI scales work. That is why so much of this series is about control, checking and governance.

## What an LLM does, step by step

A large language model is a trained guessing machine. It predicts what text should come next, adds it, and predicts again. Here is that loop one step at a time.

**Step 1. The text is split into tokens.** A model does not read letters or words. It reads a token at a time, where a token is a whole short word or a piece of a longer one. "Leapfrog builds software" might become `Le` `ap` `frog` ` builds` ` software`.

> **Aside: How long is a token?**
>
> For English, a token averages about three quarters of a word, so 1,000 tokens is roughly 750 words. The exact split depends on the model. Everything is counted in tokens: how much a model can read at once, the price per request, and the speed of the answer.

**Step 2. The model scores every possible next token.** It looks at all the tokens so far and gives every entry in its vocabulary a probability.

<!-- figure: predict -->

For "The client meeting has been moved to", the model might put 22 percent on ` Thursday`, 15 percent on ` next`, 11 percent on ` tomorrow`, and spread the rest over thousands of other tokens. These numbers are illustrative. The shape is typical: a few likely options and a long tail.

**Step 3. One token is picked.** A setting called temperature decides how. Near zero, the model almost always takes the top choice, which gives steady, repeatable output. Higher values let it pick less likely tokens, which reads as more creative and wanders more.

**Step 4. The token is appended, and the loop runs again.** A paragraph is a few hundred trips around this loop.

**Step 5. It stops.** Either the model produces a special end token, or it hits a length limit set by the application.

> **Aside: What about the inside of the model?**
>
> Inside, each token becomes a list of numbers, and layers of the network (the transformer's "attention") let every token take the others into account before the scores are produced. That is as deep as this series goes. From here on, the model is a box with text in and text out.

### What follows from that

Three practical consequences come straight out of the loop:

* **Answers are constructed, not looked up** - there is no database of facts inside. The model produces the most plausible continuation, which is usually right and sometimes confidently wrong. That is a hallucination. It comes from how generation works, so it is managed with system design rather than patched away.
* **There is a hard limit on what it can read** - the context window caps the tokens it can consider at once, input and answer together. Current windows run from about a hundred thousand tokens to a million or more. Every token costs time and money.
* **There is no memory between requests** - each call starts from nothing. If a chat app seems to remember, the app sent the earlier conversation again. Article 2 shows how.

## One request, step by step

*This section is hands-on. If you are reading for the big picture, skip to "What a model cannot do on its own."*

When you use ChatGPT, Claude or Copilot, there is an application between you and the model. Here is one question making the round trip.

<!-- figure: wire -->

**Step 1. You type a question.** "What is a large language model, in one paragraph?" At this point it is just text in a browser.

**Step 2. The application builds a request.** It wraps your text in JSON and adds things you never see: which model to use, a system prompt with its own instructions, and a couple of settings.

```json
{
  "model": "gpt-4o-mini",
  "messages": [
    {
      "role": "system",
      "content": "You help Leapfrog's sales team explain technology to clients. Answer in under 80 words."
    },
    {
      "role": "user",
      "content": "What is a large language model, in one paragraph?"
    }
  ],
  "temperature": 0.3,
  "max_tokens": 200
}
```

What each field does:

* **model** - which model runs. This sets capability, speed, cost and context window size.
* **messages** - the entire input. Each entry has a role and some content.
* **role: system** - the application's instructions. The end user usually never sees these.
* **role: user** - what you typed.
* **temperature** - how adventurous the token picking is. Low here, for a steady answer.
* **max_tokens** - the length limit from Step 5 above. Hit it and the answer is cut off.

**Step 3. The request goes out over HTTPS.** It is an ordinary web request to the model provider.

```http
POST /v1/chat/completions HTTP/1.1
Host: api.openai.com
Authorization: Bearer sk-...
Content-Type: application/json
```

> **Aside: Whose API key is that?**
>
> The key belongs to the application, not to you. It identifies who pays and which limits apply. This matters later: when a model can use tools (Article 5), the application's credentials, not the model, decide what actually happens.

**Step 4. The model runs the loop.** It reads every token in `messages` and generates the answer one token at a time, exactly as in the previous section.

**Step 5. The response comes back.** Also JSON.

```json
{
  "id": "chatcmpl-9x2k",
  "object": "chat.completion",
  "model": "gpt-4o-mini",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "A large language model is software trained on a very large amount of text to predict what words come next. Because it has seen so much writing, it can draft, summarize, translate and answer questions in plain language. It does not look facts up. It generates likely text, so its answers are usually useful and need checking when accuracy matters."
      },
      "finish_reason": "stop"
    }
  ],
  "usage": {
    "prompt_tokens": 41,
    "completion_tokens": 68,
    "total_tokens": 109
  }
}
```

What to look at:

* **message** - the answer, with the role `assistant`. Same shape as the messages that went in, which matters in Article 2.
* **finish_reason** - `stop` means it finished on its own. `length` means it hit `max_tokens` and was cut off.
* **usage** - tokens in and out. This is the bill.

**Step 6. The application shows you the answer.** It pulls the text out of `choices[0].message.content` and displays it. Nothing else from the exchange is kept unless the application chooses to keep it.

> **Aside: Other providers**
>
> Anthropic's Messages API puts the system prompt in its own field and splits content into typed blocks. Google's Gemini API calls the assistant role `model`. The idea is identical, and the lab lets you switch between formats.

The one thing to remember: **the messages array is the only way in.** Everything the model knows about your company, your customer or this conversation is either in that array or in its training data. Most of this series is about how software fills that array and what it does with the answer.

## What a model cannot do on its own

A bare model is good for drafting and explaining. It also hits the same walls quickly, and each wall is a later article.

<!-- figure: ladder -->

* **Know your business** - Articles 2 and 3 put your content in, by hand and then with retrieval.
* **See or hear** - Article 4 covers images, documents and audio.
* **Take action** - Articles 5 to 7 cover tools, MCP and skills.
* **Work with other systems and agents** - Articles 8 and 9 cover bots and agent-to-agent protocols.
* **Run a multi-step process reliably** - Articles 10 and 11 cover workflows and agents.
* **Help with your own work, and check it** - Articles 12 to 14 cover coding tools, QA and verification.
* **Run safely in production** - Articles 15 to 17 cover security, model upgrades and governance.

## Questions to think about

These apply the article to your own work.

* **Where would a confident wrong answer hurt?** Which of your processes need a checked answer, and which only need a good first draft?
* **What would go in the messages array?** Which documents, records or rules would a model need to see, and who is allowed to send them?
* **What would it cost?** Roughly how many requests a day would a real use case make, and how many tokens each?
* **Who is accountable when it is wrong?** MYCIN ran into this in the 1970s. It is still the right question to settle early.

## Try it yourself

The [lab](lab.html) runs in your browser with nothing to install. Talk to ELIZA with its rules visible, drive a tiny prediction model and change its temperature, walk through the request above step by step, and build your own request in two providers' formats.

The `code/` folder has `first_call.py`, which builds the same request, prints it, and sends it if you provide an API key.

## Next

Article 2 is about conversations. A chat app that seems to remember you is resending the whole conversation every time. We follow four turns on the wire, watch the token bill grow, and paste in our own content for the first time.

## Further reading

* **Weizenbaum, J. (1966)** - "ELIZA: A Computer Program for the Study of Natural Language Communication Between Man and Machine." *Communications of the ACM*, 9(1).
* **Weizenbaum, J. (1976)** - *Computer Power and Human Reason.* W. H. Freeman.
* **Shortliffe, E. H. (1976)** - *Computer-Based Medical Consultations: MYCIN.* Elsevier.
* **Vaswani, A. et al. (2017)** - "Attention Is All You Need." *Advances in Neural Information Processing Systems.*
* **OpenAI** - Chat Completions API reference.
* **Anthropic** - Messages API reference.
