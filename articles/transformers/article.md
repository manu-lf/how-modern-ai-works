---
title: "How Transformers Work: Attention, Translation and Learning From Context"
short_title: "How Transformers Work"
slug: transformers
description: "Why translation was the problem that produced today's language models, why it takes far more than swapping words, how attention lets a model weigh every word against every other, and how longer context and deeper learning turned translation systems into models that seem to know things."
keywords: [transformer, attention, self-attention, Attention Is All You Need, machine translation, Google Neural Machine Translation, sequence to sequence, word embeddings, backpropagation, query key value, multi-head attention, context window]
terms: [machine translation, transformer, attention, embedding, softmax, GPU, backpropagation, neural network, token, context window, training, large language model]
author: Manu Chatterjee
author_title: VP of AI, Leapfrog Technology
date: 2026-12-19
status: draft
---

# How Transformers Work: Attention, Translation and Learning From Context

*Article {{n}} of How Modern AI Works. By Manu Chatterjee, VP of AI at Leapfrog Technology.*

Article {{n:backstory}} ended with a language model predicting the next token, one at a time, and Articles {{n:neural-networks}} and {{n:quiet-decades}} covered how machines learn from examples. What they skipped is the part that makes that prediction good, which is how the model decides which of the earlier words matter for the next one. That part is called attention, and the design built around it is called the transformer.

The transformer did not come from chatbots. It came from machine translation, a problem researchers had worked on since the 1950s, and translation is still one of the clearest ways to see why attention matters. This article starts there, with why translation is hard, then walks through how attention works, and ends with how longer context and deeper learning turned translation systems into models that seem to know things.

**The short version:**

* **Translation is not word swapping** - languages put words in different orders, mark gender and number differently, and build words in different ways, so a word-for-word swap breaks quickly.
* **Context is the hard part** - the right translation of a word often depends on words far away in the sentence, or in earlier sentences.
* **Attention weighs words against each other** - for each word, the model works out how much each word it is allowed to see should count, and blends them together. When writing, that means only the words so far.
* **The transformer is attention, stacked** - "Attention Is All You Need" (Vaswani and colleagues, 2017) dropped the older word-by-word reading and used attention throughout, which also made training much faster.
* **More context, deeper learning** - with longer context, many layers, huge amounts of text and better training methods, models started to represent meaning and facts, not just translations.

If you are short on time, this box plus "Why translation is hard" and "How attention works" cover the essentials.

## A short history of machine translation

Machine translation is one of the oldest goals in computing. Each era below could look at a little more context than the one before it.

<!-- figure: mtarc -->

* **Rules and dictionaries (1950s to 1980s)** - in January 1954 Georgetown University and IBM showed a system that translated about sixty Russian sentences into English using a 250-word dictionary and six grammar rules (Hutchins, 2004). It looked promising in a demonstration and did not generalize. This is the same pattern as ELIZA in Article {{n:backstory}}, rules that work on the cases someone wrote them for.
* **Statistics (late 1980s to 2016)** - researchers at IBM, and later Google Translate, learned translations from large collections of documents that already existed in two languages, such as Canadian parliamentary records in English and French. These systems counted which phrases tended to line up with which, in the spirit of Shannon's chains, and could only look at a few words at a time.
* **Neural networks (2014 to 2017)** - a neural network read the whole source sentence and then wrote the translation. In 2016 Google moved Google Translate to a system like this, and translation quality jumped.
* **Transformers (2017 on)** - a team at Google replaced the word-by-word reading with attention, in a paper called "Attention Is All You Need." Almost every major language model today is built on that design.

## Why translation is hard

A natural first idea is to look each word up in a dictionary and swap it. That breaks almost immediately, for several reasons that show up in every pair of languages.

* **Word order** - English puts the adjective first, "the white house," while Spanish puts it after, "la casa blanca." Japanese usually puts the verb at the end of the sentence, and German moves the verb to the end of some clauses. A translation has to rearrange, not just replace.
* **Gender and agreement** - in Spanish every noun has a grammatical gender, and the words around it must agree. "The red table" is "la mesa roja," while "the red book" is "el libro rojo." The word "red" changes depending on a noun that may be several words away.
* **Information one language has and the other lacks** - Turkish uses a single word, "o," for he, she and it. Translating "o bir doktor" into English forces a choice between "he is a doctor" and "she is a doctor" that the Turkish sentence never made, so the system has to infer it from context or guess.
* **Repetition that carries meaning** - Hawaiian builds new meanings by repeating a word or part of one, called reduplication. "Wiki" means quick and "wikiwiki" means very quick. "Holo" means to run or sail, and "holoholo" means to go out for a stroll or a ride. A word-for-word system sees the same piece twice and has no idea why.
* **Very different writing systems** - Chinese is written with characters rather than an alphabet, and everyday traditional Chinese uses several thousand of them. Words are not separated by spaces, so even finding where a word starts and ends is part of the problem, and a model's vocabulary of tokens (Article {{n:backstory}}) has to cover a far larger set of symbols.
* **One word, many meanings** - "bank" can be the side of a river or a place that holds money. Only the surrounding words say which, and the other language usually has different words for each.

<!-- figure: wordorder -->

I note that each of these problems is about context. The right form of a word depends on other words, sometimes nearby and sometimes far away. A system that only looks at a few words at a time can manage short, literal translations, and it fails on exactly the cases above.

## From reading word by word to attention

The first neural translation systems used a design called sequence to sequence. One network read the source sentence a word at a time and squeezed everything it had read into a single list of numbers. A second network then wrote the translation from that list, also a word at a time.

That worked well for short sentences and poorly for long ones, because a whole paragraph had to fit through one fixed-size list of numbers. In 2014 Dzmitry Bahdanau, Kyunghyun Cho and Yoshua Bengio added a way around that bottleneck. While writing each word of the translation, the second network could look back over all the source words and decide which ones to focus on. They called this attention.

Attention also gave something useful to people looking at the system. You could see which source words the model was looking at when it wrote each translated word, and those patterns often lined up with how a human translator would match the two sentences, including the places where word order flips.

## How attention works

Attention answers one question for every word in a passage: which other words should I pay attention to, and how much? The transformer asks that question for every word at once.

**Step 1. Every token becomes a list of numbers.** Each token is turned into an embedding, a long list of numbers learned during training. It starts as a rough sketch of the token on its own, and the layers that follow refine it using the words around it. Words with similar meanings end up with similar numbers (Article {{n:rag}} uses the same idea for search).

**Step 2. Each word asks a question.** From its embedding, each word makes three smaller lists of numbers. The first is a query, roughly "what am I looking for?" The second is a key, roughly "what do I offer?" The third is a value, the information it will pass along if chosen.

**Step 3. Every query is compared with every key.** The comparison is a simple multiplication that gives a score, high when a query and a key match well. Take the sentence "The animal didn't cross the street because it was too tired." When the model works on "it," the query from "it" matches the key from "animal" more strongly than the key from "street."

**Step 4. Scores become weights.** The scores for each word are turned into percentages that add up to 100. In our example, "it" might put most of its weight on "animal," a little on "tired" and "street," and very little on the rest.

**Step 5. Each word takes a weighted blend.** Each word's new list of numbers is the weighted average of the other words' values. After this step, the numbers for "it" carry information about the animal. Change "tired" to "wide" and the weights shift toward "street," because now the street is the thing that is too wide to cross.

<!-- figure: attention -->

That is one attention step. A transformer adds three more ideas on top of it.

* **Many heads** - each layer runs several attention steps side by side, called heads. One head might track which noun a pronoun refers to, another which adjective goes with which noun, another the verb and its subject. Nobody assigns these jobs. They come out of training.
* **Many layers** - the output of one layer becomes the input of the next, often dozens of layers deep. Early layers tend to pick up grammar and nearby words, and later layers pick up more abstract relationships.
* **Position** - attention by itself does not know word order, so the model also takes in each token's position. The original design added position information to each embedding, and many newer models build it into the attention step instead. That is how it can tell "dog bites man" from "man bites dog."

> **Aside: The arithmetic, for the curious**
>
> For one word, attention is three small steps of ordinary arithmetic. Multiply its query by every key to get a score, divide by a fixed number so the scores stay in a sensible range, and turn the scores into weights that add to 1 with a function called softmax. The word's new value is the weighted sum of all the values. A model does this for every word, in every head, in every layer. The paper writes it as a single line, softmax(QK^T / √d) V, where Q, K and V are the queries, keys and values for the whole passage stacked together. The lab lets you change a query and watch the weights move.

## Attention Is All You Need

In June 2017 eight researchers, most of them at Google Brain and Google Research, published "Attention Is All You Need" (Vaswani and colleagues, 2017). The title was the argument. Earlier systems read text one word at a time and used attention as an add-on. The transformer dropped the word-at-a-time reading entirely and used attention everywhere.

That choice had two effects.

* **It was more accurate** - on the standard English to German and English to French translation tests of the time, it beat the best published systems.
* **It was much faster to train** - reading word by word means each step waits for the one before it. Attention looks at every word at once, which suits the chips used for training, so a transformer could learn from far more text in the same time.

The second effect turned out to matter more. Within a year, researchers used the same design for tasks well beyond translation. OpenAI's GPT (2018) kept only the part that writes text and trained it to predict the next token on a large collection of books. Google's BERT (2018) kept only the part that reads text, and quickly became the standard way to understand search queries. The large language models in Article {{n:backstory}} descend from these.

## Why 2017, and not 1987

Attention is not complicated math, and the idea of comparing every word with every other was not new in 2017. What was new was that it had become affordable to try at scale. Three things had come together by then.

* **Graphics chips** - attention is millions of small multiplications that can all run at once, which is exactly what graphics processors (GPUs) were built to do for video games. Article {{n:neural-networks}} covers how researchers started using them for neural networks around 2009, and how that led to the 2012 breakthrough in image recognition. The original transformer was trained on eight NVIDIA GPUs, the large version in about three and a half days.
* **Chips built for the job** - Google had been running its own tensor processing units (TPUs) in its data centers since 2015, built specifically for this kind of arithmetic. Later models were trained on thousands of GPUs or TPUs at once.
* **Text at web scale** - the translation work used tens of millions of sentence pairs, and the models that followed were trained on large slices of the public web. That much text was not collected, stored or cheap to process in the 1980s.

I note that this is a pattern across the whole history. Backpropagation was published in 1986 and the transformer's main ingredients were in place by 2015, and in both cases the ideas waited years for hardware and data to make them practical. The cost of training is still a large part of why only a few companies build the largest models, and why most organizations use them through an API.

## Learning that goes deeper than translation

A transformer is trained the same way as the networks in Article {{n:neural-networks}}, by backpropagation, which works out how to nudge every internal number to make the next prediction a little better. Rumelhart, Hinton and Williams described it in 1986 as a way for networks to learn useful internal representations.

The key word there is representations. A model trained to translate, or to predict the next token, is never told what a word means. To do the task well, though, it ends up building internal numbers that capture meaning. In 2013 Tomas Mikolov and colleagues showed that word embeddings learned this way had structure. The direction from "man" to "woman" was roughly the same as the direction from "king" to "queen," and from "France" to "Paris" roughly the same as from "Italy" to "Rome."

That is the progression across the history articles.

* **A few letters or words of context** - Shannon's chains and early statistical translation produce short, literal output.
* **A sentence of context** - neural translation with attention handles word order, agreement and ambiguity within a sentence.
* **Thousands of tokens of context, many layers deep** - trained on enough text, a transformer represents not just how to say something in another language but facts about the world, how arguments are built, and what usually comes next in a document.

I note that "knowledge" here is inferred, not stored like a database. The model has learned patterns that let it produce correct facts most of the time, which is also why it can produce a confident wrong one (the hallucination problem from Article {{n:backstory}}). Retrieval in Article {{n:rag}} is largely about giving the model the right facts at the moment it needs them, instead of relying on what it absorbed in training.

## What can go wrong

Attention is powerful, but it has limits that show up in real systems.

* **Cost grows quickly with length** - every token is compared with every other, so doubling the text roughly quadruples that part of the work. This is a large part of why context windows have limits and why long prompts cost more.
* **Guessing what the source did not say** - when a language leaves something unstated, such as gender in Turkish, the model fills it in from patterns in its training data, which can repeat stereotypes.
* **Weaker results in less common languages** - a model learns most from the languages it saw most. Hawaiian, with far less text online than Spanish, gets weaker translations.
* **Fluent and wrong** - a translation can read smoothly and still change the meaning. Fluency is not accuracy, the same lesson as ELIZA.

## Questions to think about

These apply the article to your own work.

* **Where does your organization translate or summarize text** today, and who checks that the meaning survived?
* **Which languages do your customers or staff use,** and how much do you know about the model's quality in each?
* **Where does a single word in your documents change meaning** depending on context, such as product names or legal terms?

## Try it yourself

The [lab](lab.html) has three parts. You can line up an English sentence with its Spanish, German and Japanese translations and see where the word order flips and where gender agreement links words. You can click any word in a sentence and see how much attention it pays to the others, including the "it was too tired" example. And you can change a query yourself and watch the attention arithmetic recompute.

## Next

Article {{n:conversations-and-context}} moves from how a model reads to how an application talks to it. A chat app that seems to remember you is actually sending the whole conversation again every time, and attention is why that whole conversation has to fit in the context window.

## References and further reading

These are the papers behind this article, in order of publication.

* **Rumelhart, D. E., Hinton, G. E. and Williams, R. J. (1986)** - "Learning representations by back-propagating errors." *Nature*, 323, 533-536.
* **Brown, P. F., Cocke, J., Della Pietra, S. A., Della Pietra, V. J., Jelinek, F., Lafferty, J. D., Mercer, R. L. and Roossin, P. S. (1990)** - "A Statistical Approach to Machine Translation." *Computational Linguistics*, 16(2), 79-85. [ACL Anthology](https://aclanthology.org/J90-2002/)
* **Hutchins, W. J. (2004)** - "The Georgetown-IBM Experiment Demonstrated in January 1954." *Machine Translation: From Real Users to Research, AMTA 2004*, Lecture Notes in Computer Science 3265, 102-114. [ACL Anthology](https://aclanthology.org/2004.amta-papers.12/)
* **Mikolov, T., Chen, K., Corrado, G. and Dean, J. (2013)** - "Efficient Estimation of Word Representations in Vector Space." [arXiv:1301.3781](https://arxiv.org/abs/1301.3781)
* **Mikolov, T., Yih, W. and Zweig, G. (2013)** - "Linguistic Regularities in Continuous Space Word Representations." *Proceedings of NAACL-HLT 2013*, 746-751. [ACL Anthology](https://aclanthology.org/N13-1090/)
* **Sutskever, I., Vinyals, O. and Le, Q. V. (2014)** - "Sequence to Sequence Learning with Neural Networks." *Advances in Neural Information Processing Systems 27.* [arXiv:1409.3215](https://arxiv.org/abs/1409.3215)
* **Bahdanau, D., Cho, K. and Bengio, Y. (2015)** - "Neural Machine Translation by Jointly Learning to Align and Translate." *International Conference on Learning Representations (ICLR).* [arXiv:1409.0473](https://arxiv.org/abs/1409.0473)
* **Wu, Y. et al. (2016)** - "Google's Neural Machine Translation System: Bridging the Gap between Human and Machine Translation." [arXiv:1609.08144](https://arxiv.org/abs/1609.08144)
* **Jouppi, N. P. et al. (2017)** - "In-Datacenter Performance Analysis of a Tensor Processing Unit." *Proceedings of the 44th International Symposium on Computer Architecture (ISCA).* [arXiv:1704.04760](https://arxiv.org/abs/1704.04760)
* **Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, Ł. and Polosukhin, I. (2017)** - "Attention Is All You Need." *Advances in Neural Information Processing Systems 30.* [arXiv:1706.03762](https://arxiv.org/abs/1706.03762)
* **Radford, A., Narasimhan, K., Salimans, T. and Sutskever, I. (2018)** - "Improving Language Understanding by Generative Pre-Training." OpenAI technical report.
* **Devlin, J., Chang, M.-W., Lee, K. and Toutanova, K. (2019)** - "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding." *Proceedings of NAACL-HLT 2019*, 4171-4186. [arXiv:1810.04805](https://arxiv.org/abs/1810.04805)
