---
title: "Lab: Fuzzy Rules, Hidden States, Spam Filters and Boundaries"
description: "Interactive lab for The Quiet Decades article in How Modern AI Works. Drive a fuzzy fan controller, read hidden machine states with a hidden Markov model, train a naive Bayes spam filter, and compare nearest neighbors, a decision tree and a margin classifier on the same points."
keywords: [fuzzy logic demo, hidden Markov model demo, Viterbi algorithm, naive Bayes spam filter demo, decision tree demo, support vector machine demo, k nearest neighbors, classical machine learning lab]
---

# Lab: Fuzzy Rules, Hidden States, Spam Filters and Boundaries

This lab goes with [Article {{n}}: The Quiet Decades](index.html). Each part is one of the families of methods from the article, small enough to see all of it working. Everything runs in your browser, on examples written for this lab.

**What you will do:**

* **Drive a fuzzy controller** - and see rules blend instead of switching.
* **Read hidden states** - with a hidden Markov model, the method behind thirty years of speech recognition.
* **Train a spam filter** - with naive Bayes, and correct it.
* **Compare three classifiers** - nearest neighbors, a decision tree and a margin classifier, on points you place.

## 1. A fuzzy fan controller

Move the temperature. Each value belongs partly to cold, warm and hot, and each rule contributes to the fan speed in proportion to how true it is.

<!-- lab: fuzzy -->

This is the pattern behind fuzzy washing machines, rice cookers and the Sendai subway controller, with more inputs and more rules.

## 2. Hidden states from noisy readings

A machine on a factory floor is idle, running or faulty, but all we can see is one vibration reading a minute. Pick an example, or click a reading to change it. The first row of guesses looks at each reading alone. The second uses a hidden Markov model, which also knows how machines tend to move from state to state.

<!-- lab: hmm -->

The same method turned sound into words for decades. The hidden states were the sounds and words a person meant, and the readings were the audio.

## 3. A naive Bayes spam filter

The filter has learned from eight messages. Type a message to score it, then mark it as spam or not spam to teach the filter, and watch the word scores change.

<!-- lab: bayes -->

Notice that "review" counts against spam and "claim" counts for it, purely from the training messages. Nobody wrote a rule about either word.

## 4. Three classifiers, one set of points

Each method divides the chart into a green region and a white region from the same points. Click to add points, and switch methods to compare.

<!-- lab: classic -->

All three need someone to decide what the two directions on the chart measure. In a real system those are the features, such as a transaction's amount and the customer's history, and choosing them was most of the work in this era.
