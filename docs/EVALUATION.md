# Evaluation: demo NLP module

All data here is fictional. No real person, resume, employer, or job posting
is represented, and nothing in this repository is production code. The point
of this document is to show exactly how the demo's text processing behaves,
including where it fails, with numbers anyone can reproduce:

```bash
npm test        # unit tests for the record model and the NLP module
npm run eval    # the measurements below
```

No dependencies, no network calls, no API keys. Node >= 22.6.

## What is being measured

`src/nlp.ts` implements three deterministic, from-scratch components:

1. **Evidence extraction** — a hand-written lexicon of 20 skills (aliases plus
   responsibility "cues") matched against sentences, labelled for the record
   model:
   - `documented`: skill named in a sentence with an action verb outside the
     matched phrase itself (a bare keyword list never earns this);
   - `inferred`: only a responsibility cue is present;
   - `needs-confirmation`: skill named with no action context, or mentioned
     under negation (a negation word within the previous 4 tokens).
2. **Multinomial Naive Bayes classification** of a text into one of five
   work categories (operations, data-analysis, software-engineering, finance,
   customer-service), Laplace smoothing `alpha = 1`, trained on 50 fictional
   seed sentences in `src/training-data.ts`.
3. **TF-IDF resume-to-job matching** — sublinear term frequency
   `tf = 1 + ln(count)`, smoothed inverse document frequency
   `idf = ln((1 + N) / (1 + df)) + 1`, L2-normalised vectors, cosine
   similarity, with per-term contribution explanations that sum to the score.

Tokenisation lowercases, splits on non-alphanumeric boundaries, removes a
small English stop-word list, and applies a documented suffix stemmer (it is
not Porter; see `stem` in `src/nlp.ts`).

## Data and labelling

- Classification: 50 fictional training sentences (10 per category) and 40
  held-out fictional test sentences (8 per category) in `eval/dataset.ts`.
  Test sentences share no text with training sentences.
- Extraction: 28 short fictional texts, hand-labelled with the
  (skill, evidence label) pairs a human reader would conclude. Labels were
  written to describe the text, not to match the extractor, so lexicon gaps
  appear as errors.
- Matching: 8 fictional resumes, each against 3 fictional job texts, with
  the human-expected top job recorded.

Honesty note on process: an early eval run exposed a rule bug — a skill name
containing a verb ("cash handling") could document itself because the action
verb search scanned the whole sentence. That was fixed (matched phrases are
masked before the verb search) and the numbers below are from after the fix,
on the same extraction set. Treat the extraction set as a development set,
not a pristine held-out benchmark. The classification test set was not used
to tune anything.

## Results (actual run of `npm run eval`)

### Classification — 40 held-out examples

| label | precision | recall | F1 | support |
|---|---|---|---|---|
| customer-service | 0.750 | 0.750 | 0.750 | 8 |
| data-analysis | 1.000 | 0.750 | 0.857 | 8 |
| finance | 0.778 | 0.875 | 0.824 | 8 |
| operations | 0.750 | 0.750 | 0.750 | 8 |
| software-engineering | 0.889 | 1.000 | 0.941 | 8 |
| **macro average** | **0.833** | **0.825** | **0.824** | |

Accuracy **0.825** (33/40). The 7 errors are printed by the eval script;
they are mostly genuinely ambiguous sentences (e.g. an operations sentence
about equipment "service records" classified as finance, a customer-service
sentence about a lost order classified as finance). With 8 examples per
class, a single error moves recall by 0.125 — these figures describe this
small fictional set, not expected performance on real text.

### Evidence extraction — 28 cases, 34 expected (skill, label) pairs

| measure | precision | recall | F1 |
|---|---|---|---|
| (skill, label) pairs | 0.970 | 0.941 | 0.955 |
| skill detection only (label ignored) | 1.000 | 0.971 | 0.985 |

Remaining errors, printed by the eval script:

- "Resolved customer complaints…" — the cue list has "resolving complaints",
  not this phrasing, so Customer service is missed entirely.
- "Built spreadsheet models using pivot tables…" — detected via the
  "pivot tables" cue as `inferred`, but a human labels it `documented`;
  "spreadsheet models" is not in the alias list.

### Matching — 8 cases, 3 candidate jobs each

Top-1 accuracy **1.000** (8/8), mean reciprocal rank **1.000**. This set is
small and the candidate jobs are from clearly different domains, so a
perfect score here says little beyond "the implementation ranks obvious
matches first". Near-duplicate jobs, synonym-heavy resumes, or keyword
stuffing would all degrade it, and none of that is measured here.

## Limits

- **Lexicon coverage is the ceiling.** A skill or phrasing absent from the
  20-skill lexicon is invisible to extraction, however real. The two
  extraction errors above are both coverage gaps, and real resumes use far
  more varied language than this fictional set.
- **No semantics.** TF-IDF and Naive Bayes count stemmed words. Synonyms
  that share no stem ("rota" vs "schedule" outside the cue list) do not
  match; word order, seniority, recency, and context are ignored.
- **Negation is a 4-token window heuristic.** "No experience with SQL" is
  caught; "SQL is something I have never used" is not, and double negation
  or quoted requirements ("must have no gaps in SQL knowledge") will
  mislead it.
- **Action-verb labelling is crude.** Any action verb elsewhere in the
  sentence counts, even if it belongs to a different claim; verb forms
  outside the list ("provided", "responsible for") do not count.
- **Naive Bayes probabilities are not calibrated.** They are useful for
  ranking and for the evidence-term explanation, not as confidences.
- **Matching scores are relative.** IDF is fitted on the resume plus the
  candidate job set, so scores are not comparable across different job sets,
  and a high score means textual overlap, not suitability. A skill named in
  a job but absent from a resume is reported as unconfirmed — absence from
  the text is not evidence the person lacks it.
- **Small, invented data.** 40/28/8 fictional cases, written by the same
  hand that wrote the lexicon and training sentences. Real evaluation would
  need consented, representative data, independent labellers, and
  fairness checks across writing styles and dialects before any use beyond
  a demo. This module must not be used to screen, rank, or reject people.
