import assert from "node:assert";
import { sampleRecord, qualifiedByKeywordOnly } from "./record.ts";
assert.equal(sampleRecord.fictional, true);
assert.deepEqual(sampleRecord.phases, ["Discover","Identify","Expand","Move"]);
assert.equal(qualifiedByKeywordOnly(sampleRecord.skills[0]), true);
assert.equal(qualifiedByKeywordOnly(sampleRecord.skills[1]), false);
assert.equal(qualifiedByKeywordOnly(sampleRecord.skills[2]), false);
console.log("record model tests passed");

import { validateRecord } from "./record.ts";
assert.deepEqual(validateRecord(sampleRecord), []);
assert.ok(validateRecord({ ...sampleRecord, person: " " }).length > 0);
assert.ok(validateRecord({
  ...sampleRecord,
  skills: [...sampleRecord.skills, sampleRecord.skills[0]],
}).some((e) => e.includes("duplicate")));
assert.ok(validateRecord({
  ...sampleRecord,
  skills: [{ name: "SQL", evidence: "documented", source: "Awaiting confirmation" }],
}).some((e) => e.includes("unconfirmed")));
assert.ok(validateRecord({
  ...sampleRecord,
  skills: [{ name: "SQL", evidence: "inferred", source: "" }],
}).length > 0);
console.log("record validation tests passed");
