# How to review an article

This guide is for anyone reviewing How Modern AI Works, whether a person or an AI tool. It says who the articles are for, how they are meant to read, and what feedback helps most. The full background is in [NORTHSTAR.md](NORTHSTAR.md).

## Who the articles are for

The series explains how modern AI works, with historical perspective and real-world feedback, to business and technical audiences. Many readers are not engineers. Each article has three tracks built in:

* **Skim** - the first half is a light version. A reader can stop there and move on without feeling something is missing.
* **Full** - the whole article, with the technical detail and worked examples.
* **Full plus labs** - the article and then its lab, for technical readers and the curious.

Readers can go to any article in any order, so each one should also make sense to someone who lands on it directly.

It helps to say which track you read, and whether you were reading as a business or a technical reader.

## Language

The writing should be plain enough that a reader never has to stop and decode a sentence.

* **Simple words** - short sentences and everyday words, where they say the same thing.
* **Industry terms** - used when readers will meet them at work, and explained in the text the first time the series uses them. Each should also have a hover definition and an entry in the dictionary, [Concepts and Terms](terms.html), for readers who forget.
* **Introduce it once, properly** - a key concept or acronym is spelled out and explained where the series first uses it. Early articles assume very little.
* **Then trust the reader** - once a term such as context window has been introduced and used a few times, later articles use it without defining it again. Anyone who needs a reminder has the hover definition and the dictionary.

## Voice

The articles explain things. They do not sell, and they do not claim to be the best tutorial on anything.

* **Understated** - please flag boasting, hype, superlatives and anything that sounds like a pitch for Leapfrog, the author or the series.
* **Friendly, not lecturing** - flag anything that talks down to the reader or explains the obvious.
* **Honest about limits** - a claim should be no stronger than its evidence. A limit is stated once, plainly.

Suggestions to make the writing punchier or more promotional are usually not a fit.

## Asides and "From the field"

Side notes and the author's own stories are a large part of what makes the series relatable, so please do not suggest cutting them just to save space.

* **Asides** - optional detail in a shaded box. The article should still make sense without them.
* **From the field** - short, true stories from Manu's own work. Say where one would help, or where one does not connect to the point. Reviewers and AI tools should never make one up or add details to one.

## Labs

A lab should lead the reader from a problem to a technique to a solution. It is more than a demo. For each experiment, ask "what is the problem, and what am I doing here?" The answer should be on the page before the first control.

* **The way in** - one or two sentences that say what the reader will be doing, name the method and say in plain words what it is for. For example: "You will be designing a fan controller using fuzzy logic, a method for keeping control systems steady with rules that can be partly true."
* **The problem** - a situation the reader can recognize, and what goes wrong with the obvious approach.
* **What makes it hard** - why the obvious approach cannot simply be adjusted until it works.
* **The idea** - how the technique gets around that, in plain words.
* **What you control** - a short list of the things the reader can change, in plain words, before the first control appears.
* **What to do** - two or three numbered steps, in order, and what to look for each time. The reader should see the obvious approach fail and the technique succeed.
* **Something to build** - where the idea allows it, the reader sets it up rather than watching it run: choose the inputs, write the rules, then test the result against clear goals. A wrong answer says what failed.
* **Help when stuck** - a hint that points at the next thing to fix, and a solution that fills in a working answer and says why it works.
* **A few minutes** - an experiment should take about three minutes. We are explaining an idea to a curious reader, not teaching a course for engineers. Anything more technical goes in an optional look inside. Keep the text to about 150 words an experiment, and a lab to four experiments at most.
* **What it showed** - a short close that says what the reader just saw, where it is used and where it stops working.

The fan experiment in the lab for The Quiet Decades is the example to compare against. Flag any experiment that only says to move a control and watch.

## Checklist for each article

These are the questions to ask of every article. A short answer to each is enough.

1. **Audience** - is it clear who this is for and why they should care?
2. **Skim** - does the first half stand on its own and end in a satisfying place?
3. **Full** - does the second half add depth, rather than repeat the first?
4. **Plain language** - which sentences did you have to read twice?
5. **Terms** - is each new concept or acronym introduced properly the first time the series uses it? In later articles, is anything explained again that readers already know by then?
6. **Accuracy** - is anything wrong, overstated or out of date? Please include a source if you can.
7. **Dated facts** - do model names, prices and limits carry an "as of" date?
8. **Voice** - does anything sound boastful, salesy or like a lecture?
9. **Relatability** - is there a story or example that makes it real, and where would another help?
10. **Lab** - does each experiment start with a problem, say what makes it hard and show the technique solving it? Is it clear what to do and what you can change? Did it take about three minutes? Did it work on your device? Are simulated responses labelled?
11. **Flow** - does it connect to the articles before and after it?

## How to send feedback

The most useful feedback names the article, quotes the sentence and says what the problem is for the reader. A suggested rewrite is welcome but not needed. It also helps to separate errors from matters of taste, and to say what worked.

* **On the website** - press the feedback button at the top of any page. It saves your note with a screenshot, the page address and the version. Notes stay in your browser until you email or download them, from the panel or from [the feedback page](feedback.html), so please remember to send them.
* **AI reviewers** - list findings by article, most important first, marked as an error, an oversimplification, a gap or an optional improvement. Do not edit the articles directly. The author decides what changes.
