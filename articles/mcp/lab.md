---
title: "Lab: Inside an MCP Connection"
description: "Interactive lab for Article {{n}} of How Modern AI Works. Connect to a small MCP server running on the page, list its tools, follow one question from the person to the model to the server and back, send your own JSON-RPC, and measure the context cost of connected tools."
keywords: [MCP demo, Model Context Protocol example, tools/list, tools/call, JSON-RPC example, MCP context cost]
---

# Lab: Inside an MCP Connection

This lab goes with [Article {{n}}: MCP](index.html). MCP, the Model Context Protocol, is a standard way to plug a tool server into an AI application, so one connector works with many applications. This lab lets you watch that plug at work.

**What you will do:**

* **Connect to a server, list its tools and ask a question** - and see that the model itself never sees MCP.
* **Send the server your own messages** - including broken ones, to see how it answers.
* **Work out what connected tools cost** - in tokens, on every single request.

A small calendar MCP server runs on this page. Its JSON-RPC handling is real: every message you see was produced by that code. Only the model's replies are written for the lab. Nothing is sent anywhere.

## 1. Connect, list, call

You will be connecting an AI application to a calendar using *MCP*, a standard way to plug in tools so that each connection is built only once.

There are four columns: the person, the host application (with its MCP client), the model and the MCP server. MCP messages travel between the host and the server. Ordinary tool calls, exactly like Article {{n:tool-calling}}, travel between the host and the model.

Press the three numbered buttons in order:

1. **Connect** - the host asks the server who it is and which protocol versions it speaks.
2. **List tools** - the server describes the tools it offers.
3. **Ask about Friday** - a question goes to the model, the model asks for a tool, and the host turns that into an MCP call.

Click "Show..." on any message to see the full JSON.

<!-- lab: chain -->

What to notice:

* **No handshake** - in this version of MCP every request carries its own protocol version in `_meta`, so there is no session to set up.
* **The model sees no MCP** - the host renamed the server's tools (`calendar__list_events`) and passed them to the model as ordinary tool definitions.
* **Two kinds of traffic** - count the messages to the server and the requests to the model in the stats.

## 2. Talk to the server yourself

You will be sending messages straight to an MCP server in *JSON-RPC*, the simple request and reply format that MCP is built on.

The left panel holds a JSON-RPC request, the message format MCP uses. Edit it, or pick one of the examples above it, then press Send to the server. The reply appears on the right.

<!-- lab: rpc -->

Things to try:

* **Unknown method** - a clear error code, not a crash.
* **Missing argument** - the server says which argument is missing.
* **Old version** - the server says which versions it supports, so the client can retry.
* **No _meta** - rejected, because every request must say which version it speaks.
* **Tool error** - the call works at the protocol level, but the tool reports a problem in its result. The model gets to read that and react.

## 3. What connected tools cost

You will be working out how much of the *context window*, the space a model has for everything in a request, is taken up by connected tools.

Every tool from every connected server is described in every request to the model, whether or not it is used. Move the sliders to set how many servers are connected, how many tools each has and how long each description is.

<!-- lab: pressure -->

Watch the share of the context window that is gone before the person has typed a word, and the cost per thousand requests. This is why the article recommends connecting only the servers a task needs.

The token counts are estimates. Measure your own with your provider's token counter.
