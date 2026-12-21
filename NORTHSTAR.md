# North star

This file is the north star for How Modern AI Works. Read it before rewriting, adding, splitting or combining an article, and check every change against it. Reviewers should start with [REVIEWING.md](REVIEWING.md), a short guide based on this file. It will be refined as the series develops; record each change in the decision log at the end.

Articles can be added, split, combined and regenerated freely. If Python is the new assembly and intent is the new code, regeneration is nothing to be afraid of. What has to hold steady is what follows.

## The four pillars

These are what every article, and the series as a whole, is checked against.

* **Purpose** - how modern AI works, with historical perspective and real-world feedback, accessible to business and technical audiences. A reader should come away able to understand it, decide well about it and use it safely. Every article should be worth reading even if the reader never becomes a Leapfrog customer.
* **Narrative** - one journey, from where AI came from, through how language models work, to tools, agents and bots, then running AI safely in a business, ending at the decision guide.
* **Reader continuity** - each article builds on what came before, says where it fits and hands off to the next. A reader going in order never meets an idea before it is explained, and key concepts and acronyms are introduced properly where they first appear. Early articles assume little. Once a term has been introduced and used a few times, later articles do not define it again, and rely on the hover definitions and the terms page for anyone who needs a reminder.
* **Voice** - the author's own judgment and experience: what works, what is overhyped and what he would do on Monday morning, with the stories behind it in "From the field" asides. Understated, a friendly guide rather than a pitch or a lecture. The series openly acknowledges that it was made with AI, without apology and without performing independence from it. That story is told on the How this series was built page and related pages, not in every article.

## Readers and what they get

The series is for business and technical audiences alike. Many readers will be leaders, managers and practitioners who are not engineers. Three tracks are built into every article, and each has an outcome the content should deliver.

* **Skim** - the first half of each article is a light version that stands on its own. The reader can leave there and move on to the next article without getting bogged down in technical detail. Afterwards they can explain how modern AI works in plain terms, follow a conversation about it with vendors or their team, and know which questions to ask.
* **Full** - the reader reads the entire article at full depth, including the worked examples and what the requests look like. Afterwards they can judge whether a proposed system is sound, where it will break and what it will cost, and use the decision guide to choose an approach, including no AI at all.
* **Full plus labs** - for technical readers and the curious. They read the full article and then do the lab. Afterwards they can build a small version of each idea and recognize it in production systems.

On the home page these tracks are called Skim, Go deep and Hands-on.

There is no registration and nothing to set up: no installs, accounts, API keys or configuration. Readers can skip around and go to any article they choose. The series reads best in order, but an article should also make sense to someone who lands on it directly, with links back to anything it relies on.

The labs are for curious readers, not for engineers on a course. Seven rules shape them:

* **Lead the reader in** - every experiment opens by saying what the reader will be doing, naming the method and saying what it is for in plain words.
* **Problem first** - every experiment then sets out a problem the reader can recognize, says what makes it hard, and then shows how the technique solves it. The reader should see the obvious approach fail before the better one works. A lab is a guided path from problem to technique to solution, not a set of controls to play with.
* **Build it, test it, see a solution** - where the idea allows it, the reader sets up the inputs and rules, tests them against clear goals, and can ask for a hint or a worked solution. A simulator that only responds to a slider is not enough.
* **Clear and quick** - every experiment lists what the reader controls and gives two or three numbered steps. It takes about three minutes, in plain words, with anything more technical kept to an optional look inside.
* **Short** - at most four experiments in a lab, and about 150 words of text in each, not counting the controls. A menu lists the experiments, and the page shows one at a time. Extras are marked optional.
* **Something to discover** - every lab lets the reader find at least one idea for themselves by changing something and seeing what happens.
* **Simulated means labelled** - a prepared or simulated model response is marked as such, so a reader never mistakes it for a live model.

Each article states its own reader and outcome in its front matter (`audience:` and `outcome:`), and the audit checks for them.

## The chapter spine

Each article has one job in the journey. When articles are added, split or combined, update this list first, so the journey still reads in order.

Part I, How we got here:

* **1. Introduction and backstory** - AI is not new: a short journey from early computing and rules to learning machines and today's language models, and what a model can and cannot do on its own.
* **2. Neural networks and deep learning** - how a machine learns from examples, and why the data matters as much as the design.
* **3. The quiet decades** - the machine learning that still runs most businesses, and why language models are not the answer to everything.
* **4. How transformers work** - how a model reads a passage and predicts what comes next, in plain steps.

Part II, Foundations:

* **5. Conversations and context** - why a model has no memory of its own, and how an application gives it one turn by turn.
* **6. RAG** - how a model answers from your company's documents without being retrained, and where that breaks.
* **7. Seeing and hearing** - images, audio and documents as input, and what they cost.

Part III, Doing things:

* **8. Tool calling** - how a model connects to your software to look things up and make changes in the real world.
* **9. MCP** - a standard way to plug tools and data into any AI application.
* **10. Skills and plugins** - packaging team know-how so the model can use it on demand.
* **11. Bots** - AI coworkers in chat tools, with their own memory, permissions and responsibilities.
* **12. A2A** - agents asking other agents for help, across teams and companies.

Part IV, Systems that decide:

* **13. Deterministic workflows** - fixed steps with AI inside, for work that must run the same way every time.
* **14. Agentic workflows** - an agent working out the steps itself, and what that changes about cost, testing and trust.

Part V, AI for your own work:

* **15. Agentic coding tools** - AI that writes and changes software, and how teams use it well.
* **16. AI in QA and testing** - using AI to test software, and testing AI systems themselves.
* **17. Did it do what I asked?** - stating intent clearly and checking that the result matches it.

Part VI, Putting AI into production:

* **18. Security, permissions and policy** - what can go wrong when AI can act, and the controls that stop it.
* **19. Model upgrades and AI DevOps** - changing models safely, with evaluations, rollouts and rollbacks.
* **20. Governance and observability** - seeing what the system did, and who is accountable for it.
* **21. Summary and decision guide** - where the series lands: choosing the right approach for a real problem, including no AI.

Planned additions, from the reviews: how a base model becomes an assistant (fine-tuning and preference training), reasoning models and how and where models run, choosing a model, and the business case. Their place in the spine will be settled when they are written. Companion pages, such as About the author and How this series was built, sit outside the spine and are not numbered.

## What the series is not

These are deliberate limits. A change that drifts toward one of them needs a good reason.

* **A sales pitch** - no product promotion, Leapfrog or otherwise. Leapfrog appears as the publisher and the author's employer, not as the answer.
* **A course in building models from scratch** - readers learn how models are trained and run well enough to judge them, not to train their own.
* **A news feed** - the series explains ideas that last. It does not track every release or rank this month's models.
* **A copy of other courses** - the many good courses and guides elsewhere are a survey of what is out there, not a template. The aim is a high-quality piece, not a unique one, and the series links to the best of them in further reading.
* **A vendor comparison** - products appear as examples of an idea, described fairly, not as recommendations.
* **Hype or doom** - claims are stated at the strength the evidence supports, with limits said once and plainly.
* **A reference manual** - each article explains an idea and gives one worked example. Full payloads and code belong in the labs.

## Timeless and dated content

The ideas should outlast the edition. Facts that change, such as model names and versions, prices, context sizes, benchmark results and product features, are handled deliberately.

* **Prefer the idea** - explain the principle without naming the current model or price where the name adds nothing.
* **Keep dated facts in few places** - worked examples, cost tables, product descriptions and the references, where they are easy to find and update.
* **Mark them** - a dated fact carries an "as of" date, or sits in a section that has one. Product descriptions are as of the edition date.
* **Example payloads** - model ids in example requests are fine as illustrations, as long as the article or the edition says when they were current.
* **Avoid time-relative words** - "currently", "the latest" and "this year" go stale; use a date instead.

The audit lists dated-looking lines that have no "as of" date nearby.

## Decision log

These record why the series is shaped the way it is, so settled debates do not come back. The newest entries are at the top.

* **2026-12-20: purpose and tracks in Manu's words** - the purpose is now "how modern AI works, with historical perspective and real-world feedback, accessible to business and technical audiences", replacing "an engineer's guide", which could suggest the reader needs to be an engineer. The tracks are skim, full, and full plus labs, all within one article.
* **2026-12-20: three tabs are a fallback only** - splitting each article into light, full and lab tabs is not Manu's preference. It is there in case a single article with a break about halfway cannot be made to read well.
* **2026-12-20: quality over uniqueness** - after a survey of comparable courses (tmp/How-Modern-AI-Works-curriculum-comparison.md), Manu kept the approach: skim, article, and article plus lab, all with no setup. The goal is a high-quality piece, not being super unique, in line with his "Chinese restaurant theory of startups": a big city has many Chinese restaurants, and each can thrive by being good enough for its own customers and neighborhood, without needing to be unique or the best. Happy customers are what let it grow, even to a second location. Larger ideas from the survey, such as one running example across the series, are noted for later, not adopted.
* **2026-12-20: How this series was built is a companion page** - it may become one of the richest pieces, since it is where the book shows its own method, but it stays outside the numbered articles, alongside About the author.
* **2026-12-20: made with AI, said openly** - unlike work that strains to show it does not depend on AI, this series embraces AI and says so. The human and AI story, including how rewriting became cheap and why that made a north star necessary to reduce thrash, belongs on the How this series was built page and related pages, not in every article.
* **2026-12-20: this file** - the north star moved out of the README into its own file, read first by every rewrite, audit and AI contributor.
* **2026-12-20: regeneration is allowed** - Manu gave standing permission to add, split, combine and regenerate articles where it makes sense, as long as these pillars hold.
* **2026-12-20: two advisory audit checks** - defined outcome, and timeless versus dated, run before every check-in. They never block a commit.
* **2026-12-20: About pages parked** - the "About the author" and "How this series was built" pages wait until the series is finished.
* **2026-12-20: essentials edition** - a short book cut at each article's essentials line, alongside the full book.
* **2026-12-19: skim split, on trial** - Articles 1 and 2 put the essentials first, then a divider, then the depth. It will be rolled out to the other articles only if it works.
* **2026-12-19: short titles, plain subtitles** - titles stay short and subtitles assume no names the reader may not know, such as ELIZA or Shannon.
* **2026-12-19: home page, three ways to read** - Skim, Go deep and Hands-on, shown as columns of a table. The outcomes band and the production path were removed.
* **2026-12-19: "Aside: From the field"** - the label for the author's own stories, chosen over "From the author".
* **2026-12: why the series exists** - Leapfrog asked Manu to create an authoritative series on how modern AI works, built to earn trust rather than to sell.
