# Changelog

## Unreleased — 2026-12-22 repository hygiene

- Dockerfile + docker-compose for the static demo page, documented
  tag-driven GitHub Release + GHCR workflow (`docs/RELEASING.md`), Dependabot,
  `.gitignore`/`.editorconfig`/CODEOWNERS, `config.schema.json`,
  `scripts/bench.ts` benchmark smoke run, and package metadata
  (author/homepage/repository/bugs/keywords). No demo behavior changed.

## 0.2.0

- Deterministic, dependency-free NLP module (`src/nlp.ts`): evidence
  extraction with documented/inferred/needs-confirmation labels, multinomial
  Naive Bayes classification, TF-IDF resume-to-job matching with per-term
  explanations.
- Labeled fictional evaluation (`npm run eval`): classification accuracy
  0.825 / macro F1 0.824 (40 held-out sentences), evidence-extraction
  (skill, label) F1 0.955 (28 cases), matching top-1 1.000 (8 cases x 3
  jobs, small easy set). Method and limits: `docs/EVALUATION.md`.
- Record validation invariants (`validateRecord`) and contributing guide.
