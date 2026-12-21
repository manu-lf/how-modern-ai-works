---
title: "Lab: Reading an Invoice"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Shrink an invoice until it is cheap to send and still readable, see the request in three providers' formats, and choose the checks that catch misread invoices."
keywords: [multimodal API demo, image tokens calculator, base64 image request, GPT-4o image tokens, Claude image tokens, invoice extraction demo, document AI validation]
---

# Lab: Reading an Invoice

This lab goes with [Article {{n}}: Seeing and Hearing](index.html). It has two experiments about one everyday job, getting the numbers off an invoice. Each takes about three minutes.

**What you will do:**

* **Choose how big a picture to send** - clear enough to read, and cheap enough to send thousands of them.
* **Catch the invoices a model misread** - without stopping the good ones.

Both have a hint and a worked solution. Everything runs in your browser, and the invoices and their vendor are fictional.

## 1. How big a picture do you need?

You will be preparing a *multimodal* request, one that carries a picture as well as text, and choosing how much detail to send.

**The problem:** you want a model to read thousands of invoices. A large, sharp image costs more. Shrink it and it gets cheaper, until the prices blur and the model misreads them.

**What you control:**

* **The size of the picture** - from full size to a tenth. The page really does shrink it.

**What to do:**

1. **Press "Test this size"** at full size.
2. **Move the slider down**, watch the close-up, and test until both goals are met.
3. **Try a picture of your own**, such as a photo of a receipt.

<!-- lab: inspect -->

**What it showed:** a picture costs money by size. Your own eyes are a fair first test. If you can't read the close-up, a model will probably struggle too.

## 2. Catch the misread invoices

You will be setting up *validation*, plain checks that test whether the numbers a model read make sense.

**The problem:** the model now and then gets a digit wrong, and the wrong invoices look just as tidy as the right ones. Checking each by hand defeats the purpose. Asking the model if it is sure does not help much, because it can be wrong and sound certain.

**What you control:**

* **The checks** - six to turn on or off. An invoice that fails one goes to a person.

**What to do:**

1. **Press "Test on seven invoices"** with only the first check on.
2. **Turn on the checks you think will help**, until both goals are met.

<!-- lab: checks -->

**What it showed:** you caught every mistake with arithmetic, a calendar and a list of purchase orders. The model reads, and ordinary code decides when to ask a person.

### Look at one of them up close

This is Invoice 2 from the list, as the person checking it would see it. Click a box on the invoice to see what the model read there, then send the wrong line to review.

<!-- lab: extract -->
