---
title: "Lab: Translation, Attention and the Arithmetic"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Line up a sentence with its Spanish, German, Japanese, Turkish and Hawaiian translations, see where each word looks with attention, and set a query yourself to watch the attention arithmetic recompute."
keywords: [attention demo, transformer lab, self-attention visualization, word alignment translation, query key value, softmax demo]
---

# Lab: Translation, Attention and the Arithmetic

This lab goes with [Article {{n}}: How Transformers Work](index.html). It starts with why translation needs context, then shows where a word looks when a model reads a sentence, and ends with the small piece of arithmetic that does it. Everything runs in your browser.

**What you will do:**

* **Line up sentences across languages** - and see where word order flips and where gender links words together.
* **Pick a word and see where it looks** - including the "it was too tired" example and a word with two meanings.
* **Set a query yourself** - and watch the scores, the softmax weights and the blended result change.

## 1. Where the words go

Pick a sentence and click an English word. The matching words light up in each translation, and the note under each one says what changed.

<!-- lab: align -->

Notice how often one English word becomes two, or two become one, and how often a word moves to the other end of the sentence. A word-for-word swap gets none of these right.

## 2. Where a word looks

Pick an example and a version, then click one of the outlined words to make it the query. The shading shows how much attention it pays to each of the others.

<!-- lab: attend -->

These weights are illustrative, written for this lab in the shape that real attention heads show. A real model has many heads in many layers, and each one looks for something different.

## 3. The arithmetic

This is one attention step with tiny two-number vectors, so every number fits on screen. The arithmetic is real. Move the two sliders to change the query for "it".

<!-- lab: math -->

Try pushing the second number up. The weight moves from "animal" to "street", and the blended value for "it" follows. A real model does exactly this with vectors of a few thousand numbers, for every token, in every head and every layer.
