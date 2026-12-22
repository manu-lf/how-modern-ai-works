---
title: "Neural Networks and Deep Learning: How Machines Learned From Examples"
short_title: "Neural Networks and Deep Learning"
slug: neural-networks
description: "How machines learned from examples instead of rules. A single artificial neuron, why one layer was not enough, how backpropagation trains many layers, why the field stalled for years, and how data and graphics chips made deep learning work in 2012."
keywords: [neural networks, deep learning, perceptron, backpropagation, gradient descent, AlexNet, ImageNet, GPU, history of AI, AI winter, LSTM, convolutional neural network]
terms: [neural network, perceptron, weight, training, gradient descent, backpropagation, deep learning, AI winter, GPU, feature]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-12-19
status: draft
---

# Neural Networks and Deep Learning: How Machines Learned From Examples

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Article {{n:backstory}} described two ways to build an intelligent program. One writes the knowledge down as rules, and the other shows the machine examples and lets it find the pattern. This article follows the second one, from a single artificial neuron in 1958 to the 2012 result that started the deep learning era.

This is the most technical of the history articles. The first part covers what a neuron does and what that means in practice, and the rest goes through how networks learned to learn, from layers and backpropagation to the twenty slow years and the 2012 result. If you read only the first part, the one thing to take with you is that a neural network learns by adjusting a very large number of internal numbers, a little at a time, until its answers match the examples. Article {{n:transformers}} builds on that.

**The short version:**

* **A neuron is a weighted vote** - it multiplies each input by a weight, adds them up, and switches on if the total is high enough.
* **Layers add up** - a single neuron can only draw one straight line between yes and no. With layers, a network can combine many simple boundaries to fit much more complicated patterns.
* **Training is many small corrections** - backpropagation works out how much each weight contributed to an error, and gradient descent nudges them all a little in the right direction.
* **It stalled for twenty years** - networks with many layers were hard to train, there was not enough data, and computers were too slow.
* **Data and graphics chips changed that** - in 2012 a deep network trained on graphics chips won the ImageNet image recognition contest by a wide margin, and the field turned around.

## One artificial neuron

In 1958 Frank Rosenblatt, a psychologist at Cornell, described the perceptron, a machine loosely inspired by how a brain cell fires. It took a few inputs, multiplied each by a number called a weight, added the results, and output yes if the total passed a threshold. He also built one in hardware, the Mark I Perceptron, which learned to tell simple shapes apart from a grid of light sensors.

<!-- figure: neuron -->

The important part was that the weights were learned. Each time the perceptron got an example wrong, it moved its weights a little toward the right answer. Nobody wrote a rule. After enough examples, the weights encoded the pattern.

Take a simple business example. A neuron deciding whether to flag an invoice for review might take the amount, the days since the supplier was added and the number of edits to the invoice. Each input gets a weight, a large positive weight on the amount and a small one on the edits, say. The neuron adds them up and flags the invoice if the total is over its threshold. Training is finding weights that flag the invoices people actually flagged.

## What this means in practice

Most of this happens out of sight, and a few points carry over directly to how organizations use AI today.

* **A model reflects its training data** - along with its design and how it was trained, a network learns whatever patterns are in its examples, including mistakes and biases. If your flagged invoices were flagged inconsistently, the model learns the inconsistency.
* **Labeled data is the expensive part** - for a custom model, collecting and checking examples usually costs more than the training.
* **The numbers are not readable** - the knowledge is spread across millions of weights. You can test what a network does, but you cannot read why the way you can read a rule.
* **Training is costly, each use is cheap** - training takes large amounts of computing, while running a trained model on one input is fast. Across millions of uses, though, running a model can cost more than training it did. This split shapes how AI is bought and sold.

## What can go wrong

Neural networks have well-known failure patterns, and all of them still apply to language models.

* **Overfitting** - a network can memorize its training examples instead of learning the pattern, and then do poorly on new cases. The standard check is to test on examples it never saw.
* **Shortcuts** - a network can latch onto a clue that happens to work in the training data, such as a hospital's logo on X-rays from sicker patients, instead of the real signal.
* **Confident on unfamiliar inputs** - a network gives an answer for anything, including inputs unlike anything it was trained on, with no built-in way to say it does not know.

<!-- essentials-end -->

## Why one layer was not enough

A single neuron draws one straight line through its inputs, yes on one side and no on the other. Many real patterns are not like that. In 1969 Marvin Minsky and Seymour Papert, two leading AI researchers at MIT, published *Perceptrons*, a careful book showing what a single layer could and could not do. Its best-known example is exclusive or: say yes if exactly one of two switches is on. No single straight line separates those cases.

The fix was already known in principle. Put a layer of neurons between the inputs and the output, a hidden layer, and the network can combine several straight lines into any shape. The problem was that nobody had a good way to train the hidden layer, because there was no obvious way to say how much each hidden weight was to blame for a wrong answer. Funding for neural network research fell sharply through the 1970s, part of what is now called the first AI winter.

<!-- figure: layers -->

## Backpropagation and gradient descent

The way to train hidden layers was published in 1986 by David Rumelhart, Geoffrey Hinton and Ronald Williams, building on earlier work by Paul Werbos and others. It is called backpropagation, and it is still how nearly all neural networks are trained, including the largest language models.

Training works like this.

* **Run an example forward** - the inputs go through the layers and the network produces an answer.
* **Measure the error** - compare the answer with the right one. The size of the gap is the loss.
* **Send the blame backward** - backpropagation works backward through the layers and calculates, for every weight, which way to move it to make the loss a little smaller.
* **Take a small step** - every weight moves a small amount in that direction. This is gradient descent, like walking downhill in fog by feeling which way the ground slopes under your feet.
* **Repeat** - over many examples, many times. A modern language model repeats this step trillions of times across all of its weights.

The result was more interesting than a better fitting method. Rumelhart, Hinton and Williams showed that the hidden layers learned their own internal representations of the data, useful in-between concepts that nobody had designed. That idea, that a network invents its own features, is what makes deep learning work.

> **Aside: Hand-built features**
>
> Before deep learning, most of the work in a recognition system went into features, the measurements a person chose to feed the model. For handwriting that might be stroke direction and curvature, and for speech the energy in different frequency bands. A good part of an engineer's career could go into designing them. Deep networks learn their own features from raw pixels or sound, and they usually learn better ones.

## Twenty slow years

Backpropagation worked, and it had real successes. In 1989 Yann LeCun and colleagues at Bell Labs trained a network to read handwritten zip codes, and by the late 1990s versions of it were reading an estimated 10 to 20 percent of the checks written in the United States. In 1997 Sepp Hochreiter and Jürgen Schmidhuber, researchers in Germany and Switzerland, introduced the LSTM, a network with a kind of memory, which later powered speech recognition and the first neural translation systems.

Deep networks, with many layers, were still hard to make work. Three things held them back.

* **The blame faded** - sending the error backward through many layers tended to shrink it to almost nothing, so the early layers barely learned. This is called the vanishing gradient problem.
* **Not enough data** - a network with millions of weights needs millions of examples, and few existed in labeled form.
* **Not enough computing power** - training a large network on the computers of the 1990s could take months.

For much of this period other methods worked better on most practical problems, and they are the subject of Article {{n:quiet-decades}}. Neural networks became something of a niche, kept going by a small group of researchers. In 2006 Hinton and colleagues showed a way to train deeper networks one layer at a time, and the field began calling itself deep learning.

## The 2012 moment

Two missing pieces arrived at about the same time.

The first was data. In 2009 the computer scientist Fei-Fei Li and her colleagues at Princeton released ImageNet, a collection of millions of photos labeled by people into thousands of categories, and started an annual contest to recognize them.

The second was hardware. Graphics processing units, or GPUs, were built to draw video games, which means doing millions of small multiplications at once. That is also exactly what a neural network does. In 2009 Rajat Raina, Anand Madhavan and Andrew Ng at Stanford showed that GPUs could train large networks many times faster than ordinary processors.

In 2012 Alex Krizhevsky and Ilya Sutskever, two students of Geoffrey Hinton's at the University of Toronto, entered the ImageNet contest with a deep network, later called AlexNet, trained on two consumer graphics cards. It got the top-five error rate down to about 15 percent. The next best entry, built on hand-designed features, was at about 26 percent. The same year, deep networks made a similar jump in speech recognition.

<!-- figure: nntimeline -->

Within a few years deep learning was behind photo search, speech recognition on phones, face unlock and much of machine translation. The three ingredients, an algorithm that can learn its own features, large amounts of data and hardware that can do the arithmetic, are the same three that produced the transformer in Article {{n:transformers}}.

## Questions to think about

These apply the article to your own work.

* **Where does your organization have many labeled examples** of a decision people already make, such as approvals, categories or flags?
* **How consistent are those labels?** Would two people label the same case the same way?
* **Where would you need to explain a decision** in a way a neural network cannot, and what would you use there instead?

## Try it yourself

The [lab](lab.html) has two parts. In the first you set up a single neuron by hand to make three office decisions, and find that one of them cannot be done. In the second you train a small network with a hidden layer, watch it learn shapes no single line can separate, and test it on points it has never seen.

## Next

Article {{n:quiet-decades}} covers the methods that did much of the practical work while neural networks were out of favor, including fuzzy logic, hidden Markov models, support vector machines and random forests. They were very good, they are still widely used, and they were not the breakthrough.

## References and further reading

These are the papers behind this article, in order of publication.

* **Rosenblatt, F. (1958)** - "The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain." *Psychological Review*, 65(6), 386-408.
* **Minsky, M. and Papert, S. (1969)** - *Perceptrons: An Introduction to Computational Geometry.* MIT Press.
* **Rumelhart, D. E., Hinton, G. E. and Williams, R. J. (1986)** - "Learning representations by back-propagating errors." *Nature*, 323, 533-536.
* **LeCun, Y. et al. (1989)** - "Backpropagation Applied to Handwritten Zip Code Recognition." *Neural Computation*, 1(4), 541-551.
* **Bengio, Y., Simard, P. and Frasconi, P. (1994)** - "Learning Long-Term Dependencies with Gradient Descent is Difficult." *IEEE Transactions on Neural Networks*, 5(2), 157-166.
* **Hochreiter, S. and Schmidhuber, J. (1997)** - "Long Short-Term Memory." *Neural Computation*, 9(8), 1735-1780.
* **LeCun, Y., Bottou, L., Bengio, Y. and Haffner, P. (1998)** - "Gradient-Based Learning Applied to Document Recognition." *Proceedings of the IEEE*, 86(11), 2278-2324.
* **Hinton, G. E., Osindero, S. and Teh, Y.-W. (2006)** - "A Fast Learning Algorithm for Deep Belief Nets." *Neural Computation*, 18(7), 1527-1554.
* **Deng, J. et al. (2009)** - "ImageNet: A Large-Scale Hierarchical Image Database." *IEEE Conference on Computer Vision and Pattern Recognition (CVPR).*
* **Raina, R., Madhavan, A. and Ng, A. Y. (2009)** - "Large-scale Deep Unsupervised Learning using Graphics Processors." *Proceedings of the 26th International Conference on Machine Learning (ICML).*
* **Hinton, G. et al. (2012)** - "Deep Neural Networks for Acoustic Modeling in Speech Recognition." *IEEE Signal Processing Magazine*, 29(6), 82-97.
* **Krizhevsky, A., Sutskever, I. and Hinton, G. E. (2012)** - "ImageNet Classification with Deep Convolutional Neural Networks." *Advances in Neural Information Processing Systems 25*, 1097-1105.
* **LeCun, Y., Bengio, Y. and Hinton, G. (2015)** - "Deep learning." *Nature*, 521, 436-444. A readable overview by three of the field's founders.
