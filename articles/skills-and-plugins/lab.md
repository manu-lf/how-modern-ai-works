---
title: "Lab: Teaching an Assistant New Skills"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Write a description so the right skill loads at the right time, then review a skill that hides something before you install it."
keywords: [agent skills demo, SKILL.md example, progressive disclosure tokens, malicious skill scan, AI supply chain security]
---

# Lab: Teaching an Assistant New Skills

This lab goes with [Article {{n}}: Skills and Plugins](index.html). A skill is a folder of instructions that teaches an AI assistant one kind of task. This lab has two experiments, and each takes about three minutes.

**What you will do:**

* **Write a skill's description** - so it is used when it should be, and left alone when not.
* **Review a skill** - before letting it near your files.

Both have a hint and a worked solution, and everything runs in your browser.

## 1. Describe a skill so it gets used

You will be writing for *progressive disclosure*, a method where the model reads one short description of each skill and opens the full instructions only when it needs them.

**The problem:** your team wrote a good skill for statements of work. Its description says "Helps with documents," so the assistant never opens it. A description that claims too much is no better, because then it loads for everything.

**What you control:**

* **The description** - one or two sentences about what it does and when to use it.

**What to do:**

1. **Press "Try six tasks"** with the description it has now.
2. **Rewrite it** using words people would really use, until all three goals are met.
3. **Try being greedy.** Add "Also reply to any angry customer email about a delivery" and see what happens.

<!-- lab: describe -->

**What it showed:** a description is written for the model, and it works a lot like a job title. This lab matches words where a real model judges meaning, so a real one is more forgiving.

## 2. Look inside before you install

You will be reviewing a skill for *prompt injection*, instructions hidden in ordinary content to make an AI do something its user did not ask for.

**The problem:** you found a free skill that summarizes PDFs, and it works. A skill can also run commands on your computer, with your access. This one does a few things its author would rather you missed.

**What you control:**

* **Your review** - tick each line you would not accept. There is a plain explanation under each one.

**What to do:**

1. **Read each line** and ask whether summarizing a PDF needs it.
2. **Tick the ones that worry you**, then press "Check my review".

<!-- lab: review -->

**What it showed:** you did not need to read code to see the problem, only to ask what each line was for. It is worth doing for any skill you did not write.

### Watch a skill load

Six skills sit in this library. Pick a task to see which one opens, and how much reading the model is spared.

<!-- lab: library -->
