---
title: "Lab: Four Problems That Simple Rules Get Wrong"
description: "Interactive lab for The Quiet Decades article in How Modern AI Works. Four everyday problems where the obvious rule fails, and the method that solves each: fuzzy logic for a fan, a hidden Markov model for a noisy sensor, naive Bayes for spam, and three classifiers for card fraud."
keywords: [fuzzy logic demo, hidden Markov model demo, Viterbi algorithm, naive Bayes spam filter demo, decision tree demo, support vector machine demo, k nearest neighbors, classical machine learning lab]
noterms: [temperature]
---

# Lab: Four Problems That Simple Rules Get Wrong

This lab goes with [Article {{n}}: The Quiet Decades](index.html). It has four everyday problems where the obvious rule fails. In each one you set something up, test it, and fix it with a method from the article. Each takes about three minutes, and you can do them in any order.

**What you will do:**

* **Design a fan controller** - with fuzzy logic.
* **Tell a broken machine from a noisy sensor** - with a hidden Markov model.
* **Train a spam filter** - with naive Bayes.
* **Spot fraudulent card payments** - with a line you draw yourself, then with three methods that learn their own.

If you get stuck, every experiment has a hint and a worked solution. Everything runs in your browser, on examples written for this lab.

## 1. A fan that keeps changing its mind

You will be designing a fan controller using *fuzzy logic*, a method for keeping control systems steady with rules that can be partly true.

**The problem:** a fan should be off when the room is cold, gentle when warm and strong when hot. With fixed limits, a room near a limit makes it flip between speeds all day. Fuzzy logic lets a room be partly warm and partly hot, so the rules share the decision.

**What you control:**

* **The rules** - a fan speed for cold, warm and hot.
* **What the words mean** - where each begins, and how gradually.

**What to do:**

1. **Pick a speed for each rule** and press "Test my design".
2. **Move the "How gradually" sliders** until all four goals are met.

<!-- lab: fuzzy -->

**What it showed:** you probably fixed the fan without changing its rules. The same method went into washing machines, rice cookers and the Sendai subway.

## 2. Is the machine broken, or is it a bad reading?

You will be telling a faulty machine from a noisy sensor using a *hidden Markov model*, a method for working out what is really going on from unreliable signals.

**The problem:** all you get is one vibration reading a minute. Treat every high reading as a fault and you call maintenance for nothing. Ignore them and you miss real faults. This method looks at the whole sequence.

**What you control:**

* **How steady machines are** - the chance of being in the same state a minute later.
* **How far to trust the sensor** - how often a reading is right.

**What to do:**

1. **Press "Test my model"** without changing anything.
2. **Raise the first slider** until all three goals are met.
3. **Push it to 99 percent** and see what it refuses to believe.

<!-- lab: hmm -->

**What it showed:** the readings never changed. The model did better because it knew how machines behave over time. Speech recognition worked this way for about thirty years.

## 3. Spam that looks like email, and email that looks like spam

You will be training a spam filter using *naive Bayes*, a method that learns from examples how strongly each word suggests spam.

**The problem:** a list of blocked words stops a colleague who asks if you are free on Thursday, and spammers simply choose other words. A learned filter lets every word count for or against a message.

**What you control:**

* **The word list** - any words you like.
* **The training examples** - eight messages to label as spam or real mail.

**What to do:**

1. **Press "Test on new mail"** to see how the word list does.
2. **Label a few examples** of each kind and test again.
3. **Label one wrongly** and see what the filter learns.

<!-- lab: bayes -->

**What it showed:** nobody told the filter which words matter. It worked that out from your examples, including your mistakes.

## 4. Where do you draw the line?

You will be separating genuine card payments from fraud using *classifiers*, methods that learn from past examples where to draw the line between two groups.

**The problem:** a bank knows the amount of each payment and how usual it is for that customer. A fixed limit blocks good customers and misses small frauds. A better line uses both, and has to work on payments nobody has seen.

**What you control:**

* **Your line** - its height at each end. Payments above it are approved.
* **The method** - yours, a fixed limit, or three that learn.

**What to do:**

1. **Move the sliders** to separate green from white, then test.
2. **Click through the other methods** and compare scores.
3. **Press "Add one odd payment"** and pick Decision tree.

<!-- lab: classic -->

**What it showed:** the tree bent itself around the odd payment and did worse on new ones than the margin line. That is called overfitting.
