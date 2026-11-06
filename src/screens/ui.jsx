import { useEffect, useId, useRef } from 'react';

// Building blocks shared by the screens: presentational only, like the screens themselves.

// `pct` (0–100) of a circle, drawn from 12 o'clock. `hot` paints it with the accent gradient, else `color`.
export function Ring({ size, pct = 100, stroke = 7, color = 'var(--ok)', hot, dashed, label, children, style }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const r = 50 - stroke / 2 - 1;
  const value = Math.max(0, Math.min(100, pct));
  const paint = hot ? 'url(#' + id + ')' : color;
  return (
    <div style={{ position: 'relative', flex: 'none', width: size, height: size, ...style }}>
      <svg viewBox="0 0 100 100" width="100%" height="100%" fill="none" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ display: 'block' }}>
        {hot && (
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ff3d81" />
              <stop offset="1" stopColor="#ff8a2b" />
            </linearGradient>
          </defs>
        )}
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
            flex: w.sub ? '1.4 0 62px' : '1 0 52px', borderRadius: 22, lineHeight: 1.1,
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
            flex: 1, minWidth: 0, border: 0, borderRadius: 22, fontSize: 14,
            background: d.isSelected ? 'var(--surf3)' : 'transparent',
            color: d.isSelected ? 'var(--ink)' : 'var(--mut)',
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
