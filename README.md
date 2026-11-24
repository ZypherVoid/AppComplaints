# ⚔️ QuestLog

A gamified to-do app: finish tasks, earn XP, level up, climb ranks. Runs on the **web**, **desktop** (Windows/macOS/Linux) and **iOS/Android** with **home-screen widgets**, all synced to one account.

```
questlog/
├── packages/core/          # Pure TypeScript game engine + unit tests (shared by every platform)
├── apps/app/               # Expo (React Native + Expo Router) → iOS, Android, Web
│   ├── src/app/            #   screens (Expo Router)
│   ├── src/components/     #   XP bar, task rows, celebrations, combo counter…
│   ├── src/lib/            #   sync, widgets bridge, sounds/haptics, AI estimate, reminders
│   ├── src/store/          #   offline-first zustand store (persisted)
│   ├── targets/widget/     #   iOS WidgetKit extension (SwiftUI, interactive, iOS 17+)
│   └── modules/questlog-widget/  # Android Glance widgets (local Expo module)
├── apps/desktop/           # Tauri v2 shell around the web build + system tray mini-view
└── supabase/
    ├── migrations/         # Postgres schema, RLS, realtime, leaderboard RPCs
    └── functions/estimate-difficulty/  # Edge Function: AI difficulty estimate (Claude)
```

## Game rules (implemented in `packages/core`)

| Mechanic | Rule |
|---|---|
| Difficulty XP | Trivial 5 · Easy 10 · Medium 25 · Hard 50 · Epic 100 |
| Levels | XP to go from level *n* to *n+1* = `round(100 · n^1.5)` |
| Ranks | Every 5 levels: Bronze (1) → Silver (5) → Gold (10) → Platinum (15) → Diamond (20) → Master (25) → Legend (30) |
| Streak | ≥1 task/day. Bonus +5% XP per streak day, capped at +50% |
| Streak freeze | 1 per ISO week, applied automatically to a missed day |
| Combo | Completions ≤30 min apart: x1.0, x1.1, x1.2 … (capped at x2.0) |
| Critical hit | 10% chance of 2× XP. Rolled deterministically per task, so un/re-checking can't re-roll |
| Uncheck | Removes exactly the XP the task awarded (and any daily quest it completed) |
| Daily quests | 3 per day, same on every device (seeded by user id + date), reset at local midnight |
| Achievements | 38 badges in the Trophy Room |

**Design note — derived state.** XP, level, rank, streak and quest progress are *computed* from the task records (each completed task stores the `xp_awarded` it earned). Nothing is a running counter, so syncing is conflict-free (last-write-wins per task) and farming via uncheck/recheck is impossible.

**Guardrails.** No paid boosts or ads. Reminders are off by default, max 2/day, friendly wording. A broken streak shows an encouraging "fresh start" card. The leaderboard is opt-in and shows only username + weekly XP.

## Setup

Requirements: Node 22+, npm 10+. Desktop: Rust (stable) + [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/). iOS: macOS + Xcode 16+. Android: Android Studio / SDK 35+.

```bash
npm install
```

```bash
npm test
```

### Environment variables

Copy `apps/app/.env.example` to `apps/app/.env`:

| Variable | Where | Purpose |
|---|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `apps/app/.env` | Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | `apps/app/.env` | Supabase anon (public) key |
| `ANTHROPIC_API_KEY` | Supabase secret | Used by the `estimate-difficulty` Edge Function only — never shipped to clients |

Without the Supabase vars the app runs fully offline (local storage only), and "AI estimate" uses a small keyword heuristic.

### Supabase

```bash
npx supabase link --project-ref <your-project-ref>
```

```bash
npx supabase db push
```

```bash
npx supabase secrets set ANTHROPIC_API_KEY=<your-key>
```

```bash
npx supabase functions deploy estimate-difficulty
```

The migration creates `profiles` (the spec's `users`), `tasks`, `achievements`, `daily_quests`, `friendships`, row-level security, realtime publication, and the `add_friend` / `weekly_leaderboard` RPCs. In the dashboard, enable Email auth.

## Run & build

### Web

```bash
npm run web
```

```bash
npm run build:web
```

Output goes to `apps/app/dist` (static SPA — host on any static host with an `index.html` fallback).

### Desktop (Tauri)

```bash
npm run desktop
```

```bash
npm run build:desktop
```

Installers land in `apps/desktop/src-tauri/target/release/bundle/`. Build each OS on that OS (or in CI). Closing the window keeps QuestLog in the tray / menu bar: the tray menu shows level, XP bar, streak and the top 3 tasks — click a task to complete it.

### iOS (with widget)

```bash
cd apps/app && npx expo prebuild -p ios --clean
```

```bash
cd apps/app && npx expo run:ios
```

Or in the cloud: `npx eas-cli build -p ios`. In the Apple Developer portal, register the App Group `group.app.questlog` for both `app.questlog` and the widget target (`@bacons/apple-targets` adds the entitlement). Add the widget from the home screen: small (level/XP/streak) and medium (top 3 tasks with tap-to-complete).

### Android (with widget)

```bash
cd apps/app && npx expo prebuild -p android --clean
```

```bash
cd apps/app && npx expo run:android
```

Or `npx eas-cli build -p android`. Long-press the home screen → Widgets → QuestLog.

## How widgets stay in sync

1. On every change the app builds a small JSON snapshot (level, XP, streak, top 3 tasks) and writes it to the **App Group** (iOS, `ExtensionStorage`) / **SharedPreferences** (Android) and reloads widgets — or sends it to the **Tauri tray**.
2. Tapping a task in a widget queues its id and updates the widget optimistically (+base XP).
3. Next time the app is foregrounded it drains the queue and applies the completions through the real engine (streak, combo, crit), then syncs.

## Sync

Offline-first: everything is stored locally (AsyncStorage / localStorage) and changes go into an outbox. When signed in, the app pushes the outbox, pulls rows newer than the last server `synced_at`, and listens to Supabase Realtime for live updates from other devices. Conflicts resolve per row by `updated_at`.

## Scripts

| Command | What it does |
|---|---|
| `npm test` | Core engine unit tests (Vitest) |
| `npm run typecheck` | TypeScript across workspaces |
| `npm run web` / `ios` / `android` | Dev servers / native runs |
| `npm run build:web` | Static web export |
| `npm run desktop` / `build:desktop` | Tauri dev / production build |
| `npm run gen:assets -w @questlog/app` | Regenerate sound effects and the Lottie burst |

## Notes

- Sounds use `expo-audio` (the successor to `expo-av`, which is deprecated in current Expo SDKs). All sounds and the Lottie animation are generated by scripts in `apps/app/scripts`, so there are no third-party assets.
- On web, the level-up burst uses a Reanimated fallback instead of Lottie.
