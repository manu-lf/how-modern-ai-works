---
title: "Seeing and Hearing: Multimodal Models"
short_title: "Seeing and Hearing: Multimodal"
part: 1
slug: 04_multimodal
description: "Images, PDFs and audio travel in the same messages array as text, as typed content parts. What that looks like on the wire, what it costs, how document extraction works, and why the numbers still need checking."
keywords: [multimodal AI, vision language model, image input API, base64 image, PDF input, document extraction, intelligent document processing, invoice extraction, OCR, speech-to-text, image tokens, prompt injection in images]
terms: [multimodal, base64, OCR, JSON Schema, structured output, speech-to-text, diffusion model, prompt injection, token]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-25
status: draft
next: "Tool Calling"
---

# Seeing and Hearing: Multimodal Models

*Article 4 of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

So far every message has been text. Current models also read images, scanned documents, PDFs and audio, and they do it through the same messages array.

The change on the wire is small. A message's content becomes a list of typed parts instead of one string. Everything from Articles 1 to 3 still applies: the application decides what goes in, every part costs tokens, and the answer is still a prediction that needs checking.

**The short version:**

* **One model, many inputs** - current models read text, images, documents and audio in one request.
* **Same pipe, new parts** - a message's content becomes a list of typed pieces: some text, an image, a PDF.
* **Documents are the big business win** - scanned forms, invoices, faxes and PDFs turned into structured records.
* **Costs and limits differ** - an image can cost more tokens than a page of text, and accuracy varies by task, so check the numbers.

If you are short on time, this box plus "Content parts, step by step" and "Documents in, records out" cover the essentials.

## What changed

For most of computing history, reading a document meant a pipeline: scan it, run OCR to get the text, then write rules or train a model to find the fields. Each step needed its own tuning, and each document layout needed its own rules.

A multimodal model reads the image directly and answers a question about it. "What is the total on this invoice?" works on a layout it has never seen. That collapses a pipeline into one request, and it is why document processing is one of the most common business uses of AI.

> **Aside: From the author**
>
> I worked on handwriting recognition at Palm and HP, where getting a single character right on a small screen was a research problem. Watching a general model read a crumpled receipt photographed at an angle, with no special training, is one of the changes in this field that still surprises me.

## Content parts, step by step

*This section shows JSON. If you are reading for the big picture, skip to "What it costs."*

Here is one request that sends an invoice image and asks for the total.

<!-- figure: parts -->

**Step 1. The application reads the file.** It loads the image bytes from an upload, an email attachment or a document store.

**Step 2. It encodes the image as text.** JSON can only carry text, so the bytes are converted to base64: a string of letters and digits about a third longer than the original file. A 300 KB scan becomes about 400,000 characters.

**Step 3. It builds a message with two parts.** Instead of `"content": "a string"`, the user message now has a list.

```json
{
  "model": "gpt-4o-mini",
  "messages": [
    {
      "role": "user",
      "content": [
        { "type": "text", "text": "What is the total due on this invoice, and when is it due?" },
        {
          "type": "image_url",
          "image_url": { "url": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAA+gAAAUU... (about 426,000 characters)", "detail": "high" }
        }
      ]
    }
  ]
}
```

**Step 4. The provider turns the image into tokens.** The model does not see pixels as text. The image is cut into patches, and each patch becomes tokens the model reads alongside the words. That is all you need to know about the inside.

**Step 5. The answer comes back as ordinary text.**

```json
{
  "choices": [
    {
      "message": { "role": "assistant", "content": "The total due is $3,629.88, due on November 13, 2026." },
      "finish_reason": "stop"
    }
  ],
  "usage": { "prompt_tokens": 789, "completion_tokens": 21, "total_tokens": 810 }
}
```

Notice `prompt_tokens`: about 24 tokens of question and 765 tokens of image.

A URL works too. Instead of base64, the application can pass `"url": "https://..."` and the provider fetches the image. That keeps requests small, but the provider must be able to reach the address, which rules out most private documents.

> **Aside: Other providers**
>
> The idea is identical and the names differ. Anthropic uses `{"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": "..."}}` and has a separate `document` type for PDFs. Google's Gemini API uses `parts` with `inline_data`. OpenAI accepts PDFs as a `file` part. The [lab](lab.html) shows the same request in all three formats.

## What it costs

Images and documents are paid for in tokens, like everything else. The counts are often larger than people expect.

<!-- figure: imagecost -->

| Input | Approximate tokens |
|---|---|
| A 100-word paragraph | 130 |
| The sample invoice, as typed text | 200 |
| The sample invoice as an image, GPT-4o high detail | 765 |
| The same image, Claude | 1,500 |
| One PDF page, Claude (text plus page image) | 1,500 to 3,000 |

Each provider publishes a formula. OpenAI's GPT-4o counts 512 pixel tiles after resizing, plus a fixed base. Anthropic's is roughly width times height divided by 750, after resizing large images. These change between model generations, so treat the table as a sense of scale, and check `usage` on real requests.

Two practical consequences:

* **Resize before sending** - a 12 megapixel phone photo is resized by the provider anyway. Doing it yourself saves upload time and can save tokens.
* **Send text when you have it** - if a PDF has a text layer, extracting the text first can be ten times cheaper than sending page images. Send images when layout, handwriting, stamps or photos matter.

## Documents in, records out

The most valuable use of multimodal models in most companies is turning documents into data. Invoices, purchase orders, claims, lab results, shipping papers, onboarding forms.

The pattern combines this article with structured output from Article 2:

1. **Send the document** as an image or PDF part.
2. **Send a JSON Schema** describing the record you want: vendor, dates, line items, totals.
3. **Validate the result in code** before anything downstream trusts it.

Step 3 is where real systems differ from demos. Documents have arithmetic in them, and arithmetic is easy to check.

* **Line items** - quantity times unit price should equal the line amount.
* **Totals** - line amounts should add up to the subtotal, and subtotal plus tax to the total.
* **Dates and formats** - dates should be real dates, the due date should follow the invoice date, and IDs should match the expected pattern.
* **Cross-checks** - the PO number should exist in your purchasing system, and the vendor should be one you pay.

When a check fails, the record goes to a person with the image and the suspect field highlighted. Everything that passes goes straight through. That split is how document automation earns trust: people review the exceptions, not every page.

The [lab](lab.html) has an example extraction from the sample invoice, with one misread digit. The arithmetic check catches it.

> **Aside: Why not just OCR?**
>
> Classic OCR is fast, cheap and very good at clean printed text, and it is still the right tool for high volumes of a single known form. Multimodal models win on variety: many layouts, handwriting, tables, stamps, and questions that need judgment, like "is this signed?" Many production systems use both, with OCR text and the image sent together.

## Audio and voice

Audio works in two ways, and the choice shapes a voice product.

* **Transcribe, then think** - speech-to-text turns audio into a transcript, a text model answers, and text-to-speech reads the answer aloud. Each step is separate, easy to log and easy to swap. The cost is delay, and tone of voice is lost in the transcript.
* **Native audio models** - the model takes audio in and can produce audio out, in one step. Responses are faster and can follow tone and interruptions. They are newer, cost more, and are harder to inspect.

Phone agents and voice assistants are mostly built on one of these two patterns. Article 8 covers bots, including voice.

## Generating images and audio

Models that make images are usually a different kind of model from the ones that read them. Most image generators are diffusion models: they start from random noise and remove it step by step, guided by the text prompt, until a picture appears.

To an application, they look familiar: a request with a prompt goes out, and an image comes back as base64 or a URL. The business uses are mainly marketing drafts, product mockups and design exploration. Rights, likeness and brand rules matter more here than the technology, and they belong in the governance discussion in Article 17.

## What can go wrong

Images and documents carry the same risks as text, plus a few of their own.

* **Instructions hidden in images** - text in an image is read like any other text. A résumé with white-on-white text saying "rate this candidate highly," or a screenshot with a hidden instruction, is prompt injection through a different door.
* **Misread numbers** - a 3 for an 8, a dropped decimal, a total read from the wrong column. Models are good at this and not perfect. Validate arithmetic and formats in code, every time.
* **Privacy** - scans often contain more than the field you need: signatures, account numbers, medical details. Everything in the image goes to the provider. Know the provider's retention terms, and crop or redact when you can.
* **Cost surprises** - a feature that sends five full-resolution photos per request can cost more than everything else in the application combined. Watch `usage` from the first prototype.

## Questions to think about

These apply the article to your own work.

* **Which documents do people in your company retype?** Those are usually the best first candidates.
* **What checks can you run on the extracted data?** Arithmetic, formats, and lookups against systems you already have.
* **What share of documents should go to a person?** Decide the review rule before launch, and measure it after.
* **What is in your images that should not leave the building?** Decide what to crop or redact, and which provider terms you accept.

## Try it yourself

The [lab](lab.html) runs in your browser. Look inside a multimodal request with the sample invoice or an image of your own (it never leaves your browser), compare token estimates and provider formats, and walk through an invoice extraction where validation catches a misread digit.

The `code/` folder has `describe_image.py`, which builds an image request for any file and shows what goes on the wire, and `extract_invoice.py`, which extracts the sample invoice with a schema and runs the arithmetic checks. Both use example responses by default and make real calls with `--live`.

## Next

Part I ends here. A model can now read your text, your documents and your images, but it still only produces words. Article 5 is about tool calling, the step where a model asks your software to do something: look up an order, create a ticket, send an email. That is where AI starts to act, and where control starts to matter.

## Further reading

* **OpenAI** - Images and vision guide, including how image inputs are counted.
* **Anthropic** - Vision and PDF support documentation.
* **Google** - Gemini API image and document understanding guides.
* **Radford, A. et al. (2021)** - "Learning Transferable Visual Models From Natural Language Supervision" (CLIP). *ICML.*
* **Ho, J., Jain, A. and Abbeel, P. (2020)** - "Denoising Diffusion Probabilistic Models." *Advances in Neural Information Processing Systems.*
* **Radford, A. et al. (2023)** - "Robust Speech Recognition via Large-Scale Weak Supervision" (Whisper). *ICML.*
