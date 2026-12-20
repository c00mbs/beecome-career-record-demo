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
