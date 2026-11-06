// Keeps the screen on during a workout: through the native shell on iOS, where it is reliable in a
// web view, else through the Screen Wake Lock API, whose lock the browser drops whenever the page is
// hidden, so it is taken again on return. Where neither is available the screen just follows the system.
let wanted = false;
let lock = null;

async function acquire() {
  if (!navigator.wakeLock || lock || document.visibilityState !== 'visible') return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
    if (!wanted) lock.release();
  } catch {
    lock = null; // Refused, e.g. on low battery: not worth bothering the user.
  }
}

let listening = false;

export function setKeepAwake(on) {
  wanted = on;
  const native = window.webkit?.messageHandlers?.gymbroScreen;
  if (native) {
    native.postMessage({ awake: on });
    return;
  }
  if (!listening) {
    listening = true;
    document.addEventListener('visibilitychange', () => { if (wanted) acquire(); });
  }
  if (on) acquire();
  else if (lock) lock.release();
}
