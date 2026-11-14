import { Capacitor } from '@capacitor/core';

// The end of a rest is a system notification, so it sounds with the screen locked or the app in the
// background, when the web view's timers don't run: an exact alarm on Android, a local notification
// through the native shell on iOS. Elsewhere this does nothing and restSound.js is the only signal.
// On iOS `armed` stays false: the system shows nothing while the app is open, so the chime still plays.
const NOTIFICATION_ID = 1;
const CHANNEL_ID = 'rest-timer';

let armed = false;
let channelReady = false;
let queue = Promise.resolve();

async function schedule(LocalNotifications, endsAt) {
  let { display } = await LocalNotifications.checkPermissions();
  if (display !== 'granted') ({ display } = await LocalNotifications.requestPermissions());
  if (display !== 'granted') return false;
  if (!channelReady) {
    await LocalNotifications.createChannel({ id: CHANNEL_ID, name: 'Fine recupero', importance: 3, visibility: 1, vibration: true });
    channelReady = true;
  }
  await LocalNotifications.schedule({
    notifications: [{
      id: NOTIFICATION_ID,
      title: 'Recupero finito',
      body: 'Inizia la prossima serie.',
      channelId: CHANNEL_ID,
      smallIcon: 'ic_stat_rest',
      autoCancel: true,
      schedule: { at: new Date(endsAt), allowWhileIdle: true },
    }],
  });
  return true;
}

// Replaces whatever is pending or showing with an alert at `endsAt`, or just clears it when null.
// Calls run in order, so a quick pause/resume can't leave a stale alarm behind.
export function syncRestNotification(endsAt) {
  const ios = window.webkit?.messageHandlers?.gymbroRest;
  if (ios) {
    ios.postMessage({ endsAt });
    return;
  }
  if (Capacitor.getPlatform() !== 'android') return;
  queue = queue.then(async () => {
    armed = false;
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.cancel({ notifications: [{ id: NOTIFICATION_ID }] });
    if (endsAt != null) armed = await schedule(LocalNotifications, endsAt);
  }).catch((err) => {
    armed = false;
    console.error('Rest notification failed:', err);
  });
}

// True when the notification is taking care of the sound, so the in-app chime must not double it.
export function isRestNotificationArmed() {
  return armed;
}
