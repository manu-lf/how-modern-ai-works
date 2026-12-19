# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
first_call.py  (What AI Actually Does)

Builds the request from the article, prints exactly what goes on the wire,
then prints what comes back.

  python first_call.py            # no key needed, uses a recorded response
  OPENAI_API_KEY=sk-... python first_call.py --live

Only the Python standard library is used, so there is nothing to install.
"""

import json
import os
import sys
import urllib.request

API_URL = "https://api.openai.com/v1/chat/completions"

# 1. The application decides everything the model will see.
#    The system prompt comes from the application. The user message is what the person typed.
request_body = {
    "model": "gpt-4o-mini",
    "messages": [
        {
            "role": "system",
            "content": "You help Leapfrog's sales team explain technology to clients. "
                       "Answer in under 80 words.",
        },
        {
            "role": "user",
            "content": "What is a large language model, in one paragraph?",
        },
    ],
    "temperature": 0.3,
    "max_tokens": 200,
}

# A response recorded earlier, so the example works without an API key.
RECORDED_RESPONSE = {
    "id": "chatcmpl-9x2k",
    "object": "chat.completion",
    "model": "gpt-4o-mini",
    "choices": [
        {
            "index": 0,
            "message": {
                "role": "assistant",
                "content": "A large language model is software trained on a very large amount of text "
                           "to predict what words come next. Because it has seen so much writing, it can "
                           "draft, summarize, translate and answer questions in plain language. It does not "
                           "look facts up. It generates likely text, so its answers are usually useful and "
                           "need checking when accuracy matters.",
            },
            "finish_reason": "stop",
        }
    ],
    "usage": {"prompt_tokens": 41, "completion_tokens": 68, "total_tokens": 109},
}


def banner(title):
    print("\n" + "=" * 70)
    print(title)
    print("=" * 70)


def send(body, api_key):
    """2. Send the request as an ordinary HTTPS POST with a JSON body."""
    data = json.dumps(body).encode("utf-8")
    req = urllib.request.Request(
        API_URL,
        data=data,
        method="POST",
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    live = "--live" in sys.argv
    api_key = os.environ.get("OPENAI_API_KEY", "")

    banner("REQUEST  (what the application sends)")
    print(f"POST {API_URL}")
    print("Authorization: Bearer sk-...   (the application's key)")
    print("Content-Type: application/json\n")
    print(json.dumps(request_body, indent=2))

    if live and api_key:
        response = send(request_body, api_key)
        source = "live response"
    else:
        if live:
            print("\n(--live was given but OPENAI_API_KEY is not set, so using the recorded response)")
        response = RECORDED_RESPONSE
        source = "recorded response"

    banner(f"RESPONSE  ({source})")
    print(json.dumps(response, indent=2))

    # 3. The application pulls out the parts it needs.
    choice = response["choices"][0]
    usage = response.get("usage", {})
    banner("WHAT THE APPLICATION DOES WITH IT")
    print("Show the user:   ", choice["message"]["content"])
    print("finish_reason:   ", choice["finish_reason"],
          "(stop = finished on its own, length = cut off by max_tokens)")
    print("Tokens in/out:   ", usage.get("prompt_tokens"), "/", usage.get("completion_tokens"))
    print("\nTo continue the conversation, the application would keep choices[0].message")
    print("and send it back next time. That is the Conversations and Context article.")


if __name__ == "__main__":
    main()
