// End-of-rest chime, synthesized so there is no audio asset to ship. Browsers only let an AudioContext
// run after a user gesture, so primeRestSound() must be called from the tap that starts the timer.
let ctx = null;

export function primeRestSound() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === 'suspended') ctx.resume();
}

export async function playRestSound() {
  if (!ctx) return;
  if (ctx.state !== 'running') await ctx.resume().catch(() => {});
  [0, 0.22, 0.44].forEach((at, i) => {
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = i === 2 ? 1320 : 880;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.8, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.21);
  });
}
