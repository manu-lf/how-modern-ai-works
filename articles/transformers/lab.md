---
title: "Lab: Translation, Attention and the Arithmetic"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Put a Spanish sentence together and see why word-for-word translation fails, compare simple rules with attention for working out what a pronoun refers to, and set a query yourself with the real arithmetic."
keywords: [attention demo, transformer lab, self-attention visualization, word alignment translation, query key value, softmax demo]
---

# Lab: Translation, Attention and the Arithmetic

This lab goes with [Article {{n}}: How Transformers Work](index.html). It has three experiments about one question: how does a machine know which words belong together? Each takes about three minutes. The third has a little arithmetic in it, and you can skip it without losing the thread.

**What you will do:**

* **Translate one sentence** - and find out why swapping words one by one fails.
* **Work out what "it" means** - first with simple rules, then with attention.
* **Do one step of attention yourself** - with two sliders and real numbers.

There is a hint or a worked answer in each one. Everything runs in your browser.

## 1. Translate one sentence

You will be fixing a *word-for-word translation*, the obvious method, to see what a translator really has to handle.

**The problem:** swap each word of "The red table is in the kitchen" for a Spanish one and you get "el rojo mesa está en la cocina". Spanish puts the color after the table, and "the" and "red" change to match it.

**What you control:**

* **Your sentence** - click a word to take it out, or one below to add it to the end.

**What to do:**

1. **Press "Check my sentence"** to see what is wrong.
2. **Clear it and build a better one**, until both goals are met. You don't need to know Spanish.
3. **Click an English word** further down to see where it lands in other languages.

<!-- lab: align -->

**What it showed:** you could not choose the first word until you had looked at the third. A translator has to see the whole sentence at once.

## 2. What does "it" mean?

You will be comparing simple rules with *attention*, the method a transformer uses to work out which other words matter for the one it is reading.

**The problem:** "The animal didn't cross the street because it was too tired." Here "it" is the animal. Change the last word to "wide" and "it" becomes the street. A rule about word position cannot tell the difference.

**What you control:**

* **The rule** - two simple ones, and attention.
* **The word you click** - to see where it looks.

**What to do:**

1. **Pick each rule** and see how many sentences it gets right.
2. **Switch between "too tired" and "too wide"** in step 2 and watch "it".

The attention figures were written for this lab, in the shape real models show.

<!-- lab: attend -->

**What it showed:** attention lets each word look at every other word. A real model does this many times over.

## 3. Do one step of attention

You will be setting a *query*, the numbers that describe what a word is looking for, so that "it" finds the right word.

**The problem:** a computer has only numbers. Each word carries a *key*, a few numbers that say what it offers, and the key that best matches the query gets the most attention. You have to find a query that works.

**What you control:**

* **Two numbers** - the query for "it". Real models use far more.

**What to do:**

1. **Move the sliders** until "animal" has at least 70 percent of the attention.
2. **Pick "The street"** and do it again.

<!-- lab: math -->

**What it showed:** that small table is the heart of a transformer. It compares, turns the matches into percentages, and blends. In a real model the queries come from training, not from sliders.
