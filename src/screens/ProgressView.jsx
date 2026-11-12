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

function deltaOf(exercise) {
  const { points, unit } = exercise;
  if (points.length < 2) return null;
  const d = points[points.length - 1].value - points[0].value;
  return { text: (d > 0 ? '+' : d < 0 ? '−' : '±') + number(Math.abs(d)) + ' ' + unit, color: d > 0 ? 'var(--ok)' : d < 0 ? 'var(--note)' : 'var(--mut)' };
}

function Sparkline({ points }) {
  const pts = points.slice(-MAX_POINTS);
  if (pts.length < 2) return <span style={{ width: 44, flex: 'none' }} />;
  const { y } = scale(pts);
  const line = pts.map((p, i) => (i / (pts.length - 1)) * 100 + ',' + y(p.value)).join(' ');
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="44" height="20" aria-hidden="true" style={{ flex: 'none', display: 'block' }}>
      <polyline points={line} fill="none" stroke="var(--acL)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function PagerButton({ onClick, label, flip }) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      aria-label={label}
      style={{ width: 44, height: 44, flex: 'none', border: 0, borderRadius: '50%', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: onClick ? 1 : .3, transform: flip ? 'scaleX(-1)' : 'none' }}
    >
      <ChevronRightIcon size={18} stroke="var(--ink)" strokeWidth={1.5} />
    </button>
  );
}

// Every exercise with data, one program day at a time, so the list never outgrows the screen.
function PickerSheet({ groups, byName, current, onPick, onClose }) {
  const stop = (e) => e.stopPropagation();
  const [groupKey, setGroupKey] = useState((groups.find((g) => g.names.includes(current)) || groups[0]).key);
  const group = groups.find((g) => g.key === groupKey) || groups[0];
  return (
    <div
      onClick={onClose}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,.7)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}
    >
      <div onClick={stop} className="no-scrollbar" style={{ width: '100%', maxWidth: 480, maxHeight: '92%', overflowY: 'auto', borderRadius: '40px 40px 0 0', background: 'var(--surf)', padding: '18px 18px 22px', display: 'flex', flexDirection: 'column', gap: 12, fontVariantNumeric: 'tabular-nums' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 'none' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 400 }}>Esercizi</div>
            <div style={{ fontSize: 12, color: 'var(--mut)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{group.title.toUpperCase()}</div>
          </div>
          <button onClick={onClose} aria-label="Chiudi" style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: 0, background: 'var(--surf2)', fontSize: 22 }}>×</button>
        </div>
        {groups.length > 1 && (
          <div style={{ height: 44, flex: 'none', display: 'flex', gap: 2, borderRadius: 22, background: 'var(--surf2)' }}>
            {groups.map((g) => (
              <button
                key={g.key}
                onClick={() => setGroupKey(g.key)}
                aria-pressed={g.key === group.key}
                style={{
                  flex: 1, minWidth: 0, border: 0, borderRadius: 22, fontSize: 14, position: 'relative',
                  background: g.key === group.key ? 'var(--acD)' : 'transparent',
                  color: g.key === group.key ? '#fff' : 'var(--mut)',
                  fontWeight: g.key === group.key ? 500 : 400,
                }}
              >
                {g.label}
                {g.names.includes(current) && g.key !== group.key && <span style={{ position: 'absolute', left: '50%', bottom: 6, width: 4, height: 4, marginLeft: -2, borderRadius: '50%', background: 'var(--ac)' }} />}
              </button>
            ))}
          </div>
        )}
        <div>
          {group.names.map((name, i) => {
            const ex = byName.get(name);
            const last = ex.points[ex.points.length - 1];
            const delta = deltaOf(ex);
            const isCurrent = name === current;
            return (
              <button
                key={name}
                onClick={() => onPick(name)}
                aria-current={isCurrent}
                style={{ width: '100%', minHeight: 50, border: 0, borderTop: i === 0 ? 0 : '1px solid var(--hair)', background: 'transparent', display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0', textAlign: 'left' }}
              >
                <span style={{ width: 3, alignSelf: 'stretch', flex: 'none', borderRadius: 2, background: isCurrent ? 'var(--ac)' : 'transparent' }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 13.5, lineHeight: '17px', fontWeight: isCurrent ? 500 : 400, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
                  <span style={{ display: 'block', fontSize: 12, lineHeight: '16px', color: 'var(--mut)', whiteSpace: 'nowrap' }}>
                    {pointText(last, ex.unit)} · {dayMonth(last.date)}
                    {delta && <span style={{ color: delta.color }}> · {delta.text}</span>}
                  </span>
                </span>
                <Sparkline points={ex.points} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// `exercises` comes from progression.js, `groups` from its progressGroups. Opens on the one done most recently.
export default function ProgressView({ exercises, groups }) {
  const withData = exercises.filter((e) => e.points.length > 0);
  const byName = new Map(withData.map((e) => [e.name, e]));
  const latest = withData.reduce((best, e) => {
    const date = e.points[e.points.length - 1].date;
    return !best || date > best.date ? { name: e.name, date } : best;
  }, null);
  const [name, setName] = useState(latest && latest.name);
  const [picking, setPicking] = useState(false);
  const exercise = byName.get(name) || withData[0];

  if (!exercise) {
    return (
      <div style={{ flex: 'none', borderRadius: 26, border: '1px solid var(--rule)', padding: '14px 18px', fontSize: 13.5, color: 'var(--mut)', textWrap: 'pretty' }}>
        Nessun dato ancora. Registra qualche set per vedere come cresce ogni esercizio.
      </div>
    );
  }
  // Program order, each exercise once, for the ‹ › buttons.
  const order = [...new Set(groups.flatMap((g) => g.names))];
  const idx = order.indexOf(exercise.name);
  const group = groups.find((g) => g.names.includes(exercise.name));
  const step = (d) => (order[idx + d] ? () => setName(order[idx + d]) : null);
  return (
    <>
      <div style={{ height: 44, flex: 'none', display: 'flex', alignItems: 'center', borderRadius: 22, background: 'var(--surf2)' }}>
        <PagerButton flip label="Esercizio precedente" onClick={step(-1)} />
        <button
          onClick={() => setPicking(true)}
          aria-label={'Esercizio: ' + exercise.name + '. Scegli un altro esercizio'}
          style={{ flex: 1, minWidth: 0, height: 44, border: 0, background: 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1 }}
        >
          <span style={{ maxWidth: '100%', fontSize: 14, lineHeight: '17px', fontWeight: 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{exercise.name}</span>
          <span style={{ fontSize: 10, lineHeight: '12px', letterSpacing: '.06em', color: 'var(--mut)', fontVariantNumeric: 'tabular-nums' }}>
            {(group ? group.label + ' · ' : '') + (idx + 1) + '/' + order.length + ' ▾'}
          </span>
        </button>
        <PagerButton label="Esercizio successivo" onClick={step(1)} />
      </div>
      <ExerciseProgress key={exercise.name} exercise={exercise} />
      {picking && (
        <PickerSheet
          groups={groups}
          byName={byName}
          current={exercise.name}
          onPick={(n) => { setName(n); setPicking(false); }}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  );
}
