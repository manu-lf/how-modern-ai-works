---
title: "About How Modern AI Works"
description: "What the How Modern AI Works series covers, who it is for, how each article is structured, and who is behind it."
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
---

# About How Modern AI Works

## What the series is for

Most writing about AI sits at one of two extremes. Either it stays at the level of "AI will transform your business," or it assumes the reader already builds models. This series sits in between. It explains how these systems work underneath, with enough depth that a business reader can make good decisions and an engineer can see exactly what is going on.

The approach is to show the actual traffic. When a model "uses a tool" or "talks to another agent," there is a specific message going from one piece of software to another. Once you can see those messages, most of the mystery goes away, and the real questions (cost, reliability, security, who is accountable) become much easier to talk about.

## Two ways to use this series

After the foundations, the series splits along a line that comes up in almost every conversation about AI in engineering teams. There is AI as a tool for your own work, and there is AI as part of a system you ship and run.

* **AI for your own work** - personal productivity for engineers. Coding tools like Claude Code, AI in QA and testing, and checking that the result is what you asked for. Part {{part:agentic-coding-tools}}.
* **Putting AI into production** - the deployment side. Security and permissions, policy enforcement, model upgrades and AI DevOps, governance and observability. Part {{part:security-permissions-policy}}.

The two share the same machinery (context, tools, agents), which is why the earlier parts come first. They differ in who carries the risk and how much control you need.

## Who it is for

There are two readers, and every article is written for both. Executives and CIOs want to get up to speed and make good decisions. Engineers want to see exactly how it works and try it.

* **Leaders** - each article opens with a short version box for leaders, and hands-on sections are marked so they can be skipped without losing the thread.
* **Builders** - the payloads, labs and code carry the depth, and nothing is simplified to the point of being wrong.

What the series assumes about you:

* **No ML background needed** - Article {{n:backstory}} covers the inside of a model lightly, and after that we treat the model as a box with text in and text out.
* **Comfortable with a little JSON** - payloads appear in every article, and each one is explained in plain terms next to it.
* **Short on time** - each article works on its own, with a short summary at the top.

## How each article works

Every article follows the same pattern, so you always know where to look.

* **The short version** - four bullets at the top for readers who want the big picture.
* **The body** - the idea in plain language, then the actual messages on the wire, then what can go wrong.
* **Labs** - interactive examples that run in your browser with nothing to install and no sign-in.
* **Code** - small, readable Python examples that work without an API key and can call a real model when you add one.

## Who is behind it

The series is written by Manu Chatterjee, VP of AI at Leapfrog Technology, and draws on Leapfrog's work building AI systems for clients.

A little background on each:

* **Manu Chatterjee** - Electrical engineer by training. Worked on speech recognition, handwriting recognition and NLP at Motorola, Palm and HP, and on real-time computer vision in factories. Founded Lampdesk, acquired by Palm, where its WebVM became part of webOS. Founded TrensantAI, acquired by Interos.
* **Leapfrog Technology** - Leapfrog builds software and AI products for clients in healthcare, financial services, the public sector and more. Leapfrog holds the AWS Generative AI and Agentic AI consulting competencies, is a Select tier member of the Claude Partner Network, and is SOC 2 Type II compliant. Client examples are on the [success stories](https://www.lftechnology.com/success-stories) page.
