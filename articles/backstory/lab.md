---
title: "Lab: Four Ways to Make a Computer Talk"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Build Shannon's chains of letters and words, write rules for a small ELIZA, tune a tiny prediction model, and choose what goes into a request to a language model."
article_text: true
keywords: [Shannon approximations to English, Markov chain demo, ELIZA demo, next token prediction demo, temperature demo, LLM API request example, chat completions JSON, interactive AI lab]
---

# Lab: Four Ways to Make a Computer Talk

This lab goes with [Article {{n}}: Introduction and Backstory of Modern AI](index.html). It has four short experiments, from 1948 to today. Each one takes about three minutes, and you can do them in any order.

**What you will do:**

* **Make text that looks like English** - by counting letters and words, as Claude Shannon did in 1948.
* **Write rules for a chatbot** - the way ELIZA worked in 1966.
* **Tune a tiny language model** - so its writing varies without falling apart.
* **Decide what to tell a modern model** - so it can answer a customer's question.

The last three have a hint and a worked solution if you get stuck. Everything runs in your browser. Nothing is sent anywhere.

## 1. Make English without knowing any

You will be generating text with a *Markov chain*, a method that picks each next letter or word by counting what usually follows the ones before it.

**The problem:** in 1948 nobody could teach a machine English. Claude Shannon asked how close counting alone could get, and how far back it has to look.

**What you control:**

* **How far it looks back** - from not at all, up to three letters or two words.
* **What it learns from** - Article {{n}}, or text you paste in.

**What to do:**

1. **Press the buttons from left to right**, starting at Random letters.
2. **Watch "Real words"** and see when it starts to climb.
3. **At the last button**, look at "Copied from the text".

<!-- lab: shannon -->

**What it showed:** looking further back makes better English, until it starts copying. A modern language model also predicts what comes next, but it looks back over thousands of words and has learned from far more text.

## 2. Write rules for a chatbot

You will be building a *rule-based chatbot*, a program that replies by looking for words a person chose in advance.

**The problem:** in 1966 a program called ELIZA held conversations without understanding a word. It spotted a phrase and sent back a prepared line. The hard part is choosing the phrase, because the same word can appear in a complaint and a compliment.

**What you control:**

* **The phrase** - what each of your three rules looks for.
* **The reply** - what ELIZA says when it finds it.

**What to do:**

1. **Press "Test my rules"** and read the replies. Three make no sense.
2. **Change the phrases** until both goals are met.
3. **Talk to it yourself.** Try "The server is down."

<!-- lab: eliza -->

**What it showed:** you can fix the rules for the messages you have seen, and then someone says it another way. That is why rule-based chatbots stalled.

## 3. Tune a tiny language model

You will be running a very small *language model*, a program that writes by predicting the next word, and setting its *temperature*, which controls how adventurous its choices are.

**The problem:** a model that always takes the likeliest word writes the same sentence every time. One that picks too freely writes nonsense.

**What you control:**

* **The opening words** - what it has to continue.
* **The temperature** - from 0, always the top word, to 2, where almost anything goes.

**What to do:**

1. **Press "Pick next word" a few times** and watch it choose.
2. **Press "Write some endings"** with the temperature at 0.
3. **Raise the temperature** until both goals are met. Then try 2.

<!-- lab: predict -->

**What it showed:** the model never plans a sentence. It picks a word, adds it and starts again. Large models do the same with far more to learn from. This one learned from about a page.

## 4. Tell the model what it needs to know

You will be putting together a *request*, the message an application sends to a language model. It is the only thing the model sees.

**The problem:** a customer asks an online store, "Can I still return the headphones I bought?" The model has never heard of this store and cannot see the order. Somebody has to tell it, and every word costs money.

**What you control:**

* **What goes in** - four things the application could send with the question.

**What to do:**

1. **Press "Send the request"** with nothing ticked.
2. **Tick what the model needs** and send it again, until all four goals are met.

The answers were written for this lab.

<!-- lab: builder -->

**What it showed:** much of the work in a good AI application is deciding what to tell the model. Article {{n:conversations-and-context}} picks this up, as the conversation gets longer.

### Follow one request there and back

If you would like to see how a request travels, this shows the example from the article one step at a time. Press Next and watch where the message is.

<!-- lab: wire -->
