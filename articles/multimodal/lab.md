---
title: "Lab: Images, Tokens and an Invoice"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Look inside a multimodal request with a sample invoice or your own image, compare token estimates and provider formats, and walk through an invoice extraction where validation catches a misread digit."
keywords: [multimodal API demo, image tokens calculator, base64 image request, GPT-4o image tokens, Claude image tokens, invoice extraction demo, document AI validation]
---

# Lab: Images, Tokens and an Invoice

This lab goes with [Article {{n}}: Seeing and Hearing](index.html). Current models read images, scans and PDFs directly. To the application, an image is just another part of the message, sent as text-encoded data and billed in tokens like everything else. Everything runs in your browser. If you choose an image of your own, it is read locally and never uploaded. The invoice and its vendor are fictional.

**What you will do:**

* **Look inside a request that contains an image** - its size, its token cost and its format for three providers.
* **Check an invoice the model read** - and catch the digit it got wrong.

## 1. Look inside a multimodal request

Use the sample invoice or pick an image from your computer. The lab shows what the application would send: the size, the base64 text, an estimate of the tokens, and the request in each provider's format.

<!-- lab: inspect -->

The token estimates use each provider's published formula for images at the time of writing. GPT-4o cuts the image into 512 pixel tiles, and Claude divides width times height by 750. Newer models may count differently, so check the token counts reported back on real requests.

## 2. Invoice to structured data

This is an example of the fields a model read from the sample invoice, in the fixed shape a structured output request returns (Article {{n:conversations-and-context}}). One digit was misread. Run the checks, find it on the image, and send it to review.

<!-- lab: extract -->

Every check here is a few lines of ordinary code. The model does the reading, and plain code decides whether to trust what it read.
