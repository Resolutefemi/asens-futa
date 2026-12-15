/**
 * AI explainers + blinded Featured Pick judging.
 *
 * Slice 1 (foundation): this module only *produces* text/scores. It has no
 * database access and no callers yet — later slices wire it into admin
 * approval (explainers) and the weekly rollover (judging at Monday
 * 00:00 WAT, alongside the existing cron in vercel.json).
 *
 * Provider: Google Gemini via @google/genai, same env/config pattern as
 * lib/verification.ts (`GEMINI_API_KEY`, optional `GEMINI_MODEL`).
 *
 * Failure posture: fail-soft. Every entry point returns `null` when no
 * API key is configured or the provider errors, so callers can treat AI
 * as optional and never block submission, moderation, or rollover on it.
 *
 * Blinding: judging input is built by `toBlindedJudgeInput`, which copies
 * an explicit whitelist of project fields. Builder identity, vote counts,
 * comments, and demo/repo URLs are never copied — URLs in particular
 * would de-anonymise a builder (e.g. a GitHub username).
 */

import type { GoogleGenAI } from "@google/genai";

export type RubricDimension = {
  id: string;
  label: string;
  /** Percentage points; all weights must sum to 100. */
  weight: number;
  guidance: string;
};

/**
 * Published rubric for the AI Featured Pick. This constant is the single
 * source of truth: later slices render it verbatim on the rubric page and
 * embed it in the judge prompt, so the public criteria cannot drift from
 * what the model is actually asked to score.
 */
export const FEATURED_RUBRIC: readonly RubricDimension[] = [
  {
    id: "usefulness",
    label: "Problem clarity & usefulness",
    weight: 30,
    guidance:
      "Is the problem real and clearly framed, and is the build genuinely useful to students or developers?",
  },
  {
    id: "technicalDepth",
    label: "Technical depth & ambition",
    weight: 25,
    guidance:
      "Does the implementation go beyond a tutorial clone — sound stack choices, non-trivial features, real engineering effort?",
  },
  {
    id: "completeness",
    label: "Completeness & polish",
    weight: 20,
    guidance:
      "Does it feel finished: a clear description and credible evidence of a working result (live demo, repository, screenshots)? Presence only — links themselves are never shown to the judge.",
  },
  {
    id: "originality",
    label: "Originality",
    weight: 15,
    guidance: "Is the idea, angle, or execution distinctive rather than a copy of a well-known project?",
  },
  {
    id: "departmentRelevance",
    label: "Department relevance",
    weight: 10,
    guidance:
      "Does it contribute to the FUTA Software Engineering community — reusable, learnable-from, or builds-in-public value for peers?",
  },
];

export const FEATURED_RUBRIC_TOTAL = FEATURED_RUBRIC.reduce((sum, d) => sum + d.weight, 0);

/**
 * Minimum weighted score (0–100) for a Featured Pick to be released.
 * Below this, a week gets no pick rather than a forced weak one.
 */
export const MIN_FEATURED_SCORE = 60;

/** AI requests should never be able to hang the moderation/rollover paths. */
const AI_TIMEOUT_MS = 20_000;

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/** Weighted rubric score (0–100, one decimal) from per-dimension scores. */
export function weightedScore(scores: Record<string, number>): number {
  const raw = FEATURED_RUBRIC.reduce(
    (sum, dim) => sum + clampScore(scores[dim.id] ?? 0) * dim.weight,
    0
  );
  return Math.round((raw / FEATURED_RUBRIC_TOTAL) * 10) / 10;
}

// ── Explainer ───────────────────────────────────────────────────────

export type ExplainerInput = {
  title: string;
  tagline: string;
  description: string;
  techStack: string[];
  track: string | null;
};

const EXPLAINER_PROMPT = `Write a short, neutral explainer for a student software project in the ASENS Builder of the Week showcase (Department of Software Engineering, FUTA).

Based ONLY on the project fields provided:
- Summarise in 2-3 plain sentences what was built, who it is for, and the notable technology used.
- Do not invent features, users, results, or links that are not in the text.
- Do not mention or guess the builder's identity — you are not given it.
- Plain text only: no markdown, no bullet points, no preamble like "This project...".`;

/**
 * Generate a 2–3 sentence explainer for one project, or `null` when AI is
 * unavailable. Callers persist the result (`Project.aiSummary`).
 */
export async function generateExplainer(input: ExplainerInput): Promise<string | null> {
  const ai = await getClient();
  if (!ai) return null;
  try {
    const response = await ai.models.generateContent({
      model: modelName(),
      contents: {
        role: "user",
        parts: [
          { text: `${EXPLAINER_PROMPT}\n\nProject:\n${JSON.stringify(input, null, 2)}` },
        ],
      },
      config: { responseMimeType: "text/plain" },
    });
    const text = (response.text ?? "").trim();
    return text ? text : null;
  } catch (error) {
    console.error("[ai] explainer failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

// ── Blinded judging ─────────────────────────────────────────────────

/**
 * Minimal structural shape of a project row needed for judging. Anything
 * beyond these fields (builder, votes, comments, URLs) is deliberately
 * absent from the type so it cannot leak into the prompt by accident.
 */
export type JudgeSourceProject = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  track: string | null;
  techStack: string[];
  demoUrl: string | null;
  repoUrl: string | null;
  thumbnailMediaId: string | null;
  screenshotIds: string[];
};

export type JudgeCandidateInput = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  track: string | null;
  techStack: string[];
  hasDemoLink: boolean;
  hasRepoLink: boolean;
  hasThumbnail: boolean;
  hasScreenshots: boolean;
};

/**
 * Build the blinded judging view of a project. Whitelist copy: only the
 * fields listed here reach the model. Links collapse to presence flags
 * (they count toward completeness without identifying the builder).
 */
export function toBlindedJudgeInput(project: JudgeSourceProject): JudgeCandidateInput {
  return {
    id: project.id,
    title: project.title,
    tagline: project.tagline,
    description: project.description,
    track: project.track,
    techStack: [...project.techStack],
    hasDemoLink: Boolean(project.demoUrl),
    hasRepoLink: Boolean(project.repoUrl),
    hasThumbnail: Boolean(project.thumbnailMediaId),
    hasScreenshots: project.screenshotIds.length > 0,
  };
}

export type JudgeResult = {
  projectId: string;
  /** Per-dimension scores keyed by rubric dimension id, each 0–100. */
  scores: Record<string, number>;
  /** Rubric-weighted total (0–100), computed in code — never trusted from the model. */
  weightedScore: number;
  /** 2–3 sentence justification referencing project content only. */
  reason: string;
};

type JudgeModelResponse = {
  evaluations: Array<{
    id: string;
  } & Record<string, unknown>>;
  reason: string;
};

function judgePrompt(candidates: JudgeCandidateInput[]): string {
  const rubricLines = FEATURED_RUBRIC.map(
    (d) => `- ${d.id} (${d.label}, ${d.weight}%): ${d.guidance}`
  ).join("\n");
  return `You are picking the AI Featured Project of the week for the ASENS Builder of the Week showcase (Department of Software Engineering, FUTA). This is independent of the community vote, which you cannot see.

You are given blinded project submissions: no builder identities, no vote counts, no comments, and no links (only whether links/screenshots exist).

Rubric — score EVERY candidate on EACH dimension from 0 to 100:
${rubricLines}

Rules:
- Judge only on the fields provided. Do not assume popularity, authorship, or anything not in the text.
- Score honestly across the whole range; do not inflate every score.
- Choose the single best project overall under this rubric.
- The reason must be 2-3 sentences about the project's content only. Never mention a builder, votes, or links.

Candidates (JSON):
${JSON.stringify(candidates, null, 2)}`;
}

/**
 * Judge one week's blinded candidates and return the winning evaluation,
 * or `null` when there is nothing to judge or AI is unavailable.
 *
 * The winner is recomputed in code from the model's per-dimension scores
 * (weighted by FEATURED_RUBRIC), so model arithmetic or a stray `pickId`
 * can never override the published rubric.
 */
export async function judgeWeek(
  candidates: JudgeCandidateInput[]
): Promise<JudgeResult | null> {
  if (candidates.length === 0) return null;
  const ai = await getClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: modelName(),
      contents: {
        role: "user",
        parts: [{ text: judgePrompt(candidates) }],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            evaluations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  usefulness: { type: "number" },
                  technicalDepth: { type: "number" },
                  completeness: { type: "number" },
                  originality: { type: "number" },
                  departmentRelevance: { type: "number" },
                },
                required: FEATURED_RUBRIC.map((d) => d.id),
              },
            },
            reason: { type: "string" },
          },
          required: ["evaluations", "reason"],
        },
      },
    });

    const parsed = JSON.parse(response.text ?? "") as JudgeModelResponse;
    const candidateIds = new Set(candidates.map((c) => c.id));

    let best: JudgeResult | null = null;
    for (const evaluation of parsed.evaluations ?? []) {
      if (!candidateIds.has(evaluation.id)) continue;
      const scores: Record<string, number> = {};
      for (const dim of FEATURED_RUBRIC) {
        const value = evaluation[dim.id];
        scores[dim.id] = clampScore(typeof value === "number" ? value : 0);
      }
      const total = weightedScore(scores);
      if (!best || total > best.weightedScore) {
        best = {
          projectId: evaluation.id,
          scores,
          weightedScore: total,
          reason: (parsed.reason ?? "").trim(),
        };
      }
    }

    if (!best) return null;
    // Cap stored reason length; the prompt asks for 2–3 sentences.
    if (best.reason.length > 600) best = { ...best, reason: `${best.reason.slice(0, 597)}...` };
    return best;
  } catch (error) {
    console.error("[ai] judging failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

// ── Provider plumbing (mirrors lib/verification.ts) ─────────────────

function modelName(): string {
  return process.env.GEMINI_MODEL ?? "gemini-3-flash-preview";
}

type GenAIClient = InstanceType<typeof GoogleGenAI>;

async function getClient(): Promise<GenAIClient | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    const { GoogleGenAI } = await import("@google/genai");
    return new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1beta", timeout: AI_TIMEOUT_MS },
    });
  } catch (error) {
    console.error("[ai] client init failed:", error instanceof Error ? error.message : error);
    return null;
  }
}
