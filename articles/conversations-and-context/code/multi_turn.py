# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
multi_turn.py  (Conversations and Context)

Runs a three-turn conversation and prints the messages array and the token
usage on every turn, so you can watch the application replay the history.

  python multi_turn.py            # example responses, no key needed
  OPENAI_API_KEY=sk-... python multi_turn.py --live
"""

import json
import sys

from common import MODEL, banner, send

SYSTEM = "You help project managers write clear statements of work. Be concise."
QUESTIONS = [
    "What should a statement of work include?",
    "Turn that into a checklist for a three-month mobile app project.",
    "Which two items cause the most disputes, and why?",
]

# Example answers in the shape the API returns, used when --live is not given.
EXAMPLES = [
    ("A statement of work usually covers scope, deliverables, timeline and milestones, "
     "acceptance criteria, roles, assumptions, pricing and how changes are handled.", 52, 120),
    ("Checklist: 1. Scope by phase. 2. Out of scope. 3. Milestones by month. "
     "4. Acceptance criteria per feature. 5. Client dependencies. 6. Change process. "
     "7. Payment schedule.", 190, 180),
    ("Out-of-scope items and acceptance criteria. Without them, each side fills the gap "
     "with its own assumptions, and the argument happens at delivery.", 392, 90),
]


def main():
    live = "--live" in sys.argv
    # The application owns the history. The model keeps nothing between requests.
    history = [{"role": "system", "content": SYSTEM}]
    total_prompt = 0

    for turn, question in enumerate(QUESTIONS, start=1):
        history.append({"role": "user", "content": question})
        body = {"model": MODEL, "messages": history, "max_tokens": 300}

        banner(f"Turn {turn}: the application sends {len(history)} messages")
        print(json.dumps(body, indent=2))

        if live:
            resp = send(body)
            answer = resp["choices"][0]["message"]["content"]
            usage = resp["usage"]
            prompt_tokens, completion_tokens = usage["prompt_tokens"], usage["completion_tokens"]
        else:
            answer, prompt_tokens, completion_tokens = EXAMPLES[turn - 1]

        # Save the answer, so it can be sent again next turn.
        history.append({"role": "assistant", "content": answer})
        total_prompt += prompt_tokens

        banner(f"Turn {turn}: the answer")
        print(answer)
        print(f"\nprompt_tokens={prompt_tokens}  completion_tokens={completion_tokens}  "
              f"prompt tokens so far={total_prompt}")

    print("\nEvery earlier message was sent again on every turn. That is the token bill.")


if __name__ == "__main__":
    main()
