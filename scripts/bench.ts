// Micro-benchmarks over fictional text — this machine's numbers only.
// Run: npm run bench. No network, no dependencies, no user data.
import { analyzeCareerText, matchResumeToJobs, trainNaiveBayes } from "../src/nlp.ts";
import { TRAINING_EXAMPLES } from "../src/training-data.ts";

function bench(label: string, fn: () => void, iterations: number): void {
  fn(); // warm up
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) fn();
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  console.log(
    `${label.padEnd(34)} ${iterations.toLocaleString()} ops  ${ms.toFixed(1)} ms  ` +
      `${Math.round(iterations / (ms / 1000)).toLocaleString()} ops/sec`,
  );
}

const classifier = trainNaiveBayes(TRAINING_EXAMPLES);
const resume =
  "Led inventory control across three stores. Responsible for purchasing " +
  "and vendor negotiation. Built weekly sales reports in spreadsheets.";
const jobs = [
  { id: "ops", title: "Operations Manager", text: "Inventory control, purchasing, vendor management." },
  { id: "data", title: "Data Analyst", text: "SQL reporting, dashboards, spreadsheet analysis." },
  { id: "support", title: "Customer Support Lead", text: "Customer service, scheduling, training." },
];

bench("analyzeCareerText (3 sentences)", () => analyzeCareerText(resume, { classifier }), 2000);
bench("matchResumeToJobs (3 jobs)", () => matchResumeToJobs(resume, jobs), 2000);
console.log("\nFictional text, single machine — a smoke benchmark, not a performance claim.");
