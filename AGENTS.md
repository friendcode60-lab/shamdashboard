<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## DevPulse project rules

- All user data (DSA ticks, notes, projects, todos, timer) persists in localStorage through `usePersistentState` in `src/lib/storage.ts`; it loads after hydration to avoid SSR mismatches.
- DSA questions live in generated `src/data/dsa-sheet.ts`, extracted from the user's uploaded PDF; keep question ids (`a2z-N`, `x-N`) stable because saved progress is keyed by them.
- Pure rules (progress counts, streak, timer phases) live in `src/lib/*.ts` and are covered by `src/test/devpulse-rules.test.ts`; keep UI routes thin over them.
- Per-question DSA notes are keyed by question id in one map and edited only through the shared `QuestionNotesSheet`, so the tracker and Key Notes stay in sync.
- Each dashboard tab is its own route (`/`, `/notes`, `/projects`, `/focus`, `/english`, `/interview`); `__root.tsx` wraps them in the shared AppSidebar, TopBar, phone TabNav and CommandBar, all fed by `NAV_ITEMS` in TabNav.
- Theme: `:root` holds light tokens and `.dark` dark tokens in `src/styles.css`; `useTheme` toggles the `dark` class and an inline head script applies the saved theme before paint, so components must use tokens only.
- The Mock Interview page is a manual schedule (topic + date/time, countdown) with rules in `src/lib/mock-schedule.ts`; AI is used only for voice-answer transcription in the English Hub via `/api/transcribe`, because the user asked to drop the AI interview simulation.
- The 70-day English plan content lives in `src/data/communication-plan.ts`; saved ticks are keyed by day number (1–70), so keep day numbers stable.
- GitHub/LeetCode sync: public APIs fetched via server fns in `src/lib/coding-sync.functions.ts` (no keys; LeetCode blocks browser CORS); usernames saved under key `coding-accounts`, found active days are merged into `activity-days`.
