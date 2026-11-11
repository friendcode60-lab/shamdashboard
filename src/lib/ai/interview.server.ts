import type { JSONSchema7, ModelMessage } from "ai";
import { generateStructured } from "./gateway.server";
import {
  clampScore,
  ROUND_BY_ID,
  type Evaluation,
  type InterviewQuestion,
  type ResumeProfile,
  type RoundId,
} from "../interview";

const str = { type: "string" } as const;
const strList = { type: "array", items: str } as const;
const obj = (properties: Record<string, JSONSchema7>): JSONSchema7 => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});

const PROFILE_SCHEMA = obj({
  name: { type: ["string", "null"] },
  headline: str,
  experience: { type: ["string", "null"] },
  skills: strList,
  projects: { type: "array", items: obj({ name: str, summary: str, stack: strList }) },
  highlights: strList,
});

const QUESTIONS_SCHEMA = obj({
  questions: {
    type: "array",
    items: obj({ question: str, focus: str, difficulty: { type: "string", enum: ["easy", "medium", "hard"] } }),
  },
});

const EVAL_SCHEMA = obj({
  score: { type: "number" },
  verdict: str,
  strengths: strList,
  missingEdgeCases: strList,
  expectedKeywords: strList,
  improvements: strList,
  communication: str,
  modelAnswer: str,
  followUp: { type: ["string", "null"] },
});

const tidy = (list: string[], max: number) =>
  list.map((s) => s.trim()).filter(Boolean).slice(0, max);

export async function analyzeResume(input: {
  fileName: string;
  text: string | null;
  pdfBase64: string | null;
}): Promise<ResumeProfile> {
  const content: Exclude<ModelMessage["content"], string> = [
    { type: "text", text: `Resume file: ${input.fileName}. Extract the candidate profile.` },
  ];
  if (input.pdfBase64) {
    content.push({ type: "file", filename: input.fileName, data: input.pdfBase64, mediaType: "application/pdf" });
  } else {
    content.push({ type: "text", text: `Resume text:\n${input.text ?? ""}` });
  }
  const p = await generateStructured<ResumeProfile>({
    name: "resume_profile",
    effort: "low",
    schema: PROFILE_SCHEMA,
    instructions: [
      "You read software engineering resumes and extract a compact, factual profile.",
      "skills: up to 20 concrete technologies (languages, frameworks, databases, tools), most important first, e.g. Java, Spring Boot, MySQL, React.",
      "projects: up to 6, each with a one-sentence summary of what it does and the stack used.",
      "highlights: up to 5 short achievements or responsibilities worth asking about.",
      "headline: one line such as 'Java backend developer, 1 year experience'. experience: years or level if stated, else null.",
      "Only use facts present in the resume. If the file is not a resume, return empty lists and headline 'Not a resume'.",
    ].join("\n"),
    messages: [{ role: "user", content } as ModelMessage],
  });
  return {
    name: p.name?.trim() || null,
    headline: p.headline.trim(),
    experience: p.experience?.trim() || null,
    skills: tidy(p.skills, 20),
    projects: p.projects.slice(0, 6).map((x) => ({ name: x.name.trim(), summary: x.summary.trim(), stack: tidy(x.stack, 8) })),
    highlights: tidy(p.highlights, 5),
  };
}

const ROUND_BRIEF: Record<RoundId, string> = {
  dsa: "Round 1, DSA screening. Ask coding problems a product company asks freshers/juniors in India (arrays, strings, hashing, two pointers, sliding window, recursion, trees, graphs, DP). Each question states the problem with a small example and asks the candidate to explain the approach out loud, edge cases and time/space complexity. Mix brute-force-to-optimal style questions.",
  "java-lld":
    "Round 2, Core Java & Low Level Design. Mix Core Java (OOP, SOLID, collections internals like HashMap, equals/hashCode, exceptions, multithreading, synchronization, JVM memory, Java 8 streams), Spring Boot (dependency injection, REST, JPA/Hibernate, transactions, security) and at least one LLD task (design classes/interfaces for a feature, ideally from the candidate's own projects such as seat booking in Tixify).",
  "system-design":
    "Round 3, System Design & Architecture. Ask the candidate to explain and defend the architecture of their own projects (e.g. Tixify, Sheti Bandhu), then push on scaling, database schema and indexing in MySQL, caching, concurrency like double-booking prevention, APIs, failure handling, and trade-offs. Pitch it at junior-to-mid SDE level.",
  hr: "Round 4, HR & Behavioral. Ask professional behavioral questions: tell me about yourself, strengths, weakness, conflict with a teammate, a failure, handling deadlines, why this company, where you see yourself. Expect STAR-format answers and tie questions to the candidate's real projects.",
};

export async function generateQuestions(input: {
  round: RoundId;
  count: number;
  profile: ResumeProfile;
  avoid: string[];
}): Promise<InterviewQuestion[]> {
  const round = ROUND_BY_ID[input.round];
  const out = await generateStructured<{ questions: InterviewQuestion[] }>({
    name: "interview_questions",
    effort: "low",
    schema: QUESTIONS_SCHEMA,
    instructions: [
      "You are Priya, a senior engineering interviewer at an Indian product company, running a realistic mock interview.",
      ROUND_BRIEF[input.round],
      `Write exactly ${input.count} questions, ordered from warm-up to hardest. Personalise them to the candidate's resume: name their real projects and skills where natural.`,
      "Each question is spoken aloud, so phrase it as the interviewer would say it: clear, 1–4 sentences, no markdown, no code blocks.",
      "focus: 2–4 word topic label. difficulty: easy, medium or hard.",
    ].join("\n"),
    messages: [
      {
        role: "user",
        content: [
          `Round: ${round.title}`,
          `Candidate profile:\n${JSON.stringify(input.profile)}`,
          input.avoid.length ? `Do not repeat these recently asked questions:\n- ${input.avoid.join("\n- ")}` : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
      },
    ],
  });
  return out.questions.slice(0, input.count).map((q) => ({
    question: q.question.trim(),
    focus: q.focus.trim(),
    difficulty: q.difficulty,
  }));
}

export async function evaluateAnswer(input: {
  round: RoundId;
  question: string;
  answer: string;
  profile: ResumeProfile;
}): Promise<Evaluation> {
  const round = ROUND_BY_ID[input.round];
  const e = await generateStructured<Evaluation>({
    name: "answer_evaluation",
    effort: "medium",
    schema: EVAL_SCHEMA,
    instructions: [
      `You are a strict but encouraging senior interviewer evaluating one answer in the "${round.title}" round of a mock SDE interview in India.`,
      "The answer may be a speech transcript from an Indian English speaker; judge content, not transcription glitches.",
      "score: 0–10 as a real interviewer would (7 = would pass this question).",
      "verdict: one sentence summary.",
      "strengths: 1–4 specific things done well (empty list if none).",
      "missingEdgeCases: 0–5 edge cases, failure modes, complexity points or follow-up angles the candidate missed.",
      "expectedKeywords: 5–10 short terms a recruiter or interviewer expects to hear in a strong answer (e.g. 'HashMap', 'O(n log n)', 'optimistic locking', 'STAR'). Single words or short phrases only.",
      "improvements: 2–4 concrete, actionable fixes.",
      "communication: 1–2 sentences on clarity, structure and confident professional English, with one better phrase to use.",
      "modelAnswer: a concise strong answer (120–220 words) in first person, spoken style, using the candidate's real projects when relevant.",
      "followUp: the next probing question an interviewer would ask, or null.",
    ].join("\n"),
    messages: [
      {
        role: "user",
        content: `Candidate profile:\n${JSON.stringify(input.profile)}\n\nQuestion:\n${input.question}\n\nCandidate's answer:\n${input.answer}`,
      },
    ],
  });
  return {
    score: clampScore(e.score),
    verdict: e.verdict.trim(),
    strengths: tidy(e.strengths, 4),
    missingEdgeCases: tidy(e.missingEdgeCases, 5),
    expectedKeywords: tidy(e.expectedKeywords, 10),
    improvements: tidy(e.improvements, 4),
    communication: e.communication.trim(),
    modelAnswer: e.modelAnswer.trim(),
    followUp: e.followUp?.trim() || null,
  };
}
