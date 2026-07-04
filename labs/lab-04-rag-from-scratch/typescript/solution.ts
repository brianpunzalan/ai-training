/**
 * Lab 04 — RAG From Scratch (reference solution).
 *
 * Run from the lab directory:  npx tsx typescript/solution.ts
 * Needs an embedding endpoint — see INSTRUCTIONS.md (easiest: ollama pull nomic-embed-text).
 */

import { chat, embed } from "../../_shared/llmClient";

// ---------------------------------------------------------------------------
// Corpus — sections of a fictional product manual (so the model can't cheat
// with memorized training data)
// ---------------------------------------------------------------------------

const MANUAL: Record<string, string> = {
  "Getting Started": `Unpack the Nimbus X200 and remove all transport tape, including the strip
inside the water tank. Place the machine on a level, heat-resistant surface
at least 10 cm from the wall.

Fill the tank with cold water up to the MAX line. On first use, run two brew
cycles without coffee to rinse the boiler. The X200 reaches brewing
temperature in about 90 seconds; the ring light turns solid white when ready.`,

  "Daily Use": `Use a medium-fine grind. Fill the portafilter with 18-20 grams of coffee,
tamp evenly, and lock it in with a firm quarter turn to the right.

The steam wand purges automatically after each use. Wipe it with a damp
cloth immediately after frothing; dried milk can block the nozzle and cause
sputtering or weak steam pressure.`,

  Maintenance: `Descale the X200 every 8 weeks, or every 4 weeks in hard-water areas. Use one
sachet of Nimbus descaling powder dissolved in a full tank, then hold the
brew and steam buttons together for three seconds to start the automatic
descaling program. The program takes about 25 minutes.

The drip tray and portafilter basket are dishwasher-safe. The water tank is
hand-wash only. Replace the water filter cartridge every 3 months.`,

  Troubleshooting: `Error E-14 means the boiler cannot reach pressure. Check that the water tank
is seated correctly and the filter cartridge is not clogged; if the error
persists after descaling, contact support.

If espresso drips slowly or not at all, the grind is likely too fine or the
dose too high. If the ring light pulses amber, the machine needs descaling
within the next five brew cycles.`,

  "Warranty & Support": `The Nimbus X200 carries a 2-year limited warranty covering manufacturing
defects. Damage from scale build-up due to skipped descaling is not covered.

For service, contact support@nimbus.example with your serial number (on the
underside of the drip tray). Out-of-warranty repairs use a flat-fee schedule
published on the Nimbus website.`,
};

const QUESTIONS = [
  "How often should I descale the machine, and how do I start the program?",
  "What does error E-14 mean and what should I try first?",
  "Does the X200 support voice control?", // NOT in the manual -> should refuse
];

// ---------------------------------------------------------------------------
// Task 1 — Chunking
// ---------------------------------------------------------------------------

function chunkDocs(manual: Record<string, string>): string[] {
  const chunks: string[] = [];
  for (const [title, body] of Object.entries(manual)) {
    for (const para of body.split("\n\n")) {
      const flat = para.split(/\s+/).join(" ").trim();
      if (flat) chunks.push(`${title}: ${flat}`);
    }
  }
  return chunks;
}

// ---------------------------------------------------------------------------
// Task 2 — Cosine similarity + corpus embedding
// ---------------------------------------------------------------------------

function cosine(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

async function embedCorpus(chunks: string[]): Promise<number[][]> {
  return embed(chunks); // one batched call — not one round trip per chunk
}

// ---------------------------------------------------------------------------
// Task 3 — Retrieval
// ---------------------------------------------------------------------------

interface Hit {
  score: number;
  chunk: string;
}

async function retrieve(query: string, chunks: string[], vectors: number[][], k = 3): Promise<Hit[]> {
  const [queryVec] = await embed([query]);
  return chunks
    .map((chunk, i) => ({ score: cosine(queryVec, vectors[i]), chunk }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// ---------------------------------------------------------------------------
// Task 4 — Grounded, cited answers
// ---------------------------------------------------------------------------

const ANSWER_SYSTEM = `You answer questions about the Nimbus X200 espresso machine using ONLY the
numbered sources provided. Rules:
- Cite sources inline like [1] or [2] after each claim.
- If the sources do not contain the answer, reply exactly:
  "I can't find that in the manual." Do not guess or use outside knowledge.
- Be concise: 1-3 sentences.`;

async function answer(question: string, chunks: string[], vectors: number[][]): Promise<string> {
  const hits = await retrieve(question, chunks, vectors);

  console.log(`\nQ: ${question}`);
  hits.forEach((h, i) =>
    console.log(`  [source ${i + 1}] score=${h.score.toFixed(3)}  ${h.chunk.slice(0, 70)}...`),
  );

  const sources = hits.map((h, i) => `[${i + 1}] ${h.chunk}`).join("\n");
  const reply = await chat(
    [{ role: "user", content: `Sources:\n${sources}\n\nQuestion: ${question}` }],
    { system: ANSWER_SYSTEM, temperature: 0.0, maxTokens: 300 },
  );
  return String(reply).trim();
}

async function main(): Promise<void> {
  const chunks = chunkDocs(MANUAL);
  console.log(`chunked manual into ${chunks.length} chunks`);

  const vectors = await embedCorpus(chunks);
  console.log(`embedded corpus: ${vectors.length} vectors of dim ${vectors[0].length}`);

  for (const question of QUESTIONS) {
    console.log("A:", await answer(question, chunks, vectors));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
