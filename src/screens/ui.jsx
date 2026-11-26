import { useEffect, useRef } from 'react';
import pillStyle from './pillStyle';

// Building blocks shared by the screens: presentational only, like the screens themselves.

// `pct` (0–100) of a circle, drawn from 12 o'clock. `hot` paints it with the accent, else `color`.
export function Ring({ size, pct = 100, stroke = 7, color = 'var(--ok)', hot, dashed, label, children, style }) {
  const r = 50 - stroke / 2 - 1;
  const value = Math.max(0, Math.min(100, pct));
  const paint = hot ? 'var(--ac)' : color;
  return (
    <div style={{ position: 'relative', flex: 'none', width: size, height: size, ...style }}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" fill="none" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ display: 'block' }}>
        <g transform="rotate(-90 50 50)">
          {dashed
            ? <circle cx="50" cy="50" r={r} stroke="var(--ruleS)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray="1 7" />
            : <circle cx="50" cy="50" r={r} stroke="var(--track)" strokeWidth={stroke} />}
          {!dashed && (
            <circle
              cx="50" cy="50" r={r} pathLength="100" stroke={paint} strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={value >= 100 ? undefined : value + ' 100'}
            />
          )}
        </g>
      </svg>
      {children && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          {children}
        </div>
      )}
    </div>
  );
}

// Weeks can grow without limit on a repeating program: the strip scrolls sideways, kept centered on the selected one.
export function WeekStrip({ weeks }) {
  const ref = useRef(null);
  const selected = weeks.findIndex((w) => w.isSelected);
  useEffect(() => {
    const el = ref.current;
    const chip = el && el.children[selected];
    if (chip) el.scrollLeft = chip.offsetLeft - (el.clientWidth - chip.offsetWidth) / 2;
  }, [selected]);
  return (
    <div ref={ref} className="no-scrollbar" style={{ position: 'relative', height: 44, flex: 'none', display: 'flex', gap: 6, overflowX: 'auto' }}>
      {weeks.map((w) => (
        <button
          key={w.key}
          onClick={w.onClick}
          style={{
            flex: '1 0 auto', padding: '0 14px', borderRadius: 22, lineHeight: 1.1, whiteSpace: 'nowrap',
            border: w.isSelected ? 0 : '1px solid var(--ruleS)',
            background: w.isSelected ? 'var(--hot)' : 'transparent',
            color: w.isSelected ? 'var(--onHot)' : 'var(--mut)',
            fontWeight: w.isSelected ? 600 : 400, fontSize: w.sub ? 12 : 13,
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <span>{w.label}</span>
          {w.sub && <span style={{ fontSize: 10, fontWeight: w.isSelected ? 500 : 400 }}>{w.sub}</span>}
        </button>
      ))}
    </div>
  );
}

export function DayStrip({ days }) {
  return (
    <div style={{ height: 44, flex: 'none', display: 'flex', gap: 2, borderRadius: 22, background: 'var(--surf)' }}>
      {days.map((d) => (
        <button
          key={d.key}
          onClick={d.onClick}
          style={{
            flex: 1, minWidth: 0, border: 0, borderRadius: 22, fontSize: days.length > 4 ? 12.5 : 14, whiteSpace: 'nowrap',
            background: d.isSelected ? 'var(--acD)' : 'transparent',
            color: d.isSelected ? '#fff' : 'var(--mut)',
            fontWeight: d.isSelected ? 500 : 400,
          }}
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}

// Round −/+ button. `size` also scales the glyph.
export function StepButton({ onClick, label, children, size = 44, filled }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      style={{
        width: size, height: size, flex: 'none', borderRadius: '50%', lineHeight: 1,
        border: filled ? 0 : '1px solid var(--ruleS)',
        background: filled ? 'var(--surf3)' : 'transparent',
        color: 'var(--ink)', fontWeight: size > 50 ? 200 : 300, fontSize: size > 50 ? 30 : 22,
      }}
    >
      {children}
    </button>
  );
}

// Shown over every screen when the app could not save: what is logged now may be lost, so export.
export function StorageAlert({ onDismiss }) {
  return (
    <div role="alert" style={{ position: 'fixed', top: 'calc(env(safe-area-inset-top, 0px) + 8px)', left: 12, right: 12, zIndex: 60, maxWidth: 448, margin: '0 auto', borderRadius: 24, border: '1px solid var(--note)', background: 'var(--surf2)', boxShadow: '0 12px 30px rgba(0,0,0,.5)', padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1, fontSize: 12.5, lineHeight: '17px', textWrap: 'pretty' }}>
        <b style={{ color: 'var(--note)', fontWeight: 600 }}>Salvataggio non riuscito.</b> Questo dispositivo non riesce a salvare i dati (memoria piena?): quello che registri ora potrebbe andare perso. Salva un backup da Scheda → <i>Backup</i>.
      </div>
      <button onClick={onDismiss} style={{ flex: 'none', height: 36, padding: '0 14px', borderRadius: 18, border: '1px solid var(--note)', background: 'transparent', color: 'var(--note)', fontSize: 12, fontWeight: 600 }}>OK</button>
    </div>
  );
}

// Android: what to do with an exported file. The share sheet can't save to the phone when no app on
// it keeps files, so saving goes through the system "Save as" screen instead.
export function FileSheet({ name, error, onSave, onShare, onClose }) {
  const stop = (e) => e.stopPropagation();
  const btn = { height: 46, borderRadius: 23, fontSize: 13, letterSpacing: '.05em' };
  return (
    <div
      onClick={onClose}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(0,0,0,.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 14 }}
    >
      <div onClick={stop} role="dialog" aria-label="Esporta file" style={{ width: '100%', maxWidth: 448, borderRadius: 36, background: 'var(--surf)', boxShadow: '0 20px 50px rgba(0,0,0,.5)', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 26, fontWeight: 200 }}>Esporta file</div>
        <div style={{ fontSize: 13, lineHeight: '18px', color: 'var(--mut)', overflowWrap: 'anywhere' }}>{name}</div>
        <button onClick={onSave} style={{ ...btn, ...pillStyle(true) }}>SALVA SUL TELEFONO</button>
        <button onClick={onShare} style={{ ...btn, ...pillStyle(false) }}>CONDIVIDI</button>
        {error && <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--note)', padding: '0 6px', textWrap: 'pretty' }}>{error}</div>}
        <button onClick={onClose} style={{ ...btn, border: 0, background: 'transparent', color: 'var(--mut)' }}>ANNULLA</button>
      </div>
    </div>
  );
}
