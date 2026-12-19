# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
describe_image.py  (Seeing and Hearing)

Builds a multimodal request for any image: reads the file, encodes it as
base64, puts it in a content part next to a question, and shows what goes on
the wire (with the base64 shortened so it fits on screen).

  python describe_image.py                          # the sample invoice, example answer
  python describe_image.py photo.jpg "What is in this picture?"
  OPENAI_API_KEY=sk-... python describe_image.py photo.jpg --live

Standard library only.
"""

import base64
import json
import mimetypes
import os
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
API_URL = "https://api.openai.com/v1/chat/completions"


def image_part(path):
    """Read an image and return an OpenAI-style image content part."""
    mime = mimetypes.guess_type(path)[0] or "image/png"
    data = base64.b64encode(Path(path).read_bytes()).decode("ascii")
    return {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{data}", "detail": "high"}}


def shorten(body):
    """A copy of the request with long base64 strings cut down for printing."""
    text = json.dumps(body, indent=2)
    for part in body["messages"][0]["content"]:
        if part["type"] == "image_url":
            url = part["image_url"]["url"]
            text = text.replace(url, url[:80] + f"... ({len(url) - 80:,} more characters)")
    return text


def main():
    args = [a for a in sys.argv[1:] if a != "--live"]
    path = args[0] if args else str(HERE / "data" / "invoice.png")
    question = args[1] if len(args) > 1 else "What is the total due on this invoice, and when is it due?"

    size = Path(path).stat().st_size
    body = {
        "model": "gpt-4o-mini",
        "messages": [{"role": "user", "content": [{"type": "text", "text": question}, image_part(path)]}],
        "max_tokens": 300,
    }
    b64_len = len(body["messages"][0]["content"][1]["image_url"]["url"])
    print(f"{path}: {size:,} bytes on disk, {b64_len:,} characters once encoded\n")
    print(shorten(body))

    if "--live" in sys.argv:
        key = os.environ.get("OPENAI_API_KEY") or sys.exit("Set OPENAI_API_KEY to use --live.")
        req = urllib.request.Request(API_URL, method="POST", data=json.dumps(body).encode("utf-8"),
                                     headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=120) as resp:
            out = json.loads(resp.read())
        print("\n" + out["choices"][0]["message"]["content"])
        print(f"\nusage: {out['usage']}")
    else:
        print("\nExample answer: The total due is $3,629.88, due on November 13, 2026.")
        print("Add --live (with OPENAI_API_KEY set) to send it, and compare usage.prompt_tokens with the text-only version.")


if __name__ == "__main__":
    main()
