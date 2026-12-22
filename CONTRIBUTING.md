# Contributing

This is a fictional, sanitized demo. Contributions must keep it that way:
no real resumes, no production Beecome code, no user data.

- Node >= 22.6, no dependencies to install.
- Run `npm test` and `npm run eval` before proposing a change.
- If you change the lexicon, classifier, or eval data, update
  `docs/EVALUATION.md` with the newly measured numbers and errors.
  Numbers in the README must match a fresh `npm run eval` run.
- Evidence labels are the point: a keyword alone never qualifies a
  person, and no change may upgrade `inferred` or `needs-confirmation`
  skills to `documented` without an explicit action-verb mention.
