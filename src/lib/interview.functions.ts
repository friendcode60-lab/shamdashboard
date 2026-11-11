import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_ANSWER_CHARS, QUESTION_COUNTS, ROUNDS, type RoundId } from "./interview";

const roundId = z.enum(ROUNDS.map((r) => r.id) as [RoundId, ...RoundId[]]);
const shortList = z.array(z.string().max(300)).max(40);
const profileSchema = z.object({
  name: z.string().max(200).nullable(),
  headline: z.string().max(300),
  experience: z.string().max(200).nullable(),
  skills: shortList,
  projects: z
    .array(z.object({ name: z.string().max(200), summary: z.string().max(600), stack: shortList }))
    .max(10),
  highlights: shortList,
});

/** Reads an uploaded resume (PDF bytes, or text pulled from .docx/.txt in the browser). */
export const analyzeResumeFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        fileName: z.string().min(1).max(200),
        text: z.string().max(60_000).nullable(),
        pdfBase64: z.string().max(7_500_000).nullable(),
      })
      .refine((v) => (v.pdfBase64 ? v.pdfBase64.length > 100 : (v.text ?? "").trim().length > 30), {
        message: "The resume looks empty.",
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { analyzeResume } = await import("./ai/interview.server");
    return analyzeResume(data);
  });

export const generateQuestionsFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        round: roundId,
        count: z.number().int().refine((n) => (QUESTION_COUNTS as readonly number[]).includes(n)),
        profile: profileSchema,
        avoid: z.array(z.string().max(600)).max(30),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { generateQuestions } = await import("./ai/interview.server");
    return generateQuestions(data);
  });

export const evaluateAnswerFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        round: roundId,
        question: z.string().min(1).max(1500),
        answer: z.string().trim().min(1).max(MAX_ANSWER_CHARS),
        profile: profileSchema,
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { evaluateAnswer } = await import("./ai/interview.server");
    return evaluateAnswer(data);
  });
