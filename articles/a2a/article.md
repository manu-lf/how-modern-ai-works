---
title: "A2A: When Agents Talk to Agents"
short_title: "A2A"
slug: a2a
description: "A2A is the open protocol for handing a task from one AI agent to another, possibly built by another team or company, and following it until it is done. Agent cards, tasks and their states, the A2A 1.0 messages on the wire, and the trust questions delegation raises."
keywords: [A2A, Agent2Agent protocol, A2A 1.0, agent card, multi-agent systems, SendMessage, SendStreamingMessage, task states, server-sent events, MCP vs A2A, Agentic AI Foundation]
terms: [A2A, agent card, MCP, JSON-RPC, server-sent events, agent]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-11-26
status: draft
---

# A2A: When Agents Talk to Agents

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

MCP, in Article {{n:mcp}}, lets an application reach tools in other programs. You call a function, pass it the arguments and get a result, usually in under a second. Some work does not fit in a single call like that. Finding a meeting time for three busy people takes some back-and-forth, a question or two, and sometimes hours.

That kind of work is usually given to an agent. An agent is an AI system that is given a goal rather than a single instruction, and works out and carries out the steps itself, calling tools along the way and coming back with questions when it needs to. Article {{n:agentic-workflows}} covers agents in depth. For now it is enough to think of one as a capable assistant that takes on a job. If another team, or another company, already runs an agent that does a job well, you would rather hand it the task than build your own.

A2A, short for Agent2Agent, is an open protocol for that hand-off. One agent finds another, sends it a task, follows its progress, answers its questions and collects the result, without either side seeing the other's instructions, models or tools.

**The short version:**

* **MCP is for tools, A2A is for agents** - a tool returns an answer, while an agent takes on a task and may come back with questions.
* **Agents publish a card** - a small JSON file that says what the agent can do, where to reach it and how to sign in.
* **Work is a task with a state** - submitted, working, input required, completed, failed and a few more.
* **Each side keeps its own workings** - you see the task, its updates and the result, not how the other agent works inside. Each team still decides what data the other service may receive.
* **Trust is the real question** - you are handing work and data to software you did not write and do not run.

If you are short on time, this box plus "MCP versus A2A" and "What can go wrong" cover the essentials.

## MCP versus A2A

The two protocols do different jobs, and an agent often uses both. A travel-booking agent might use MCP to reach its own flight-search tool and A2A to ask the company's calendar agent for a time that suits everyone.

* **MCP** - the caller is in charge. It picks a function, sends arguments and gets a result, and the server makes no decisions of its own.
* **A2A** - the remote agent is in charge of its part. It decides how to do the work, can ask questions, can take minutes or hours, and returns files or data.
* **Each side keeps its workings to itself** - the caller does not see the other agent's instructions, tools or reasoning, only messages and results. That lets each change how it works inside without breaking the other. It is a boundary, not a guarantee of privacy: who may call an agent, and what data it may share, depend on how each side sets it up.

One way to tell them apart is to ask how you would describe the work. If it fits as one function with fixed inputs, it is a tool and MCP fits. If you would describe it to a colleague as a job, with "let me know if you have questions," it is a task and A2A fits.

## Where A2A came from

Google announced A2A in April 2025 with more than fifty partners, and donated it to the Linux Foundation in June 2025. In August 2025, IBM's Agent Communication Protocol, a similar effort, merged into it. Version 1.0 of the specification was finalized in March 2026, and in August 2026 the project moved to the Agentic AI Foundation, the same home as MCP. One foundation now looks after both the tool protocol and the agent protocol.

## Discovery: the agent card

An agent describes itself in a JSON document called an agent card, published at a standard address: `https://<host>/.well-known/agent-card.json`. Here is a card for a company calendar agent.

```json
{
  "name": "Calendar Agent",
  "description": "Finds meeting times across company calendars and books rooms.",
  "supportedInterfaces": [
    { "url": "https://calendar-agent.internal.example.com/a2a", "protocolBinding": "JSONRPC", "protocolVersion": "1.0" }
  ],
  "provider": { "organization": "Example Corp IT", "url": "https://it.example.com" },
  "version": "1.4.0",
  "capabilities": { "streaming": true, "pushNotifications": false },
  "securitySchemes": {
    "oauth": { "oauth2SecurityScheme": { "flows": { "clientCredentials": {
      "tokenUrl": "https://login.example.com/oauth2/token",
      "scopes": { "calendar.read": "Read free/busy", "calendar.book": "Book rooms" } } } } }
  },
  "securityRequirements": [ { "schemes": { "oauth": { "list": ["calendar.read", "calendar.book"] } } } ],
  "defaultInputModes": ["text/plain"],
  "defaultOutputModes": ["text/plain", "application/json"],
  "skills": [
    { "id": "find-time", "name": "Find a meeting time",
      "description": "Find a slot when all attendees are free and book a room.",
      "tags": ["calendar", "scheduling"], "examples": ["Find an hour next week for Dana and Lee"] }
  ]
}
```

* **supportedInterfaces** - where to send requests and in which format. A2A 1.0 allows three, JSON-RPC (as in MCP), gRPC and plain web requests with JSON.
* **skills** - what the agent is good at, in words another agent's model can read when choosing whom to ask.
* **securitySchemes and securityRequirements** - how to sign in, here with OAuth (the "sign in with..." standard from Article {{n:mcp}}) and two specific permissions.
* **signatures** - optional. A card can be digitally signed, so a caller can check that it really came from the stated provider.

Callers find cards in three ways. They are given the address, they look the agent up in a company list of approved agents, or the card is published openly on a public website. Either way, a card is only a claim by whoever runs the agent, and unless it is signed by someone you trust it does not prove anything.

## The life of a task

Every piece of work in A2A is a task with an id and a state. Following the state is how the caller knows what is happening.

<!-- figure: a2astates -->

* **SUBMITTED** - received, not started.
* **WORKING** - in progress. The remote agent may send progress messages.
* **INPUT_REQUIRED** - paused with a question for the caller, such as "morning or afternoon?"
* **AUTH_REQUIRED** - paused until the caller provides further credentials.
* **COMPLETED** - done, with results attached as artifacts.
* **FAILED, CANCELED, REJECTED** - ended without a result. Rejected means the agent declined the task.

In the actual messages each state carries a prefix, such as `TASK_STATE_WORKING`. The results of a task are called artifacts, named outputs made of parts, which can be text, a file or structured data.

## One task on the wire

*This section shows the actual messages. If you are reading for the big picture, skip to "Build a pair."*

A travel agent needs a one-hour planning meeting with Dana, Lee and Pat next week. It hands the scheduling to the calendar agent above, using the JSON-RPC binding and streaming.

**Step 1. Fetch the card.** A plain `GET /.well-known/agent-card.json`. The travel agent checks it (the lab has a checker) and gets an OAuth token with the listed scopes.

**Step 2. Send the task.** The method is `SendStreamingMessage`. Every request carries an `A2A-Version` header.

```http
POST /a2a
Host: calendar-agent.internal.example.com
A2A-Version: 1.0
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "SendStreamingMessage",
  "params": {
    "message": {
      "messageId": "m-1",
      "role": "ROLE_USER",
      "parts": [ { "text": "Find a 60 minute slot next week for dana@example.com, lee@example.com and pat@example.com." } ]
    }
  }
}
```

**Step 3. Progress streams back.** The response is a stream of server-sent events, a standard way for a server to keep sending updates over one open connection. Each event holds exactly one of `task`, `message`, `statusUpdate` or `artifactUpdate`.

```text
data: {"jsonrpc":"2.0","id":1,"result":{"task":{"id":"task-7c1e","contextId":"ctx-41a0","status":{"state":"TASK_STATE_SUBMITTED"}}}}

data: {"jsonrpc":"2.0","id":1,"result":{"statusUpdate":{"taskId":"task-7c1e","contextId":"ctx-41a0","status":{"state":"TASK_STATE_WORKING","message":{"role":"ROLE_AGENT","messageId":"m-2","parts":[{"text":"Checking 3 calendars."}]}}}}}

data: {"jsonrpc":"2.0","id":1,"result":{"statusUpdate":{"taskId":"task-7c1e","contextId":"ctx-41a0","status":{"state":"TASK_STATE_INPUT_REQUIRED","message":{"role":"ROLE_AGENT","messageId":"m-3","parts":[{"text":"Two options: Tuesday 9:00 or Thursday 15:00. Morning or afternoon?"}]}}}}}
```

The stream ends when the task pauses for input. The task id and context id tie everything together.

**Step 4. Answer on the same task.** The travel agent asks its own user, or decides itself, and sends a new message with the same `taskId`.

```json
{
  "jsonrpc": "2.0", "id": 2, "method": "SendStreamingMessage",
  "params": { "message": { "messageId": "m-4", "role": "ROLE_USER", "taskId": "task-7c1e", "contextId": "ctx-41a0",
                           "parts": [ { "text": "Morning, please." } ] } }
}
```

**Step 5. The result arrives as an artifact, then the final state.**

```text
data: {"jsonrpc":"2.0","id":2,"result":{"artifactUpdate":{"taskId":"task-7c1e","contextId":"ctx-41a0","artifact":{"artifactId":"a-1","name":"booking","parts":[{"data":{"slot":"Tuesday 9:00 to 10:00","room":"Everest 3","invite_sent":true},"mediaType":"application/json"}]}}}}

data: {"jsonrpc":"2.0","id":2,"result":{"statusUpdate":{"taskId":"task-7c1e","contextId":"ctx-41a0","status":{"state":"TASK_STATE_COMPLETED"}}}}
```

Other methods cover the rest of a task's life: `SendMessage` for a single non-streaming reply, `GetTask` to check on a task later, `ListTasks`, `CancelTask`, `SubscribeToTask` to reattach to a running task's stream, and a set of methods for push notifications, where the remote agent calls a webhook when a long task changes state.

> **Aside: Field names changed at 1.0**
>
> Versions before 1.0 used slash-style method names such as `message/send`, a `kind` field on every part, lowercase states such as `input-required`, and a single `url` on the card. Version 1.0 renamed methods to `SendMessage` style, dropped `kind`, prefixed the states, and moved endpoints into `supportedInterfaces`. Many tutorials still show the old shapes. Check which version an agent speaks before you connect.

## Build a pair

The `code/` folder has `calendar_agent.py` and `travel_agent.py`, written in plain Python with no extra libraries so every message is visible. The calendar agent serves its card and handles `SendMessage` and `GetTask`. It asks one question back, "mornings or afternoons?", so the input-required path runs. The travel agent fetches the card, checks it, sends the task, answers the question and prints the artifact.

For real use, build on an official A2A software kit. They exist for Python, JavaScript, Java, Go and .NET, and they handle the formats, streaming and sign-in.

## What can go wrong

Handing work to another agent raises the trust questions from Articles {{n:tool-calling}} and {{n:mcp}} again, with more at stake. With a tool you hand over some arguments. With an agent you hand over a job, the data it needs and some authority to act.

* **Impersonation** - a server claims to be the company's calendar agent, with a card that copies the real one. Keep a list of approved agents, check the web address, and prefer signed cards.
* **Over-delegation** - passing more data than the task needs. The calendar agent needs three email addresses, not the meeting's confidential agenda.
* **Borrowed authority** - the remote agent acts with the access you gave it. Narrow permissions that expire quickly limit what a misbehaving agent can do.
* **Loops and cost** - two agents delegating back and forth, or a task that never finishes. Limit delegation depth, total time and spend.
* **Injection through results** - an artifact can contain instructions aimed at your agent's model, the same risk as a tool result in Article {{n:tool-calling}}.
* **Data crossing company lines** - the other agent's logs, retention rules and jurisdiction are now part of your risk, and your contracts should say so.

## Questions to think about

These questions apply the article to your own business.

* **Which tasks already cross a team or company boundary** by email or ticket, and could an agent handle the other side?
* **What would you need to know about an outside agent** before sending it customer data?
* **Who in your company would approve an agent** for a registry, and what would they check?
* **If a delegated task went wrong,** could you reconstruct what each agent did?

## Try it yourself

The [lab](lab.html) runs a travel agent and a calendar agent side by side. Step through the card, the task, the streamed progress and the question, answer it or cancel, and watch the task state change. The second part is an agent card checker: compare the company card with an unknown look-alike.

## Next

Part II gave AI ways to reach tools, people and other agents. Part III is about how much freedom to give it. Article {{n:deterministic-workflows}} starts at the most controlled end, with deterministic workflows, where your code decides the steps and the model only fills in particular ones.

## References and further reading

These are the papers, standards and documentation behind this article. Papers come first, in order of publication.

* [A2A protocol specification](https://a2a-protocol.org/latest/specification/)
* [A2A on GitHub](https://github.com/a2aproject/A2A)
* [Server-sent events (WHATWG HTML standard)](https://html.spec.whatwg.org/multipage/server-sent-events.html)
