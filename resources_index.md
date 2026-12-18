---
title: "Index: Articles, Key Terms and Resources"
description: "Index for the How Modern AI Works series: every article, a glossary of key terms with where each is introduced, and the primary sources behind the series."
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
---

# Index: Articles, Key Terms and Resources

This page is the running index for the series. It lists the articles, the key terms with the article that introduces each one, and the sources we draw on. It grows as articles are written.

## Articles

Each entry links to the article page and its interactive lab. All 18 articles are drafted, and every lab works.

| # | Article | Status | Lab |
|---|---------|--------|-----|
| 1 | [What AI Actually Does](articles/01_what_ai_actually_does/index.html) | First draft | [Lab](articles/01_what_ai_actually_does/lab.html) |
| 2 | [Conversations and Context](articles/02_conversations_and_context/index.html) | Draft | [Lab](articles/02_conversations_and_context/lab.html) |
| 3 | [Enhanced Recall: RAG](articles/03_rag_enhanced_recall/index.html) | Draft | [Lab](articles/03_rag_enhanced_recall/lab.html) |
| 4 | [Seeing and Hearing](articles/04_multimodal/index.html) | Draft | [Lab](articles/04_multimodal/lab.html) |
| 5 | [Tool Calling](articles/05_tool_calling/index.html) | Draft | [Lab](articles/05_tool_calling/lab.html) |
| 6 | [MCP](articles/06_mcp/index.html) | Draft | [Lab](articles/06_mcp/lab.html) |
| 7 | [Skills and Plugins](articles/07_skills_and_plugins/index.html) | Draft | [Lab](articles/07_skills_and_plugins/lab.html) |
| 8 | [Bots](articles/08_bots/index.html) | Draft | [Lab](articles/08_bots/lab.html) |
| 9 | [A2A](articles/09_a2a/index.html) | Draft | [Lab](articles/09_a2a/lab.html) |
| 10 | [Deterministic Workflows](articles/10_deterministic_workflows/index.html) | Draft | [Lab](articles/10_deterministic_workflows/lab.html) |
| 11 | [Agentic Workflows](articles/11_agentic_workflows/index.html) | Draft | [Lab](articles/11_agentic_workflows/lab.html) |
| 12 | [Agentic Coding Tools](articles/12_agentic_coding_tools/index.html) | Draft | [Lab](articles/12_agentic_coding_tools/lab.html) |
| 13 | [AI in QA and Testing](articles/13_ai_in_qa_and_testing/index.html) | Draft | [Lab](articles/13_ai_in_qa_and_testing/lab.html) |
| 14 | [Did It Do What I Asked?](articles/14_did_it_do_what_i_asked/index.html) | Draft | [Lab](articles/14_did_it_do_what_i_asked/lab.html) |
| 15 | [Security, Permissions and Policy](articles/15_security_permissions_policy/index.html) | Draft | [Lab](articles/15_security_permissions_policy/lab.html) |
| 16 | [Model Upgrades and AI DevOps](articles/16_model_upgrades_ai_devops/index.html) | Draft | [Lab](articles/16_model_upgrades_ai_devops/lab.html) |
| 17 | [Governance and Observability](articles/17_governance_observability/index.html) | Draft | [Lab](articles/17_governance_observability/lab.html) |
| 18 | [Summary and Decision Guide](articles/18_decision_guide/index.html) | Draft | [Lab](articles/18_decision_guide/lab.html) |

## Key terms

Terms are listed alphabetically with a one-line meaning and the article where they first appear. Later articles add to this list.

* **A2A** - Agent2Agent. An open protocol for one AI agent to discover another, give it a task and follow its progress. Article 9.
* **Agent** - an AI system that runs the tool loop on its own: it decides the next step, acts and repeats until done or stopped. Article 11.
* **Agent card** - a JSON file an A2A agent publishes describing what it can do, where to reach it and how to authenticate. Article 9.
* **Assistant role** - the part of the messages array that holds what the model said. Article 1.
* **Barge-in** - when a caller starts talking while a voice bot is speaking. The bot should stop and listen. Article 8.
* **Base64** - a way to write binary data, like an image, as plain text characters so it can travel inside JSON. Article 4.
* **BM25** - a classic keyword ranking formula used by search engines. It scores passages by matching words, weighted by how rare they are. Article 3.
* **Canary release** - releasing a change to a small share of users first and watching for problems before going wider. Article 16.
* **Chunk** - a passage cut from a longer document, sized so it can be searched and added to a prompt on its own. Article 3.
* **Compaction** - summarizing older parts of a long session so it fits in the context window. Article 12.
* **Context window** - the maximum number of tokens a model can consider at once, prompt and answer together. Article 1.
* **Cosine similarity** - a score for how closely two embeddings point in the same direction. Higher means closer in meaning. Article 3.
* **DAG** - directed acyclic graph. Steps connected by dependencies, with no loops. Article 10.
* **Diffusion model** - the common kind of image generator. It starts from random noise and removes it step by step until a picture matching the prompt appears. Article 4.
* **Durable execution** - a workflow engine that records each step's result so a run can resume after a crash without repeating work. Article 10.
* **ELIZA** - Joseph Weizenbaum's 1966 pattern-matching chatbot at MIT. Article 1.
* **ELIZA effect** - the tendency to attribute understanding to software that produces fluent text. Article 1.
* **Embedding** - a list of numbers that represents the meaning of a piece of text. Texts with similar meanings get similar numbers. Article 3.
* **Eval** - a fixed set of example inputs with a way to score outputs, run the same way every time. Article 11.
* **Excessive agency** - an AI system given more tools, permissions or autonomy than its task needs. An OWASP LLM Top 10 risk. Article 5.
* **Expert system** - software that encodes specialist knowledge as if-then rules, for example MYCIN. Article 1.
* **Finish reason** - the field in a model response that says why generation stopped, for example `stop` or `length`. Article 1.
* **Hallucination** - a fluent, plausible answer that is wrong, a consequence of generating text by prediction. Article 1.
* **Hook** - your own scripts that run automatically before or after an AI tool's actions and can block them. Article 12.
* **HTTPS** - the encrypted protocol web browsers and apps use to send requests to servers. Article 1.
* **Human in the loop** - a person reviews or approves a step before the system continues. Article 10.
* **Inference** - running a trained model to produce output. Article 1.
* **JSON** - JavaScript Object Notation. A plain-text format for structured data, made of names, values, lists and nested objects. Article 1.
* **JSON Schema** - a standard way to describe the shape of JSON data: which fields exist, their types, and which are required. Article 2.
* **JSON-RPC** - a simple protocol for remote calls: a JSON message with a method name, parameters and an id, and a JSON reply. Article 6.
* **Large language model (LLM)** - a model trained on large amounts of text to predict the next token. Article 1.
* **Least privilege** - giving a person or system only the access its task needs, and no more. Article 15.
* **LLM-as-judge** - using a language model to score another model's output against criteria. Article 14.
* **Max tokens** - the request setting that caps how long the answer can be. Article 1.
* **MCP** - Model Context Protocol. An open standard for connecting AI applications to tools and data through servers. Article 6.
* **Messages array** - the list of role and content pairs sent to a chat model. The only way information gets in. Article 1.
* **Middleware** - the application code between the model and the real systems. It validates, authorizes, runs and logs each tool call. Article 5.
* **Model gateway** - one entry point for all model calls in an organization, handling routing, fallbacks, limits and logging. Article 16.
* **Multimodal** - able to take more than one kind of input, such as text, images, documents and audio, in the same request. Article 4.
* **Mutation testing** - making small deliberate bugs in code to check whether the tests notice. Article 13.
* **Neural network** - a model that learns patterns from examples instead of hand-written rules. Article 1.
* **Next-token prediction** - the loop at the heart of an LLM: score every possible next token, pick one, append it, repeat. Article 1.
* **OCR** - optical character recognition. Software that turns pictures of text into text. Article 4.
* **OpenTelemetry** - the open standard for traces, metrics and logs, with conventions for AI model and tool calls. Article 17.
* **Plugin** - an installable bundle of skills, commands, hooks and tool connections for an AI application. Article 7.
* **Policy as code** - rules written in files, versioned and tested like software, and evaluated by an engine. Article 15.
* **Policy enforcement point** - the place in code where every action is checked against policy before it runs. Article 15.
* **Progressive disclosure** - loading only short descriptions up front and the full content only when needed, to save context. Article 7.
* **Prompt caching** - a provider feature that reuses work on a repeated start of a prompt, so those tokens cost less and the answer starts sooner. Article 2.
* **Prompt injection** - text that tries to override the application's instructions, typed by a user or hidden in content the model reads. Article 2.
* **Reranker** - a second, more careful model that re-scores the top search results so the best passages come first. Article 3.
* **Retrieval-augmented generation** - RAG. Searching your own content for relevant passages and adding them to the prompt before the model answers. Article 3.
* **Sandbox** - a restricted environment that limits which files, network and commands a program can reach. Article 12.
* **Server-sent events** - a way for a server to push a stream of updates to a client over one HTTP connection. Article 9.
* **Shadow testing** - running a new version on real traffic and recording its answers without showing them to anyone. Article 16.
* **Skill** - a folder of instructions, scripts and references that teaches an AI how to do a specific job. Loaded when the task matches. Article 7.
* **Span** - one timed step inside a trace, such as a model call or a tool call, with attributes describing it. Article 5.
* **Speech-to-text** - software that turns spoken audio into written text. Also called transcription or speech recognition. Article 4.
* **State machine** - a process described as named states and the allowed transitions between them. Article 10.
* **Stateless** - keeps nothing between requests. Each call to a model starts from scratch, so anything it should know has to be sent again. Article 2.
* **Structured output** - a mode where the provider forces the answer to match a schema you supply, so software can read it reliably. Article 2.
* **Sub-agent** - a helper agent started by another agent for one piece of work, with its own context. Article 11.
* **Supply chain attack** - an attack through software you install from others, such as a package, plugin, skill or model. Article 7.
* **System prompt** - developer-written instructions at the start of the messages array. Article 1.
* **Temperature** - the setting that controls how adventurous the model is when picking the next token. Article 1.
* **Token** - the unit of text a model reads and writes, often a word or part of a word. Article 1.
* **Tool call** - a structured request from the model to run a named function with arguments. The application decides whether to run it. Article 5.
* **Tool poisoning** - hiding instructions in a tool's name or description so the model follows them. Article 6.
* **Trace** - the record of one request end to end, made of spans for each step and hop. Article 17.
* **Transformer** - the model architecture introduced in 2017 that made today's LLMs practical. Article 1.
* **Usage** - the token counts returned with each response, and the basis of the bill. Article 1.
* **User role** - the part of the messages array that holds what the person typed. Article 1.
* **Vector database** - a database built to store embeddings and quickly find the ones closest to a query's embedding. Article 3.
* **Vocabulary** - the fixed set of tokens a model knows, typically tens of thousands to a few hundred thousand entries. Article 1.
* **Webhook** - a URL in your application that another service calls when something happens, such as a new chat message. Article 8.

## Related articles on the Leapfrog blog

These are earlier Leapfrog posts on topics the series covers, grouped by the article they relate to. They are candidates for "further reading" links and cross-promotion. Except for two, the titles here are worked out from each post's web address, so check them against the live posts before publishing.

### Language models in general

These relate to Articles 1 and 2.

* **[Do's and don'ts of LLMs today](https://www.lftechnology.com/blogs/do-dont-llm-today)**
* **[Beyond pre-trained LLMs](https://www.lftechnology.com/blogs/beyond-pre-trained-LLMs)**
* **[Will ChatGPT and LLMs revolutionize healthcare?](https://www.lftechnology.com/blogs/will-chatgpt-and-llms-revolutionize-healthcare)**

### Retrieval and RAG

These relate to Article 3.

* **[Retrieval-augmented generation demystified](https://www.lftechnology.com/blogs/retrieval-augmented-generation-demystified)**
* **[How RAG Works: An Essential Guide](https://www.lftechnology.com/blogs/how-RAG-works-essential-guide)**
* **[Chunking strategies for RAG](https://www.lftechnology.com/blogs/chunking-strategies-RAG)**
* **[Mastering RAG: selecting an embedding model](https://www.lftechnology.com/blogs/mastering-rag-selecting-embedding-model)**
* **[Unlocking RAG potential: retrieval through reranking](https://www.lftechnology.com/blogs/unlocking-rag-potential-retrieval-through-reranking)**
* **[Pinecone, a vector database](https://www.lftechnology.com/blogs/pinecone-a-vector-database)**
* **[Vector search techniques for AI with Pinecone](https://www.lftechnology.com/blogs/vector-search-techniques-for-ai-pinecone)**
* **[Using LLMs and LangChain for structured data extraction from unstructured data](https://www.lftechnology.com/blogs/harnessing-power-llms-langchain-structured-data-extraction-unstructured-data)**
* **[Creating an LLM chatbot using LangChain](https://www.lftechnology.com/blogs/create-llm-chatbot-using-langchain)**

### Bots and voice

These relate to Article 8.

* **[Building a secure Slackbot with Confluence](https://www.lftechnology.com/blogs/build-secure-slackbot-with-confluence)**
* **[From IVR to conversational voice AI](https://www.lftechnology.com/blogs/interactive-voice-response-conversational-voice-ai-imporved-interaction)**
* **[Automated patient engagement with voice AI in healthcare](https://www.lftechnology.com/blogs/automated-patient-engagement-voice-ai-healthcare)**

### Agents and AI-assisted engineering

These relate to Articles 11 to 13.

* **[The power of collaborative AI](https://www.lftechnology.com/blogs/power-of-collaborative-ai)**
* **[Leapfrog earns the AWS Agentic AI Consulting Services competency](https://www.lftechnology.com/blogs/aws-agentic-ai-consulting-services-competency)**
* **[Leapfrog joins the Claude Partner Network (Select tier)](https://www.lftechnology.com/blogs/leapfrog-technology-achieves-select-tier-claude-partner-network)**
* **[Beyond faster development: how AI is reshaping software development](https://www.lftechnology.com/blogs/beyond-faster-development-how-ai-is-reshaping-software-development)**
* **[AI code testing risks for QA engineers](https://www.lftechnology.com/blogs/ai-code-testing-risks-qa-engineers)**
* **[How I built an automated work activity tracker with local data and AI](https://www.lftechnology.com/blogs/how-i-built-automated-work-activity-tracker-local-data-ai)**

### The Securing GenAI series

These relate to Article 15.

* **[Securing GenAI in the enterprise: challenges and opportunities](https://www.lftechnology.com/blogs/securing-genai-in-enterprise-challenges-opportunities)**
* **[Securing GenAI: prompt injection mitigation](https://www.lftechnology.com/blogs/securing-genai-prompt-injection-mitigation)**
* **[Securing GenAI: privacy, security and compliance](https://www.lftechnology.com/blogs/securing-genai-privacy-security-compliance)**
* **[Securing GenAI: fundamentals of AI model security](https://www.lftechnology.com/blogs/securing-genai-fundamentals-ai-model-security)**
* **[Securing GenAI: model deployment and change management](https://www.lftechnology.com/blogs/securing-genAI-model-deployment-change-management)**
* **[Securing GenAI: intellectual property and copyright challenges](https://www.lftechnology.com/blogs/securing-genai-intellectual-property-copyright-challenges)**
* **[Securing GenAI Vol. 7: AI licensing and content attribution](https://www.lftechnology.com/blogs/securing-genai-vol-7-ai-licensing-content-attribution-best-practices)**
* **[Securing GenAI Vol. 8: deploying AI apps securely](https://www.lftechnology.com/blogs/securing-genai-vol-8-deploying-ai-apps-securely)**
* **[Securing GenAI Vol. 9: Safeguarding agentic AI systems and integrations](https://www.lftechnology.com/blogs/securing-genai-vol-9-safeguarding-agentic-ai-systems-integrations)**
* **[Securing GenAI Vol. 10: the journey continues](https://www.lftechnology.com/blogs/securing-genai-vol-10-the-journey-continues)**

### Getting to production and governance

These relate to Articles 16 and 17.

* **[The POC is the easy part: eight considerations for production-ready GenAI](https://www.lftechnology.com/blogs/poc-is-easy-part-eigth-considerations-for-production-ready-genai)**
* **[From prompts to production: a five-stage AI DevOps readiness path](https://www.lftechnology.com/blogs/from-prompts-to-production-five-stage-ai-devops-readiness-path)**
* **[Introducing MLOps: role, impact and integration strategies](https://www.lftechnology.com/blogs/introducing-mlops-role-impact-integration-strategies)**
* **[Overcoming common pitfalls in AI implementation](https://www.lftechnology.com/blogs/overcoming-common-pitfalls-ai-implementation)**
* **[Key steps to prepare your enterprise for AI integration](https://www.lftechnology.com/blogs/key-steps-to-prepare-your-enterprise-for-AI%20integration)**
* **[Progressive investment in AI: how to plan and execute](https://www.lftechnology.com/blogs/progressive-investment-in-ai-how-to-plan-and-execute)**
* **[Identifying generative AI opportunities for enterprises](https://www.lftechnology.com/blogs/identifying-generativeai-opportunities-enterprises)**
* **[AWS re:Invent 2025 and the shift toward production-ready AI](https://www.lftechnology.com/blogs/aws-reinvent-2025-shift-toward-production-ready-ai)**

## Resources

These are the primary sources the series draws on, grouped by topic. Each article also has its own further reading list.

### History of AI

The early history is covered in Article 1.

* **Weizenbaum, J. (1966)** - "ELIZA: A Computer Program for the Study of Natural Language Communication Between Man and Machine." *Communications of the ACM*, 9(1).
* **Weizenbaum, J. (1976)** - *Computer Power and Human Reason.* W. H. Freeman. His own account of how people reacted to ELIZA.
* **Shortliffe, E. H. (1976)** - *Computer-Based Medical Consultations: MYCIN.* Elsevier.
* **Vaswani, A. et al. (2017)** - "Attention Is All You Need." *Advances in Neural Information Processing Systems.* The transformer paper.

### Model APIs

The request and response shapes in the series follow the provider documentation.

* **OpenAI** - Chat Completions and Responses API reference, platform.openai.com/docs.
* **Anthropic** - Messages API reference, docs.anthropic.com.
* **Google** - Gemini API reference, ai.google.dev.

### Protocols

These are the specifications used in Articles 6 and 9.

* **Model Context Protocol** - specification at modelcontextprotocol.io.
* **Agent2Agent (A2A) Protocol** - specification at a2a-protocol.org.

### Governance, security and observability

These sources anchor Articles 15 to 17.

* **NIST AI Risk Management Framework (AI RMF 1.0)** - nist.gov.
* **OWASP Top 10 for LLM Applications** - genai.owasp.org.
* **OpenTelemetry semantic conventions for generative AI** - opentelemetry.io.
