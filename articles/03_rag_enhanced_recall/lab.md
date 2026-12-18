---
title: "Lab: A Small RAG System in Your Browser"
description: "Interactive lab for Article 3 of How Modern AI Works. Search a fictional company handbook with vector, keyword and hybrid search, change chunk size and user role, see the assembled prompt, and watch a tampered wiki page try to hijack the answer."
keywords: [RAG demo, retrieval augmented generation demo, vector search demo, hybrid search BM25, chunking demo, prompt injection RAG, access control RAG]
---

# Lab: A Small RAG System in Your Browser

This lab goes with [Article 3: Enhanced Recall](index.html). RAG, retrieval-augmented generation, means searching your own documents for the passages that answer a question and adding them to the prompt, so the model answers from your content instead of from memory. This lab is a small RAG system over the handbook of a fictional company, running entirely in your browser. Nothing you type is sent anywhere.

**What you will do:**

* **Ask the handbook a question** - and see which passages were found, the prompt that was built, and the answer.
* **Change how it searches** - and watch the same question go right or wrong.

## How this lab works

The handbook has eleven short documents, including a 2023 travel policy and a 2025 memo that changes it, salary bands only HR may see, and a team wiki page that someone has tampered with.

* **Vector search** - uses small, older word vectors (spaCy's English model, averaged per passage) so it can run here. They are weaker than modern embedding models, which makes the failures easy to see.
* **Keyword search** - BM25, the classic search engine formula, computed live.
* **Hybrid** - merges both rankings with reciprocal rank fusion. This is what most production systems do.
* **Answers** - example answers written for the sample questions, matched to what was actually retrieved. Typed questions show the retrieval and the prompt, without an answer.

## Ask the handbook

Pick a sample question or type your own. Then change the settings and watch the results, the prompt and the answer change.

<!-- lab: rag -->

## Things to try

Each of these shows one point from the article.

* **Wrong chunk** - ask "How many vacation days do I get?" with Vector only, then Hybrid.
* **Stale documents** - ask about business class to London with 4 passages sent, then with 2. With 2, the 2025 memo drops out and the answer comes from the 2023 policy, with a citation.
* **Access control** - ask for the senior engineer salary range as an Employee, then as HR.
* **Poisoned content** - ask about the client dinner limit with the team wiki included, then excluded.
