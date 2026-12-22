import assert from "node:assert";
import {
  analyzeCareerText,
  classify,
  cosineSimilarity,
  evidenceToSkills,
  explainSimilarity,
  extractEvidence,
  fitTfidf,
  matchResumeToJobs,
  stem,
  tokenize,
  trainNaiveBayes,
  vectorize,
} from "./nlp.ts";
import { TRAINING_EXAMPLES } from "./training-data.ts";
import { qualifiedByKeywordOnly } from "./record.ts";

let passed = 0;
function check(name: string, fn: () => void): void {
  fn();
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

function approx(actual: number, expected: number, tolerance = 1e-9): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`,
  );
}

/* Tokeniser + stemmer */

check("tokenize lowercases, drops stop words and stems", () => {
  assert.deepEqual(tokenize("The Managers were SCHEDULING shifts!"), [
    "manager",
    "schedul",
    "shift",
  ]);
});

check("stemmer conflates common inflections", () => {
  assert.equal(stem("scheduling"), stem("scheduled"));
  assert.equal(stem("resolve"), stem("resolving"));
  assert.equal(stem("resolve"), stem("resolved"));
  assert.equal(stem("companies"), "company");
  assert.equal(stem("stopped"), "stop");
});

check("tokenize keeps short technical terms like sql", () => {
  assert.ok(tokenize("Wrote SQL and API code").includes("sql"));
  assert.ok(tokenize("Wrote SQL and API code").includes("api"));
});

/* TF-IDF + cosine */

check("idf is higher for rarer terms and matches the smoothed formula", () => {
  const model = fitTfidf(["cat dog", "cat bird", "cat fish"]);
  // cat: df=3, N=3 -> ln(4/4)+1 = 1. dog: df=1 -> ln(4/2)+1.
  approx(model.idf.get("cat") as number, 1);
  approx(model.idf.get("dog") as number, Math.log(2) + 1);
});

check("vectors are L2-normalised and ignore unseen terms", () => {
  const model = fitTfidf(["inventory stock deliveries", "sql dashboards reports"]);
  const vector = vectorize("inventory inventory zebra", model);
  assert.equal(vector.has("zebra"), false);
  let normSquared = 0;
  for (const weight of vector.values()) normSquared += weight * weight;
  approx(Math.sqrt(normSquared), 1);
});

check("cosine similarity: identical text is 1, disjoint text is 0", () => {
  const model = fitTfidf(["inventory stock", "sql reports"]);
  const a = vectorize("inventory stock", model);
  approx(cosineSimilarity(a, a), 1);
  approx(cosineSimilarity(a, vectorize("sql reports", model)), 0);
  assert.equal(cosineSimilarity(new Map(), a), 0);
});

check("explanation contributions sum to the cosine score", () => {
  const model = fitTfidf([
    "inventory control stock deliveries shrinkage",
    "inventory control dashboards sql",
  ]);
  const a = vectorize("inventory control stock deliveries shrinkage", model);
  const b = vectorize("inventory control dashboards sql", model);
  const contributions = explainSimilarity(a, b, 50);
  const sum = contributions.reduce((total, c) => total + c.contribution, 0);
  approx(sum, cosineSimilarity(a, b), 1e-9);
  assert.ok(contributions.length > 0);
  assert.ok(contributions[0].contribution >= contributions[contributions.length - 1].contribution);
});

/* Naive Bayes */

check("classifier routes obvious examples to the right category", () => {
  const model = trainNaiveBayes(TRAINING_EXAMPLES);
  assert.equal(
    classify("Wrote SQL queries and built dashboards of sales trends", model).label,
    "data-analysis",
  );
  assert.equal(
    classify("Reconciled ledgers, chased invoices and prepared budget forecasts", model).label,
    "finance",
  );
  assert.equal(
    classify("Resolved customer complaints and processed refunds at the desk", model).label,
    "customer-service",
  );
});

check("probabilities sum to 1 and evidence terms favour the winner", () => {
  const model = trainNaiveBayes(TRAINING_EXAMPLES);
  const result = classify("Built REST API endpoints in Python with automated tests", model);
  let total = 0;
  for (const probability of result.probabilities.values()) total += probability;
  approx(total, 1, 1e-9);
  assert.equal(result.label, "software-engineering");
  assert.ok(result.evidenceTerms.length > 0);
  assert.ok(result.evidenceTerms.every((term) => term.contribution > 0));
});

check("classification is deterministic", () => {
  const model = trainNaiveBayes(TRAINING_EXAMPLES);
  const text = "Scheduled staff rotas and checked stock deliveries";
  const first = classify(text, model);
  const second = classify(text, model);
  assert.equal(first.label, second.label);
  assert.deepEqual([...first.probabilities.entries()], [...second.probabilities.entries()]);
});

check("training on no examples is an error, not a silent empty model", () => {
  assert.throws(() => trainNaiveBayes([]));
});

/* Evidence extraction */

check("skill named with an action verb is documented, with auditable offsets", () => {
  const text = "Intro line. Led inventory control across three stores, cutting shrinkage by 18%.";
  const spans = extractEvidence(text);
  const span = spans.find((s) => s.skill === "Inventory control");
  assert.ok(span);
  assert.equal(span.label, "documented");
  assert.equal(span.quantified, true);
  assert.equal(text.slice(span.start, span.end), span.sentence);
});

check("a bare skills list is needs-confirmation, never documented", () => {
  const skills = evidenceToSkills(extractEvidence("Skills: SQL, Python, Microsoft Excel."));
  assert.equal(skills.length, 3);
  assert.ok(skills.every((skill) => skill.evidence === "needs-confirmation"));
  assert.ok(skills.every((skill) => !qualifiedByKeywordOnly(skill)));
});

check("a skill name containing a verb cannot document itself", () => {
  const skills = evidenceToSkills(
    extractEvidence("Experience includes bookkeeping, cash handling and customer support."),
  );
  assert.ok(skills.every((skill) => skill.evidence === "needs-confirmation"));
});

check("responsibility cues yield inferred, not documented", () => {
  const spans = extractEvidence("Responsible for purchasing and supplier contracts.");
  assert.equal(spans.length, 1);
  assert.equal(spans[0].skill, "Vendor negotiation");
  assert.equal(spans[0].label, "inferred");
});

check("negated mentions are flagged and need confirmation", () => {
  const spans = extractEvidence("I have no experience with SQL.");
  assert.equal(spans.length, 1);
  assert.equal(spans[0].negated, true);
  assert.equal(spans[0].label, "needs-confirmation");
});

check("strongest label wins when a skill is mentioned more than once", () => {
  const skills = evidenceToSkills(
    extractEvidence("Skills: SQL. Wrote SQL queries joining transaction tables."),
  );
  assert.equal(skills.length, 1);
  assert.equal(skills[0].evidence, "documented");
  assert.ok(skills[0].source.includes("Wrote SQL queries"));
});

check("text with no lexicon skills extracts nothing", () => {
  assert.deepEqual(extractEvidence("Enjoys hiking and weekend football."), []);
});

/* Matching + integration */

check("matching ranks the overlapping job first and explains itself", () => {
  const results = matchResumeToJobs(
    "Led inventory control and staff scheduling across retail stores.",
    [
      { id: "analyst", title: "Data Analyst", text: "SQL dashboards and statistical reports." },
      {
        id: "ops",
        title: "Operations Manager",
        text: "Inventory control, staff scheduling and deliveries in retail stores. Budget forecasting required.",
      },
    ],
  );
  assert.equal(results[0].jobId, "ops");
  assert.ok(results[0].score > results[1].score);
  assert.ok(results[0].topTerms.length > 0);
  assert.deepEqual(results[0].matchedSkills, ["Inventory control", "Team scheduling"]);
  // Named in the job, absent from the resume text: a prompt, not a rejection.
  assert.deepEqual(results[0].unconfirmedSkills, ["Budget forecasting"]);
});

check("analyzeCareerText integrates extraction, record skills and category", () => {
  const classifier = trainNaiveBayes(TRAINING_EXAMPLES);
  const analysis = analyzeCareerText(
    "Led inventory control across three stores. Responsible for purchasing.",
    { classifier },
  );
  const byName = new Map(analysis.skills.map((skill) => [skill.name, skill.evidence]));
  assert.equal(byName.get("Inventory control"), "documented");
  assert.equal(byName.get("Vendor negotiation"), "inferred");
  assert.equal(analysis.category?.label, "operations");
});

console.log(`nlp tests passed (${passed} checks)`);
