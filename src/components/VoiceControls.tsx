import { useCallback, useRef, useState } from "react";
import { Loader2, Mic, Square, Volume2, VolumeX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeaker, useVoiceAnswer } from "@/lib/speech";
import { cn } from "@/lib/utils";

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** One speaker per page that remembers which item is being read, so only that button shows "Stop". */
export function useReadAloud() {
  const speaker = useSpeaker();
  const [current, setCurrent] = useState<string | null>(null);
  const say = useCallback(
    (id: string, text: string, rate?: number) => {
      setCurrent(id);
      speaker.speak(text, rate ? { rate } : undefined);
    },
    [speaker.speak],
  );
  const isPlaying = (id: string) => speaker.speaking && current === id;
  return { speaker, say, isPlaying, stop: speaker.stop };
}

export type ReadAloud = ReturnType<typeof useReadAloud>;

/** Read-aloud toggle: speaks `text`, or stops if this item is already playing. */
export function SpeakButton({
  reader,
  id,
  text,
  rate,
  label = "Listen",
  className,
}: {
  reader: ReadAloud;
  id: string;
  text: string;
  rate?: number | undefined;
  label?: string | undefined;
  className?: string | undefined;
}) {
  const playing = reader.isPlaying(id);
  return (
    <Button
      type="button"
      variant="glass"
      size="sm"
      disabled={!reader.speaker.supported || !text.trim()}
      className={className}
      onClick={() => (playing ? reader.stop() : reader.say(id, text, rate))}
      aria-label={playing ? "Stop reading" : label ? `${label}: read aloud` : "Read aloud"}
      title={reader.speaker.supported ? undefined : "This browser can't read text aloud"}
    >
      {playing ? <VolumeX /> : <Volume2 />}
      {label && <span>{playing ? "Stop" : label}</span>}
    </Button>
  );
}

/** Record a spoken answer; the transcript and recording length go to `onText`. */
export function MicButton({
  onText,
  disabled,
  disabledReason,
  className,
}: {
  onText: (text: string, seconds: number) => void;
  disabled?: boolean | undefined;
  disabledReason?: string | undefined;
  className?: string | undefined;
}) {
  const secondsRef = useRef(0);
  const voice = useVoiceAnswer((text) => onText(text, secondsRef.current));
  secondsRef.current = voice.seconds;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {voice.state === "idle" && (
          <Button
            type="button"
            variant="cyan"
            size="sm"
            onClick={voice.start}
            disabled={disabled}
            title={disabled ? disabledReason : "Speak your answer out loud"}
          >
            <Mic /> Speak answer
          </Button>
        )}
        {voice.state === "recording" && (
          <>
            <Button type="button" variant="neon" size="sm" onClick={() => void voice.stop()}>
              <Square /> Stop · {mmss(voice.seconds)}
            </Button>
            <span className="flex items-center gap-1.5 font-mono text-xs text-destructive">
              <span className="animate-pulse-dot h-2 w-2 rounded-full bg-destructive" /> recording
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={voice.cancel}
              aria-label="Cancel recording"
            >
              <X /> Cancel
            </Button>
          </>
        )}
        {voice.state === "transcribing" && (
          <>
            <Button type="button" variant="glass" size="sm" disabled>
              <Loader2 className="animate-spin" /> Turning speech into text…
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={voice.cancel}>
              Cancel
            </Button>
          </>
        )}
      </div>
      {disabled && disabledReason && voice.state === "idle" && (
        <p className="text-xs text-muted-foreground">{disabledReason}</p>
      )}
      {voice.error && (
        <p role="alert" className="text-xs text-destructive">
          {voice.error}
        </p>
      )}
    </div>
  );
}
