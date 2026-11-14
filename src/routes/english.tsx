import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  CalendarCheck,
  Check,
  Copy,
  Eraser,
  Lightbulb,
  MessagesSquare,
  Mic,
  RefreshCw,
  Sparkles,
  SpellCheck,
  UserRound,
  Wand2,
} from "lucide-react";
import { toast } from "sonner";
import {
  FLUENCY_TIPS,
  HR_BUILDERS,
  SPEAKING_PROMPTS,
  SPEAKING_TEMPLATES,
  TECH_VOCAB,
} from "@/data/english-hub";
import { buildAnswer, countFillers, fluencyGrade, paceLabel, wordsPerMinute } from "@/lib/fluency";
import { usePersistentState } from "@/lib/storage";
import { useCloud } from "@/lib/cloud-sync";
import { MicButton, SpeakButton, useReadAloud, type ReadAloud } from "@/components/VoiceControls";
import { CommunicationPlan } from "@/components/CommunicationPlan";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/english")({
  head: () => ({
    meta: [
      { title: "English Communication Hub | DevPulse" },
      {
        name: "description",
        content:
          "Speak fluently in tech interviews: introduction and project templates, HR answer builder, pronunciation guide and filler-word drills.",
      },
      { property: "og:title", content: "English Communication Hub | DevPulse" },
      {
        property: "og:description",
        content:
          "Interview speaking templates, STAR answer builder and fluency drills for software engineers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EnglishHubPage,
});

function EnglishHubPage() {
  const reader = useReadAloud();
  return (
    <div className="flex flex-col gap-4">
      <header className="glass flex flex-col gap-2 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 font-mono text-xl font-bold">
            <MessagesSquare className="h-5 w-5 text-accent" /> English Communication Hub
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Ready-made phrases for interviews, answers you build yourself, and drills to sound clear
            and confident.
          </p>
        </div>
        <p className="font-mono text-xs text-muted-foreground">
          voice:{" "}
          <span className="text-primary">{reader.speaker.voice?.name ?? "browser default"}</span>
        </p>
      </header>

      <Tabs defaultValue="plan" className="gap-4">
        <TabsList className="glass h-auto w-full flex-wrap justify-start gap-1 rounded-xl p-1.5 sm:w-fit">
          <TabsTrigger
            value="plan"
            className="gap-1.5 font-mono text-xs data-[state=active]:text-primary"
          >
            <CalendarCheck className="h-3.5 w-3.5" /> 70-day plan
          </TabsTrigger>
          <TabsTrigger
            value="templates"
            className="gap-1.5 font-mono text-xs data-[state=active]:text-primary"
          >
            <Sparkles className="h-3.5 w-3.5" /> Speaking templates
          </TabsTrigger>
          <TabsTrigger
            value="hr"
            className="gap-1.5 font-mono text-xs data-[state=active]:text-primary"
          >
            <UserRound className="h-3.5 w-3.5" /> HR answer builder
          </TabsTrigger>
          <TabsTrigger
            value="fluency"
            className="gap-1.5 font-mono text-xs data-[state=active]:text-primary"
          >
            <SpellCheck className="h-3.5 w-3.5" /> Fluency &amp; pronunciation
          </TabsTrigger>
        </TabsList>
        <TabsContent value="plan">
          <CommunicationPlan />
        </TabsContent>
        <TabsContent value="templates">
          <Templates reader={reader} />
        </TabsContent>
        <TabsContent value="hr">
          <HrBuilder reader={reader} />
        </TabsContent>
        <TabsContent value="fluency">
          <Fluency reader={reader} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  } catch {
    toast.error("Couldn't copy. Select the text and copy it instead.");
  }
}

/** Highlights [blanks] so they stand out as things to replace. */
function WithBlanks({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[^\]]+\])/g).map((part, i) =>
        part.startsWith("[") ? (
          <span key={i} className="rounded bg-warning/15 px-1 font-mono text-[0.9em] text-warning">
            {part}
          </span>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

/* ---------------- Speaking templates ---------------- */

function Templates({ reader }: { reader: ReadAloud }) {
  const [activeId, setActiveId] = useState(SPEAKING_TEMPLATES[0]!.id);
  const [practised, setPractised] = usePersistentState<Record<string, boolean>>(
    "english-practised",
    {},
  );
  const section = SPEAKING_TEMPLATES.find((s) => s.id === activeId) ?? SPEAKING_TEMPLATES[0]!;
  const all = section.phrases.map((p) => p.text).join(" ");

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <nav
        className="glass flex gap-1 overflow-x-auto rounded-2xl p-2 lg:flex-col"
        aria-label="Template topics"
      >
        {SPEAKING_TEMPLATES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveId(s.id)}
            aria-pressed={s.id === section.id}
            className={cn(
              "flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
              s.id === section.id
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-muted-foreground hover:bg-surface-raised hover:text-foreground",
            )}
          >
            <span className="font-medium">{s.title}</span>
            {practised[s.id] && (
              <Check className="h-4 w-4 shrink-0 text-primary" aria-label="practised" />
            )}
          </button>
        ))}
      </nav>

      <section className="glass flex flex-col gap-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{section.title}</h2>
            <p className="font-mono text-xs text-accent">// {section.when}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <SpeakButton
              reader={reader}
              id={`all-${section.id}`}
              text={all}
              label="Listen to all"
            />
            <Button
              type="button"
              variant={practised[section.id] ? "neon" : "glass"}
              size="sm"
              onClick={() => setPractised((p) => ({ ...p, [section.id]: !p[section.id] }))}
            >
              <Check /> {practised[section.id] ? "Practised" : "Mark practised"}
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Read each line aloud after the voice. Replace the{" "}
          <span className="rounded bg-warning/15 px-1 font-mono text-warning">[highlighted]</span>{" "}
          parts with your own details.
        </p>
        <ol className="flex flex-col gap-2.5">
          {section.phrases.map((p, i) => (
            <li key={p.label} className="rounded-xl border border-border bg-background/40 p-3.5">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-primary">
                  {String(i + 1).padStart(2, "0")} · {p.label}
                </span>
                <div className="flex gap-1.5">
                  <SpeakButton reader={reader} id={`${section.id}-${i}`} text={p.text} label="" />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copy(p.text)}
                    aria-label="Copy phrase"
                  >
                    <Copy />
                  </Button>
                </div>
              </div>
              <p className="text-[15px] leading-relaxed">
                <WithBlanks text={p.text} />
              </p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/* ---------------- HR answer builder ---------------- */

function HrBuilder({ reader }: { reader: ReadAloud }) {
  const [activeId, setActiveId] = useState(HR_BUILDERS[0]!.id);
  const [answers, setAnswers] = usePersistentState<Record<string, Record<string, string>>>(
    "hr-answers",
    {},
  );
  const builder = HR_BUILDERS.find((b) => b.id === activeId) ?? HR_BUILDERS[0]!;
  const values = answers[builder.id] ?? {};
  const built = buildAnswer(builder.fields, values);
  const words = built ? built.split(/\s+/).length : 0;

  const setField = (id: string, v: string) =>
    setAnswers((a) => ({ ...a, [builder.id]: { ...(a[builder.id] ?? {}), [id]: v } }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Question type">
        {HR_BUILDERS.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setActiveId(b.id)}
            aria-pressed={b.id === builder.id}
            className={cn(
              "rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors",
              b.id === builder.id
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
            )}
          >
            {b.title}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass flex flex-col gap-4 rounded-2xl p-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
              Interviewer asks
            </p>
            <h2 className="mt-1 text-lg font-bold">“{builder.question}”</h2>
            <p className="mt-2 flex gap-2 text-sm text-muted-foreground">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-warning" /> {builder.tip}
            </p>
          </div>
          {builder.fields.map((f) => (
            <label key={f.id} className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{f.label}</span>
              <span className="font-mono text-xs text-primary">{f.lead} …</span>
              <Textarea
                value={values[f.id] ?? ""}
                onChange={(e) => setField(f.id, e.target.value)}
                placeholder={f.hint}
                rows={2}
                className="bg-background/60"
              />
            </label>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="glass"
              size="sm"
              onClick={() => setAnswers((a) => ({ ...a, [builder.id]: { ...builder.example } }))}
            >
              <Wand2 /> Fill example
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAnswers((a) => ({ ...a, [builder.id]: {} }))}
            >
              <Eraser /> Clear
            </Button>
          </div>
        </section>

        <section className="glass flex flex-col gap-3 rounded-2xl p-5 lg:sticky lg:top-20 lg:self-start">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-mono text-sm font-bold">Your answer</h3>
            <span className="font-mono text-xs text-muted-foreground">
              {words} words · ~{Math.max(0, Math.round(words / 2.3))}s spoken
            </span>
          </div>
          {built ? (
            <p className="rounded-xl border border-border bg-background/40 p-4 text-[15px] leading-relaxed">
              {built}
            </p>
          ) : (
            <p className="rounded-xl border border-dashed border-border p-6 text-center font-mono text-sm text-muted-foreground">
              // fill the boxes on the left and your answer appears here
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <SpeakButton reader={reader} id={`hr-${builder.id}`} text={built} label="Listen" />
            <Button
              type="button"
              variant="glass"
              size="sm"
              disabled={!built}
              onClick={() => copy(built)}
            >
              <Copy /> Copy
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Aim for 60–90 seconds. Saved automatically; practise saying it without reading.
          </p>
        </section>
      </div>
    </div>
  );
}

/* ---------------- Fluency & pronunciation ---------------- */

const GRADE_STYLE = {
  Crisp: "text-primary",
  Good: "text-accent",
  Noticeable: "text-warning",
  Heavy: "text-destructive",
} as const;

function Fluency({ reader }: { reader: ReadAloud }) {
  const { user } = useCloud();
  const [promptIdx, setPromptIdx] = useState(0);
  const [text, setText] = useState("");
  const [seconds, setSeconds] = useState<number | null>(null);
  const report = useMemo(() => countFillers(text), [text]);
  const grade = fluencyGrade(report.rate);
  const wpm = seconds != null ? wordsPerMinute(report.words, seconds) : null;

  return (
    <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
      <div className="flex flex-col gap-4">
        <section className="glass flex flex-col gap-4 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Mic className="h-5 w-5 text-primary" /> 60-second speaking drill
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Answer out loud, then see how many filler words slipped in.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPromptIdx((i) => (i + 1) % SPEAKING_PROMPTS.length)}
              aria-label="Next topic"
            >
              <RefreshCw /> New topic
            </Button>
          </div>
          <p className="rounded-xl border border-accent/40 bg-accent/10 p-3 text-[15px] font-medium">
            {SPEAKING_PROMPTS[promptIdx]}
          </p>
          <MicButton
            onText={(t, s) => {
              setText(t);
              setSeconds(s);
            }}
            disabled={!user}
            disabledReason="Sign in with Google (top right) to speak your answer. You can still type it below."
          />
          <Textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSeconds(null);
            }}
            placeholder="Your spoken answer appears here, or type / paste it to check it."
            rows={6}
            className="bg-background/60"
            aria-label="Answer to check"
          />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Words" value={String(report.words)} />
            <Stat
              label="Fillers"
              value={String(report.total)}
              className={report.total ? "text-warning" : "text-primary"}
            />
            <Stat
              label="Per 100 words"
              value={report.words ? `${report.rate}` : "–"}
              className={GRADE_STYLE[grade]}
              sub={report.words ? grade : undefined}
            />
            <Stat
              label="Pace"
              value={wpm ? `${wpm} wpm` : "–"}
              sub={wpm ? paceLabel(wpm) : seconds == null ? "record to measure" : undefined}
            />
          </div>
          {report.byWord.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {report.byWord.map((f) => (
                <span
                  key={f.word}
                  className="rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 font-mono text-xs text-warning"
                >
                  “{f.word}” × {f.count}
                </span>
              ))}
            </div>
          )}
          {report.words > 0 && report.total === 0 && (
            <p className="font-mono text-sm text-primary">// zero fillers. Clean delivery!</p>
          )}
        </section>

        <section className="glass rounded-2xl p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Lightbulb className="h-5 w-5 text-warning" /> Filler-word reduction tips
          </h2>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {FLUENCY_TIPS.map((t) => (
              <li key={t.title} className="rounded-xl border border-border bg-background/40 p-3">
                <p className="text-sm font-semibold">{t.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{t.body}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="glass flex flex-col gap-3 rounded-2xl p-5">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <SpellCheck className="h-5 w-5 text-accent" /> Tech pronunciation guide
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Capitals show the stressed part. Tap listen and repeat three times.
          </p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          {TECH_VOCAB.map((w) => (
            <li
              key={w.word}
              className="flex items-start justify-between gap-2 rounded-xl border border-border bg-background/40 p-3"
            >
              <div className="min-w-0">
                <p className="font-semibold">{w.word}</p>
                <p className="font-mono text-sm text-primary">/{w.say}/</p>
                {w.avoid && <p className="text-xs text-muted-foreground">not “{w.avoid}”</p>}
                {w.note && <p className="text-xs text-muted-foreground">{w.note}</p>}
              </div>
              <SpeakButton reader={reader} id={`w-${w.word}`} text={w.word} rate={0.8} label="" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  className,
}: {
  label: string;
  value: string;
  sub?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <div className="rounded-xl border border-border bg-background/50 p-3 text-center">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("font-mono text-xl font-bold", className)}>{value}</p>
      {sub && <p className="font-mono text-[10px] text-muted-foreground">{sub}</p>}
    </div>
  );
}
