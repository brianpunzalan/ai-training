/**
 * Lab 04 — RAG From Scratch (starter).
 *
 * Work through the TODOs top to bottom. Run from the lab directory:
 *
 *   npx tsx typescript/starter.ts
 *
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
  // TODO: one chunk per PARAGRAPH (split each section body on "\n\n"), with
  // the section title prefixed to every chunk:
  //
  //   "Troubleshooting: Error E-14 means the boiler cannot ..."
  //
  // Collapse internal newlines to spaces and skip empty paragraphs.
  // Why the prefix? A paragraph saying "clean it monthly" is useless to the
  // retriever without knowing WHAT "it" is — this is poor-man's contextual
  // retrieval.
  throw new Error("Task 1: implement chunkDocs()");
}

// ---------------------------------------------------------------------------
// Task 2 — Cosine similarity + corpus embedding
// ---------------------------------------------------------------------------

function cosine(a: number[], b: number[]): number {
  // TODO: dot(a, b) / (|a| * |b|). Return 0 if either magnitude is 0.
  throw new Error("Task 2: implement cosine()");
}

async function embedCorpus(chunks: string[]): Promise<number[][]> {
  // TODO: embed ALL chunks in ONE embed() call (batching = one round trip).
  throw new Error("Task 2: implement embedCorpus()");
}

// ---------------------------------------------------------------------------
// Task 3 — Retrieval
// ---------------------------------------------------------------------------

interface Hit {
  score: number;
  chunk: string;
}

async function retrieve(query: string, chunks: string[], vectors: number[][], k = 3): Promise<Hit[]> {
  // TODO: embed the query ((await embed([query]))[0]), cosine-score every
  // chunk, return the top-k as { score, chunk }, best first.
  throw new Error("Task 3: implement retrieve()");
}

// ---------------------------------------------------------------------------
// Task 4 — Grounded, cited answers
// ---------------------------------------------------------------------------

// TODO: write the system prompt. It must tell the model to:
//   - answer ONLY from the numbered sources,
//   - cite inline like [1] / [2],
//   - reply "I can't find that in the manual." when the sources don't cover
//     the question (no guessing, no outside knowledge),
//   - keep it to 1-3 sentences.
const ANSWER_SYSTEM = ``;

async function answer(question: string, chunks: string[], vectors: number[][]): Promise<string> {
  // TODO:
  // 1. const hits = await retrieve(question, ...) — log each hit's score
  //    while developing
  // 2. build a sources block:  "[1] <chunk>\n[2] <chunk>\n[3] <chunk>"
  // 3. call chat() with ANSWER_SYSTEM as system and
  //    `Sources:\n${sources}\n\nQuestion: ${question}` as the user message,
  //    temperature 0
  // 4. return the reply text
  throw new Error("Task 4: implement answer()");
}

async function main(): Promise<void> {
  const chunks = chunkDocs(MANUAL);
  console.log(`chunked manual into ${chunks.length} chunks`);
  if (chunks.length !== 10) throw new Error(`expected 10 paragraph chunks, got ${chunks.length}`);
  if (!chunks[0].startsWith("Getting Started: "))
    throw new Error("chunks must carry their section title");

  const vectors = await embedCorpus(chunks);
  console.log(`embedded corpus: ${vectors.length} vectors of dim ${vectors[0].length}`);

  for (const question of QUESTIONS) {
    console.log("A:", await answer(question, chunks, vectors));
  }
  // The third question is a trap: the correct answer is a refusal.
  // If your model invented a voice-control feature, tighten ANSWER_SYSTEM.
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
