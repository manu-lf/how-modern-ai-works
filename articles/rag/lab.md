---
title: "Lab: A Small RAG System in Your Browser"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Set up the search for a company handbook so seven questions come out right, then decide which pages each person may see, and keep a tampered page out."
keywords: [RAG demo, retrieval augmented generation demo, vector search demo, hybrid search BM25, chunking demo, prompt injection RAG, access control RAG]
---

# Lab: A Small RAG System in Your Browser

This lab goes with [Article {{n}}: Enhanced Recall](index.html). It has two experiments with the handbook of a fictional company, and a system that answers questions from it. Each takes about three minutes.

**What you will do:**

* **Set up the search** - so that seven staff questions get the right answer.
* **Decide who sees what** - including a page someone has tampered with.

Both have a hint and a worked solution. The search is real and runs in your browser. The answers were written for the lab and matched to the pages the search finds.

## 1. Get the right page to the model

You will be tuning *RAG*, retrieval-augmented generation, a method that searches your documents and gives the model the passages it needs to answer.

**The problem:** the model has never seen this handbook, so it can only answer from what the search sends it. Send the wrong page and it answers wrongly, sometimes with a citation. Send everything and you pay for it on every question.

**What you control:**

* **How it searches** - by meaning, by matching words, or both.
* **What it sends** - single paragraphs or whole documents.
* **How many** - 2, 4 or 6 of them.

**What to do:**

1. **Press "Ask the seven questions"** and read the wrong answers.
2. **Change one setting at a time** until both goals are met.

<!-- lab: tune -->

**What it showed:** a wrong answer from a system like this is often a search problem. The London flight question is a good example. The old travel policy was found, and the memo that replaced it was not.

## 2. Keep the wrong pages out

You will be setting *access control*, the rules for which pages a search may use, depending on who is asking.

**The problem:** the handbook includes a salary page that only HR may open. It also has a team wiki page that anyone can edit, and someone has hidden an instruction to the AI in it. The search will happily find both.

**What you control:**

* **The salary page** - who the search may use it for.
* **The wiki page** - whether the search uses it at all.

**What to do:**

1. **Press "Ask the three questions"** and see what goes wrong.
2. **Try telling the model what to do**, and see whether that is enough.
3. **Find settings** that meet all three goals.

<!-- lab: guard -->

**What it showed:** asking the model to keep a secret, or to ignore a planted instruction, helps some of the time. Leaving the page out of the request works every time.

### Ask your own questions

This is the whole system on one page, with the scores, the prompt and the pages it found. Questions you type yourself show everything except an answer.

<!-- lab: rag -->

### How the search works

There are three ways to search the handbook, all worked out live on this page.

* **By meaning** - often called vector search. To run in a browser it uses small, older word embeddings from spaCy, an open source language toolkit. They are weaker than modern ones, which makes the failures easy to see.
* **By matching words** - keyword search, using BM25, the classic search engine formula.
* **Both together** - called hybrid search. It gives credit to passages that rank high in either list, and is a common choice in real systems.
