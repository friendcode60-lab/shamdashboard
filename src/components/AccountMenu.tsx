import { useState } from "react";
import { Cloud, CloudOff, LogOut, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import avatar from "@/assets/yogesh-avatar.jpg.asset.json";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { syncNow, useCloud } from "@/lib/cloud-sync";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const AVATAR_URL: string | undefined = (avatar as { url?: string } | undefined)?.url;

function GoogleG() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function Avatar() {
  return AVATAR_URL ? (
    <img
      src={AVATAR_URL}
      alt=""
      className="h-8 w-8 rounded-full object-cover ring-2 ring-primary/70"
    />
  ) : (
    <span className="grid h-8 w-8 place-content-center rounded-full bg-muted font-mono text-xs font-bold text-primary">
      YG
    </span>
  );
}

/** Google-branded sign-in button; `compact` hides the label on small screens. */
export function GoogleSignInButton({
  compact = false,
  disabled = false,
}: {
  compact?: boolean;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const signIn = async () => {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    setBusy(false);
    if (result.error) toast.error("Couldn't sign in with Google. Please try again.");
  };
  return (
    <button
      type="button"
      onClick={signIn}
      disabled={busy || disabled}
      aria-label="Sign in with Google"
      title="Sign in to save your progress online"
      className="flex h-10 items-center gap-2.5 rounded-full border border-google-border bg-google-bg px-3 text-sm font-medium text-google-text transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      <GoogleG />
      <span className={compact ? "hidden sm:inline" : undefined}>Sign in with Google</span>
    </button>
  );
}

/** Top-right account area: Google sign-in when signed out, profile + sync menu when signed in. */
export function AccountMenu() {
  const { user, ready, state, lastSynced } = useCloud();

  const signOut = async () => {
    await supabase.auth.signOut();
    toast("Signed out. Your progress is still saved in this browser.");
  };

  if (!ready || !user) {
    return (
      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 lg:flex">
          <Avatar />
          <span className="text-sm font-medium">Yogesh G.</span>
        </div>
        <GoogleSignInButton compact disabled={!ready} />
      </div>
    );
  }

  const time = lastSynced
    ? new Date(lastSynced).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;
  const status =
    state === "syncing"
      ? "Saving online…"
      : state === "error"
        ? "Couldn't save online"
        : time
          ? `Saved online · ${time}`
          : "Saved online";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account and online saving"
          className="relative flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-1 transition-colors hover:border-accent/60 sm:pr-3"
        >
          <Avatar />
          <span className="hidden text-sm font-medium sm:inline">Yogesh G.</span>
          <span
            className={cn(
              "absolute left-7 top-0.5 h-3 w-3 rounded-full border-2 border-surface",
              state === "error"
                ? "bg-destructive"
                : state === "syncing"
                  ? "bg-warning"
                  : "bg-primary",
            )}
            aria-hidden
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <p className="text-sm font-medium">Yogesh Ganesh Gawande</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="flex items-center gap-2 px-2 py-1.5 text-xs">
          {state === "error" ? (
            <CloudOff className="h-4 w-4 text-destructive" />
          ) : (
            <Cloud
              className={cn("h-4 w-4", state === "syncing" ? "text-warning" : "text-primary")}
            />
          )}
          <span>{status}</span>
        </div>
        <DropdownMenuItem onSelect={() => syncNow()}>
          <RefreshCw className="h-4 w-4" /> Sync now
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut}>
          <LogOut className="h-4 w-4" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
