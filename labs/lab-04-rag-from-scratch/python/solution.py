"""Lab 04 — RAG From Scratch (reference solution).

Run from the lab directory:  python python/solution.py
Needs an embedding endpoint — see INSTRUCTIONS.md (easiest: ollama pull nomic-embed-text).
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2] / "_shared"))
from llm_client import chat, embed  # noqa: E402

# ---------------------------------------------------------------------------
# Corpus — sections of a fictional product manual (so the model can't cheat
# with memorized training data)
# ---------------------------------------------------------------------------

MANUAL = {
    "Getting Started": """\
Unpack the Nimbus X200 and remove all transport tape, including the strip
inside the water tank. Place the machine on a level, heat-resistant surface
at least 10 cm from the wall.

Fill the tank with cold water up to the MAX line. On first use, run two brew
cycles without coffee to rinse the boiler. The X200 reaches brewing
temperature in about 90 seconds; the ring light turns solid white when ready.""",

    "Daily Use": """\
Use a medium-fine grind. Fill the portafilter with 18-20 grams of coffee,
tamp evenly, and lock it in with a firm quarter turn to the right.

The steam wand purges automatically after each use. Wipe it with a damp
cloth immediately after frothing; dried milk can block the nozzle and cause
sputtering or weak steam pressure.""",

    "Maintenance": """\
Descale the X200 every 8 weeks, or every 4 weeks in hard-water areas. Use one
sachet of Nimbus descaling powder dissolved in a full tank, then hold the
brew and steam buttons together for three seconds to start the automatic
descaling program. The program takes about 25 minutes.

The drip tray and portafilter basket are dishwasher-safe. The water tank is
hand-wash only. Replace the water filter cartridge every 3 months.""",

    "Troubleshooting": """\
Error E-14 means the boiler cannot reach pressure. Check that the water tank
is seated correctly and the filter cartridge is not clogged; if the error
persists after descaling, contact support.

If espresso drips slowly or not at all, the grind is likely too fine or the
dose too high. If the ring light pulses amber, the machine needs descaling
within the next five brew cycles.""",

    "Warranty & Support": """\
The Nimbus X200 carries a 2-year limited warranty covering manufacturing
defects. Damage from scale build-up due to skipped descaling is not covered.

For service, contact support@nimbus.example with your serial number (on the
underside of the drip tray). Out-of-warranty repairs use a flat-fee schedule
published on the Nimbus website.""",
}

QUESTIONS = [
    "How often should I descale the machine, and how do I start the program?",
    "What does error E-14 mean and what should I try first?",
    "Does the X200 support voice control?",   # NOT in the manual -> should refuse
]


# ---------------------------------------------------------------------------
# Task 1 — Chunking
# ---------------------------------------------------------------------------

def chunk_docs(manual: dict[str, str]) -> list[str]:
    """One chunk per paragraph, with the section title attached to each."""
    chunks = []
    for title, body in manual.items():
        for para in body.split("\n\n"):
            para = " ".join(para.split())  # collapse newlines/whitespace
            if para:
                chunks.append(f"{title}: {para}")
    return chunks


# ---------------------------------------------------------------------------
# Task 2 — Cosine similarity + corpus embedding
# ---------------------------------------------------------------------------

def cosine(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    mag_a = math.sqrt(sum(x * x for x in a))
    mag_b = math.sqrt(sum(y * y for y in b))
    return dot / (mag_a * mag_b) if mag_a and mag_b else 0.0


def embed_corpus(chunks: list[str]) -> list[list[float]]:
    """One batched call — not one round trip per chunk."""
    return embed(chunks)


# ---------------------------------------------------------------------------
# Task 3 — Retrieval
# ---------------------------------------------------------------------------

def retrieve(query: str, chunks: list[str], vectors: list[list[float]],
             k: int = 3) -> list[tuple[float, str]]:
    query_vec = embed([query])[0]
    scored = sorted(
        ((cosine(query_vec, vec), chunk) for chunk, vec in zip(chunks, vectors)),
        key=lambda pair: pair[0],
        reverse=True,
    )
    return scored[:k]


# ---------------------------------------------------------------------------
# Task 4 — Grounded, cited answers
# ---------------------------------------------------------------------------

ANSWER_SYSTEM = """\
You answer questions about the Nimbus X200 espresso machine using ONLY the
numbered sources provided. Rules:
- Cite sources inline like [1] or [2] after each claim.
- If the sources do not contain the answer, reply exactly:
  "I can't find that in the manual." Do not guess or use outside knowledge.
- Be concise: 1-3 sentences.
"""


def answer(question: str, chunks: list[str], vectors: list[list[float]]) -> str:
    hits = retrieve(question, chunks, vectors)

    print(f"\nQ: {question}")
    for i, (score, chunk) in enumerate(hits, 1):
        print(f"  [source {i}] score={score:.3f}  {chunk[:70]}...")

    sources = "\n".join(f"[{i}] {chunk}" for i, (_, chunk) in enumerate(hits, 1))
    reply = chat(
        [{"role": "user", "content": f"Sources:\n{sources}\n\nQuestion: {question}"}],
        system=ANSWER_SYSTEM,
        temperature=0.0,
        max_tokens=300,
    )
    return str(reply).strip()


if __name__ == "__main__":
    chunks = chunk_docs(MANUAL)
    print(f"chunked manual into {len(chunks)} chunks")

    vectors = embed_corpus(chunks)
    print(f"embedded corpus: {len(vectors)} vectors of dim {len(vectors[0])}")

    for question in QUESTIONS:
        print("A:", answer(question, chunks, vectors))
