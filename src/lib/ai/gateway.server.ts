import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, jsonSchema, NoObjectGeneratedError, Output, streamText, type JSONSchema7, type ModelMessage } from "ai";
import { createParser } from "eventsource-parser";
import { createLovableAiGatewayRunIdFetch } from "./run-id.server";

export const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
export const CHAT_MODEL = "openai/gpt-6-astra";
export const TRANSCRIBE_MODEL = "openai/gpt-transcribe";

/** An error whose message is safe to show in the app. */
export class AiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export function friendlyAiMessage(status: number, fallback?: string): string {
  if (status === 429) return "The AI interviewer is busy right now. Wait a minute and try again.";
  if (status === 402) return "Your workspace has used up its AI credits. Add credits in workspace settings to keep practising.";
  if (status === 403) return fallback || "AI access is blocked for this workspace right now.";
  if (status === 401) return "AI is not set up for this app yet.";
  if (status === 400) return fallback || "The AI could not read that request. Try a shorter answer or another file.";
  return "The AI interviewer is unavailable right now. Please try again shortly.";
}

function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  const cause = (error as { cause?: unknown })?.cause;
  const api = APICallError.isInstance(error) ? error : APICallError.isInstance(cause) ? cause : null;
  if (api) {
    console.error("AI gateway error", api.statusCode, api.responseBody?.slice(0, 500));
    let safe: string | undefined;
    try {
      safe = JSON.parse(api.responseBody ?? "{}")?.error?.message ?? JSON.parse(api.responseBody ?? "{}")?.message;
    } catch {
      /* ignore */
    }
    return new AiError(friendlyAiMessage(api.statusCode ?? 500, safe), api.statusCode ?? 500);
  }
  if (NoObjectGeneratedError.isInstance(error)) {
    console.error("AI returned no structured result", error.text?.slice(0, 300));
    return new AiError("The AI reply came back incomplete. Please try again.", 502);
  }
  console.error("AI call failed", error);
  return new AiError(friendlyAiMessage(500), 500);
}

function apiKey(): string {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new AiError(friendlyAiMessage(401), 401);
  return key;
}

/** Streams a Responses call and returns the final schema-checked object. */
export async function generateStructured<T>(opts: {
  instructions: string;
  messages: ModelMessage[];
  schema: JSONSchema7;
  name: string;
  effort?: "low" | "medium";
  signal?: AbortSignal;
}): Promise<T> {
  const key = apiKey();
  const runIdFetch = createLovableAiGatewayRunIdFetch();
  const provider = createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey: key,
    headers: { "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });
  let streamError: unknown;
  const result = streamText({
    model: provider.responses(CHAT_MODEL),
    instructions: opts.instructions,
    messages: opts.messages,
    output: Output.object({ schema: jsonSchema<T>(opts.schema), name: opts.name }),
    ...(opts.signal ? { abortSignal: opts.signal } : {}),
    onError: ({ error }) => {
      streamError = error;
    },
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: opts.effort ?? "medium",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });
  try {
    return (await result.output) as T;
  } catch (error) {
    throw toAiError(streamError ?? error);
  }
}

/** Sends a complete recording to the transcription endpoint and returns the final text. */
export async function transcribeAudio(file: File, signal?: AbortSignal): Promise<string> {
  const key = apiKey();
  const form = new FormData();
  form.append("model", TRANSCRIBE_MODEL);
  form.append("file", file, file.name);
  form.append("response_format", "json");
  form.append("stream", "true");
  form.append("languages", "en");
  form.append(
    "prompt",
    "Indian English speaker answering a software engineering interview: Java, Spring Boot, MySQL, React, Tixify, Sheti Bandhu.",
  );
  const res = await fetch(`${GATEWAY_URL}/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "X-Lovable-AIG-SDK": "fetch" },
    body: form,
    ...(signal ? { signal } : {}),
  });
  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    console.error("Transcription failed", res.status, body.slice(0, 500));
    let safe: string | undefined;
    try {
      safe = JSON.parse(body)?.error?.message;
    } catch {
      /* ignore */
    }
    throw new AiError(
      res.status === 400 ? "That recording could not be understood. Please record again." : friendlyAiMessage(res.status, safe),
      res.status,
    );
  }
  let text = "";
  let done: string | null = null;
  let failed: string | null = null;
  const parser = createParser({
    onEvent(ev) {
      if (ev.data === "[DONE]") return;
      try {
        const data = JSON.parse(ev.data);
        if (data.type === "transcript.text.delta" && typeof data.delta === "string") text += data.delta;
        else if (data.type === "transcript.text.done" && typeof data.text === "string") done = data.text;
        else if (data.type === "error" || data.error) failed = data.error?.message ?? "Transcription failed";
      } catch {
        /* ignore keep-alives */
      }
    },
  });
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  for (;;) {
    const { value, done: end } = await reader.read();
    if (end) break;
    parser.feed(value);
  }
  if (failed) throw new AiError("Transcription failed. Please record again.", 502);
  return (done ?? text).trim();
}
