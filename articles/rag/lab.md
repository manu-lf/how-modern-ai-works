---
title: "Lab: A Small RAG System in Your Browser"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Search a fictional company handbook with vector, keyword and hybrid search, change chunk size and user role, see the assembled prompt, and watch a tampered wiki page try to hijack the answer."
keywords: [RAG demo, retrieval augmented generation demo, vector search demo, hybrid search BM25, chunking demo, prompt injection RAG, access control RAG]
---

# Lab: A Small RAG System in Your Browser

This lab goes with [Article {{n}}: Enhanced Recall](index.html). RAG, retrieval-augmented generation, means searching your own documents for the passages that answer a question and adding them to the prompt, so the model answers from your content instead of from memory. This lab is a small RAG system over the handbook of a fictional company, running entirely in your browser. Nothing you type is sent anywhere.

**What you will do:**

* **Ask the handbook a question** - and see which passages were found, the prompt that was built, and the answer.
* **Change how it searches** - and watch the same question go right or wrong.

The handbook has eleven short documents, including a 2023 travel policy and a 2025 memo that changes it, salary bands only HR may see, and a team wiki page that someone has tampered with.

## 1. Ask the handbook

You will be tuning a *RAG* system, one that searches for the passages that answer a question and gives them to the model, and seeing how each choice changes the answer.

Pick a sample question or type your own. Then change the settings and watch the results, the prompt and the answer change. Four questions to try:

* **Wrong chunk** - ask "How many vacation days do I get?" with Vector only, then Hybrid.
* **Stale documents** - ask about business class to London with 4 passages sent, then with 2. With 2, the 2025 memo drops out and the answer comes from the 2023 policy, with a citation.
* **Access control** - ask for the senior engineer salary range as an Employee, then as HR.
* **Poisoned content** - ask about the client dinner limit with the team wiki included, then excluded.

<!-- lab: rag -->

The answers were written for the sample questions and matched to what was actually found. Questions you type yourself show the search results and the prompt, without an answer.

### How the search works

There are three ways to search the handbook, all worked out live on this page.

* **Vector search** - searches by meaning. To run in a browser it uses small, older word embeddings (from spaCy's English model, averaged over each passage). They are weaker than modern embedding models, which makes the failures easy to see.
* **Keyword search** - searches by matching words, using BM25, the classic search engine formula.
* **Hybrid** - combines both result lists, giving credit to passages that rank high in either (a method called reciprocal rank fusion). This is what most real systems do.
