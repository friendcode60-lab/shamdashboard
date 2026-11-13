import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  CircleAlert,
  FileText,
  Flag,
  History,
  KeyRound,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Send,
  SkipForward,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import {
  addSession,
  DEFAULT_PROFILE,
  keywordCoverage,
  MAX_ANSWER_CHARS,
  MAX_RESUME_BYTES,
  MIN_ANSWER_CHARS,
  QUESTION_COUNTS,
  resumeKind,
  ROUND_BY_ID,
  ROUNDS,
  scoreLabel,
  sessionScore,
  type Evaluation,
  type InterviewSession,
  type InterviewTurn,
  type ResumeProfile,
  type RoundId,
} from "@/lib/interview";
import { analyzeResumeFn, evaluateAnswerFn, generateQuestionsFn } from "@/lib/interview.functions";
import { isIndianVoice } from "@/lib/speech";
import { newId, usePersistentState } from "@/lib/storage";
import { useCloud } from "@/lib/cloud-sync";
import { useActivity } from "@/lib/activity";
import { GoogleSignInButton } from "@/components/AccountMenu";
import { MicButton, SpeakButton, useReadAloud, type ReadAloud } from "@/components/VoiceControls";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/interview")({
  head: () => ({
    meta: [
      { title: "AI Mock Interview | DevPulse" },
      {
        name: "description",
        content:
          "Resume-based AI mock interviews across DSA, Core Java & LLD, System Design and HR rounds, with an Indian English voice and instant feedback.",
      },
      { property: "og:title", content: "AI Mock Interview | DevPulse" },
      {
        property: "og:description",
        content:
          "Four-round mock interview tailored to your resume, with spoken questions, voice answers and scored feedback.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InterviewPage,
});

interface SavedProfile {
  profile: ResumeProfile;
  fileName: string | null;
  updatedAt: number;
}

function errorText(e: unknown): string {
  const m = e instanceof Error ? e.message : "";
  if (!m || m.startsWith("[") || m.startsWith("{"))
    return "Something went wrong. Please try again.";
  if (/unauthori[sz]ed/i.test(m)) return "Please sign in with Google to use the AI interviewer.";
  return m;
}

const fmtDate = (ts: number) =>
  new Date(ts).toLocaleDateString([], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

function InterviewPage() {
  const { user, ready } = useCloud();
  const reader = useReadAloud();
  const [saved, setSaved] = usePersistentState<SavedProfile | null>("interview-profile", null);
  const [sessions, setSessions] = usePersistentState<InterviewSession[]>("interview-sessions", []);
  const [active, setActive, activeLoaded] = usePersistentState<InterviewSession | null>(
    "interview-active",
    null,
  );
  const [viewId, setViewId] = useState<string | null>(null);
  const profile = saved?.profile ?? DEFAULT_PROFILE;
  const signedIn = ready && !!user;

  const finish = (session: InterviewSession) => {
    reader.stop();
    const answered = session.turns.some((t) => t.evaluation);
    if (answered) {
      setSessions((list) => addSession(list, session));
      setViewId(session.id);
    }
    setActive(null);
  };

  const viewing = viewId ? sessions.find((s) => s.id === viewId) : undefined;

  if (!activeLoaded) return <div className="glass h-64 animate-pulse rounded-2xl" />;

  if (active)
    return (
      <LiveInterview
        session={active}
        onChange={setActive}
        onFinish={finish}
        profile={profile}
        reader={reader}
        signedIn={signedIn}
      />
    );

  if (viewing)
    return <SessionReport session={viewing} onBack={() => setViewId(null)} reader={reader} />;

  return (
    <div className="flex flex-col gap-4">
      <header className="glass flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-mono text-xl font-bold">
            <Bot className="h-5 w-5 text-primary" /> AI Mock Interview
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Priya, your AI interviewer, asks questions built from your resume, reads them aloud and
            scores every answer.
          </p>
        </div>
        {sessions.length > 0 && (
          <p className="font-mono text-xs text-muted-foreground">
            {sessions.length} interview{sessions.length === 1 ? "" : "s"} done
          </p>
        )}
      </header>

      {ready && !user && (
        <div className="glass flex flex-col items-start gap-3 rounded-2xl border-accent/40 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>
              <span className="font-semibold">Sign in to start.</span>{" "}
              <span className="text-muted-foreground">
                The AI interviewer only works for you when signed in, so nobody else can use up your
                AI credits.
              </span>
            </span>
          </p>
          <GoogleSignInButton />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.25fr]">
        <div className="flex flex-col gap-4">
          <ResumeCard saved={saved} onSaved={setSaved} signedIn={signedIn} />
          <VoiceSettingsCard reader={reader} />
        </div>
        <SetupCard
          signedIn={signedIn}
          profile={profile}
          sessions={sessions}
          onStart={(s) => {
            setViewId(null);
            setActive(s);
          }}
        />
      </div>

      <HistoryCard
        sessions={sessions}
        onOpen={setViewId}
        onDelete={(id) => setSessions((list) => list.filter((s) => s.id !== id))}
      />
    </div>
  );
}

/* ---------------- Resume ---------------- */

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] ?? "");
    r.onerror = () => reject(new Error("Could not read that file."));
    r.readAsDataURL(file);
  });
}

function ResumeCard({
  saved,
  onSaved,
  signedIn,
}: {
  saved: SavedProfile | null;
  onSaved: (p: SavedProfile | null) => void;
  signedIn: boolean;
}) {
  const analyze = useServerFn(analyzeResumeFn);
  const [busy, setBusy] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const profile = saved?.profile ?? DEFAULT_PROFILE;

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const kind = resumeKind(file.name);
    if (!kind) {
      toast.error("Upload your resume as a .pdf, .docx or .txt file.");
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      toast.error("That file is over 5 MB. Please upload a smaller resume.");
      return;
    }
    if (!signedIn) {
      toast.error("Sign in with Google first so the AI can read your resume.");
      return;
    }
    setBusy(file.name);
    try {
      let text: string | null = null;
      let pdfBase64: string | null = null;
      if (kind === "pdf") pdfBase64 = await readAsBase64(file);
      else if (kind === "docx") {
        const mammoth = await import("mammoth");
        text = (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
      } else text = await file.text();
      if (text != null) text = text.slice(0, 60_000);
      const result = await analyze({
        data: { fileName: file.name.slice(0, 200), text, pdfBase64 },
      });
      if (
        result.headline === "Not a resume" ||
        (result.skills.length === 0 && result.projects.length === 0)
      ) {
        toast.error("That doesn't look like a resume. Try another file.");
        return;
      }
      onSaved({ profile: result, fileName: file.name, updatedAt: Date.now() });
      toast.success(
        `Resume read: ${result.skills.length} skills, ${result.projects.length} projects`,
      );
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <section className="glass flex flex-col gap-4 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <FileText className="h-5 w-5 text-accent" /> Resume
        </h2>
        {saved && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onSaved(null)}>
            <RotateCcw /> Use default
          </Button>
        )}
      </div>

      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          void onFile(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-6 text-center transition-colors",
          drag
            ? "border-primary bg-primary/10"
            : "border-border hover:border-primary/60 hover:bg-surface-raised/40",
          busy && "pointer-events-none opacity-70",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,.txt,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          onChange={(e) => void onFile(e.target.files?.[0])}
          aria-label="Upload resume"
        />
        {busy ? (
          <>
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
            <span className="text-sm font-medium">Reading {busy}…</span>
            <span className="text-xs text-muted-foreground">
              Pulling out your skills and projects
            </span>
          </>
        ) : (
          <>
            <Upload className="h-7 w-7 text-primary" />
            <span className="text-sm font-medium">Drop your resume here or click to upload</span>
            <span className="font-mono text-xs text-muted-foreground">
              .pdf · .docx · .txt · up to 5 MB
            </span>
          </>
        )}
      </label>

      <div className="rounded-xl border border-border bg-background/40 p-3.5">
        <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          {saved?.fileName ? `From ${saved.fileName}` : "Using your saved details (no resume yet)"}
        </p>
        <p className="mt-1 font-semibold">{profile.name ?? "Candidate"}</p>
        <p className="text-sm text-muted-foreground">
          {profile.headline}
          {profile.experience ? ` · ${profile.experience}` : ""}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {profile.skills.slice(0, 14).map((s) => (
            <span
              key={s}
              className="rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 font-mono text-[11px] text-primary"
            >
              {s}
            </span>
          ))}
        </div>
        {profile.projects.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {profile.projects.map((p) => (
              <li key={p.name} className="text-sm">
                <span className="font-semibold text-accent">{p.name}</span>
                <span className="text-muted-foreground"> — {p.summary}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

/* ---------------- Voice settings ---------------- */

const GREETING =
  "Hello Yogesh, I'm Priya. I'll be your interviewer today. Take your time, think out loud, and let's begin.";

function VoiceSettingsCard({ reader }: { reader: ReadAloud }) {
  const { voices, voice, settings, setSettings, supported } = reader.speaker;
  const english = useMemo(
    () =>
      voices
        .filter((v) => v.lang.toLowerCase().startsWith("en"))
        .sort(
          (a, b) =>
            Number(isIndianVoice(b)) - Number(isIndianVoice(a)) || a.name.localeCompare(b.name),
        ),
    [voices],
  );

  return (
    <section className="glass flex flex-col gap-4 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Volume2 className="h-5 w-5 text-primary" /> Interviewer voice
        </h2>
        <SpeakButton reader={reader} id="greeting" text={GREETING} label="Test voice" />
      </div>
      {!supported ? (
        <p className="text-sm text-muted-foreground">
          This browser can't read questions aloud. Questions will appear as text.
        </p>
      ) : (
        <>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Voice</span>
            <Select
              value={voice?.voiceURI ?? ""}
              onValueChange={(v) => setSettings((s) => ({ ...s, voiceURI: v }))}
              disabled={english.length === 0}
            >
              <SelectTrigger className="bg-background/60" aria-label="Interviewer voice">
                <SelectValue placeholder="Loading voices…" />
              </SelectTrigger>
              <SelectContent>
                {english.map((v) => (
                  <SelectItem key={v.voiceURI} value={v.voiceURI}>
                    {isIndianVoice(v) ? "🇮🇳 " : ""}
                    {v.name} ({v.lang})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {voice && !isIndianVoice(voice) && (
              <span className="flex gap-1.5 text-xs text-warning">
                <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                No Indian English voice on this device. In Chrome or on Android, add the “English
                (India)” voice in your system's speech settings.
              </span>
            )}
          </label>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">Speaking speed</span>
              <span className="font-mono text-xs text-muted-foreground">
                {settings.rate.toFixed(2)}×
              </span>
            </div>
            <Slider
              min={0.7}
              max={1.3}
              step={0.05}
              value={[settings.rate]}
              onValueChange={([r]) => setSettings((s) => ({ ...s, rate: r ?? s.rate }))}
              aria-label="Speaking speed"
            />
          </div>
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="font-medium">Read each question aloud</span>
              <span className="block text-xs text-muted-foreground">
                Priya speaks as soon as a question appears
              </span>
            </span>
            <Switch
              checked={settings.autoSpeak}
              onCheckedChange={(v) => setSettings((s) => ({ ...s, autoSpeak: v }))}
            />
          </label>
        </>
      )}
    </section>
  );
}

/* ---------------- Round setup ---------------- */

function SetupCard({
  signedIn,
  profile,
  sessions,
  onStart,
}: {
  signedIn: boolean;
  profile: ResumeProfile;
  sessions: InterviewSession[];
  onStart: (s: InterviewSession) => void;
}) {
  const generate = useServerFn(generateQuestionsFn);
  const [round, setRound] = usePersistentState<RoundId>("interview-round", "dsa");
  const [count, setCount] = usePersistentState<number>("interview-count", 5);
  const [busy, setBusy] = useState(false);

  const best = (id: RoundId) => {
    const scores = sessions
      .filter((s) => s.round === id)
      .flatMap((s) => {
        const v = sessionScore(s);
        return v == null ? [] : [v];
      });
    return scores.length ? Math.max(...scores) : null;
  };

  const start = async () => {
    setBusy(true);
    try {
      const avoid = sessions
        .filter((s) => s.round === round)
        .flatMap((s) => s.turns.map((t) => t.question.question.slice(0, 600)))
        .slice(0, 30);
      const questions = await generate({ data: { round, count, profile, avoid } });
      if (questions.length === 0)
        throw new Error("The interviewer couldn't prepare questions. Please try again.");
      onStart({
        id: newId(),
        round,
        startedAt: Date.now(),
        turns: questions.map((question) => ({ question, answer: "", evaluation: null })),
      });
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="glass flex flex-col gap-4 rounded-2xl p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Target className="h-5 w-5 text-primary" /> Choose your round
      </h2>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Interview round">
        {ROUNDS.map((r) => {
          const b = best(r.id);
          const on = r.id === round;
          return (
            <button
              key={r.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setRound(r.id)}
              className={cn(
                "flex flex-col gap-2 rounded-xl border p-4 text-left transition-colors",
                on
                  ? "border-primary bg-primary/10 shadow-[var(--glow-neon)]"
                  : "border-border bg-background/40 hover:border-primary/50",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-accent">
                  Round {r.no}
                </span>
                {b != null && (
                  <span className="font-mono text-[11px] text-muted-foreground">best {b}/10</span>
                )}
              </div>
              <span className="font-semibold">{r.title}</span>
              <span className="text-xs text-muted-foreground">{r.blurb}</span>
              <span className="mt-1 flex flex-wrap gap-1">
                {r.focus.map((f) => (
                  <span
                    key={f}
                    className="rounded bg-surface-raised px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                  >
                    {f}
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium">Questions</span>
        <div className="flex rounded-lg border border-border bg-background/60 p-1">
          {QUESTION_COUNTS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={count === n}
              onClick={() => setCount(n)}
              className={cn(
                "rounded-md px-3 py-1 font-mono text-xs transition-colors",
                count === n
                  ? "bg-primary/15 text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {n}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-muted-foreground">~{count * 4} min</span>
      </div>

      <Button
        type="button"
        variant="neon"
        size="lg"
        disabled={!signedIn || busy}
        onClick={start}
        className="w-full sm:w-fit"
      >
        {busy ? <Loader2 className="animate-spin" /> : <Play />}
        {busy ? "Priya is preparing your questions…" : `Start ${ROUND_BY_ID[round].short} round`}
      </Button>
      {!signedIn && (
        <p className="text-xs text-muted-foreground">Sign in with Google to start an interview.</p>
      )}
    </section>
  );
}

/* ---------------- Live interview ---------------- */

const DIFF_STYLE = {
  easy: "border-primary/40 text-primary",
  medium: "border-warning/40 text-warning",
  hard: "border-destructive/40 text-destructive",
} as const;

function LiveInterview({
  session,
  onChange,
  onFinish,
  profile,
  reader,
  signedIn,
}: {
  session: InterviewSession;
  onChange: (s: InterviewSession) => void;
  onFinish: (s: InterviewSession) => void;
  profile: ResumeProfile;
  reader: ReadAloud;
  signedIn: boolean;
}) {
  const evaluate = useServerFn(evaluateAnswerFn);
  const { markActive } = useActivity();
  const round = ROUND_BY_ID[session.round];
  const firstOpen = session.turns.findIndex((t) => !t.evaluation);
  const [idx, setIdx] = useState(firstOpen === -1 ? session.turns.length - 1 : firstOpen);
  const [busy, setBusy] = useState(false);
  const turn = session.turns[idx]!;
  const isLast = idx === session.turns.length - 1;
  const answerLen = turn.answer.trim().length;
  const autoSpeak = reader.speaker.settings.autoSpeak;
  const say = reader.say;

  useEffect(() => {
    const t = session.turns[idx];
    if (autoSpeak && t && !t.evaluation) say(`q-${idx}`, t.question.question);
    // Only when the question changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, session.id]);

  const updateTurn = (patch: Partial<InterviewTurn>) =>
    onChange({
      ...session,
      turns: session.turns.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
    });

  const submit = async () => {
    reader.stop();
    setBusy(true);
    try {
      const evaluation = await evaluate({
        data: {
          round: session.round,
          question: turn.question.question,
          answer: turn.answer.trim(),
          profile,
        },
      });
      updateTurn({ evaluation });
      markActive();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const go = (i: number) => {
    reader.stop();
    setIdx(i);
  };

  const answered = session.turns.filter((t) => t.evaluation).length;
  const avg = sessionScore(session);

  return (
    <div className="flex flex-col gap-4">
      <header className="glass flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="bg-gradient-neon grid h-11 w-11 shrink-0 place-content-center rounded-xl text-primary-foreground">
            <Bot className="h-6 w-6" />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
              Round {round.no} · {round.title}
            </p>
            <p className="font-semibold">
              Priya, senior engineer{" "}
              {reader.speaker.speaking && (
                <span className="ml-1 inline-flex items-center gap-1 font-mono text-xs text-primary">
                  <span className="animate-pulse-dot h-2 w-2 rounded-full bg-primary" /> speaking
                </span>
              )}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-muted-foreground">
            {answered}/{session.turns.length} answered{avg != null ? ` · avg ${avg}/10` : ""}
          </span>
          <Button type="button" variant="glass" size="sm" onClick={() => onFinish(session)}>
            <Flag /> {answered ? "End & see results" : "Quit"}
          </Button>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="flex flex-col gap-4">
          <section className="glass flex flex-col gap-3 rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted-foreground">
                Question {idx + 1} of {session.turns.length}
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-surface-raised px-2 py-0.5 font-mono text-[11px]">
                  {turn.question.focus}
                </span>
                <span
                  className={cn(
                    "rounded-md border px-2 py-0.5 font-mono text-[11px]",
                    DIFF_STYLE[turn.question.difficulty],
                  )}
                >
                  {turn.question.difficulty}
                </span>
              </div>
            </div>
            <p className="text-lg font-medium leading-relaxed">{turn.question.question}</p>
            <div>
              <SpeakButton
                reader={reader}
                id={`q-${idx}`}
                text={turn.question.question}
                label="Read question"
              />
            </div>
          </section>

          <section className="glass flex flex-col gap-3 rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-mono text-sm font-bold">Your answer</h3>
              <span
                className={cn(
                  "font-mono text-xs",
                  answerLen > MAX_ANSWER_CHARS ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {answerLen}/{MAX_ANSWER_CHARS}
              </span>
            </div>
            <Textarea
              value={turn.answer}
              onChange={(e) => updateTurn({ answer: e.target.value })}
              readOnly={!!turn.evaluation || busy}
              placeholder={
                session.round === "hr"
                  ? "Speak or type your answer. Try Situation → Task → Action → Result."
                  : "Speak or type your answer: approach, edge cases, then time and space complexity."
              }
              rows={8}
              className="bg-background/60 font-mono text-sm leading-relaxed"
              aria-label="Your answer"
            />
            {!turn.evaluation && (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <MicButton
                  onText={(t) =>
                    updateTurn({ answer: turn.answer.trim() ? `${turn.answer.trim()} ${t}` : t })
                  }
                  disabled={!signedIn || busy}
                  disabledReason={
                    !signedIn ? "Sign in with Google to speak your answer." : undefined
                  }
                />
                <div className="flex gap-2">
                  {!isLast && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => go(idx + 1)}
                      disabled={busy}
                    >
                      <SkipForward /> Skip
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="neon"
                    size="sm"
                    onClick={submit}
                    disabled={
                      busy ||
                      !signedIn ||
                      answerLen < MIN_ANSWER_CHARS ||
                      answerLen > MAX_ANSWER_CHARS
                    }
                  >
                    {busy ? <Loader2 className="animate-spin" /> : <Send />}
                    {busy ? "Reviewing…" : "Submit answer"}
                  </Button>
                </div>
              </div>
            )}
            {!turn.evaluation && answerLen > 0 && answerLen < MIN_ANSWER_CHARS && (
              <p className="text-xs text-muted-foreground">
                Write or say a little more ({MIN_ANSWER_CHARS}+ characters) to get feedback.
              </p>
            )}
          </section>

          {turn.evaluation && (
            <>
              <FeedbackCard
                evaluation={turn.evaluation}
                answer={turn.answer}
                reader={reader}
                id={`live-${idx}`}
              />
              <div className="flex justify-end">
                {isLast ? (
                  <Button type="button" variant="neon" onClick={() => onFinish(session)}>
                    <Flag /> See results
                  </Button>
                ) : (
                  <Button type="button" variant="neon" onClick={() => go(idx + 1)}>
                    Next question <ArrowRight />
                  </Button>
                )}
              </div>
            </>
          )}
        </div>

        <aside className="glass h-fit rounded-2xl p-4 lg:sticky lg:top-20">
          <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Questions
          </p>
          <ol className="flex flex-col gap-1">
            {session.turns.map((t, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === idx ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
                    i === idx
                      ? "bg-sidebar-accent text-sidebar-accent-foreground"
                      : "hover:bg-surface-raised",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-content-center rounded-full font-mono text-[11px]",
                      t.evaluation
                        ? "bg-primary/20 text-primary"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {t.evaluation ? t.evaluation.score : i + 1}
                  </span>
                  <span className="line-clamp-1 flex-1">{t.question.focus}</span>
                  {t.evaluation && <Check className="h-3.5 w-3.5 text-primary" />}
                </button>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </div>
  );
}

/* ---------------- Feedback ---------------- */

function ScoreBadge({ score, size = "lg" }: { score: number; size?: "lg" | "sm" }) {
  const tone = score >= 7 ? "text-primary" : score >= 5 ? "text-warning" : "text-destructive";
  return (
    <div className={cn("flex flex-col items-center", size === "lg" ? "gap-0.5" : "")}>
      <span
        className={cn(
          "font-mono font-bold tabular-nums",
          tone,
          size === "lg" ? "text-4xl" : "text-xl",
        )}
      >
        {score}
        <span className="text-sm text-muted-foreground">/10</span>
      </span>
      <span className={cn("font-mono text-[10px] uppercase tracking-wider", tone)}>
        {scoreLabel(score)}
      </span>
    </div>
  );
}

function ListBlock({
  title,
  items,
  icon: Icon,
  tone,
}: {
  title: string;
  items: string[];
  icon: typeof Check;
  tone: string;
}) {
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-background/40 p-3.5">
      <p
        className={cn(
          "mb-2 flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider",
          tone,
        )}
      >
        <Icon className="h-3.5 w-3.5" /> {title}
      </p>
      <ul className="space-y-1.5 text-sm">
        {items.map((s) => (
          <li key={s} className="flex gap-2">
            <span className={cn("mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-current", tone)} />
            <span>{s}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeedbackCard({
  evaluation: e,
  answer,
  reader,
  id,
}: {
  evaluation: Evaluation;
  answer: string;
  reader: ReadAloud;
  id: string;
}) {
  const [showModel, setShowModel] = useState(false);
  const cov = keywordCoverage(answer, e.expectedKeywords);

  return (
    <section className="glass flex flex-col gap-4 rounded-2xl p-5" aria-label="Feedback">
      <div className="flex items-start gap-4">
        <ScoreBadge score={e.score} />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
            Interviewer feedback
          </p>
          <p className="mt-1 font-medium">{e.verdict}</p>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <ListBlock title="Strengths" items={e.strengths} icon={Check} tone="text-primary" />
        <ListBlock
          title="Missing edge cases"
          items={e.missingEdgeCases}
          icon={CircleAlert}
          tone="text-warning"
        />
      </div>

      {e.expectedKeywords.length > 0 && (
        <div className="rounded-xl border border-border bg-background/40 p-3.5">
          <p className="mb-2 flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-accent">
            <KeyRound className="h-3.5 w-3.5" /> Recruiter keywords · {cov.used.length}/
            {e.expectedKeywords.length} used
          </p>
          <div className="flex flex-wrap gap-1.5">
            {cov.used.map((k) => (
              <span
                key={k}
                className="flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-xs text-primary"
              >
                <Check className="h-3 w-3" /> {k}
              </span>
            ))}
            {cov.missing.map((k) => (
              <span
                key={k}
                className="rounded-md border border-dashed border-border px-2 py-0.5 font-mono text-xs text-muted-foreground"
              >
                {k}
              </span>
            ))}
          </div>
        </div>
      )}

      <ListBlock
        title="How to improve"
        items={e.improvements}
        icon={TrendingUp}
        tone="text-accent"
      />

      <div className="rounded-xl border border-border bg-background/40 p-3.5">
        <p className="mb-1 flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-accent">
          <Sparkles className="h-3.5 w-3.5" /> Communication
        </p>
        <p className="text-sm">{e.communication}</p>
      </div>

      <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowModel((v) => !v)}
            aria-expanded={showModel}
            className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-primary"
          >
            <ChevronDown
              className={cn("h-3.5 w-3.5 transition-transform", showModel && "rotate-180")}
            />{" "}
            Model answer
          </button>
          {showModel && (
            <SpeakButton reader={reader} id={`model-${id}`} text={e.modelAnswer} label="Listen" />
          )}
        </div>
        {showModel && (
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{e.modelAnswer}</p>
        )}
      </div>

      {e.followUp && (
        <p className="text-sm text-muted-foreground">
          <span className="font-mono text-xs text-accent">Likely follow-up: </span>
          {e.followUp}
        </p>
      )}
    </section>
  );
}

/* ---------------- Results & history ---------------- */

function SessionReport({
  session,
  onBack,
  reader,
}: {
  session: InterviewSession;
  onBack: () => void;
  reader: ReadAloud;
}) {
  const round = ROUND_BY_ID[session.round];
  const avg = sessionScore(session);
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft /> Back to setup
        </Button>
      </div>
      <header className="glass flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        {avg != null && <ScoreBadge score={avg} />}
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
            Round {round.no} · {round.title}
          </p>
          <h1 className="text-xl font-bold">Interview results</h1>
          <p className="text-sm text-muted-foreground">
            {fmtDate(session.startedAt)} · {session.turns.filter((t) => t.evaluation).length} of{" "}
            {session.turns.length} questions answered
          </p>
        </div>
      </header>
      <ol className="flex flex-col gap-3">
        {session.turns.map((t, i) => (
          <li key={i} className="glass rounded-2xl">
            <button
              type="button"
              onClick={() => setOpen(open === i ? null : i)}
              aria-expanded={open === i}
              className="flex w-full items-start gap-3 p-4 text-left"
            >
              {t.evaluation ? (
                <ScoreBadge score={t.evaluation.score} size="sm" />
              ) : (
                <span className="font-mono text-xs text-muted-foreground">skipped</span>
              )}
              <span className="flex-1">
                <span className="block text-sm font-medium">{t.question.question}</span>
                {t.evaluation && (
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {t.evaluation.verdict}
                  </span>
                )}
              </span>
              <ChevronDown
                className={cn(
                  "mt-1 h-4 w-4 shrink-0 transition-transform",
                  open === i && "rotate-180",
                )}
              />
            </button>
            {open === i && t.evaluation && (
              <div className="flex flex-col gap-3 px-4 pb-4">
                <div className="rounded-xl border border-border bg-background/40 p-3.5">
                  <p className="mb-1 font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    Your answer
                  </p>
                  <p className="whitespace-pre-line font-mono text-sm">{t.answer}</p>
                </div>
                <FeedbackCard
                  evaluation={t.evaluation}
                  answer={t.answer}
                  reader={reader}
                  id={`r-${session.id}-${i}`}
                />
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function HistoryCard({
  sessions,
  onOpen,
  onDelete,
}: {
  sessions: InterviewSession[];
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section className="glass rounded-2xl p-5">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <History className="h-5 w-5 text-accent" /> Past interviews
      </h2>
      {sessions.length === 0 ? (
        <p className="py-6 text-center font-mono text-sm text-muted-foreground">
          // no interviews yet. Start your first round above.
        </p>
      ) : (
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {sessions.map((s) => {
            const avg = sessionScore(s);
            const r = ROUND_BY_ID[s.round];
            return (
              <li
                key={s.id}
                className="group flex items-center gap-3 rounded-xl border border-border bg-background/40 p-3"
              >
                <button
                  type="button"
                  onClick={() => onOpen(s.id)}
                  className="flex flex-1 items-center gap-3 text-left"
                >
                  {avg != null ? <ScoreBadge score={avg} size="sm" /> : null}
                  <span>
                    <span className="block text-sm font-semibold">
                      R{r.no} · {r.title}
                    </span>
                    <span className="block font-mono text-xs text-muted-foreground">
                      {fmtDate(s.startedAt)} · {s.turns.filter((t) => t.evaluation).length}/
                      {s.turns.length} answered
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(s.id)}
                  className="text-muted-foreground opacity-0 transition hover:text-destructive focus:opacity-100 group-hover:opacity-100"
                  aria-label="Delete this interview"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
