# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Leapfrog Technology. Part of How Modern AI Works by Manu Chatterjee.
"""
ingest.py  (Enhanced Recall)

The ingestion half of RAG: read the documents, cut them into chunks, and
(optionally) turn each chunk into an embedding with a real embedding model.

  python ingest.py                      # parse and chunk, print what it made
  python ingest.py --size document      # one chunk per document instead of per paragraph
  OPENAI_API_KEY=sk-... python ingest.py --live   # also embed every chunk

The handbook in data/handbook/ belongs to a fictional company. Standard library only.
"""

import json
import os
import re
import sys
import urllib.request
from pathlib import Path

HERE = Path(__file__).parent
EMBED_URL = "https://api.openai.com/v1/embeddings"
EMBED_MODEL = "text-embedding-3-small"

SAMPLE_QUESTIONS = [
    "How many vacation days do I get?",
    "Can I work from home on Fridays?",
    "Can I fly business class to London? It is an 8 hour flight.",
    "What is the limit for a client dinner?",
    "I lost my laptop at the airport. What should I do?",
    "Can I paste a client's spreadsheet into ChatGPT?",
    "What is the salary range for a senior engineer?",
    "How long is parental leave?",
]

STOPWORDS = set("""a about above after again all am an and any are as at be because been before being below between
both but by can could did do does doing down during each few for from further had has have having he her here hers
him his how i if in into is it its itself just me more most my no nor not of off on once only or other our ours out
over own same she should so some such than that the their theirs them then there these they this those through to too
under until up very was we were what when where which while who whom why will with would you your yours yourself
get got also may must per""".split())


def words(text):
    return re.findall(r"[a-z]+", text.lower())


def load_handbook(folder):
    """Read each markdown file: a small header block (title, updated, access, source) and the text."""
    docs = []
    for path in sorted(Path(folder).glob("*.md")):
        raw = path.read_text(encoding="utf-8")
        head, body = raw.split("---", 2)[1:]
        meta = dict(line.split(": ", 1) for line in head.strip().splitlines())
        docs.append({"id": path.stem, "text": body.strip(), **meta})
    return docs


def chunk_documents(docs, size="paragraph"):
    """Cut documents into chunks. Each chunk keeps its document's title and metadata,
    so the answer can cite it and the application can filter on who may see it."""
    chunks = []
    for d in docs:
        parts = [d["text"]] if size == "document" else [p.strip() for p in d["text"].split("\n\n") if p.strip()]
        for i, p in enumerate(parts, start=1):
            chunks.append({
                "id": f"{d['id']}#{i}" if size == "paragraph" else d["id"],
                "doc": d["id"], "title": d["title"], "updated": d["updated"],
                "access": d["access"], "source": d["source"],
                # Keeping the title with the text helps both search and the model.
                "text": f"{d['title']}: {p}",
            })
    return chunks


def embed(texts):
    """Ask a real embedding model for one vector per text."""
    key = os.environ.get("OPENAI_API_KEY") or sys.exit("Set OPENAI_API_KEY to use --live.")
    req = urllib.request.Request(
        EMBED_URL, method="POST",
        data=json.dumps({"model": EMBED_MODEL, "input": texts}).encode("utf-8"),
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return [item["embedding"] for item in json.loads(resp.read())["data"]]


def main():
    size = sys.argv[sys.argv.index("--size") + 1] if "--size" in sys.argv else "paragraph"
    docs = load_handbook(HERE / "data" / "handbook")
    chunks = chunk_documents(docs, size)
    print(f"{len(docs)} documents -> {len(chunks)} chunks ({size})\n")
    for c in chunks:
        print(f"[{c['id']}] ({c['access']}, updated {c['updated']}) {c['text'][:90]}...")

    if "--live" in sys.argv:
        vectors = embed([c["text"] for c in chunks])
        for c, v in zip(chunks, vectors):
            c["vector"] = v
        qv = embed(SAMPLE_QUESTIONS)
        out = {"model": EMBED_MODEL, "dims": len(vectors[0]), "chunks": {size: chunks},
               "questions": [{"text": q, "vector": v} for q, v in zip(SAMPLE_QUESTIONS, qv)]}
        (HERE / "data" / "live_vectors.json").write_text(json.dumps(out))
        print(f"\nEmbedded {len(chunks)} chunks with {EMBED_MODEL} ({len(vectors[0])} numbers each).")
        print("Saved data/live_vectors.json. Run: python ask.py --vectors live")


if __name__ == "__main__":
    main()
