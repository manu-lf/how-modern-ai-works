---
title: "Lab: Four Problems That Simple Rules Get Wrong"
description: "Interactive lab for The Quiet Decades article in How Modern AI Works. Four everyday problems where the obvious rule fails, and the method that solves each: fuzzy logic for a fan, a hidden Markov model for a noisy sensor, naive Bayes for spam, and three classifiers for card fraud."
keywords: [fuzzy logic demo, hidden Markov model demo, Viterbi algorithm, naive Bayes spam filter demo, decision tree demo, support vector machine demo, k nearest neighbors, classical machine learning lab]
noterms: [temperature]
---

# Lab: Four Problems That Simple Rules Get Wrong

This lab goes with [Article {{n}}: The Quiet Decades](index.html). It has four everyday problems, and in each one the obvious rule fails in a way you can see. Then you try the method people came up with instead. Everything runs in your browser, on examples written for this lab.

**What you will do:**

* **Stop a fan from switching back and forth** - with fuzzy logic.
* **Tell a broken machine from a noisy sensor** - with a hidden Markov model, the method behind about thirty years of speech recognition.
* **Catch spam without blocking your colleagues** - with a naive Bayes filter that learns from examples.
* **Spot a fraudulent card payment** - with three methods that learn where to draw the line.

## 1. A fan that keeps changing its mind

You are designing a fan for an office. It should be off when the room is cold, at medium when it is warm and on high when it is hot.

* **The problem** - the obvious design has fixed limits: medium from 20 degrees, high from 28. When the room sits near 28, a small drift up or down flips the fan between medium and high, again and again. People notice the noise, and constant switching is hard on the motor.
* **What makes it hard** - there is no exact temperature where warm becomes hot. Wherever you put the limit, some room will sit right on it, and 27.9 and 28.1 degrees get very different treatment even though nobody could feel the difference.
* **The idea** - let a temperature be partly warm and partly hot at the same time. Every rule then has a say, in proportion to how true it is, and the fan speed is a blend. This is fuzzy logic.

To see it work:

1. **Start at 28 degrees** - the dashed line is the plain fan, jumping between two speeds. The green line is the fuzzy fan in the same room.
2. **Move the temperature to 24** - the plain fan is fine here, well away from its limits. The trouble is only at the edges.
3. **Move it to 20** - the same trouble appears at the other limit.
4. **Go back to 28 and look at the rules** - "warm" and "hot" are each partly true, so the speed lands between medium and high.

<!-- lab: fuzzy -->

The fuzzy fan has the same three rules as the plain one. The only change is that a rule can be partly true, and that was enough to remove the jumps. The same approach, with more inputs and more rules, went into washing machines, rice cookers and the controller for the Sendai subway.

## 2. Is the machine broken, or is it a bad reading?

You look after a machine on a factory floor. It is idle, running or faulty, but nobody can see which. All you get is one vibration reading a minute: low, medium or high.

* **The problem** - you want to call maintenance when the machine is faulty, and only then. The obvious rule is to treat every high reading as a fault.
* **What makes it hard** - the readings are noisy. A healthy machine sometimes reads high and a faulty one sometimes reads medium, so a single reading cannot settle it. The true state is hidden.
* **The idea** - look at the whole sequence instead of one reading at a time. Machines tend to stay in the state they are in, so one high reading in a quiet hour is probably noise, while a run of them is probably a fault. A hidden Markov model puts numbers on both of those, how states follow each other and what each state tends to read, and finds the most likely story behind all the readings.

To see it work:

1. **Start with "One noisy reading"** - one high reading appears while the machine is idle. Compare what each method makes of it.
2. **Pick "A fault developing"** - now the high readings keep coming, with a medium one mixed in. See which method treats it as one fault, and which keeps changing its mind.
3. **Click the readings to change them** - start from the first example again and add high readings next to the noisy one. How many does it take before the model believes them?

<!-- lab: hmm -->

The model saw the same readings as the simple rule. What it added was knowledge of how machines behave over time. Speech recognition worked the same way for decades: the hidden states were the sounds a person meant, and the readings were the audio.

## 3. Spam that looks like email, and email that looks like spam

You run the company's email. Spam is getting through, and people are complaining.

* **The problem** - the obvious fix is a list of blocked words, here "free", "prize", "click" and "loans". It blocks a colleague who asks if you are free on Thursday, and misses any spam that avoids those four words.
* **What makes it hard** - almost no word is proof on its own. It depends on the words around it, and spammers change their wording as soon as a list catches them. Someone would be updating that list forever.
* **The idea** - learn from examples instead of writing rules. Count how often each word appears in spam and in ordinary email, then let every word in a new message push the score one way or the other. This is a naive Bayes filter. When it is wrong, you give it the right answer and the counts change.

To see it work:

1. **Start with "A colleague"** - the list blocks it because of "free". Look at the word scores to see what outweighs that word in the learned filter.
2. **Pick "Spam, reworded"** - it has none of the blocked words. See which method catches it.
3. **Pick "A new kind of spam"** - this one fools both, because it borrows the words of ordinary business email. Press Mark as spam and watch the scores change.

<!-- lab: bayes -->

Nobody wrote a rule about "review" or "reward". The filter worked those out from eight messages, and one correction was enough to change its answer. Real filters do the same with far more messages. The third example also shows the limit: a filter only knows what its examples have shown it.

## 4. Where do you draw the line?

You work for a bank, and each card payment has to be approved or blocked. You have fourteen past payments, and you know which ones turned out to be fraud. For each you have two measurements: the amount, and how usual the payment is for that customer.

* **The problem** - the obvious rule is a fixed limit, blocking everything over a certain amount. It blocks good customers making a large but ordinary purchase, and lets through small frauds.
* **What makes it hard** - neither measurement is enough alone, so the boundary has to use both. It also has to work for payments nobody has seen yet, so it should not be thrown off by one strange example.
* **The idea** - let a method find the boundary from the past payments. There are several ways to do that, and they make different mistakes.

To see it work:

1. **Start with "Fixed limit"** - find the payments on the wrong side of it.
2. **Try the other three methods** - each one uses both measurements, and divides the chart in its own way.
3. **Press "Add one odd payment"** - this is a genuine payment that looks just like fraud. Go through the methods again and see which ones redraw their boundary around it.

<!-- lab: classic -->

A method that bends to fit every odd example can score well on past payments and still do badly on new ones, which is called overfitting. Random forests, described in the article, are one answer: they take a vote among many trees so that no single odd example matters much.

All of these methods also needed a person to choose the two measurements. Those are called features, and choosing them well was most of the work in this era. The next article is about the design that learned its own.
