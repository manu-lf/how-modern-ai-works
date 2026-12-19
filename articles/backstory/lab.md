---
title: "Lab: Chains, Rules, Prediction and the Wire"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Build Shannon's chains of letters and words, talk to a small ELIZA, watch a tiny prediction model pick the next word, and step through one LLM request and response on the wire."
article_text: true
keywords: [Shannon approximations to English, Markov chain demo, ELIZA demo, next token prediction demo, temperature demo, LLM API request example, chat completions JSON, interactive AI lab]
---

# Lab: Chains, Rules, Prediction and the Wire

This lab goes with [Article {{n}}: Introduction and Backstory of Modern AI](index.html). It starts with Claude Shannon's chains of letters and words from 1948, then shows how chatbots worked before modern AI, what "predicting the next word" really means, and what a request to a model looks like as it travels. Everything runs in your browser. Nothing is sent anywhere and there is nothing to sign in to.

**What you will do:**

* **Build Shannon's chains of letters and words** - and watch word-like groupings appear as the chain looks further back.
* **Talk to a rule-based chatbot from 1966** - and see exactly which rule produced each reply.
* **Watch a tiny model guess the next word** - and change how adventurous its guesses are.
* **Follow one request to a model and back** - step by step.
* **Build your own request** - and see the JSON an application would send.

## 1. Chains of letters and words

In 1948 Claude Shannon showed that you can make text that looks more and more like English just by counting what tends to follow what. This version does the counting from the text of Article {{n}}, or from any text you paste in. Pick a rung, press Generate again a few times, then move up a rung.

<!-- lab: shannon -->

Things to try:

* **Go up the letter rungs in order** - random letters have no word shapes, two letters before gives pronounceable groupings, and three letters before gives many real words.
* **Switch to words** - by frequency the words are real but the order is random. With the word before, short runs read like English.
* **Paste your own text** - an email thread or a report works. A few pages give better chains than a few lines, because there is more to count.

Nothing here knows what a word means. A modern language model works on the same principle, predicting what comes next from what came before, but it looks back over thousands of tokens and has learned from far more text.

## 2. Rules versus prediction

ELIZA (1966) answered by matching patterns in what you typed. This version has ten rules. Type something, or pick one of the suggestions, and the rules table lights up to show which rule produced the reply and what it captured from your text.

<!-- lab: eliza -->

I note how quickly it starts to feel like a conversation, even when you can see exactly how each reply was made. That is the ELIZA effect at work.

## 3. The guessing machine

This is a very small prediction model. It learned from a few paragraphs of ordinary business writing by counting which word tends to follow which. Pick a starting phrase, look at the probabilities for the next word, and adjust the temperature to see how it changes the picks.

<!-- lab: predict -->

Things to try:

* **Generate 15 words twice from the same start** - the text differs, because the model samples from the probabilities instead of always taking the top word.
* **Set temperature to 0** - it always takes the most likely word, and the text gets repetitive fast.
* **Push temperature toward 2** - unlikely words get picked, and the text drifts into nonsense.

A real language model works on sub-word tokens instead of whole words, learns from trillions of tokens instead of a few hundred words, and looks at the whole context instead of the last two words. The loop is the same: score the candidates, pick one, append it, repeat.

## 4. On the wire

This is the request and response from the article, one step at a time. Use Next to move through it and watch where the data is at each step.

<!-- lab: wire -->

## 5. Build your own request

Change the system prompt, the question or the settings, and the request body updates as you type. The token estimate uses the rule of thumb of about four characters per token. Real counts depend on the model's tokenizer.

<!-- lab: builder -->

Article {{n:conversations-and-context}} builds on this. When a conversation continues, the application sends the whole history again, and the messages array (and the bill) grows with every turn.
