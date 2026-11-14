import { createParser } from "eventsource-parser";

export const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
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
  if (status === 429) return "Voice answers are busy right now. Wait a minute and try again.";
  if (status === 402)
    return "Your workspace has used up its AI credits. Add credits in workspace settings to keep using voice answers.";
  if (status === 403) return fallback || "AI access is blocked for this workspace right now.";
  if (status === 401) return "AI is not set up for this app yet.";
  if (status === 400)
    return fallback || "That recording could not be processed. Please record again.";
  return "Voice answers are unavailable right now. Please try again shortly.";
}

function apiKey(): string {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new AiError(friendlyAiMessage(401), 401);
  return key;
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
      res.status === 400
        ? "That recording could not be understood. Please record again."
        : friendlyAiMessage(res.status, safe),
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
        if (data.type === "transcript.text.delta" && typeof data.delta === "string")
          text += data.delta;
        else if (data.type === "transcript.text.done" && typeof data.text === "string")
          done = data.text;
        else if (data.type === "error" || data.error)
          failed = data.error?.message ?? "Transcription failed";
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
