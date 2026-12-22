export type EvidenceLabel = "documented" | "inferred" | "needs-confirmation";
export interface Skill { name: string; evidence: EvidenceLabel; source: string }
export interface CareerRecord {
  person: string; fictional: true;
  phases: ["Discover", "Identify", "Expand", "Move"];
  skills: Skill[];
}
export const sampleRecord: CareerRecord = {
  person: "Jordan Ellis",
  fictional: true,
  phases: ["Discover", "Identify", "Expand", "Move"],
  skills: [
    { name: "Inventory control", evidence: "documented", source: "Dated accomplishment card" },
    { name: "Vendor negotiation", evidence: "inferred", source: "Inferred from purchasing responsibilities" },
    { name: "Budget forecasting", evidence: "needs-confirmation", source: "Awaiting person confirmation" },
  ],
};
export function qualifiedByKeywordOnly(skill: Skill): boolean {
  // A keyword alone never qualifies a person.
  return skill.evidence === "documented";
}

/**
 * Structural invariants for a demo record. Returns human-readable errors;
 * an empty array means valid. This checks form, not truth: a "documented"
 * label still requires a named source, and no label is upgraded here.
 */
export function validateRecord(record: CareerRecord): string[] {
  const errors: string[] = [];
  if (!record.person?.trim()) errors.push("person is required");
  if (record.fictional !== true) errors.push("demo records must be marked fictional");
  const expected = ["Discover", "Identify", "Expand", "Move"];
  if (JSON.stringify(record.phases) !== JSON.stringify(expected)) {
    errors.push(`phases must be ${expected.join(" -> ")}`);
  }
  const seen = new Set<string>();
  for (const skill of record.skills) {
    const key = skill.name.trim().toLowerCase();
    if (!key) errors.push("skill name is required");
    if (seen.has(key)) errors.push(`duplicate skill: ${skill.name}`);
    seen.add(key);
    if (!skill.source?.trim()) errors.push(`skill "${skill.name}" needs a source note`);
    if (skill.evidence === "documented" && /awaiting|unconfirmed/i.test(skill.source)) {
      errors.push(`skill "${skill.name}" is documented but its source is unconfirmed`);
    }
  }
  return errors;
}
