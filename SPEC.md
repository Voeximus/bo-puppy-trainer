# Technical Specification: Puppy Training Companion App

## 1. Overview & Product Goals

Build an offline-first mobile app (iOS & Android) that guides a dog owner through a structured **1-hour daily puppy training routine** split into **four 15-minute blocks**, paired with a **7-day weekly tracker** and instant access to behavioral protocols.

### Core UX Principle: One-Handed Operation

During training, one hand holds the house leash or treats. Every active screen must support **thumb-only navigation**, large tap targets (at least 48×48 pt), glanceable typography, and haptic/audio transitions so the user does not need to stare at the phone.

---

## 2. Recommended Tech Stack

* **Framework:** React Native with Expo (Managed Workflow) + TypeScript
* **Navigation:** Expo Router (file-based tab & stack routing)
* **Local Persistence:** `expo-sqlite` (structured session/weekly logs) + `AsyncStorage` (user preferences)
* **State Management:** Zustand
* **Device Capabilities:**
  * `expo-keep-awake` (prevents screen lock during active 15-minute blocks)
  * `expo-haptics` + `expo-av` (interval chimes and 5-minute cap alerts)
  * `expo-notifications` (local push reminders for blocks, meals, and crate/potty cycles)

---

## 3. Core Functional Requirements

### 3.1 Today Dashboard (Home Tab)

* **Daily Progress Header:** Circular progress indicator showing `0 / 60 min` and `0 / 4 blocks` completed today, plus BoBo's auto-calculated age in weeks.
* **4 Daily Training Block Cards:** Ordered chronologically (Morning, Midday, Afternoon, Evening) with meal tags (Breakfast / Dinner), completion state, and a primary **Start Block** button.
* **7-Day Week Strip:** Compact Mon–Sun calendar bar showing daily block completion dots (0–4 filled dots per day) so the user can see weekly consistency at a glance.
* **Persistent Quick-Action FAB ("Bite Protocol"):** Accessible from any screen in 1 tap to open the 6-step leash intervention overlay.

### 3.2 Guided 15-Minute Session Runner

Each block runs as a structured **3 × 5-minute** interval sequence:

* **Countdown Timer:** Large centered MM:SS timer with Pause, Skip Drill, and **End Early — Overtired (Crate)** button (logs partial credit and prompts a crate nap).
* **Strict 5-Minute Cap Enforcement:** For *"Boring Hands"* drills, the timer automatically stops at `05:00` with a distinct chime and locks extension so the puppy is never pushed past 5 minutes.
* **Live Cue Card:** Displays only the current drill's target command, exact marker word timing, and concise coaching bullets.
* **Quick Rep & Outcome Logger:** Optional thumb-reachable counters (`+1 Clean Rep`, `+1 Bite Redirect`) during the drill, plus a 1-tap post-block rating (`Calm`, `Distracted`, `Overtired`).

### 3.3 Seeded Training Curriculum (Default Data)

| Block | Window | Drill 1 (5 min) | Drill 2 (5 min) | Drill 3 (5 min) |
| --- | --- | --- | --- | --- |
| **1. Morning** | Breakfast | "Yes" marker reps + **Sit** & **Down** luring | **Place** command foundations (bed/cot + "Break") | Indoor **Come** recall + calm **Crate** finish |
| **2. Midday** | Midday | **"Boring Hands"** touch desensitization *(strict 5m cap)* | Structured toy/tug play + 6-step bite protocol | **Crate** settle with wear-down chew |
| **3. Afternoon** | Afternoon | Rapid **Crate** entry reps (lure, "Yes", reward inside) | **Open-Door Threshold** drill (stay until "Break") | Short step-away independence reps |
| **4. Evening** | Dinner | Second **"Boring Hands"** drill *(strict 5m cap)* | Mixed **Sit / Down / Place / Come** (fade lures) | Evening calm **Crate** transition |

### 3.4 Protocols & Vocabulary Reference (Guide Tab)

* **Marker & Cue Cheat Sheet:** Expandable cards for `"Yes"`, `"No"`, `"Break"`, `"Crate"`, `"Sit"`, `"Down"`, `"Place"`, and `"Come"`, each displaying: *Role*, *Exact Timing*, and *Immediate Next Action*.
* **6-Step Hand-Biting Leash Protocol (Modal / Drawer):** High-contrast numbered checklist:
  1. Keep house leash on at all times when out of crate.
  2. Say `"No"` once (calm, neutral).
  3. Hold leash 1 ft from collar with steady pressure away (never push with hands).
  4. Release tension the instant he relaxes.
  5. Wait 2 seconds of calm, then mark `"Yes"` + offer an active toy (not food).
  6. Repeat if he re-engages; end session and crate if he keeps lunging (overtired).
* **Crate Rules & Chew Rotation:** Quick reference for bolting prevention, waiting for quiet before opening, and chew inventory (coffee wood, frozen Kong, bully stick in safety holder).

### 3.5 Weekly Progress & Review (Week Tab)

* **7-Day Matrix:** Grid of Days (Mon–Sun) × 4 Blocks showing completed, partial, or missed sessions.
* **Command Confidence Tracker:** Weekly trend per command (`Sit`, `Down`, `Place`, `Come`, `Crate`) based on logged session ratings and rep counts.
* **Bite-Control Trend:** Tracks daily bite redirects and "Overtired" early-end triggers across the week to verify biting frequency is decreasing.
* **Weekly Notes:** Brief end-of-week note field to log breakthroughs or adjustments for the next week.

### 3.6 Dog Profile & Schedule Settings (Settings Tab)

* **Profile:** Dog name (pre-populated with **BoBo**), birthdate (defaulted for 13 weeks old), breed/notes.
* **Schedule & Notifications:** Configurable times for the 4 daily blocks plus optional **3-in / 3-out crate nap & potty cycle** local reminders.
* **Audio / Haptics Toggle:** Independently toggle interval chimes, voice-free haptic taps, and screen keep-awake.

---

## 4. Data Models (TypeScript)

```typescript
export type BlockSlot = 'morning' | 'midday' | 'afternoon' | 'evening';
export type SessionMood = 'calm' | 'distracted' | 'overtired';

export interface DogProfile {
  id: string;
  name: string;               // Default: "BoBo"
  birthDateISO: string;       // Used to auto-display age in weeks
  blockReminderTimes: Record<BlockSlot, string>; // "HH:mm"
  enableCrateCycleReminders: boolean;
  crateCycleIntervalMinutes: number; // Default: 180 (3 hours)
}

export interface DrillTemplate {
  id: string;
  title: string;
  durationSeconds: number;    // Default: 300 (5 min)
  hardCapEnforced: boolean;   // True for "Boring Hands"
  targetCommands: string[];   // e.g., ["Sit", "Down"]
  cueWordNotes: string[];     // Bullet tips shown on active timer screen
  rewardType: 'food' | 'toy' | 'chew';
}

export interface BlockTemplate {
  id: string;
  slot: BlockSlot;
  title: string;
  usesMealKibble: boolean;
  drills: DrillTemplate[];    // 3 drills x 5 min = 15 min
}

export interface DrillLog {
  drillTemplateId: string;
  actualSeconds: number;
  cleanReps: number;
  biteRedirects: number;
  completed: boolean;
}

export interface SessionLog {
  id: string;
  dateISO: string;            // "YYYY-MM-DD"
  blockTemplateId: string;
  slot: BlockSlot;
  startedAtISO: string;
  endedAtISO: string;
  endedEarlyOvertired: boolean;
  mood: SessionMood;
  drillLogs: DrillLog[];
  notes?: string;
}
```

---

## 5. Project Directory Structure

```text
puppy-trainer/
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx        # Bottom tabs: Today, Week, Guide, Settings
│   │   ├── index.tsx          # Today Dashboard + 4 Block Cards + Week Strip
│   │   ├── week.tsx           # 7-Day Matrix, Bite Trends, Command Progress
│   │   ├── guide.tsx          # Vocabulary Table, Crate Rules, Chew Guide
│   │   └── settings.tsx       # BoBo's Profile, Reminders, Audio/Haptics
│   ├── session/
│   │   └── [blockId].tsx      # Guided 15-min Timer Runner (3x5 min)
│   └── _layout.tsx            # Root layout + Global Bite Protocol Modal
├── src/
│   ├── data/
│   │   ├── curriculum.ts      # Seeded 4x15-min blocks & vocabulary rules
│   │   └── biteProtocol.ts    # 6-step leash protocol content
│   ├── db/
│   │   ├── schema.ts          # SQLite table creation & migrations
│   │   └── repository.ts      # CRUD queries for SessionLogs & Weekly stats
│   ├── store/
│   │   └── useAppStore.ts     # Zustand store (active session + profile)
│   ├── components/
│   │   ├── BiteProtocolModal.tsx
│   │   ├── BlockCard.tsx
│   │   ├── DrillTimer.tsx
│   │   └── WeekMatrix.tsx
│   └── utils/
│       └── notifications.ts   # Local push notification scheduler
└── SPEC.md
```

---

## 6. Phased Implementation Plan for Antigravity

Execute and verify in this order:

1. **Phase 1 — Scaffold & Data Layer:** Initialize Expo TypeScript project with Expo Router, Zustand, and `expo-sqlite`. Seed `curriculum.ts` with all four 15-minute blocks, the marker vocabulary, and the 6-step bite protocol. Pre-populate profile for **BoBo**.
2. **Phase 2 — Today Dashboard & Session Runner:** Build the Today tab (60-minute ring, 4 block cards, 7-day mini strip) and the `[blockId].tsx` timer runner with 3×5-minute transitions, hard 5:00 cap on *"Boring Hands"*, `expo-keep-awake`, haptics, and "Overtired → End & Crate" handling.
3. **Phase 3 — Bite Protocol Overlay & Guide Tab:** Implement the globally accessible 1-tap Bite Protocol modal and the Guide tab covering markers, crate thresholds, and chews.
4. **Phase 4 — Weekly Analytics & Notifications:** Build the 7-day completion matrix, weekly bite-redirect chart, command confidence breakdown, and local notification scheduling in Settings.
5. **Phase 5 — QA & Edge Cases:** Verify background/foreground timer accuracy (calculate remaining time via timestamps rather than raw `setInterval` ticks), confirm SQLite persistence across app restarts, and test one-handed reachability on standard phone viewport sizes.
