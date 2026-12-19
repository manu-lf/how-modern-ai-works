---
title: "Lab: One Neuron, Then a Network"
description: "Interactive lab for the Neural Networks and Deep Learning article in How Modern AI Works. Set a single neuron's weights by hand and see why it cannot solve exclusive or, then train a small network with a hidden layer by backpropagation and watch it learn."
keywords: [neural network demo, perceptron lab, XOR problem, backpropagation demo, train a neural network in the browser, gradient descent visualization]
---

# Lab: One Neuron, Then a Network

This lab goes with [Article {{n}}: Neural Networks and Deep Learning](index.html). It starts with one artificial neuron, the perceptron, and then trains a small network with a hidden layer. Everything runs in your browser, and the arithmetic is real.

**What you will do:**

* **Set a neuron's weights by hand** - and solve AND and OR, then try exclusive or and find that no setting works.
* **Train a network with a hidden layer** - and watch backpropagation move its weights until it learns shapes no single line can separate.

## 1. One neuron

The chart is the two inputs, each from off (left or bottom) to on (right or top). Filled points should come out on and open points off. Move the weights and the bias to place the neuron's line.

<!-- lab: neuron -->

AND and OR take a few seconds each. Exclusive or cannot be done, because the two on points sit in opposite corners, which is the problem Minsky and Papert described in 1969.

## 2. Train a small network

Now the network has a hidden layer between the inputs and the output. Pick some data and a number of hidden neurons, then press Train. Each step is one pass of backpropagation over all eighty points.

<!-- lab: train -->

With one hidden neuron the network is no better than the single neuron above. With four it solves exclusive or, and with eight it can follow the wave. More weights let it draw more complicated shapes, which is also why large networks need so much data, since with too many weights and too few examples a network can memorize instead of learning.
