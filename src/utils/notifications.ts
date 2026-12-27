import { Platform } from 'react-native';

import { BLOCK_TEMPLATES } from '@/src/data/curriculum';
import type { AppPreferences, DogProfile } from '@/src/types/models';

export interface NotificationSyncResult {
  status: 'scheduled' | 'disabled' | 'denied' | 'web_unsupported';
  scheduledCount: number;
  message: string;
}

let handlerInitialized = false;

export function parseHHMM(hhmm: string): { hour: number; minute: number } {
  const [hRaw, mRaw] = hhmm.split(':');
  const hour = Math.max(0, Math.min(23, Number(hRaw) || 0));
  const minute = Math.max(0, Math.min(59, Number(mRaw) || 0));
  return { hour, minute };
}

export async function syncLocalReminders(
  profile: DogProfile,
  preferences: AppPreferences
): Promise<NotificationSyncResult> {
  if (Platform.OS === 'web') {
    return {
      status: 'web_unsupported',
      scheduledCount: 0,
      message: 'Local push reminders activate automatically on iOS & Android builds.',
    };
  }

  try {
    const Notifications = await import('expo-notifications');

    if (!handlerInitialized) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });
      handlerInitialized = true;
    }

    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!preferences.notificationsEnabled) {
      return {
        status: 'disabled',
        scheduledCount: 0,
        message: 'Reminders paused.',
      };
    }

    const currentPerm = await Notifications.getPermissionsAsync();
    let granted = currentPerm.granted;
    if (!granted) {
      const requested = await Notifications.requestPermissionsAsync();
      granted = requested.granted;
    }

    if (!granted) {
      return {
        status: 'denied',
        scheduledCount: 0,
        message: 'Enable notifications in your phone settings to receive training reminders.',
      };
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('puppy-training', {
        name: 'Training & Crate Reminders',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    let scheduledCount = 0;

    // 1. Daily training block reminders (4 x 15-min blocks)
    for (const block of BLOCK_TEMPLATES) {
      const timeStr = profile.blockReminderTimes[block.slot];
      const { hour, minute } = parseHHMM(timeStr);
      const mealHint = block.usesMealKibble
        ? ` Use ${block.windowLabel.toLowerCase()} kibble.`
        : '';

      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${profile.name}'s ${block.title} (15 min)`,
          body: `${block.drills.map((d) => d.shortTitle).join(' • ')}.${mealHint}`,
          sound: preferences.audioChimesEnabled,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          channelId: Platform.OS === 'android' ? 'puppy-training' : undefined,
        },
      });
      scheduledCount += 1;
    }

    // 2. Optional 3-in / 3-out crate nap & potty cycle reminders
    if (profile.enableCrateCycleReminders) {
      const intervalSeconds = Math.max(
        60 * 30,
        (profile.crateCycleIntervalMinutes || 180) * 60
      );
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `${profile.name}: Crate & Potty Check`,
          body: '3-in / 3-out rhythm: calm potty break or crate nap reset before overtired biting starts.',
          sound: preferences.audioChimesEnabled,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: intervalSeconds,
          repeats: true,
          channelId: Platform.OS === 'android' ? 'puppy-training' : undefined,
        },
      });
      scheduledCount += 1;
    }

    return {
      status: 'scheduled',
      scheduledCount,
      message: `${scheduledCount} offline reminders active.`,
    };
  } catch {
    return {
      status: 'disabled',
      scheduledCount: 0,
      message: 'Reminders will schedule on a supported iOS/Android device.',
    };
  }
}
