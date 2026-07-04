# Lab 04 — RAG From Scratch

**Pairs with:** Module 4 · [Building a RAG Pipeline End-to-End](#/lesson/rag/rag-pipeline)

## Goal

Build the entire RAG pipeline with **no vector database and no framework** —
about a hundred lines that make every stage tangible:

```
docs → chunk → embed → (query → embed → cosine top-k) → prompt with sources → cited answer
```

The corpus is the (fictional) **Nimbus X200 espresso machine manual**, so the
model can't answer from memorized training data — if the answer isn't
retrieved, the model shouldn't produce it. That's the point.

## Setup

This lab needs an **embedding endpoint** in addition to your chat provider.
Easiest path (works alongside any chat provider, including Anthropic):

```bash
ollama pull nomic-embed-text        # then Ollama is your embedder by default
```

Or point `LLM_EMBED_BASE_URL` / `LLM_EMBED_MODEL` at any OpenAI-compatible
embeddings endpoint (e.g. OpenAI's `text-embedding-3-small`). See
`labs/README.md`.

```bash
python python/starter.py          # from labs/lab-04-rag-from-scratch/
npx tsx typescript/starter.ts
```

## Tasks

### Task 1 — Chunking

The corpus ships as manual sections with titles. Implement `chunk_docs()`:
split each section into **paragraph chunks** (split on blank lines), and keep
the section title attached to every chunk (`"Troubleshooting: <paragraph>"`).
Titles carried into chunks are a cheap version of *contextual retrieval* — a
paragraph saying "clean it monthly" is useless without knowing *what* "it" is.

### Task 2 — Cosine similarity

Implement `cosine(a, b)` by hand: dot product over the product of magnitudes.
Then `embed_corpus()` — one `embed()` call with all chunks (batching matters:
one round trip, not one per chunk).

### Task 3 — Retrieval

Implement `retrieve(query, k=3)`: embed the query, score every chunk with
cosine, return the top-k chunks with their scores. Print the scores while
developing — seeing `0.82` vs `0.31` builds intuition for what "semantically
close" means.

### Task 4 — Grounded, cited answers

Implement `answer(question)`:

- number the retrieved chunks `[1]`, `[2]`, `[3]` and put them in the prompt;
- instruct the model to answer **only** from the sources, citing like `[2]`,
  and to say *"I can't find that in the manual"* when the sources don't cover
  the question;
- run the three demo questions. The third one (voice control) is **not in the
  manual** — the correct behavior is a refusal, not a guess. If your model
  invents an answer, tighten the instructions; this is your first
  hallucination guard.

## Stretch goals

- Print which chunks were cited vs which were retrieved — retrieval precision
  and citation behavior are different failure modes.
- Add fixed-size chunking (e.g. 300 chars, 50 overlap) and compare retrieval
  quality against paragraph chunking on the same questions.
- Add a simple keyword score (count shared terms) and combine it with cosine —
  congratulations, you've built hybrid search.
- Cache corpus embeddings to a JSON file so re-runs skip the embed call.
