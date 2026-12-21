---
title: "Lab: Plugging In a Calendar"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Ask a small MCP server what it can do and use it to find a meeting, then choose which servers to connect for a job without wasting tokens or giving away too much."
keywords: [MCP demo, Model Context Protocol example, tools/list, tools/call, JSON-RPC example, MCP context cost]
---

# Lab: Plugging In a Calendar

This lab goes with [Article {{n}}: MCP](index.html). It has two experiments about connecting an AI assistant to the systems it needs. Each takes about three minutes.

**What you will do:**

* **Get an answer from a calendar** - without being told how it works.
* **Choose what to connect** - for one job, and no more than that.

Both have a hint and a worked solution. A small calendar server runs on this page, and its replies are real.

## 1. Get Friday's meetings

You will be talking to a calendar using *MCP*, the Model Context Protocol, a standard way for AI applications to find out what a system can do and then use it.

**The problem:** every calendar, database and ticket system works differently. Connecting each one to each AI application used to mean writing new code every time. With MCP, an application can meet a system it has never seen and ask what it offers.

**What you control:**

* **The message you send** - ask who it is, ask what tools it has, or use a tool.
* **The tool and the day** - once you know what tools there are.

**What to do:**

1. **Try "Use a tool" first**, and see why that does not work.
2. **Find the right message** to learn what it offers.
3. **Get Friday's meetings.**

<!-- lab: ask -->

**What it showed:** you worked out how to use a calendar by asking it. An AI application does the same, then passes the list of tools to the model.

## 2. Choose what to connect

You will be saving space in the *context window*, the limited amount of text a model can read at once.

**The problem:** each connected tool comes with a description, and the model reads all of them with every request. Connect six systems and thousands of words go by before anyone has asked a question. Each one is also something the assistant could change by mistake.

**What you control:**

* **Which systems are connected** - six to choose from.
* **Which tools you take from each** - all of them, or only the ones that read.

**What to do:**

1. **Press "Prepare for the meeting"** with everything connected.
2. **Disconnect what this job does not need**, until all three goals are met.

<!-- lab: connect -->

**What it showed:** more connections do not make a better assistant. The token counts and the price are typical figures made up for this lab, so measure your own.

### See the whole conversation

This shows one calendar question from start to finish. Press the three buttons in order. The model asks for a tool in the usual way, and the application turns that into an MCP message.

<!-- lab: chain -->

### Send your own messages

This is the same calendar with nothing hidden. Pick an example or edit the message, then send it. The replies to broken messages say what was wrong.

<!-- lab: rpc -->
