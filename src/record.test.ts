import assert from "node:assert";
import { sampleRecord, qualifiedByKeywordOnly } from "./record.ts";
assert.equal(sampleRecord.fictional, true);
assert.deepEqual(sampleRecord.phases, ["Discover","Identify","Expand","Move"]);
assert.equal(qualifiedByKeywordOnly(sampleRecord.skills[0]), true);
assert.equal(qualifiedByKeywordOnly(sampleRecord.skills[1]), false);
assert.equal(qualifiedByKeywordOnly(sampleRecord.skills[2]), false);
console.log("record model tests passed");
