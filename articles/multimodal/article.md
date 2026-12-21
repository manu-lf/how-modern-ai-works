---
title: "Seeing and Hearing: Multimodal Models"
short_title: "Seeing and Hearing: Multimodal"
slug: multimodal
description: "Images, PDFs and audio travel in the same messages as text, as labeled parts. What that looks like in a request, what it costs, how reading data out of documents works, and why the numbers still need checking."
keywords: [multimodal AI, vision language model, image input API, base64 image, PDF input, document extraction, intelligent document processing, invoice extraction, OCR, speech-to-text, image tokens, prompt injection in images]
terms: [multimodal, OCR, base64, JSON, JSON Schema, structured output, speech-to-text, diffusion model, prompt injection, token]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-25
status: draft
---

# Seeing and Hearing: Multimodal Models

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

So far every message has been text. Current models can also read images, scanned documents, PDFs and audio. In the APIs shown here, they arrive as parts of the same messages as the text, though providers differ in the details. A model that handles more than one kind of input like this is called multimodal.

The change in the request itself is small. Instead of a message holding one piece of text, it holds a short list of parts, each labeled with its type, such as some text and then an image. Everything from Articles {{n:backstory}} to {{n:rag}} still applies. The application decides what goes in, every part costs tokens, and the answer is still a prediction that needs checking.

**The short version:**

* **One model, many inputs** - current models read text, images, documents and audio in one request.
* **Same messages, new parts** - a message can hold a list of labeled pieces, such as some text, an image and a PDF.
* **Documents are often the first use** - scanned forms, invoices, faxes and PDFs turned into structured records.
* **Costs and limits differ** - an image can cost more tokens than a page of text, and accuracy varies by task, so check the numbers.

If you are short on time, this box plus "Content parts, step by step" and "Documents in, records out" cover the essentials.

## What changed

For most of computing history, getting information out of a paper document took several separate steps. You scanned it, ran OCR (optical character recognition, software that turns a picture of text into actual text), and then wrote rules or trained a model to find the fields you wanted. Each step needed its own tuning, and each new document layout needed its own rules.

A multimodal model reads the image directly and answers a question about it. "What is the total on this invoice?" works even on a layout it has never seen. Several steps become one request, which is a big part of why document processing is one of the most common business uses of AI.

> **Aside: From the field**
>
> I worked on handwriting recognition at Palm and HP, where getting a single character right on a small screen was a research problem. Watching a general model read a crumpled receipt photographed at an angle, with no special training, is one of the changes in this field that still surprises me.

## Content parts, step by step

*This section shows the actual request. If you are reading for the big picture, skip to "What it costs."*

Here is one request that sends an invoice image and asks for the total.

<!-- figure: parts -->

**Step 1. The application reads the file.** It loads the image bytes from an upload, an email attachment or a document store.

**Step 2. It turns the image into text characters.** JSON can only carry text, so the image is converted to base64, a standard way of writing any file as a long string of letters and digits. The result is about a third larger than the original file, so a 300 KB scan becomes about 400,000 characters.

**Step 3. It builds a message with two parts.** Instead of the content being a single piece of text, the user message now holds a list.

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

**Step 4. The provider turns the image into tokens.** The image is cut into small square patches, and each patch becomes tokens the model reads alongside the words, much as text was split into tokens in Article {{n:backstory}}. For this series that is as far inside as we need to go.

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

A web address works too. Instead of base64, the application can pass `"url": "https://..."` and the provider fetches the image itself. That keeps requests small, but the provider has to be able to reach the address, which rules out most private documents.

> **Aside: Other providers**
>
> The idea is the same and the names differ. Anthropic uses `{"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": "..."}}` and has a separate `document` type for PDFs. Google's Gemini API uses `parts` with `inline_data`. OpenAI accepts PDFs as a `file` part. The [lab](lab.html) shows the same request in all three formats.

## What it costs

Images and documents are paid for in tokens, like everything else, and the counts are often larger than people expect.

<!-- figure: imagecost -->

| Input | Approximate tokens |
|---|---|
| A 100-word paragraph | 130 |
| The sample invoice, as typed text | 200 |
| The sample invoice as an image, GPT-4o high detail | 765 |
| The same image, Claude | 1,500 |
| One PDF page, Claude (text plus page image) | 1,500 to 3,000 |

Each provider publishes a formula. OpenAI's GPT-4o counts 512 pixel tiles after resizing, plus a fixed base. Anthropic's is roughly width times height divided by 750, after resizing large images. These change between model generations, so treat the table as a sense of scale, and check `usage` on real requests.

Two practical points follow from this.

* **Resize before sending** - a 12 megapixel phone photo is resized by the provider anyway. Doing it yourself saves upload time and can save tokens.
* **Send text when you have it** - if a PDF has a text layer, extracting the text first can be ten times cheaper than sending page images. Send images when layout, handwriting, stamps or photos matter.

## Documents in, records out

In most companies the most valuable use of multimodal models is turning documents into data, such as invoices, purchase orders, claims, lab results, shipping papers and onboarding forms.

The approach combines this article with the structured output from Article {{n:conversations-and-context}}, where a JSON Schema describes exactly what the answer must look like.

1. **Send the document** as an image or PDF part.
2. **Send a JSON Schema** describing the record you want: vendor, dates, line items, totals.
3. **Validate the result in code** before anything downstream trusts it.

Step 3 is where systems in real use differ from demos. Business documents have arithmetic in them, and arithmetic is easy to check.

* **Line items** - quantity times unit price should equal the line amount.
* **Totals** - line amounts should add up to the subtotal, and subtotal plus tax to the total.
* **Dates and formats** - dates should be real dates, the due date should follow the invoice date, and IDs should match the expected pattern.
* **Cross-checks** - the PO number should exist in your purchasing system, and the vendor should be one you pay.

When a check fails, the record goes to a person, with the image and the suspect field highlighted, and everything that passes goes straight through. This is how document automation earns trust over time, with people reviewing the exceptions rather than every page.

The [lab](lab.html) has an example extraction from the sample invoice with one misread digit, which the arithmetic check catches.

> **Aside: Why not just OCR?**
>
> Classic OCR is fast, cheap and very good at clean printed text, and it is still the right tool for high volumes of a single known form. Multimodal models do better with variety, such as many layouts, handwriting, tables, stamps and questions that need judgment, like "is this signed?" Many systems in real use do both and send the OCR text and the image together.

## Audio and voice

Audio works in two ways, and the choice shapes a voice product.

* **Transcribe, then answer** - speech-to-text software turns the audio into a written transcript, a text model answers, and text-to-speech reads the answer aloud. Each step is separate, easy to record and easy to replace. The downside is delay, and tone of voice is lost in the transcript.
* **Audio models** - the model takes audio in and can produce audio out in a single step. Responses come faster and can follow tone of voice and interruptions. These models are newer, cost more and are harder to inspect.

Phone agents and voice assistants are mostly built on one of these two patterns. Article {{n:bots}} covers bots, including voice.

## Generating images and audio

Models that make images are usually a different kind of model from the ones that read them. Most image generators are diffusion models, which start from random visual noise and clean it up step by step, guided by the text prompt, until a picture appears.

To an application they look familiar. A request with a prompt goes out, and an image comes back as base64 or a web address. The business uses are mainly marketing drafts, product mockups and design exploration. Rights, likeness and brand rules matter more here than the technology, and they belong in the governance discussion in Article {{n:governance-observability}}.

## What can go wrong

Images and documents carry the same risks as text, plus a few of their own.

* **Instructions hidden in images** - text in an image is read like any other text. A résumé with white-on-white text saying "rate this candidate highly," or a screenshot with a hidden instruction, is the same prompt injection from Articles {{n:conversations-and-context}} and {{n:rag}}, arriving a different way.
* **Misread numbers** - a 3 read as an 8, a dropped decimal point, a total taken from the wrong column. Models are good at this but not perfect, so check arithmetic and formats in code every time.
* **Privacy** - scans often contain more than the field you need: signatures, account numbers, medical details. Everything in the image goes to the provider. Know the provider's retention terms, and crop or redact when you can.
* **Cost surprises** - a feature that sends five full-resolution photos per request can cost more than everything else in the application combined. Watch `usage` from the first prototype.

## Questions to think about

These questions apply the article to your own work.

* **Which documents do people in your company retype?** Those are usually the best first candidates.
* **What checks can you run on the extracted data?** Arithmetic, formats, and lookups against systems you already have.
* **What share of documents should go to a person?** Decide the review rule before launch, and measure it after.
* **What is in your images that should not leave the building?** Decide what to crop or redact, and which provider terms you accept.

## Try it yourself

The [lab](lab.html) runs in your browser. You can shrink an invoice, or an image of your own that never leaves your browser, until it is cheap to send and still readable, and see the request in three providers' formats. Then you choose the checks that catch misread invoices without stopping the good ones.

The `code/` folder has `describe_image.py`, which builds an image request for any file and shows what goes on the wire, and `extract_invoice.py`, which extracts the sample invoice with a schema and runs the arithmetic checks. Both use example responses by default and make real calls with `--live`.

## Next

Part I ends here. A model can now read your text, your documents and your images, but all it can do is write tokens back. Article {{n:tool-calling}} is about tool calling, which gives what the model writes a way to change something in the outside world, such as looking up an order, creating a ticket or sending an email, with your software deciding whether each one actually happens.

## References and further reading

These are the papers, standards and documentation behind this article. Papers come first, in order of publication.

* **Ho, J., Jain, A. and Abbeel, P. (2020)** - "Denoising Diffusion Probabilistic Models." *Advances in Neural Information Processing Systems 33.* [arXiv:2006.11239](https://arxiv.org/abs/2006.11239)
* **Radford, A. et al. (2021)** - "Learning Transferable Visual Models From Natural Language Supervision" (CLIP). *Proceedings of ICML 2021.* [arXiv:2103.00020](https://arxiv.org/abs/2103.00020)
* **Radford, A. et al. (2023)** - "Robust Speech Recognition via Large-Scale Weak Supervision" (Whisper). *Proceedings of ICML 2023.* [arXiv:2212.04356](https://arxiv.org/abs/2212.04356)
* **OpenAI** - Images and vision guide, including how image inputs are counted.
* **Anthropic** - Vision and PDF support documentation.
* **Google** - Gemini API image and document understanding guides.
