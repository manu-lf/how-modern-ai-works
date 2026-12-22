---
title: "Introduction and Backstory of Modern AI"
short_title: "Introduction and Backstory of Modern AI"
slug: backstory
description: "How computing went from hand calculation to programming languages to plain-language intent, how ELIZA and a modern model each produce a reply, and what one request to a model looks like as it travels."
keywords: [history of AI, ELIZA, expert systems, neural networks, large language models, LLM, tokens, next-token prediction, temperature, context window, hallucination, chat completions API, messages array]
terms: [probability, information theory, Markov chain, chatbot, expert system, rule engine, fuzzy logic, neural network, transformer, large language model, token, vocabulary, temperature, context window, hallucination, API, HTTPS, JSON, system prompt, messages array]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-25
status: draft
---

# Introduction and Backstory of Modern AI

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Computing has always been about handing work to machines. Language models have moved that line further than anything before them, and they are easy to misread, partly because they sound so much like us. A brief history of how we got here makes it clearer what is actually different about them.

This is the first in a series about how modern AI works, written for a general business audience, and each article comes with a hands-on lab for anyone who wants to try the ideas. A word with a dotted underline has a short definition when you hover over it or tap it, and [Concepts and Terms](../../terms.html) collects them all.

The first part of this article gives the big picture: how each step in computing handed more work to machines, the two moments that brought language models into the mainstream, and what a model cannot do on its own. The rest goes under the hood, from the early math of probability and information to the first chatbots and the rise of machine learning, how an early chatbot produced its replies and how a modern language model does it differently, and what a single request to a model looks like as it travels from an app to the model and back.

**The short version:**

* **What a language model is** - software that writes by predicting likely text, one small piece at a time. It is good at drafting, summarizing and explaining. It does not look facts up.
* **Why it matters now** - you can describe what you want in plain language. Search made people faster at finding things, and AI lets people hand over parts of the planning and the work itself.
* **What to plan for** - answers need checking where accuracy matters, every request has a cost, and a model only knows what it was trained on plus what your software sends it.
* **Where the series goes** - context, tools and agents first, then two tracks, AI for your own work and AI running in production.

## Handing work to machines

AI is the latest step in a long effort to get machines to do work that is slow, repetitive or needs great precision when people do it. Each step made it easier to tell a machine what we want, and each one spent more computer time to save human time.

<!-- figure: arc -->

### Calculation by hand

For centuries the hard part of science, navigation and engineering was arithmetic. Tables of logarithms, sines and star positions were worked out by hand, and "computer" was a job title for the person doing it. The tables were slow to make and full of errors, from the sums themselves and from copying and typesetting them.

In 1822 the English mathematician Charles Babbage proposed the Difference Engine, a machine of gears that would calculate such tables and print them without human error. He then designed a more general machine, the Analytical Engine, which would read its instructions from punched cards. Ada Lovelace, a mathematician who worked with him, published notes on it in 1843 that described how it could be programmed. Neither machine was finished in their lifetimes, but the goal was clear: exact, repeatable answers without a room full of people.

### Machines built for one important job

By the early 1900s, offices had desk calculators that could add and multiply. The first large automatic machines were built for problems important enough to justify enormous cost.

* **Gun fire control (1930s and 40s)** - navy ships carried mechanical computers, built from gears, cams and shafts, that worked out where to aim at a moving target.
* **Code breaking (1940s)** - at Bletchley Park in Britain, the electromechanical Bombe, designed by Alan Turing and Gordon Welchman, searched for the daily settings of the German Enigma cipher from 1940. Colossus, built by the Post Office engineer Tommy Flowers in 1943 and 1944, was one of the first electronic computers, and it attacked a different German cipher.
* **Firing tables (1945)** - ENIAC was built for the US Army to calculate artillery tables, work that had taken a hundred or so human computers. It was fast, but each new problem meant days of rewiring cables and switches.

These machines were custom or close to it, and each took large teams and budgets. They were worth it because they gave accurate, repeatable numbers, quickly, on problems that mattered.

### Machine code and assembly

From the late 1940s, computers stored their instructions in memory alongside their data, so changing the job no longer meant changing the wiring. A program was a long list of numbers, each one a basic instruction such as "add these two" or "jump to step 40." Assembly language gave those instructions short names, which helped a little.

This opened the door to general-purpose computing, but programming was hard. Most of the effort went into translating an idea from the problem, say a payroll or an orbit, into thousands of tiny machine steps.

### Programming languages

As computers got faster and had more memory, they could do some of that translation themselves. A compiler turns a language people can read into machine code.

* **FORTRAN (1957)** - built at IBM by a team led by John Backus, for scientific formulas. IBM's own history gives an example of a job that took about a thousand hand-written instructions shrinking to 47 FORTRAN statements.
* **LISP (1958)** - created by John McCarthy at MIT for AI research. It treats programs as data that can be built and changed, which makes it very different from FORTRAN.
* **COBOL (1959)** - designed for business records, shaped by Grace Hopper's earlier work on English-like languages.
* **C (1972) and Smalltalk (1970s)** - C, from Bell Labs, stays close to the machine and still runs much of the world's software. Smalltalk organized programs around objects, an idea most later languages took up.

These did not arrive in neat eras. FORTRAN, LISP and COBOL all came within three years of each other, each shaped to the kind of problem it was for. What they shared was a move away from painstaking work with the machinery and toward stating the problem more naturally, which saved a great deal of time and also cut mistakes, because there was far less hand translation to get wrong.

### Scripting and languages for one domain

From the late 1980s, scripting languages such as Perl (1987), Python (1991), PHP and JavaScript (both 1995) cut the amount of code further. A task that took pages in C might take a few lines.

They did it by making choices for you. Ask a C or assembly programmer what is inside a Python list or dictionary and you will hear about memory, copying and lookups that Python decides on its own. Those choices are rarely the fastest for the machine, but the programmer no longer has to think about them, so the program takes a fraction of the time and thought to write. Computers by then were fast enough that the trade was usually worth it.

Alongside them came languages for one domain, such as MATLAB for engineering math, R for statistics, SQL for databases, HTML and CSS for web pages and PostScript for printing. Each made a narrow kind of idea easier to say.

All of these, from assembly to Python, still have an exact grammar and a defined result. A program either follows the rules or it does not, and the same program does the same thing every time.

### The age of intent

With language models you can describe what you want in plain language and the system fills in the steps. I sometimes say in talks that Python is the new assembly language, the layer underneath that the AI writes for you. Andrej Karpathy, a founding member of OpenAI and former head of AI at Tesla, put the same idea another way in early 2023, when he wrote that the hottest new programming language is English.

It is the same trade as scripting, taken much further. Python made a handful of choices for you, about memory and data. A language model makes most of them, about structure, wording and approach. And there is a catch. Every earlier step kept exact rules, while intent gives up exactness. The same request can be read more than one way, and the answer can be fluent and wrong, so checking the result becomes part of the work. Much of this series is about that checking.

Looked at this way, programming languages have always traded computer time against human time. As machines got faster, the scarce thing was the time it took a person to express the problem. Language models carry that further than anything before them, because they can fill gaps that no earlier language could. The order of magnitude runs both ways. A model takes far more computing power than anything before it, large models on racks of graphics chips, and in my own work it gives back roughly ten times the speed. I could have written this series and its labs without AI, and I am confident it would have taken me ten times as long. Studies of AI adoption show mixed results, and I think much of that is about how well people have learned this new way of working. People such as Karpathy, and Claire Vo, a product leader who founded the AI product tool ChatPRD and hosts the podcast How I AI, show in public what it looks like when someone really knows how to use it.

AI has its own history alongside this one, from the mathematician Claude Shannon's 1948 experiments in predicting English to the chatbots, rules and learning systems that followed. The rest of this article covers those, after a short look at the two moments that made language models mainstream.

## 2017 and 2022

Two moments brought language models into the mainstream.

In 2017 a team of eight researchers at Google published a paper called "Attention Is All You Need," which introduced the transformer. A transformer is a kind of neural network that is very good at working out how each word in a passage relates to the others, and it made it practical to train very large models on enormous amounts of text. Nearly every major language model today is built on that design, though some newer models mix it with other approaches, and Article {{n:transformers}} explains how it works.

In November 2022 OpenAI, an AI research company in San Francisco, released ChatGPT. The underlying model was not new, but the interface was. Anyone could type a request and get back a draft, an analysis, a plan or some code, and it reached an estimated hundred million users in about two months.

The bigger change is in who does the work. I used this table in my talk at the Nepal AI conference earlier this year. Read across, the number of jobs that people do goes from three to two to one, and then to none.

<!-- figure: delegation -->

| | Before the internet | Search era | AI era | Next* |
|---|---|---|---|---|
| **Sets the goal** | People | People | People | Machines |
| **Gathers information and plans** | People | Machines | Machines | Machines |
| **Does the work** | People | People | Machines | Machines |
| **Scales with** | Headcount | Headcount, faster | Delegation | Delegation and trust |

\*Yes, I was being a little cheeky with that column. The questions it raises, about control and accountability, the rest of this series takes quite seriously.

Search handed the gathering to machines. AI starts to take on the work itself, which is why so much of this series is about control, checking and governance.

## What a model cannot do on its own

A model by itself is good for drafting and explaining, and it runs into the same limits quickly. Each of those limits is the subject of a later article.

<!-- figure: ladder -->

* **Read and relate words** - Article {{n:transformers}} covers transformers and attention, the design inside every modern language model.
* **Know your business** - Articles {{n:conversations-and-context}} and {{n:rag}} put your own content in front of the model, first by hand and then by searching your documents.
* **See or hear** - Article {{n:multimodal}} covers images, scanned documents and audio.
* **Take action** - Articles {{n:tool-calling}} to {{n:skills-and-plugins}} cover tools, MCP and skills.
* **Work with other systems and agents** - Articles {{n:bots}} and {{n:a2a}} cover bots and agents that talk to other agents.
* **Run a multi-step process reliably** - Articles {{n:deterministic-workflows}} and {{n:agentic-workflows}} cover workflows and agents.
* **Help with your own work, and check it** - Articles {{n:agentic-coding-tools}} to {{n:did-it-do-what-i-asked}} cover coding tools, testing and verification.
* **Run safely in production** - Articles {{n:security-permissions-policy}} to {{n:governance-observability}} cover security, model upgrades and governance.

<!-- essentials-end -->

## Before ELIZA, chains of letters and words

The idea under today's language models is older than any chatbot. It comes from probability, the math of how likely something is, and from information theory, the study of how messages can be measured and sent.

Information theory was the work of Claude Shannon, an American mathematician and engineer. As a 21-year-old student at MIT in 1937, he showed that electrical switches could carry out logic, an idea under every digital computer since. He then joined Bell Labs, the research arm of the American telephone company AT&T, and in 1948 published "A Mathematical Theory of Communication," the paper that started the field.

Part of his method was older still. In 1913 the Russian mathematician Andrey Markov, a professor at St. Petersburg University, went through the first 20,000 letters of the poet Alexander Pushkin's novel *Eugene Onegin* by hand. He counted how often a vowel followed a vowel and how often a consonant followed a consonant, and showed that the chance of the next letter depends on the letter just before it. A sequence where each step depends on the steps just before it is now called a Markov chain.

In that paper Shannon was working out how much a telephone or telegraph line could carry. He measured information in bits, and along the way he noticed that English is quite predictable. After a "q" you can be fairly sure of a "u", and after "the" a noun is likely to follow soon. To show this, he built a series of fake English texts, each one choosing what comes next by looking a little further back. He did it by hand with an ordinary book. To pick the letter after "t", for example, he opened the book at a random page, found the next "t", and wrote down whatever letter followed it.

Each rung of his ladder looked back a little further than the one before.

* **Random letters** - every letter and the space are equally likely. The result is gibberish with no word shapes at all.
* **Letters by how common they are** - "e" and the space come up often and "z" rarely. Still gibberish, but the gaps between "words" start to look more natural.
* **Letters chosen by the letter before** - common pairs such as "th" and "he" show up, and the groupings start to look pronounceable.
* **Letters chosen by the two letters before** - word-like groupings appear. Some are real short words, and many others look like words English could have.
* **Words by how common they are** - every word is real, but the order is random.
* **Words chosen by the word before** - short runs of three or four words read like English, even though the sentence as a whole says nothing.

<!-- figure: shannon -->

The samples in the figure were made the same way, by counting the letters and words in this article. I note that nothing in these chains knows what a letter or a word means. Each one only counts what tended to follow what. Even so, the further back they look, the more the output looks like language, first word-like groupings out of letters, and then chains of words that make some sense a few words at a time.

A modern language model is the same idea taken much further. It looks back over thousands of tokens rather than one or two letters, and in place of a table of counts it uses a neural network that has learned from a huge amount of text. Both come later in this article. You can build Shannon's chains yourself, from this article or any text you paste in, in the [lab](lab.html).

## ELIZA, step by step

Eighteen years after Shannon, the first well-known chatbot went a different way and used no probability at all. ELIZA was built in 1966 by Joseph Weizenbaum, a computer scientist at MIT, as a program you talk to by typing. Its best-known script imitated a therapist who reflects your words back to you.

```text
You:    I am worried about the project deadline.
ELIZA:  How long have you been worried about the project deadline?
```

That reply looks thoughtful, but ELIZA had no idea what a project or a deadline was. It worked from a short list of patterns, each paired with a reply template, and it went through the same few steps every time you typed something.

1. **Look for a pattern.** ELIZA checked your sentence against its list, in order. One pattern was "I am (anything)". Your sentence starts with "I am", so it matches.
2. **Capture the rest.** Whatever came after "I am" was saved, here "worried about the project deadline".
3. **Swap the pronouns.** Words like "my" became "your" and "I" became "you", so the captured words would read correctly when said back to you. This sentence had none to swap, but "I am upset with my team" would come back as "your team".
4. **Fill in the template.** The pattern came with a reply such as "How long have you been (captured words)?" ELIZA dropped the captured words into the slot.
5. **Fall back if nothing matches.** If no pattern fit, ELIZA used a stock line like "Please go on" or "Tell me more."

That is the whole method. The original program had more patterns, ranked some keywords above others and could bring back something you said earlier, but nothing in it understood language. It moved your own words around.

> **Aside: The ELIZA effect**
>
> Weizenbaum was surprised by how people reacted. In *Computer Power and Human Reason* (1976) he describes his secretary, who knew how the program worked, asking him to leave the room so she could talk to it in private.
>
> People read understanding into fluent text very easily. The effect is stronger today because the text is so much better.

I note that the lesson still holds. A fluent answer and a correct answer are separate things, and checking the second one is an engineering job, not something the text can do for you. You can talk to a small ELIZA in the [lab for this article](lab.html) and watch each reply light up the rule that produced it.

## Rules, then learning

The next two waves of AI went in opposite directions. One wrote knowledge down by hand, and the other had the machine learn it from examples.

### Rules and expert systems

An expert system was ELIZA's idea applied to serious work. Specialists' knowledge was written as hundreds of if-then rules, such as "if the patient has a fever and the culture shows X, then consider antibiotic Y." These systems were consistent and easy to explain, because you could read exactly which rule fired. They were also brittle. They only worked when a problem could be fully described in advance, and every new situation meant writing another rule.

> **Aside: MYCIN**
>
> MYCIN, built at Stanford in the 1970s, recommended antibiotics for blood infections using a few hundred rules. In published evaluations it compared well with specialists. It was never used routinely, partly for practical reasons and partly over open questions about who was accountable when it was wrong.

> **Aside: Rules, expert systems and fuzzy logic**
>
> Rule-based systems are the oldest working form of AI, and they never went away. A rule engine checks facts against conditions and fires whatever matches, which is how most loan approvals, insurance pricing and network firewalls still work. Expert systems added a large set of rules written with specialists and a way to chain them, so one conclusion could trigger the next. In the 1980s companies built thousands of them, and many were retired because the rules became too costly to keep current.
>
> Fuzzy logic, introduced in 1965 by Lotfi Zadeh, an engineering professor at the University of California, Berkeley, loosened the rules. Instead of a room being either hot or not, it can be 70 percent hot, and the rules blend their answers in proportion. It turned out to be very good at control problems, and by the late 1980s it was running a subway line in Sendai, Japan, as well as washing machines, rice cookers and camera autofocus. Article {{n:quiet-decades}} comes back to it.

These traits come back later in the series. The step-by-step workflows in Article {{n:deterministic-workflows}} and the policy rules in Article {{n:security-permissions-policy}} are rule systems too, used around language models precisely because rules are consistent.

### Learning from data

The alternative was to show the machine many examples and let it work out the pattern. A neural network is software loosely modeled on how brain cells connect. It is made of layers of simple math, and it adjusts millions of internal numbers until its outputs match the examples it was shown. The method for those adjustments, called backpropagation, was shown to work for networks with several layers in 1986 by the psychologist David Rumelhart and the computer scientists Geoffrey Hinton and Ronald Williams, and it is still how every modern model is trained. This is what made speech, handwriting and image recognition good enough to ship in phones. Article {{n:neural-networks}} tells that story in more detail, and Article {{n:quiet-decades}} covers the other methods that did much of the work while neural networks were out of favor.

These models recognized things within categories that were set in advance, such as "this photo is a cat" or "that sound is the word seven." They needed a lot of labeled examples, and ordinary code around them decided what to do with the result.

> **Aside: From the field**
>
> I spent much of my early career on this side of the field, on speech and handwriting recognition at Motorola, Palm and HP, and later on computer vision in factories. Progress was steady and mostly invisible until it showed up as dictation, photo tagging and face unlock.

## What a language model does, step by step

A large language model, or LLM, is a very large neural network trained on huge amounts of text to do one thing, predict what text comes next. It writes by making that prediction, adding the result, and predicting again. Here is that loop one step at a time.

**Step 1. The text is split into tokens.** A model does not read letters or whole words. It reads tokens, where a token is a short word or a piece of a longer one. "Leapfrog builds software" might become `Le` `ap` `frog` ` builds` ` software`. The full set of tokens a model knows, often around a hundred thousand of them, is its vocabulary.

> **Aside: How long is a token?**
>
> For English, a token averages about three quarters of a word, so 1,000 tokens is roughly 750 words. The exact split depends on the model. Almost everything is counted in tokens, including how much a model can read at once, the price of each request and how fast the answer comes back.

**Step 2. The model scores every possible next token.** It looks at all the tokens so far and gives every token in its vocabulary a probability of coming next.

<!-- figure: predict -->

For "The client meeting has been moved to", the model might put 22 percent on ` Thursday`, 15 percent on ` next` and 11 percent on ` tomorrow`, and spread the rest over thousands of other tokens. These numbers are made up for illustration, but the shape is typical, a few likely options and a long tail of unlikely ones.

**Step 3. One token is picked.** A setting called temperature decides how adventurous the pick is. Near zero, the model almost always takes the top choice, which makes the output much steadier. Even at zero, the same request can occasionally come back worded differently, so do not rely on it being identical every time. At higher values it sometimes picks less likely tokens, which reads as more creative and also wanders more.

**Step 4. The token is added, and the loop runs again.** The new token joins the text, and the model scores the next one. A paragraph is a few hundred trips around this loop.

**Step 5. It stops.** Either the model produces a special "end" token, or it reaches a length limit set by the application.

Compare this with ELIZA. ELIZA picked a reply from a handful of templates someone wrote. A language model builds its reply one token at a time from patterns it learned across a vast amount of writing, which is why it can respond sensibly to things nobody wrote a rule for.

> **Aside: What about the inside of the model?**
>
> Inside, each token becomes a long list of numbers, and the transformer's layers (its "attention") let every token take the others into account before the scores are produced. Article {{n:transformers}} goes one level deeper and shows how attention works. After that we mostly treat the model as a box with text going in and text coming out.

### What follows from that

A few practical consequences come straight out of the loop.

* **Answers are built, not looked up** - there is no database of facts inside the model. It produces the most plausible continuation, which is usually right and sometimes confidently wrong. A confident wrong answer is called a hallucination. It comes from how generation works, so it is managed with how the system around the model is designed rather than fixed once and for all.
* **There is a limit on how much it can read** - the context window is the most tokens a model can consider at once, counting both what it is given and what it writes. Current models range from about a hundred thousand tokens to a million or more, and every token costs time and money.
* **The model keeps nothing between requests** - each request starts from nothing. If a chat app seems to remember you, the app kept the earlier conversation and sent it again. Article {{n:conversations-and-context}} shows how.

## One request, step by step

When you use ChatGPT, Claude or Copilot, you are not talking to the model directly. An application sits in between, the app or website your company or the provider built. It takes what you type, sends it to the model through an API (a defined way for one program to ask another to do something), and shows you the answer. Here is one question making that round trip.

<!-- figure: wire -->

**Step 1. You type a question.** "What is a large language model, in one paragraph?" At this point it is just text in a browser.

**Step 2. The application builds a request.** It packages your text in JSON, a plain-text format for structured data that most software uses to exchange information. It also adds things you never see: which model to use, a system prompt (the application's own standing instructions to the model) and a couple of settings.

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

Each field has a job:

* **model** - which model runs. This sets how capable it is, how fast, how much it costs and how large its context window is.
* **messages** - everything the model will read. Each entry has a role, saying who it is from, and some content.
* **role: system** - the application's instructions. The person using the app usually never sees these.
* **role: user** - what you typed.
* **temperature** - how adventurous the token picking is, set low here for a steady answer.
* **max_tokens** - the length limit from Step 5 above. If the answer reaches it, it is cut off.

**Step 3. The request goes out over HTTPS.** It is an ordinary, encrypted web request to the model provider.

```http
POST /v1/chat/completions HTTP/1.1
Host: api.openai.com
Authorization: Bearer sk-...
Content-Type: application/json
```

> **Aside: Whose API key is that?**
>
> The key in the request belongs to the application, not to you. It identifies who pays and which limits apply. This matters later. When a model can use tools (Article {{n:tool-calling}}), it is the application's access, not the model, that decides what can actually happen.

**Step 4. The model runs the loop.** It reads every token in `messages` and writes the answer one token at a time, exactly as in the previous section.

**Step 5. The response comes back,** also as JSON.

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

The parts worth looking at:

* **message** - the answer, with the role `assistant`. It has the same shape as the messages that went in, which becomes important in Article {{n:conversations-and-context}}.
* **finish_reason** - `stop` means the model finished on its own. `length` means it hit `max_tokens` and was cut off.
* **usage** - how many tokens went in and came out. This is what the bill is based on.

**Step 6. The application shows you the answer.** It pulls the text out of the response and displays it. Nothing else from the exchange is kept unless the application chooses to keep it.

> **Aside: Other providers**
>
> Anthropic's Messages API puts the system prompt in its own field and splits content into typed blocks. Google's Gemini API calls the assistant role `model`. The idea is the same, and the lab lets you switch between formats.

If there is one thing to keep from this section, it is that **what the application sends is the only way in.** In this example that is the messages array. Real APIs can also carry tool descriptions, images and files, or a reference to an earlier response, but the principle holds. Everything the model knows about your company, your customer or this conversation is either in what the application sends or in what it learned in training. Much of this series is about how software fills that list and what it does with the answer.

## Questions to think about

These questions apply the article to your own work.

* **Where would a confident wrong answer hurt?** Which of your processes need a checked answer, and which only need a good first draft?
* **What would go in the messages?** Which documents, records or rules would a model need to see, and who is allowed to send them?
* **What would it cost?** Roughly how many requests a day would a real use case make, and how many tokens each?
* **Who is accountable when it is wrong?** MYCIN ran into this in the 1970s, and it is still worth settling early.

## Try it yourself

The [lab](lab.html) runs in your browser with nothing to install. It has four short experiments. You can build Shannon's letter and word chains, write rules for a small ELIZA and find out where they break, tune a tiny prediction model, and decide what a model needs to be told before it can answer a customer. You can also walk through the request above step by step.

The `code/` folder has `first_call.py`, which builds the same request, prints it, and sends it if you provide an API key.

## Next

Article {{n:neural-networks}} picks up the learning side of the story, how neural networks went from a 1958 experiment to the 2012 moment when graphics chips made deep learning work. It is the most technical of the history articles, so if you are short on time you can skip ahead to Article {{n:transformers}} on transformers and come back to it later.

## References and further reading

These are the papers and books behind this article, in order of publication, followed by the API documentation.

* **Menabrea, L. F. and Lovelace, A. A. (1843)** - "Sketch of the Analytical Engine Invented by Charles Babbage," with notes by the translator. *Scientific Memoirs*, 3, 666-731.
* **Markov, A. A. (1913)** - "An Example of Statistical Investigation of the Text *Eugene Onegin* Concerning the Connection of Samples in Chains." *Bulletin of the Imperial Academy of Sciences of St. Petersburg*, 7(3). English translation in *Science in Context*, 19(4), 591-600, 2006.
* **Shannon, C. E. (1938)** - "A Symbolic Analysis of Relay and Switching Circuits." *Transactions of the American Institute of Electrical Engineers*, 57(12), 713-723. From his 1937 MIT master's thesis.
* **Shannon, C. E. (1948)** - "A Mathematical Theory of Communication." *Bell System Technical Journal*, 27(3), 379-423, and 27(4), 623-656. Section 3 has the approximations to English.
* **Shannon, C. E. (1951)** - "Prediction and Entropy of Printed English." *Bell System Technical Journal*, 30(1), 50-64.
* **Backus, J. W. et al. (1957)** - "The FORTRAN Automatic Coding System." *Proceedings of the Western Joint Computer Conference*, 188-198.
* **Weizenbaum, J. (1966)** - "ELIZA: A Computer Program for the Study of Natural Language Communication Between Man and Machine." *Communications of the ACM*, 9(1), 36-45.
* **Zadeh, L. A. (1965)** - "Fuzzy Sets." *Information and Control*, 8(3), 338-353.
* **Shortliffe, E. H. (1976)** - *Computer-Based Medical Consultations: MYCIN.* American Elsevier.
* **Weizenbaum, J. (1976)** - *Computer Power and Human Reason: From Judgment to Calculation.* W. H. Freeman.
* **Rumelhart, D. E., Hinton, G. E. and Williams, R. J. (1986)** - "Learning representations by back-propagating errors." *Nature*, 323, 533-536.
* **Vaswani, A. et al. (2017)** - "Attention Is All You Need." *Advances in Neural Information Processing Systems 30.* [arXiv:1706.03762](https://arxiv.org/abs/1706.03762)
* **OpenAI** - Chat Completions API reference.
* **Anthropic** - Messages API reference.
