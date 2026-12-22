/**
 * Evaluation harness for the demo NLP module. Run with `npm run eval`.
 *
 * Measures three things on the fictional, hand-labelled data in
 * eval/dataset.ts (which shares no sentences with the training data):
 *   1. Naive Bayes classification: per-class precision / recall / F1,
 *      macro averages, and accuracy.
 *   2. Evidence extraction: precision / recall / F1 over (skill, label)
 *      pairs, plus skill-detection-only scores that ignore the label.
 *   3. TF-IDF resume-to-job matching: top-1 accuracy and mean reciprocal rank.
 *
 * Output is deterministic. The numbers recorded in docs/EVALUATION.md and
 * README.md come from running this script; re-run it to reproduce them.
 */
import {
  classify,
  evidenceToSkills,
  extractEvidence,
  matchResumeToJobs,
  trainNaiveBayes,
} from "../src/nlp.ts";
import { TRAINING_EXAMPLES } from "../src/training-data.ts";
import { CLASSIFICATION_TEST, EXTRACTION_CASES, MATCHING_CASES } from "./dataset.ts";

function ratio(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

function f1(precision: number, recall: number): number {
  return precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
}

function fmt(value: number): string {
  return value.toFixed(3);
}

/* 1. Classification -------------------------------------------------- */

const classifier = trainNaiveBayes(TRAINING_EXAMPLES);
const labels = [...new Set(CLASSIFICATION_TEST.map((example) => example.label))].sort();
const confusion = new Map<string, Map<string, number>>();
for (const label of labels) confusion.set(label, new Map(labels.map((l) => [l, 0])));

let correct = 0;
const mistakes: string[] = [];
for (const example of CLASSIFICATION_TEST) {
  const predicted = classify(example.text, classifier).label;
  const row = confusion.get(example.label) as Map<string, number>;
  row.set(predicted, (row.get(predicted) ?? 0) + 1);
  if (predicted === example.label) correct += 1;
  else mistakes.push(`  expected ${example.label}, got ${predicted}: "${example.text}"`);
}

console.log("== Naive Bayes classification ==");
console.log(
  `train ${TRAINING_EXAMPLES.length} fictional examples, test ${CLASSIFICATION_TEST.length} held-out fictional examples`,
);
console.log("label                 precision  recall     F1         support");
let macroPrecision = 0;
let macroRecall = 0;
let macroF1 = 0;
for (const label of labels) {
  const tp = confusion.get(label)?.get(label) ?? 0;
  const support = [...(confusion.get(label)?.values() ?? [])].reduce((a, b) => a + b, 0);
  let predictedAsLabel = 0;
  for (const row of confusion.values()) predictedAsLabel += row.get(label) ?? 0;
  const precision = ratio(tp, predictedAsLabel);
  const recall = ratio(tp, support);
  const score = f1(precision, recall);
  macroPrecision += precision;
  macroRecall += recall;
  macroF1 += score;
  console.log(
    `${label.padEnd(22)}${fmt(precision).padEnd(11)}${fmt(recall).padEnd(11)}${fmt(score).padEnd(11)}${support}`,
  );
}
console.log(
  `${"macro average".padEnd(22)}${fmt(macroPrecision / labels.length).padEnd(11)}${fmt(macroRecall / labels.length).padEnd(11)}${fmt(macroF1 / labels.length)}`,
);
const classificationAccuracy = ratio(correct, CLASSIFICATION_TEST.length);
console.log(`accuracy              ${fmt(classificationAccuracy)} (${correct}/${CLASSIFICATION_TEST.length})`);
if (mistakes.length > 0) {
  console.log("misclassified:");
  for (const mistake of mistakes) console.log(mistake);
}

/* 2. Evidence extraction --------------------------------------------- */

let pairTp = 0;
let pairFp = 0;
let pairFn = 0;
let skillTp = 0;
let skillFp = 0;
let skillFn = 0;
const extractionMisses: string[] = [];

for (const testCase of EXTRACTION_CASES) {
  const predictedSkills = evidenceToSkills(extractEvidence(testCase.text));
  const predictedPairs = new Set(predictedSkills.map((s) => `${s.name}|${s.evidence}`));
  const expectedPairs = new Set(testCase.expected.map((e) => `${e.skill}|${e.label}`));
  const predictedNames = new Set(predictedSkills.map((s) => s.name));
  const expectedNames = new Set(testCase.expected.map((e) => e.skill));

  for (const pair of predictedPairs) {
    if (expectedPairs.has(pair)) pairTp += 1;
    else {
      pairFp += 1;
      extractionMisses.push(`  extra ${pair} in: "${testCase.text}"`);
    }
  }
  for (const pair of expectedPairs) {
    if (!predictedPairs.has(pair)) {
      pairFn += 1;
      extractionMisses.push(`  missed ${pair} in: "${testCase.text}"`);
    }
  }
  for (const name of predictedNames) {
    if (expectedNames.has(name)) skillTp += 1;
    else skillFp += 1;
  }
  for (const name of expectedNames) {
    if (!predictedNames.has(name)) skillFn += 1;
  }
}

const pairPrecision = ratio(pairTp, pairTp + pairFp);
const pairRecall = ratio(pairTp, pairTp + pairFn);
const skillPrecision = ratio(skillTp, skillTp + skillFp);
const skillRecall = ratio(skillTp, skillTp + skillFn);

console.log("\n== Evidence extraction ==");
console.log(`${EXTRACTION_CASES.length} hand-labelled fictional cases`);
console.log(
  `(skill, label) pairs  precision ${fmt(pairPrecision)}  recall ${fmt(pairRecall)}  F1 ${fmt(f1(pairPrecision, pairRecall))}  (tp ${pairTp}, fp ${pairFp}, fn ${pairFn})`,
);
console.log(
  `skill detection only  precision ${fmt(skillPrecision)}  recall ${fmt(skillRecall)}  F1 ${fmt(f1(skillPrecision, skillRecall))}  (tp ${skillTp}, fp ${skillFp}, fn ${skillFn})`,
);
if (extractionMisses.length > 0) {
  console.log("extraction errors:");
  for (const miss of extractionMisses) console.log(miss);
}

/* 3. Resume-to-job matching ------------------------------------------ */

let top1 = 0;
let reciprocalRankSum = 0;
const matchingMisses: string[] = [];
for (const testCase of MATCHING_CASES) {
  const ranked = matchResumeToJobs(testCase.resume, testCase.jobs);
  const rank = ranked.findIndex((result) => result.jobId === testCase.expectedTopJobId) + 1;
  if (rank === 1) top1 += 1;
  else {
    matchingMisses.push(
      `  expected ${testCase.expectedTopJobId} first, ranked ${rank} ` +
        `(scores: ${ranked.map((r) => `${r.jobId}=${fmt(r.score)}`).join(", ")})`,
    );
  }
  reciprocalRankSum += rank === 0 ? 0 : 1 / rank;
}
const matchingAccuracy = ratio(top1, MATCHING_CASES.length);
const mrr = ratio(reciprocalRankSum, MATCHING_CASES.length);

console.log("\n== TF-IDF resume-to-job matching ==");
console.log(`${MATCHING_CASES.length} fictional cases, 3 candidate jobs each`);
console.log(`top-1 accuracy        ${fmt(matchingAccuracy)} (${top1}/${MATCHING_CASES.length})`);
console.log(`mean reciprocal rank  ${fmt(mrr)}`);
if (matchingMisses.length > 0) {
  console.log("matching errors:");
  for (const miss of matchingMisses) console.log(miss);
}

console.log("\n== Summary (JSON) ==");
console.log(
  JSON.stringify(
    {
      classification: {
        trainExamples: TRAINING_EXAMPLES.length,
        testExamples: CLASSIFICATION_TEST.length,
        accuracy: Number(fmt(classificationAccuracy)),
        macroPrecision: Number(fmt(macroPrecision / labels.length)),
        macroRecall: Number(fmt(macroRecall / labels.length)),
        macroF1: Number(fmt(macroF1 / labels.length)),
      },
      extraction: {
        cases: EXTRACTION_CASES.length,
        pairPrecision: Number(fmt(pairPrecision)),
        pairRecall: Number(fmt(pairRecall)),
        pairF1: Number(fmt(f1(pairPrecision, pairRecall))),
        skillPrecision: Number(fmt(skillPrecision)),
        skillRecall: Number(fmt(skillRecall)),
        skillF1: Number(fmt(f1(skillPrecision, skillRecall))),
      },
      matching: {
        cases: MATCHING_CASES.length,
        top1Accuracy: Number(fmt(matchingAccuracy)),
        meanReciprocalRank: Number(fmt(mrr)),
      },
    },
    null,
    2,
  ),
);
