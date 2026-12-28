# BoBo's Puppy Training Companion App

An offline-first mobile app (iOS, Android, and Web preview) built with **Expo + React Native + TypeScript**, **Expo Router**, **Zustand**, and **SQLite (`expo-sqlite`)** to guide BoBo's **1-hour daily training routine** (`4 × 15-minute` blocks) one-handed while holding a house leash and treats.

## Quick Start

```bash
npm install
```

- **Run on Phone (Expo Go — iOS / Android):**
  ```bash
  npm start
  ```
  Scan the QR code with Expo Go on Android or the Camera app on iOS.
- **Run in Browser (Instant Local Preview):**
  ```bash
  npm run web
  ```
- **Run Type Check & Automated Tests (Real SQLite + Timer + Analytics):**
  ```bash
  npm run typecheck
  npm test
  ```

## Key Features Implemented

- **Today Dashboard (`app/(tabs)/index.tsx`):** Circular `0 / 60 min` & `0 / 4 blocks` daily ring, BoBo's auto-calculated age in weeks (defaulted to 13 weeks), compact Mon–Sun consistency strip, and 4 chronological block cards with Breakfast/Dinner kibble badges.
- **Guided 15-Minute Session Runner (`app/session/[blockId].tsx`):**
  - Timestamp-accurate `3 × 5-minute` countdown timer (survives app backgrounding/foregrounding accurately).
  - Strict `05:00` hard cap on both *"Boring Hands"* drills (locks extension with a distinct chime & haptic alert).
  - Thumb-zone `+1 Clean Rep`, `+1 Bite Redirect`, `Pause/Resume`, `Skip Drill`, and `End Early — Overtired (Crate)` controls.
  - 1-tap post-block mood rating (`Calm`, `Distracted`, `Overtired`) persisted locally to SQLite.
- **Persistent 1-Tap Bite Protocol (`src/components/BiteProtocolModal.tsx`):** Always reachable from any tab via the floating **Bite Protocol** button or from inside any active drill via the top-right **Bite** button.
- **Guide Tab (`app/(tabs)/guide.tsx`):** Expandable Marker & Cue Cheat Sheet (`Yes`, `No`, `Break`, `Crate`, `Sit`, `Down`, `Place`, `Come`), Crate Rules, and Safe Chew Rotation.
- **Week Tab (`app/(tabs)/week.tsx`):** 7-Day × 4-Block matrix, daily Bite-Control trend chart (redirects + overtired stops), Command Confidence tracker, and persisted Weekly Notes.
- **Settings Tab (`app/(tabs)/settings.tsx`):** BoBo's profile, configurable times for all 4 blocks, 3-in / 3-out crate nap & potty cycle reminders, and independent Audio / Haptics / Keep-Awake toggles.
