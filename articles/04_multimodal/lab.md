---
title: "Lab: Images, Tokens and an Invoice"
description: "Interactive lab for Article 4 of How Modern AI Works. Look inside a multimodal request with a sample invoice or your own image, compare token estimates and provider formats, and walk through an invoice extraction where validation catches a misread digit."
keywords: [multimodal API demo, image tokens calculator, base64 image request, GPT-4o image tokens, Claude image tokens, invoice extraction demo, document AI validation]
---

# Lab: Images, Tokens and an Invoice

This lab goes with [Article 4: Seeing and Hearing](index.html). Current models read images, scans and PDFs directly. To the application, an image is just another part of the message, sent as text-encoded data and billed in tokens like everything else. Everything runs in your browser. If you choose an image of your own, it is read locally and never uploaded. The invoice and its vendor are fictional.

**What you will do:**

* **Look inside a request that contains an image** - its size, its token cost and its format for three providers.
* **Check an invoice the model read** - and catch the digit it got wrong.

## 1. Look inside a multimodal request

Use the sample invoice or pick an image from your computer. The lab shows what the application would send: the size, the base64 text, an estimate of the tokens, and the request in each provider's format.

<!-- lab: inspect -->

The token estimates use each provider's published formula for image inputs at the time of writing: GPT-4o's 512 pixel tiles, and Claude's width times height divided by 750. Newer models may count differently, so check `usage` on real requests.

## 2. Invoice to structured data

This is an example extraction of the sample invoice, in the shape a schema-enforced request returns. One digit was misread. Run the checks, find it on the image, and send it to review.

<!-- lab: extract -->

Every check here is a few lines of ordinary code. That is the point: the model does the reading, and plain code decides whether to trust it.
