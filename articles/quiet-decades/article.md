---
title: "The Quiet Decades: The Methods That Worked While AI Was Out of Fashion"
short_title: "The Quiet Decades"
slug: quiet-decades
description: "Between the AI winters and the deep learning boom, a set of practical methods did most of the real work: fuzzy logic, hidden Markov models, naive Bayes spam filters, support vector machines, decision trees, random forests and boosting. They were very good, they are still widely used, and they were not the breakthrough."
keywords: [AI winter, machine learning history, fuzzy logic, hidden Markov model, naive Bayes, spam filter, support vector machine, decision tree, random forest, gradient boosting, XGBoost, tabular data, classical machine learning]
terms: [AI winter, fuzzy logic, hidden Markov model, naive Bayes, support vector machine, decision tree, random forest, gradient boosting, feature, tabular data, training]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-12-19
status: draft
---

# The Quiet Decades: The Methods That Worked While AI Was Out of Fashion

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

The usual story of AI jumps from expert systems straight to deep learning, as if nothing happened in between. A great deal happened. Through the 1990s and 2000s a set of practical methods quietly took over speech recognition, spam filtering, fraud detection, credit scoring, search ranking and product recommendations. Few people called them AI at the time, because the term had become unfashionable.

These methods were very good, and most of them are still in daily use. They were not the breakthrough that transformers became, and the reasons why are a useful way to see what changed. This article is short, and it covers each method at the level a business reader needs.

**The short version:**

* **The AI winters were real** - funding and interest collapsed in the 1970s and again in the late 1980s, after promises ran well ahead of results.
* **What followed was quiet and practical** - researchers called their work machine learning, statistics or data mining, and shipped it into products.
* **Each method solved one narrow job well** - fuzzy logic for control, hidden Markov models for speech, naive Bayes for spam, support vector machines and random forests for classification.
* **People still designed the inputs** - these methods depended on features chosen by engineers, and they did not keep improving as more data arrived.
* **They are still the right tool for a lot of work** - for tables of business data, a random forest or gradient boosting model is often more accurate, cheaper and easier to explain than a language model.

## Two winters

AI has had two periods, usually called AI winters, when funding and confidence fell sharply.

* **The first winter (1970s)** - early researchers had predicted machine translation and general problem solving within a decade or two. In the United States a 1966 government report on machine translation concluded it was slower, less accurate and more expensive than people. In 1969 Minsky and Papert's *Perceptrons* showed the limits of single-layer neural networks (Article {{n:neural-networks}}). In 1973 the Lighthill report to the British government was sharply critical of the whole field, and funding fell in both countries.
* **The second winter (late 1980s to early 1990s)** - expert systems (Article {{n:backstory}}) had become a real industry, with specialized Lisp machines to run them. In 1987 the market for those machines collapsed as ordinary workstations caught up, and many expert systems proved too costly to keep current. Japan's large Fifth Generation computer project ended in 1992 well short of its goals.

<!-- figure: winters -->

What came after the second winter was not a new big idea. It was a shift in attitude toward measuring results on real data and keeping whatever worked. That is why I call this period the quiet decades.

## Fuzzy logic, for control

Fuzzy logic was introduced by Lotfi Zadeh at Berkeley in 1965. Ordinary rules are all or nothing, so a room is either hot or not. Fuzzy logic lets a value belong partly to several categories, so 26 degrees might be 60 percent warm and 20 percent hot. The rules then blend their outputs in proportion, such as "if warm, fan medium" and "if hot, fan high."

That turned out to be ideal for control problems, where smooth adjustments matter more than sharp decisions. In 1987 a fuzzy controller from Hitachi began driving the trains on the Sendai subway in Japan, braking and accelerating more smoothly than human operators. By the early 1990s fuzzy logic was in washing machines, rice cookers, air conditioners and camera autofocus, and it is still common in industrial control.

## Hidden Markov models, for speech

Article {{n:backstory}} described Markov chains, where the next item depends on the one before it. A hidden Markov model adds a twist. The states you care about, such as which sound a person is making, are hidden, and all you can observe is the noisy signal they produce. The model learns how likely each state is to follow another and what each state tends to sound like, then works out the most likely sequence of hidden states behind what it heard.

From the late 1970s, groups at IBM under Frederick Jelinek and at Carnegie Mellon under James and Janet Baker built speech recognition this way, and the Bakers' company, Dragon Systems, sold dictation software based on it. A 1989 tutorial by Lawrence Rabiner of Bell Labs became the standard introduction. Hidden Markov models were the core of nearly every speech recognizer for about thirty years, until deep networks replaced them around 2012.

## Naive Bayes, for spam

Naive Bayes is a classifier built on probability. It counts how often each word appears in spam and in ordinary email, then for a new message multiplies the word probabilities together to decide which is more likely. It is called naive because it assumes every word is independent of the others, which is plainly false and works surprisingly well anyway.

Researchers proposed it for junk email in 1998, and the programmer and investor Paul Graham's 2002 essay "A Plan for Spam" popularized it among programmers. Within a few years statistical filters of this kind were standard in email software. They had a property the rule-based filters before them lacked: they learned from each user's own corrections.

## Support vector machines, for classification

A support vector machine draws the boundary between two groups of examples so that it sits as far as possible from the nearest examples on each side, the widest possible margin. Corinna Cortes and Vladimir Vapnik at Bell Labs published the method in 1995. With a mathematical device called the kernel trick, it can also draw curved boundaries.

Through the late 1990s and 2000s support vector machines were among the most accurate methods available for text classification, handwriting and image recognition, and they were the method to beat in many research contests. Their weakness was scale, since training slows down sharply as the number of examples grows.

## Decision trees, random forests and boosting, for tables

A decision tree is a flowchart learned from data. It asks the question that best splits the examples, such as "is the transaction over $500?", then asks another question on each side, and so on, until each branch is mostly one answer. Trees are easy to read, which is a large part of their appeal. The Australian computer scientist Ross Quinlan's ID3 (1986) and the CART method (1984) by the Berkeley statistician Leo Breiman and colleagues made them standard.

A single tree tends to memorize its training data. Two ideas fixed that.

* **Random forests** - Breiman showed in 2001 that a vote among hundreds of trees, each trained on a random sample of the data and looking at a random subset of the inputs at each split, was usually much more accurate and more stable than any one of them.
* **Boosting** - AdaBoost (1997), by Yoav Freund and Robert Schapire of AT&T Labs, trained many small models in sequence, each one focusing on the examples the last ones got wrong. In 2001 the researchers Paul Viola and Michael Jones used boosting to detect faces in real time, which is how cameras put boxes around faces. Gradient boosting (2001), from the Stanford statistician Jerome Friedman,, and later fast versions such as XGBoost (2016), became the standard for data in rows and columns.

<!-- figure: classicml -->

## Why they were not the breakthrough

These methods were not weak. On many problems they beat the neural networks of their time. They had three limits that the deep learning era removed.

* **People designed the features** - each method worked on measurements an engineer chose, such as word counts for spam or frequency bands for speech. The quality of the system was capped by the quality of that design work.
* **One model, one narrow job** - a spam filter could not be repurposed for translation or medical coding. Every new problem started again from scratch.
* **More data stopped helping** - most of these methods leveled off as the data grew. Deep networks, and transformers especially, kept getting better with more data and more computing, which is what made them worth scaling up.

Language shows the difference most clearly. Understanding a sentence depends on context that can be far away, as Article {{n:transformers}} describes, and no hand-built feature captures that well.

## Still the right tool for a lot of work

I note that most machine learning running in businesses today is still not a language model. Fraud scoring, credit risk, demand forecasting, customer churn and pricing mostly run on gradient boosting or random forests, because the data is a table of numbers and categories. On that kind of data, tree-based methods are often more accurate than deep networks, as a 2022 study by Léo Grinsztajn and colleagues found across dozens of datasets.

* **They are cheap** - they train in minutes on an ordinary computer and answer in microseconds.
* **They are explainable** - you can see which inputs mattered and, for a single tree, read the exact path to a decision. That matters for regulated decisions.
* **They are predictable** - the same input gives the same output, and they are easy to test and monitor.

A sensible approach often combines the two. A language model reads an email, a contract or a scanned form and turns it into structured fields (Articles {{n:conversations-and-context}} and {{n:multimodal}}), and a gradient boosting model scores the result.

## What can go wrong

These methods have their own failure modes, which carry over to modern systems.

* **Features that leak the answer** - a model trained with a field that is only filled in after the outcome, such as a fraud investigation flag, looks excellent in testing and fails in production.
* **Drift** - spammers and fraudsters adapt, and customers change. A model trained on last year's data slowly gets worse unless it is retrained and monitored (Article {{n:governance-observability}}).
* **Using a language model where a table model fits** - it costs more, runs slower, gives less consistent answers and is harder to explain.

## Questions to think about

These apply the article to your own work.

* **Which decisions in your organization already run on a classic model,** such as fraud scores, risk ratings or forecasts, and who owns them?
* **Where are you considering a language model for data that is really a table?** Would a gradient boosting model be cheaper and easier to explain?
* **Where could a language model feed a classic model** by turning documents into fields it can score?

## Try it yourself

The [lab](lab.html) has four everyday problems where the obvious rule fails, and lets you try the method that solves each one. A fan keeps switching between speeds, and fuzzy logic settles it. A noisy sensor keeps raising false alarms, and a hidden Markov model works out whether the machine is really faulty. A list of blocked words stops a colleague's email, and a naive Bayes filter learns to do better. A fixed limit blocks good card payments, and three methods each find a better boundary.

## Next

Article {{n:transformers}} covers the design that broke through. It came from machine translation, it relates every word to every other with attention, and with enough data and graphics chips it kept improving long after the methods in this article had leveled off.

## References and further reading

These are the papers and reports behind this article, in order of publication.

* **Zadeh, L. A. (1965)** - "Fuzzy Sets." *Information and Control*, 8(3), 338-353.
* **ALPAC (1966)** - *Language and Machines: Computers in Translation and Linguistics.* National Academy of Sciences, National Research Council, Publication 1416.
* **Lighthill, J. (1973)** - "Artificial Intelligence: A General Survey." In *Artificial Intelligence: a paper symposium*, Science Research Council.
* **Breiman, L., Friedman, J. H., Olshen, R. A. and Stone, C. J. (1984)** - *Classification and Regression Trees.* Wadsworth.
* **Quinlan, J. R. (1986)** - "Induction of Decision Trees." *Machine Learning*, 1(1), 81-106.
* **Rabiner, L. R. (1989)** - "A Tutorial on Hidden Markov Models and Selected Applications in Speech Recognition." *Proceedings of the IEEE*, 77(2), 257-286.
* **Cortes, C. and Vapnik, V. (1995)** - "Support-Vector Networks." *Machine Learning*, 20(3), 273-297.
* **Freund, Y. and Schapire, R. E. (1997)** - "A Decision-Theoretic Generalization of On-Line Learning and an Application to Boosting." *Journal of Computer and System Sciences*, 55(1), 119-139.
* **Sahami, M., Dumais, S., Heckerman, D. and Horvitz, E. (1998)** - "A Bayesian Approach to Filtering Junk E-Mail." *AAAI Workshop on Learning for Text Categorization*, Technical Report WS-98-05.
* **Breiman, L. (2001)** - "Random Forests." *Machine Learning*, 45(1), 5-32.
* **Friedman, J. H. (2001)** - "Greedy Function Approximation: A Gradient Boosting Machine." *Annals of Statistics*, 29(5), 1189-1232.
* **Viola, P. and Jones, M. (2001)** - "Rapid Object Detection using a Boosted Cascade of Simple Features." *IEEE Conference on Computer Vision and Pattern Recognition (CVPR).*
* **Graham, P. (2002)** - "A Plan for Spam." paulgraham.com.
* **Chen, T. and Guestrin, C. (2016)** - "XGBoost: A Scalable Tree Boosting System." *Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining*, 785-794.
* **Grinsztajn, L., Oyallon, E. and Varoquaux, G. (2022)** - "Why do tree-based models still outperform deep learning on typical tabular data?" *Advances in Neural Information Processing Systems 35, Datasets and Benchmarks Track.* [arXiv:2207.08815](https://arxiv.org/abs/2207.08815)
