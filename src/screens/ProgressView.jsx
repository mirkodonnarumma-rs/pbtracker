import { useState } from 'react';
import { ChevronRightIcon } from '../icons';

const MAX_POINTS = 16;

const dayMonth = (date) => date.split('-').reverse().slice(0, 2).join('/');
const fullDate = (date) => date.split('-').reverse().join('/');
const number = (v) => String(Math.round(v * 100) / 100);

function pointText(p, unit) {
  return (unit === 'kg' ? number(p.load) + ' kg × ' : '') + p.reps + (unit === 'kg' ? '' : ' reps');
}

// The y position of each point, in % from the top, with a margin so markers stay inside the plot.
function scale(points) {
  const values = points.map((p) => p.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo;
  return { lo, hi, y: (v) => (span === 0 ? 50 : 88 - ((v - lo) / span) * 76) };
}

function Chart({ points, unit, selected, onSelect }) {
  const { lo, hi, y } = scale(points);
  const x = (i) => (points.length === 1 ? 50 : 4 + (i / (points.length - 1)) * 92);
  const line = points.map((p, i) => x(i) + ',' + y(p.value)).join(' ');
  const levels = lo === hi ? [lo] : [hi, lo];
  return (
    <div style={{ flex: 1, minHeight: 120, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
        {levels.map((v) => (
          <div key={v} style={{ position: 'absolute', left: 0, right: 0, top: y(v) + '%', borderTop: '1px solid var(--hair)' }}>
            <span style={{ position: 'absolute', left: 0, bottom: 2, fontSize: 11, color: 'var(--mut)', fontVariantNumeric: 'tabular-nums' }}>{number(v)}</span>
          </div>
        ))}
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: x(selected) + '%', borderLeft: '1px solid var(--ruleS)' }} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'block' }}>
          {points.length > 1 && <polyline points={line} fill="none" stroke="var(--ac)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
        </svg>
        {points.map((p, i) => (
          <div
            key={p.date}
            style={{
              position: 'absolute', left: x(i) + '%', top: y(p.value) + '%', transform: 'translate(-50%, -50%)', borderRadius: '50%',
              width: i === selected ? 14 : 8, height: i === selected ? 14 : 8,
              background: i === selected ? 'var(--ac)' : 'var(--surf)', border: '2px solid var(--ac)', boxShadow: '0 0 0 2px var(--surf)',
            }}
          />
        ))}
        <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
          {points.map((p, i) => (
            <button
              key={p.date}
              onClick={() => onSelect(i)}
              aria-label={fullDate(p.date) + ': ' + pointText(p, unit)}
              aria-pressed={i === selected}
              style={{ flex: 1, minWidth: 0, border: 0, background: 'transparent' }}
            />
          ))}
        </div>
      </div>
      <div style={{ flex: 'none', display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--mut)', fontVariantNumeric: 'tabular-nums' }}>
        <span>{dayMonth(points[0].date)}</span>
        {points.length > 1 && <span>{dayMonth(points[points.length - 1].date)}</span>}
      </div>
    </div>
  );
}

function ExerciseProgress({ exercise }) {
  const points = exercise.points.slice(-MAX_POINTS);
  const [selected, setSelected] = useState(points.length - 1);
  const point = points[Math.min(selected, points.length - 1)];
  const first = points[0];
  const change = point.value - first.value;
  const recent = points.slice(-4).reverse();
  return (
    <div style={{ flex: 1, minHeight: 0, borderRadius: 30, background: 'var(--surf)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10, fontVariantNumeric: 'tabular-nums' }}>
      <div style={{ flex: 'none', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ fontSize: 30, fontWeight: 200, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{pointText(point, exercise.unit)}</span>
        <span style={{ fontSize: 12, color: 'var(--mut)', whiteSpace: 'nowrap' }}>{fullDate(point.date)}{point.rir == null ? '' : ' · RIR ' + point.rir}</span>
      </div>
      <div style={{ flex: 'none', fontSize: 12.5, lineHeight: '16px', color: 'var(--mut)' }}>
        {points.length === 1
          ? 'Serve almeno un\'altra sessione per vedere l\'andamento.'
          : point === first
            ? 'Prima sessione del grafico'
            : (change >= 0 ? '+' : '−') + number(Math.abs(change)) + ' ' + exercise.unit + ' dal ' + dayMonth(first.date)}
      </div>
      <Chart points={points} unit={exercise.unit} selected={Math.min(selected, points.length - 1)} onSelect={setSelected} />
      <div style={{ flex: 'none' }}>
        <div style={{ fontSize: 11, fontWeight: 400, letterSpacing: '.06em', color: 'var(--mut)', paddingBottom: 4 }}>
          {exercise.points.length > MAX_POINTS ? 'ULTIME SESSIONI · GRAFICO: ULTIME ' + MAX_POINTS : 'ULTIME SESSIONI'}
        </div>
        {recent.map((p) => (
          <div key={p.date} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '5px 0', borderTop: '1px solid var(--hair)', fontSize: 12.5 }}>
            <span style={{ color: 'var(--mut)' }}>{fullDate(p.date)}</span>
            <span>{pointText(p, exercise.unit)}{p.rir == null ? '' : ' · RIR ' + p.rir}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// `exercises` comes from progression.js. Opens on the one done most recently.
export default function ProgressView({ exercises }) {
  const withData = exercises.filter((e) => e.points.length > 0);
  const latest = withData.reduce((best, e) => {
    const date = e.points[e.points.length - 1].date;
    return !best || date > best.date ? { name: e.name, date } : best;
  }, null);
  const [name, setName] = useState(latest && latest.name);
  const exercise = withData.find((e) => e.name === name) || withData[0];

  if (!exercise) {
    return (
      <div style={{ flex: 'none', borderRadius: 26, border: '1px solid var(--rule)', padding: '14px 18px', fontSize: 13.5, color: 'var(--mut)', textWrap: 'pretty' }}>
        Nessun dato ancora. Registra qualche set per vedere come cresce ogni esercizio.
      </div>
    );
  }
  return (
    <>
      <div style={{ position: 'relative', height: 44, flex: 'none' }}>
        <select
          aria-label="Esercizio"
          value={exercise.name}
          onChange={(e) => setName(e.target.value)}
          style={{ width: '100%', height: '100%', border: 0, borderRadius: 22, outline: 'none', appearance: 'none', WebkitAppearance: 'none', background: 'var(--surf2)', color: 'var(--ink)', fontFamily: 'var(--font)', fontSize: 16, fontWeight: 400, padding: '0 40px 0 18px', textOverflow: 'ellipsis' }}
        >
          {withData.map((e) => <option key={e.name} value={e.name}>{e.name}</option>)}
        </select>
        <span style={{ position: 'absolute', right: 14, top: 13, transform: 'rotate(90deg)', pointerEvents: 'none', display: 'flex' }}>
          <ChevronRightIcon size={18} stroke="var(--mut)" strokeWidth={1.5} />
        </span>
      </div>
      <ExerciseProgress key={exercise.name} exercise={exercise} />
    </>
  );
}
