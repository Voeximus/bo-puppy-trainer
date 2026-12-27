import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import type { AppPreferences } from '@/src/types/models';

export type ChimeKind = 'interval' | 'hardCap' | 'complete';

// Static asset requires bundled cleanly by Metro for offline iOS/Android playback
const SOUND_SOURCES: Record<ChimeKind, number> = {
  interval: require('@/assets/sounds/interval_chime.wav'),
  hardCap: require('@/assets/sounds/hard_cap_alert.wav'),
  complete: require('@/assets/sounds/session_complete.wav'),
};

let audioModeConfigured = false;

function playWebChime(kind: ChimeKind): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes: Array<{ freq: number; start: number; dur: number }> =
      kind === 'hardCap'
        ? [
            { freq: 880, start: 0, dur: 0.22 },
            { freq: 659.25, start: 0.22, dur: 0.22 },
            { freq: 880, start: 0.44, dur: 0.42 },
          ]
        : kind === 'complete'
          ? [
              { freq: 523.25, start: 0, dur: 0.3 },
              { freq: 659.25, start: 0.14, dur: 0.35 },
              { freq: 783.99, start: 0.28, dur: 0.55 },
            ]
          : [
              { freq: 523.25, start: 0, dur: 0.32 },
              { freq: 783.99, start: 0.16, dur: 0.45 },
            ];

    const now = ctx.currentTime;
    for (const note of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, now + note.start);
      gain.gain.setValueAtTime(0.001, now + note.start);
      gain.gain.linearRampToValueAtTime(0.18, now + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + note.start + note.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + note.start);
      osc.stop(now + note.start + note.dur + 0.05);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Autoplay policies may block audio before first gesture; ignore gracefully
  }
}

export async function playTrainingChime(
  kind: ChimeKind,
  prefs: Pick<AppPreferences, 'audioChimesEnabled'>
): Promise<void> {
  if (!prefs.audioChimesEnabled) return;

  if (Platform.OS === 'web') {
    playWebChime(kind);
    return;
  }

  try {
    const ExpoAudio = await import('expo-audio');
    if (!audioModeConfigured) {
      await ExpoAudio.setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
      });
      audioModeConfigured = true;
    }

    const player = ExpoAudio.createAudioPlayer(SOUND_SOURCES[kind]);
    player.volume = 0.85;
    player.play();

    // Release temporary one-shot player once chime finishes
    setTimeout(() => {
      try {
        player.remove();
      } catch {
        // Ignore if already released
      }
    }, 2500);
  } catch {
    // Fail gracefully if device audio subsystem is unavailable
  }
}

export async function triggerLightHaptic(
  prefs: Pick<AppPreferences, 'hapticsEnabled'>
): Promise<void> {
  if (!prefs.hapticsEnabled || Platform.OS === 'web') return;
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // Ignore on unsupported hardware
  }
}

export async function triggerSuccessHaptic(
  prefs: Pick<AppPreferences, 'hapticsEnabled'>
): Promise<void> {
  if (!prefs.hapticsEnabled || Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Ignore on unsupported hardware
  }
}

export async function triggerHardCapHaptic(
  prefs: Pick<AppPreferences, 'hapticsEnabled'>
): Promise<void> {
  if (!prefs.hapticsEnabled || Platform.OS === 'web') return;
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
    }, 220);
  } catch {
    // Ignore on unsupported hardware
  }
}
