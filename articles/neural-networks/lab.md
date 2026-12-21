---
title: "Lab: One Neuron, Then a Network"
description: "Interactive lab for the Neural Networks and Deep Learning article in How Modern AI Works. Set a single neuron by hand to make three office decisions and find the one it cannot make, then train a small network and test it on points it has never seen."
keywords: [neural network demo, perceptron lab, XOR problem, backpropagation demo, train a neural network in the browser, gradient descent visualization]
---

# Lab: One Neuron, Then a Network

This lab goes with [Article {{n}}: Neural Networks and Deep Learning](index.html). It has two experiments, about three minutes each. In the first you set the numbers by hand, and in the second the machine finds them by itself.

**What you will do:**

* **Set up one neuron** - to make three office decisions, one of which turns out to be impossible.
* **Train a small network** - and check that it learned the pattern and did not just memorize the examples.

There is a hint and a worked solution for each. Everything runs in your browser, and the arithmetic is real.

## 1. Teach one neuron to decide

You will be setting up an *artificial neuron* by hand. It weighs its inputs and answers yes or no, and it is the building block of every neural network.

**The problem:** you have two yes or no facts and need one decision, such as releasing a payment only when both managers approve. A neuron has no rules, only three numbers, so you have to find the right ones.

**What you control:**

* **Two weights** - how much each input counts, for or against.
* **The bias** - how easily the neuron says yes.

**What to do:**

1. **Move the sliders** until all four cases for "Two approvals" are right.
2. **Do the same** for "Door or window alarm".
3. **Try "Records that disagree"** and see how far you get.

<!-- lab: neuron -->

**What it showed:** one neuron draws one straight line between yes and no. The third decision cannot be done that way, as Marvin Minsky and Seymour Papert showed in 1969.

## 2. Let a network find the numbers

You will be training a *neural network*, neurons connected in layers, using *backpropagation*, a method that works out how much each number contributed to a mistake and nudges it the right way.

**The problem:** several neurons can do what one cannot, but there are up to 33 numbers to set. A network can also get its examples right and still be wrong about new ones.

**What you control:**

* **The shape** - three patterns to learn.
* **The number of neurons** - 1, 2, 4 or 8 in the middle layer.

**What to do:**

1. **Press Train** with one neuron, and watch the shading.
2. **Add neurons and train again**, until both goals are met.
3. **Switch to "A ring"** and see how many it needs.

<!-- lab: train -->

**What it showed:** nobody described the shapes to it. It corrected its own mistakes a thousand times. It did a little worse on new points, which is why real systems are judged on data they have not seen.
