/**
 * Deterministic, dependency-free NLP for the fictional Beecome Career Record demo.
 *
 * Everything here is implemented from scratch and runs locally:
 *   1. Tokenisation with stop-word removal and a small, documented suffix stemmer.
 *   2. TF-IDF vectorisation (sublinear term frequency, smoothed inverse document
 *      frequency, L2 normalisation) with cosine-similarity document matching and
 *      per-term contribution explanations.
 *   3. A multinomial Naive Bayes text classifier (Laplace smoothing, log-space
 *      scoring, softmax probabilities) with evidence-term explanations.
 *   4. Lexicon-based evidence extraction that maps skill mentions in resume or
 *      job text onto the record model's evidence labels
 *      (documented / inferred / needs-confirmation).
 *
 * There is no learned embedding, no external model, and no network call. The
 * same input always produces the same output. See docs/EVALUATION.md for how
 * this is measured and where it falls short.
 */
import type { EvidenceLabel, Skill } from "./record.ts";

export interface NlpOptions {
  /** Laplace smoothing strength for Naive Bayes. Default 1. */
  alpha?: number;
  /** How many tokens before a skill mention are scanned for negation. Default 4. */
  negationWindow?: number;
  /** Minimum token length kept by the tokeniser. Default 2. */
  minTokenLength?: number;
}

export const DEFAULT_OPTIONS: Required<NlpOptions> = {
  alpha: 1,
  negationWindow: 4,
  minTokenLength: 2,
};

function resolveOptions(options: NlpOptions = {}): Required<NlpOptions> {
  return { ...DEFAULT_OPTIONS, ...options };
}

/* ------------------------------------------------------------------ */
/* Tokenisation                                                        */
/* ------------------------------------------------------------------ */

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "then", "else", "when",
  "at", "by", "for", "with", "about", "against", "between", "into",
  "through", "during", "before", "after", "above", "below", "to", "from",
  "up", "down", "in", "out", "on", "off", "over", "under", "again",
  "further", "once", "here", "there", "all", "any", "both", "each", "few",
  "more", "most", "other", "some", "such", "no", "nor", "not", "only",
  "own", "same", "so", "than", "too", "very", "can", "will", "just",
  "should", "now", "i", "me", "my", "we", "our", "you", "your", "he",
  "she", "they", "them", "their", "it", "its", "this", "that", "these",
  "those", "am", "is", "are", "was", "were", "be", "been", "being", "have",
  "has", "had", "having", "do", "does", "did", "doing", "as", "of",
]);

/**
 * A deliberately small suffix stemmer. It is not Porter; it only strips a
 * handful of common English inflections so that "scheduling", "scheduled"
 * and "schedules" share a stem. Rules are applied in order, at most once.
 * Known cost: it can conflate unrelated words that share a suffix pattern,
 * and it does nothing for irregular forms ("led" vs "lead").
 */
export function stem(word: string): string {
  let w = word;
  if (w.length > 4 && w.endsWith("ies")) w = `${w.slice(0, -3)}y`;
  else if (w.length > 5 && w.endsWith("ing")) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith("ed")) w = w.slice(0, -2);
  else if (w.length > 4 && w.endsWith("es")) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  // Drop a silent final "e" so "resolve" / "resolving" / "resolved" agree.
  if (w.length > 4 && w.endsWith("e") && !w.endsWith("ee")) w = w.slice(0, -1);
  // Undouble a trailing consonant left by -ing/-ed stripping ("stopp" -> "stop").
  if (w.length > 3 && w[w.length - 1] === w[w.length - 2] && !"aeiou".includes(w[w.length - 1])) {
    w = w.slice(0, -1);
  }
  return w;
}

/** Lowercase, split on non-alphanumeric boundaries, drop stop words, stem. */
export function tokenize(text: string, options: NlpOptions = {}): string[] {
  const { minTokenLength } = resolveOptions(options);
  const raw = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const tokens: string[] = [];
  for (const token of raw) {
    if (token.length < minTokenLength) continue;
    if (STOP_WORDS.has(token)) continue;
    tokens.push(stem(token));
  }
  return tokens;
}

/* ------------------------------------------------------------------ */
/* TF-IDF + cosine matching                                            */
/* ------------------------------------------------------------------ */

export interface TfidfModel {
  /** Number of documents the model was fitted on. */
  documentCount: number;
  /** Smoothed inverse document frequency per stemmed term. */
  idf: Map<string, number>;
  options: Required<NlpOptions>;
}

/**
 * Fit TF-IDF statistics on a corpus.
 *   idf(t) = ln((1 + N) / (1 + df(t))) + 1        (smoothed, always >= ~1)
 * The +1 terms keep unseen-in-most-documents terms finite and positive.
 */
export function fitTfidf(corpus: string[], options: NlpOptions = {}): TfidfModel {
  const resolved = resolveOptions(options);
  const documentFrequency = new Map<string, number>();
  for (const doc of corpus) {
    for (const term of new Set(tokenize(doc, resolved))) {
      documentFrequency.set(term, (documentFrequency.get(term) ?? 0) + 1);
    }
  }
  const n = corpus.length;
  const idf = new Map<string, number>();
  for (const [term, df] of documentFrequency) {
    idf.set(term, Math.log((1 + n) / (1 + df)) + 1);
  }
  return { documentCount: n, idf, options: resolved };
}

/**
 * Vectorise one document as a sparse, L2-normalised TF-IDF vector.
 *   tf(t) = 1 + ln(count(t))  for count > 0        (sublinear)
 * Terms absent from the fitted corpus are ignored: the model cannot weight
 * vocabulary it has never seen, which is one of its stated limits.
 */
export function vectorize(text: string, model: TfidfModel): Map<string, number> {
  const counts = new Map<string, number>();
  for (const term of tokenize(text, model.options)) {
    if (!model.idf.has(term)) continue;
    counts.set(term, (counts.get(term) ?? 0) + 1);
  }
  const vector = new Map<string, number>();
  let normSquared = 0;
  for (const [term, count] of counts) {
    const weight = (1 + Math.log(count)) * (model.idf.get(term) ?? 0);
    vector.set(term, weight);
    normSquared += weight * weight;
  }
  const norm = Math.sqrt(normSquared);
  if (norm === 0) return vector;
  for (const [term, weight] of vector) vector.set(term, weight / norm);
  return vector;
}

/** Cosine similarity of two sparse vectors. Returns 0 if either is empty. */
export function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  if (a.size === 0 || b.size === 0) return 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const weight of a.values()) normA += weight * weight;
  for (const weight of b.values()) normB += weight * weight;
  for (const [term, weight] of smaller) {
    const other = larger.get(term);
    if (other !== undefined) dot += weight * other;
  }
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dot / denominator;
}

export interface TermContribution {
  term: string;
  /** Product of the two normalised TF-IDF weights; sums to the cosine score. */
  contribution: number;
}

/** The shared terms that produced a cosine score, largest contribution first. */
export function explainSimilarity(
  a: Map<string, number>,
  b: Map<string, number>,
  limit = 8,
): TermContribution[] {
  const contributions: TermContribution[] = [];
  for (const [term, weight] of a) {
    const other = b.get(term);
    if (other !== undefined) contributions.push({ term, contribution: weight * other });
  }
  contributions.sort(
    (x, y) => y.contribution - x.contribution || x.term.localeCompare(y.term),
  );
  return contributions.slice(0, limit);
}

export interface JobDocument {
  id: string;
  title: string;
  text: string;
}

export interface MatchResult {
  jobId: string;
  title: string;
  /** Cosine similarity in [0, 1]. A text-overlap score, not a hiring judgement. */
  score: number;
  /** Shared terms driving the score, so a reader can audit it. */
  topTerms: TermContribution[];
  /** Skills evidenced in both texts. */
  matchedSkills: string[];
  /**
   * Skills evidenced in the job text but not extracted from the resume text.
   * Absence from the text is not evidence the person lacks the skill; these
   * are confirmation prompts, never rejections.
   */
  unconfirmedSkills: string[];
}

/**
 * Rank job documents against a resume by TF-IDF cosine similarity.
 * IDF is fitted on the resume plus the job set (plus any reference corpus the
 * caller supplies), so scores are relative to that set and are not comparable
 * across different calls with different job sets.
 */
export function matchResumeToJobs(
  resumeText: string,
  jobs: JobDocument[],
  options: NlpOptions & { referenceCorpus?: string[] } = {},
): MatchResult[] {
  const model = fitTfidf(
    [resumeText, ...jobs.map((job) => job.text), ...(options.referenceCorpus ?? [])],
    options,
  );
  const resumeVector = vectorize(resumeText, model);
  const resumeSkills = new Set(extractEvidence(resumeText, options).map((span) => span.skill));

  const results = jobs.map((job) => {
    const jobVector = vectorize(job.text, model);
    const jobSkills = [...new Set(extractEvidence(job.text, options).map((span) => span.skill))];
    return {
      jobId: job.id,
      title: job.title,
      score: cosineSimilarity(resumeVector, jobVector),
      topTerms: explainSimilarity(resumeVector, jobVector),
      matchedSkills: jobSkills.filter((skill) => resumeSkills.has(skill)).sort(),
      unconfirmedSkills: jobSkills.filter((skill) => !resumeSkills.has(skill)).sort(),
    };
  });
  results.sort((x, y) => y.score - x.score || x.jobId.localeCompare(y.jobId));
  return results;
}

/* ------------------------------------------------------------------ */
/* Multinomial Naive Bayes classifier                                  */
/* ------------------------------------------------------------------ */

export interface LabeledExample {
  text: string;
  label: string;
}

export interface NaiveBayesModel {
  labels: string[];
  vocabulary: Set<string>;
  /** log P(label) per label. */
  logPriors: Map<string, number>;
  /** log P(term | label) per label, Laplace-smoothed. */
  logLikelihoods: Map<string, Map<string, number>>;
  /** log P(unseen term | label) under the same smoothing. */
  logUnseen: Map<string, number>;
  options: Required<NlpOptions>;
}

/**
 * Train a multinomial Naive Bayes classifier from scratch.
 *   P(term | label) = (count(term, label) + alpha)
 *                     / (totalTokens(label) + alpha * |vocabulary|)
 * "Naive" is the independence assumption: term order and correlation are
 * ignored, which is wrong for language but fast, inspectable, and often
 * adequate for coarse topic routing. It is used here only for that.
 */
export function trainNaiveBayes(
  examples: LabeledExample[],
  options: NlpOptions = {},
): NaiveBayesModel {
  const resolved = resolveOptions(options);
  if (examples.length === 0) throw new Error("trainNaiveBayes needs at least one example");

  const labelCounts = new Map<string, number>();
  const termCounts = new Map<string, Map<string, number>>();
  const tokenTotals = new Map<string, number>();
  const vocabulary = new Set<string>();

  for (const example of examples) {
    labelCounts.set(example.label, (labelCounts.get(example.label) ?? 0) + 1);
    if (!termCounts.has(example.label)) termCounts.set(example.label, new Map());
    const counts = termCounts.get(example.label) as Map<string, number>;
    for (const term of tokenize(example.text, resolved)) {
      vocabulary.add(term);
      counts.set(term, (counts.get(term) ?? 0) + 1);
      tokenTotals.set(example.label, (tokenTotals.get(example.label) ?? 0) + 1);
    }
  }

  const labels = [...labelCounts.keys()].sort();
  const logPriors = new Map<string, number>();
  const logLikelihoods = new Map<string, Map<string, number>>();
  const logUnseen = new Map<string, number>();

  for (const label of labels) {
    logPriors.set(label, Math.log((labelCounts.get(label) ?? 0) / examples.length));
    const denominator =
      (tokenTotals.get(label) ?? 0) + resolved.alpha * vocabulary.size;
    const likelihoods = new Map<string, number>();
    for (const term of vocabulary) {
      const count = termCounts.get(label)?.get(term) ?? 0;
      likelihoods.set(term, Math.log((count + resolved.alpha) / denominator));
    }
    logLikelihoods.set(label, likelihoods);
    logUnseen.set(label, Math.log(resolved.alpha / denominator));
  }

  return { labels, vocabulary, logPriors, logLikelihoods, logUnseen, options: resolved };
}

export interface Classification {
  label: string;
  /** Softmax over log scores. Sums to 1; treat as relative, not calibrated. */
  probabilities: Map<string, number>;
  /** Raw log posterior (up to a constant) per label. */
  logScores: Map<string, number>;
  /**
   * Terms that most favoured the winning label over the runner-up, by
   * count * (log P(term|winner) - log P(term|runnerUp)).
   */
  evidenceTerms: TermContribution[];
}

export function classify(text: string, model: NaiveBayesModel): Classification {
  const tokens = tokenize(text, model.options);
  const tokenCounts = new Map<string, number>();
  for (const term of tokens) tokenCounts.set(term, (tokenCounts.get(term) ?? 0) + 1);

  const logScores = new Map<string, number>();
  for (const label of model.labels) {
    let score = model.logPriors.get(label) ?? 0;
    const likelihoods = model.logLikelihoods.get(label) as Map<string, number>;
    for (const [term, count] of tokenCounts) {
      score += count * (likelihoods.get(term) ?? (model.logUnseen.get(label) as number));
    }
    logScores.set(label, score);
  }

  // Deterministic winner: highest score, alphabetical tie-break (labels are sorted).
  let winner = model.labels[0];
  for (const label of model.labels) {
    if ((logScores.get(label) as number) > (logScores.get(winner) as number)) winner = label;
  }
  let runnerUp: string | undefined;
  for (const label of model.labels) {
    if (label === winner) continue;
    if (
      runnerUp === undefined ||
      (logScores.get(label) as number) > (logScores.get(runnerUp) as number)
    ) {
      runnerUp = label;
    }
  }

  const max = Math.max(...logScores.values());
  const probabilities = new Map<string, number>();
  let total = 0;
  for (const label of model.labels) {
    const value = Math.exp((logScores.get(label) as number) - max);
    probabilities.set(label, value);
    total += value;
  }
  for (const label of model.labels) {
    probabilities.set(label, (probabilities.get(label) as number) / total);
  }

  const evidenceTerms: TermContribution[] = [];
  if (runnerUp !== undefined) {
    const winnerLikelihoods = model.logLikelihoods.get(winner) as Map<string, number>;
    const runnerLikelihoods = model.logLikelihoods.get(runnerUp) as Map<string, number>;
    for (const [term, count] of tokenCounts) {
      const contribution =
        count *
        ((winnerLikelihoods.get(term) ?? (model.logUnseen.get(winner) as number)) -
          (runnerLikelihoods.get(term) ?? (model.logUnseen.get(runnerUp) as number)));
      if (contribution > 0) evidenceTerms.push({ term, contribution });
    }
    evidenceTerms.sort(
      (x, y) => y.contribution - x.contribution || x.term.localeCompare(y.term),
    );
  }

  return { label: winner, probabilities, logScores, evidenceTerms: evidenceTerms.slice(0, 8) };
}

/* ------------------------------------------------------------------ */
/* Evidence extraction                                                 */
/* ------------------------------------------------------------------ */

export interface SkillDefinition {
  name: string;
  category: string;
  /** Phrases that name the skill directly. */
  aliases: string[];
  /**
   * Responsibility phrases that suggest the skill without naming it.
   * A cue alone yields "inferred", never "documented".
   */
  cues: string[];
}

/**
 * A small, hand-written lexicon. Coverage is its main limit: a skill or
 * phrasing absent here is invisible to extraction, however real it is.
 */
export const SKILL_LEXICON: SkillDefinition[] = [
  { name: "Inventory control", category: "operations",
    aliases: ["inventory control", "inventory management", "stock control"],
    cues: ["cycle counts", "stock levels", "shrinkage"] },
  { name: "Team scheduling", category: "operations",
    aliases: ["team scheduling", "staff scheduling", "shift scheduling"],
    cues: ["staff rosters", "shift patterns", "rota planning"] },
  { name: "Vendor negotiation", category: "operations",
    aliases: ["vendor negotiation", "supplier negotiation", "negotiating with vendors", "negotiating with suppliers"],
    cues: ["purchasing", "procurement", "supplier contracts"] },
  { name: "Loss prevention", category: "operations",
    aliases: ["loss prevention", "shrinkage reduction"],
    cues: ["stock loss", "theft prevention"] },
  { name: "Project management", category: "operations",
    aliases: ["project management", "programme management", "program management"],
    cues: ["project timelines", "milestones", "stakeholder updates"] },
  { name: "Training and coaching", category: "operations",
    aliases: ["staff training", "team coaching", "coaching staff", "training staff"],
    cues: ["onboarding new starters", "mentoring"] },
  { name: "Health and safety", category: "operations",
    aliases: ["health and safety", "workplace safety"],
    cues: ["risk assessments", "safety audits"] },
  { name: "Data analysis", category: "data-analysis",
    aliases: ["data analysis", "data analytics", "analysing data", "analyzing data"],
    cues: ["dashboards", "trend reports"] },
  { name: "SQL", category: "data-analysis",
    aliases: ["sql", "structured query language"],
    cues: ["database queries", "querying databases"] },
  { name: "Spreadsheet modelling", category: "data-analysis",
    aliases: ["spreadsheet modelling", "spreadsheet modeling", "microsoft excel", "excel modelling", "excel modeling"],
    cues: ["pivot tables", "vlookup"] },
  { name: "Statistical analysis", category: "data-analysis",
    aliases: ["statistical analysis", "regression analysis"],
    cues: ["hypothesis testing", "significance tests"] },
  { name: "Python", category: "software-engineering",
    aliases: ["python"],
    cues: ["automation scripts", "scripting"] },
  { name: "JavaScript", category: "software-engineering",
    aliases: ["javascript", "typescript"],
    cues: ["front end", "web applications"] },
  { name: "API development", category: "software-engineering",
    aliases: ["api development", "rest api", "building apis", "api integration"],
    cues: ["endpoints"] },
  { name: "Budget forecasting", category: "finance",
    aliases: ["budget forecasting", "financial forecasting"],
    cues: ["annual budget", "forecast variance"] },
  { name: "Bookkeeping", category: "finance",
    aliases: ["bookkeeping", "ledger reconciliation"],
    cues: ["accounts payable", "invoices"] },
  { name: "Cash handling", category: "finance",
    aliases: ["cash handling", "till reconciliation"],
    cues: ["cashing up", "register counts"] },
  { name: "Customer service", category: "customer-service",
    aliases: ["customer service", "customer support"],
    cues: ["resolving complaints", "customer enquiries", "customer inquiries"] },
  { name: "Conflict resolution", category: "customer-service",
    aliases: ["conflict resolution", "de-escalation", "deescalation"],
    cues: ["difficult conversations", "mediating disputes"] },
  { name: "Sales", category: "customer-service",
    aliases: ["consultative selling", "sales targets"],
    cues: ["upselling", "revenue targets"] },
];

const ACTION_VERBS = new Set(
  [
    "led", "lead", "managed", "manage", "reduced", "reduce", "improved",
    "improve", "built", "build", "developed", "develop", "delivered",
    "deliver", "trained", "train", "negotiated", "negotiate", "analysed",
    "analyzed", "analyse", "analyze", "created", "create", "implemented",
    "implement", "increased", "increase", "cut", "designed", "design",
    "resolved", "resolve", "handled", "handle", "coordinated", "coordinate",
    "supervised", "supervise", "automated", "automate", "ran", "run",
    "owned", "own", "introduced", "introduce", "maintained", "maintain",
    "prepared", "prepare", "produced", "produce", "wrote", "write",
  ].map(stem),
);

const NEGATION_WORDS = new Set([
  "no", "not", "never", "without", "lack", "lacking", "lacks", "none",
]);

export interface EvidenceSpan {
  skill: string;
  category: string;
  label: EvidenceLabel;
  /** The alias or cue phrase that matched, as written in the lexicon. */
  matchedPhrase: string;
  /** The sentence containing the match, trimmed. */
  sentence: string;
  /** Character offsets of the sentence in the original text. */
  start: number;
  end: number;
  /** True when a negation word appeared shortly before the match. */
  negated: boolean;
  /** True when the sentence contains a quantified outcome (e.g. "12%", "£40k"). */
  quantified: boolean;
}

interface Sentence {
  text: string;
  start: number;
  end: number;
}

function splitSentences(text: string): Sentence[] {
  const sentences: Sentence[] = [];
  for (const match of text.matchAll(/[^.!?\n]+[.!?]?/g)) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (trimmed.length === 0) continue;
    const start = (match.index ?? 0) + (raw.length - raw.trimStart().length);
    sentences.push({ text: trimmed, start, end: start + trimmed.length });
  }
  return sentences;
}

function phraseRegex(phrase: string): RegExp {
  const escaped = phrase
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/[\s-]+/g, "[\\s-]+");
  return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "iu");
}

function isNegated(sentence: string, matchIndex: number, window: number): boolean {
  const before = sentence.slice(0, matchIndex).toLowerCase();
  const words = before.match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.slice(-window).some((word) => NEGATION_WORDS.has(word));
}

function hasActionVerb(sentence: string): boolean {
  const words = sentence.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return words.some((word) => ACTION_VERBS.has(stem(word)));
}

function hasQuantifiedOutcome(sentence: string): boolean {
  return /\d+(?:\.\d+)?\s*(?:%|percent|k\b|m\b|hours?|days?|weeks?|people|staff|stores?|sites?)/i.test(
    sentence,
  ) || /[$£€]\s?\d/.test(sentence);
}

/**
 * Extract skill evidence from free text, labelled for the record model:
 *   documented          skill named in a sentence with an action verb
 *                       (the text shows the person doing it, not listing it)
 *   inferred            only a responsibility cue is present
 *   needs-confirmation  skill named with no action context (e.g. a bare
 *                       skills list), or mentioned under negation
 * A keyword alone therefore never produces "documented".
 */
export function extractEvidence(text: string, options: NlpOptions = {}): EvidenceSpan[] {
  const { negationWindow } = resolveOptions(options);
  const spans: EvidenceSpan[] = [];

  for (const sentence of splitSentences(text)) {
    const quantified = hasQuantifiedOutcome(sentence.text);

    // First pass: find every lexicon hit in the sentence.
    interface Hit {
      skill: SkillDefinition;
      phrase: string;
      index: number;
      length: number;
      kind: "alias" | "cue";
    }
    const hits: Hit[] = [];
    for (const skill of SKILL_LEXICON) {
      let hit: Hit | undefined;
      for (const alias of skill.aliases) {
        const match = phraseRegex(alias).exec(sentence.text);
        if (match) {
          hit = { skill, phrase: alias, index: match.index, length: match[0].length, kind: "alias" };
          break;
        }
      }
      if (!hit) {
        for (const cue of skill.cues) {
          const match = phraseRegex(cue).exec(sentence.text);
          if (match) {
            hit = { skill, phrase: cue, index: match.index, length: match[0].length, kind: "cue" };
            break;
          }
        }
      }
      if (hit) hits.push(hit);
    }

    // Action verbs are looked for OUTSIDE the matched phrases themselves,
    // so a skill name that happens to contain a verb ("cash handling")
    // cannot document itself. An alias that itself starts with an action
    // verb ("negotiating with suppliers") does count as action context.
    const masked = sentence.text.split("");
    for (const hit of hits) {
      for (let i = hit.index; i < hit.index + hit.length; i += 1) masked[i] = " ";
    }
    const sentenceHasAction = hasActionVerb(masked.join(""));

    for (const hit of hits) {
      const negated = isNegated(sentence.text, hit.index, negationWindow);
      if (hit.kind === "cue") {
        if (negated) continue;
        spans.push({
          skill: hit.skill.name,
          category: hit.skill.category,
          label: "inferred",
          matchedPhrase: hit.phrase,
          sentence: sentence.text,
          start: sentence.start,
          end: sentence.end,
          negated: false,
          quantified,
        });
        continue;
      }
      const aliasStartsWithAction = ACTION_VERBS.has(
        stem(hit.phrase.toLowerCase().split(/[\s-]+/)[0]),
      );
      const action = sentenceHasAction || aliasStartsWithAction;
      spans.push({
        skill: hit.skill.name,
        category: hit.skill.category,
        label: negated || !action ? "needs-confirmation" : "documented",
        matchedPhrase: hit.phrase,
        sentence: sentence.text,
        start: sentence.start,
        end: sentence.end,
        negated,
        quantified,
      });
    }
  }
  return spans;
}

const LABEL_RANK: Record<EvidenceLabel, number> = {
  documented: 3,
  inferred: 2,
  "needs-confirmation": 1,
};

/**
 * Collapse evidence spans into record-model skills. The strongest label wins;
 * the source string quotes the sentence that earned it, so the label stays
 * auditable rather than asserted.
 */
export function evidenceToSkills(spans: EvidenceSpan[]): Skill[] {
  const best = new Map<string, EvidenceSpan>();
  for (const span of spans) {
    const current = best.get(span.skill);
    if (!current || LABEL_RANK[span.label] > LABEL_RANK[current.label]) {
      best.set(span.skill, span);
    }
  }
  return [...best.values()]
    .sort((a, b) => a.skill.localeCompare(b.skill))
    .map((span) => ({
      name: span.skill,
      evidence: span.label,
      source: span.negated
        ? `Mentioned under negation: "${span.sentence}"`
        : `${span.label === "inferred" ? "Inferred from" : "Evidenced in"}: "${span.sentence}"`,
    }));
}

export interface CareerTextAnalysis {
  skills: Skill[];
  evidence: EvidenceSpan[];
  /** Present only when a trained classifier is supplied. */
  category?: Classification;
}

/** One-call integration: text in, record-model skills (and category) out. */
export function analyzeCareerText(
  text: string,
  options: NlpOptions & { classifier?: NaiveBayesModel } = {},
): CareerTextAnalysis {
  const evidence = extractEvidence(text, options);
  return {
    skills: evidenceToSkills(evidence),
    evidence,
    category: options.classifier ? classify(text, options.classifier) : undefined,
  };
}
