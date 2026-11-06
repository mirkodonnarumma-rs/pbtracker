import { useEffect, useState } from 'react';
import { primeRestSound, playRestSound } from './restSound';
import { syncRestNotification, isRestNotificationArmed } from './restNotification';

// The rest timer: idle → suggest → running ⇄ paused → done. setTimer is exposed for the moves that
// depend on the workout (offering a rest after logging a set, going back to idle on another exercise).
export default function useRestTimer(initial) {
  const [timer, setTimer] = useState(initial);

  useEffect(() => {
    // Counts against the end time, not ticks: timers are throttled while the app is in the background.
    const t = setInterval(() => {
      setTimer((prev) => {
        if (prev.status !== 'running') return prev;
        const r = Math.ceil((prev.endsAt - Date.now()) / 1000);
        if (r === prev.remaining) return prev;
        return { ...prev, remaining: Math.max(0, r), status: r <= 0 ? 'done' : 'running' };
      });
    }, 250);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (timer.status === 'running') syncRestNotification(timer.endsAt);
    else if (timer.status !== 'done') syncRestNotification(null);
    else if (!isRestNotificationArmed()) playRestSound();
  }, [timer.status, timer.endsAt]);

  function startRest() {
    primeRestSound();
    setTimer((t) => ({ ...t, status: 'running', endsAt: Date.now() + t.remaining * 1000 }));
  }

  function toggleRest() {
    if (timer.status === 'running') setTimer((t) => ({ ...t, status: 'paused' }));
    else startRest();
  }

  return { timer, setTimer, startRest, toggleRest };
}
