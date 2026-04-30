# 🔥 FocusForge

A gamified productivity app built with React Native (Expo), combining a Pomodoro timer, task management, and an XP/leveling system.

---

## Tech Stack

- **React Native** with **Expo** (SDK 51)
- **Expo Router** — file-based navigation
- **Zustand** — global state management
- **Supabase** — Auth + PostgreSQL database
- **TypeScript** — everywhere
- **react-native-chart-kit** — stats charts
- **dayjs** — date utilities

---

## Project Structure

```
focusforge/
├── app/
│   ├── _layout.tsx          # Root layout — auth guard, session bootstrap
│   ├── index.tsx            # Redirects to /(tabs)
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx        # Email/password login
│   │   └── signup.tsx       # Account creation
│   └── (tabs)/
│       ├── _layout.tsx      # Bottom tab navigator
│       ├── index.tsx        # Dashboard (home)
│       ├── focus.tsx        # Pomodoro timer
│       ├── tasks.tsx        # Task CRUD
│       └── stats.tsx        # Charts & insights
├── components/
│   ├── theme.ts             # Design tokens (colors, spacing, radius)
│   ├── XPBar.tsx            # XP progress bar
│   └── StatCard.tsx         # Mini stats card
├── lib/
│   ├── supabase.ts          # Supabase client singleton
│   └── helpers.ts           # Auth, DB helpers (tasks, sessions, stats)
├── store/
│   └── useStore.ts          # Zustand global store
├── types/
│   └── index.ts             # All TypeScript types
├── supabase_schema.sql      # Run this in Supabase SQL Editor
├── .env.example             # Copy to .env
├── app.json
├── babel.config.js
├── package.json
└── tsconfig.json
```

---

## Setup Instructions

### 1. Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- A [Supabase](https://supabase.com) account (free tier works)
- Expo Go app on your phone (or iOS/Android simulator)

### 2. Clone / unzip the project

```bash
cd focusforge
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure Supabase

#### a) Create a new Supabase project
Go to [app.supabase.com](https://app.supabase.com) → New project.

#### b) Run the SQL schema
- Open your project → **SQL Editor** → New query
- Paste the contents of `supabase_schema.sql` and click **Run**

This creates:
- `tasks` table
- `focus_sessions` table
- `distractions` table
- `user_stats` table (with auto-create trigger on signup)
- Row Level Security policies for all tables

#### c) Get your API credentials
- Go to **Project Settings** → **API**
- Copy **Project URL** and **anon/public key**

### 5. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env`:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

### 6. Run the app

```bash
npx expo start
```

Then:
- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan the QR code with **Expo Go** on your phone

---

## Features

### 🔐 Auth
- Email/password signup & login via Supabase Auth
- Session persisted via AsyncStorage (survives app restarts)
- Auth guard redirects unauthenticated users to login

### ⏱️ Focus Timer
- 25-min and 50-min presets
- Start, pause, resume, reset
- Attach a task to the session
- Log distractions (reduces XP bonus)
- Auto-saves session to DB on completion
- "Finish Early" to save a partial session

### ✅ Tasks
- Add, edit, complete, delete tasks
- Persistent via Supabase
- Select tasks within a focus session

### 📊 Stats
- Daily/weekly focus time bar chart
- Completed sessions count
- Distraction count
- Streak and level insights
- XP to next level

### ⚡ XP & Leveling
- +10 XP per completed session
- +5 XP bonus if zero distractions
- `Level = floor(XP / 100)`
- Progress bar shows current level progress

### 🔥 Streaks
- Increment when you complete ≥1 session per day
- Reset if you miss a day

---

## Supabase Schema Overview

```sql
-- Tasks
tasks (id, user_id, title, completed, created_at)

-- Focus Sessions
focus_sessions (id, user_id, task_id?, duration, completed, created_at)

-- Distractions (linked to sessions)
distractions (id, session_id, type, created_at)

-- User Stats (one row per user)
user_stats (user_id, xp, level, streak, last_active_date)
```

All tables have Row Level Security enabled — users can only access their own data.

---

## Environment Variables

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |

---

## Troubleshooting

**"Missing Supabase env vars" error**
→ Make sure `.env` exists with both vars and restart `npx expo start`

**Charts not rendering**
→ Ensure `react-native-svg` is installed: `npm install react-native-svg`

**Auth not persisting**
→ Confirm `@react-native-async-storage/async-storage` is installed and linked

**Supabase RLS errors**
→ Make sure you ran the full `supabase_schema.sql` — especially the RLS policies

---

## License

MIT — build something great 🚀
