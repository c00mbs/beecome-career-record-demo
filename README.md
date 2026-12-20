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

## Architecture
```
index.html        Static demo page (no dependencies)
src/record.ts     Typed fictional sample data + evidence-label model
src/record.test.ts  Node tests for the evidence model
```
The production Beecome platform is private. This repository contains only
fictional sample data and the public product concept — no production code,
scoring logic, or user data.

## Run
Open `index.html`, or run the model tests:
```bash
node --experimental-strip-types src/record.test.ts
```
