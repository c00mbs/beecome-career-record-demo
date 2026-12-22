# Beecome Career Record — Public Demo

> Beecome what you didn't know you could bee.

A sanitized, fictional demonstration of the Beecome Career Record concept.
**Live product:** https://beecome.me

Full record for the person. Focused proof for the reader.

## What this demo shows
A fictional sample record for **Jordan Ellis, Operations Manager (fictional sample)**,
organized through Career Discovery:

1. **Discover** — the professional story underneath a resume
2. **Identify** — where the person stands today
3. **Expand** — transferable paths they may not have named
4. **Move** — insight into a concrete next action

Skills are never flattened into keywords. Every skill is labeled:
- **Documented** — explicitly evidenced in the record
- **Inferred** — suggested by responsibilities, shown as inference
- **Needs confirmation** — plausible, but the person must confirm it

> Don't just tell people what they've done. Help them recognize what they're capable of doing next.

## Screenshot description
The demo page presents a clean ivory/charcoal/gold record: Jordan Ellis header,
a Discover→Identify→Expand→Move progress rail, evidence cards for each role,
and a skills board with the three evidence labels above. Open `index.html`
in a browser to see it — no build step, no dependencies.

## Text processing (deterministic, from scratch, no dependencies)
`src/nlp.ts` shows how raw resume/job text can be turned into honestly
labeled record skills, using only the Node standard library — no external
model, no network call, same input always gives the same output:

- **Evidence extraction** — a 20-skill lexicon (aliases + responsibility
  cues) matched sentence by sentence. A skill named with an action verb is
  `documented`; a responsibility cue alone is `inferred`; a bare keyword
  list or a negated mention ("no experience with SQL") is
  `needs-confirmation`. A keyword alone never qualifies a person. Each span
  carries its sentence and character offsets, so every label is auditable.
- **Naive Bayes classification** — a multinomial Naive Bayes classifier
  (Laplace smoothing, log-space scoring) trained on 50 fictional seed
  sentences routes text into operations / data-analysis /
  software-engineering / finance / customer-service, with the terms that
  favoured the winning category shown as evidence.
- **TF-IDF matching** — sublinear TF, smoothed IDF, L2-normalised vectors
  and cosine similarity rank job texts against a resume, with per-term
  contribution explanations that sum to the score. Skills named in a job
  but absent from the resume are reported as unconfirmed prompts, never as
  evidence the person lacks them.

```ts
import { analyzeCareerText, matchResumeToJobs, trainNaiveBayes } from "./src/nlp.ts";
import { TRAINING_EXAMPLES } from "./src/training-data.ts";

const classifier = trainNaiveBayes(TRAINING_EXAMPLES);
const analysis = analyzeCareerText(
  "Led inventory control across three stores. Responsible for purchasing.",
  { classifier },
);
// analysis.skills   -> Inventory control (documented), Vendor negotiation (inferred)
// analysis.category -> operations, with evidence terms
```

### Measured results
From `npm run eval` on fictional, hand-labelled data (full method, errors,
and limits in [docs/EVALUATION.md](docs/EVALUATION.md)):

| task | data | result |
|---|---|---|
| Classification | 40 held-out fictional sentences | accuracy 0.825, macro F1 0.824 |
| Evidence extraction | 28 fictional cases | (skill, label) F1 0.955; skill-detection F1 0.985 |
| Resume→job matching | 8 fictional cases × 3 jobs | top-1 accuracy 1.000 (small, easy set — see limits) |

These numbers describe a small invented dataset written alongside the
lexicon; they are not a claim about performance on real resumes. Known
limits: lexicon coverage is the ceiling, there is no semantic understanding
(synonyms without a shared stem do not match), negation is a 4-token window
heuristic, Naive Bayes probabilities are uncalibrated, and matching scores
are relative to the candidate set. This demo code must not be used to
screen, rank, or reject people.

## Architecture
```
index.html            Static demo page (no dependencies)
src/record.ts         Typed fictional sample data, evidence-label model,
                      and validateRecord structural invariants
src/nlp.ts            Tokeniser/stemmer, TF-IDF + cosine matching,
                      Naive Bayes classifier, evidence extraction
src/training-data.ts  50 fictional seed sentences for the classifier
src/record.test.ts    Node tests for the evidence model
src/nlp.test.ts       Node tests for the NLP module (20 checks)
eval/dataset.ts       Fictional hand-labelled evaluation data
eval/run-eval.ts      Precision/recall/F1, accuracy, MRR — `npm run eval`
docs/EVALUATION.md    Evaluation method, results, errors, and limits
config.example.json   Example NLP options (alpha, negation window, ...)
```
The production Beecome platform is private. This repository contains only
fictional sample data and the public product concept — no production code,
scoring logic, or user data.

## Run
Open `index.html`, or run the tests and evaluation (Node >= 22.6, nothing
to install):
```bash
npm test
npm run eval
```

## Releases, packages & container

- **Live product:** [beecome.me](https://beecome.me) — this repo is the fictional public demo only; open `index.html` for the demo page (no build step, no dependencies).
- **Releases:** [github.com/c00mbs/beecome-career-record-demo/releases](https://github.com/c00mbs/beecome-career-record-demo/releases) — history in [`CHANGELOG.md`](CHANGELOG.md) (current version 0.2.0). No GitHub Release has been published yet; the tag-driven release workflow ready to land is in [`docs/RELEASING.md`](docs/RELEASING.md).
- **Package:** intentionally `private: true` and dependency-free (`package-lock.json` pins an empty dependency tree). Nothing is published to npm; the demo code is read-and-run from source (`npm test`, `npm run eval`, `npm run bench`).
- **Container:** `docker build -t beecome-demo . && docker run --rm -p 8080:80 beecome-demo`, or `docker compose up`. The image serves only the static demo page. The tag-driven GHCR publish workflow ready to land is in [`docs/RELEASING.md`](docs/RELEASING.md).
- **Config:** [`config.example.json`](config.example.json) (schema: [`config.schema.json`](config.schema.json)). No secrets or API keys — the demo makes no network calls. `.env*` and `config.json` are git-ignored.
- **Benchmarks:** `npm run bench` times evidence extraction, Naive Bayes classification, and TF-IDF matching over fictional text on this machine only. Eval accuracy/F1 and their limits are in the table above and [`docs/EVALUATION.md`](docs/EVALUATION.md) — small invented data, not a real-resume claim.
