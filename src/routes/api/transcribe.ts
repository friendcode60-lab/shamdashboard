import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Signed-in only: turns a recorded spoken answer (WAV) into text. */
async function handle(request: Request): Promise<Response> {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!token || !url || !key) return json(401, { error: "Please sign in to use voice answers." });
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: claims, error: authError } = await supabase.auth.getClaims(token);
  if (authError || !claims?.claims?.sub) return json(401, { error: "Please sign in to use voice answers." });

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_AUDIO_BYTES) return json(413, { error: "That recording is too long. Keep answers under 5 minutes." });

  let file: File | null = null;
  try {
    const form = await request.formData();
    const f = form.get("file");
    file = f instanceof File ? f : null;
  } catch {
    return json(400, { error: "Could not read the recording." });
  }
  if (!file || file.size < 2048) return json(400, { error: "The recording was empty. Please record again." });
  if (file.size > MAX_AUDIO_BYTES) return json(413, { error: "That recording is too long. Keep answers under 5 minutes." });
  if (!file.type.startsWith("audio/")) return json(400, { error: "Unsupported recording format." });

  const { transcribeAudio, AiError } = await import("@/lib/ai/gateway.server");
  try {
    const text = await transcribeAudio(file, request.signal);
    return json(200, { text });
  } catch (e) {
    if (request.signal.aborted) return json(499, { error: "Cancelled" });
    if (e instanceof AiError) return json(e.status, { error: e.message });
    console.error("transcribe route failed", e);
    return json(500, { error: "Voice answers are unavailable right now." });
  }
}

export const Route = createFileRoute("/api/transcribe")({
  server: { handlers: { POST: ({ request }) => handle(request) } },
});
