# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
common.py  (shared by the Security, Permissions and Policy scripts)

One small helper to send a Chat Completions request, so each script can
focus on what goes into the messages array. Standard library only.
"""

import json
import os
import urllib.request

API_URL = "https://api.openai.com/v1/chat/completions"
MODEL = "gpt-4o-mini"


def banner(title):
    print("\n" + "=" * 70)
    print(title)
    print("=" * 70)


def send(body):
    """Send one request as an HTTPS POST and return the parsed JSON response."""
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        raise SystemExit("Set OPENAI_API_KEY to use --live.")
    req = urllib.request.Request(
        API_URL,
        data=json.dumps(body).encode("utf-8"),
        method="POST",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))


def estimate_tokens(text):
    """Rule of thumb: about four characters per token for English. Real counts come from usage."""
    return max(1, len(text) // 4)
