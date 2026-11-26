import { useState } from 'react';
import { metTarget, num, setsSummary } from '../exercises';
import { ChevronRightIcon } from '../icons';
import { useBackClose } from '../backButton';

const MAX_POINTS = 16;

const dayMonth = (date) => date.split('-').reverse().slice(0, 2).join('/');
const fullDate = (date) => date.split('-').reverse().join('/');
const sign = (d) => (d > 0 ? '+' : '−');

function pointText(p, unit) {
  return unit === 'kg' ? num(p.load) + ' kg × ' + p.reps : p.reps + ' rip.';
}

// How `a` compares with an earlier session `b`: the load first, the reps when the load is the same.
function compare(a, b, unit) {
  const dl = unit === 'kg' ? a.load - b.load : 0;
  const dr = a.reps - b.reps;
  if (dl) return { text: sign(dl) + num(Math.abs(dl)) + ' kg', tone: dl > 0 ? 'up' : 'down' };
  if (dr) return { text: sign(dr) + Math.abs(dr) + ' rip.', tone: dr > 0 ? 'up' : 'down' };
  return { text: 'uguale', tone: 'same' };
}
const TONE = { up: 'var(--ok)', down: 'var(--note)', same: 'var(--mut)' };

// A session against the plan: the planned sets and the sets as done, both as 'serie × rip. @ kg · RIR'.
// Green when every planned set was done and reached its target, amber when not.
function versusPlan(p) {
  const doneText = setsSummary(p.done.map((d) => d.set));
  if (!p.plan) return { planText: null, doneText, color: 'var(--ink)' };
  const met = p.done.length >= p.plan.length && p.done.every((d) => metTarget(d.set, d.target));
  return { planText: setsSummary(p.plan), doneText, color: met ? 'var(--ok)' : 'var(--warn)' };
}

// An axis that reads in round numbers: 3–5 ticks at a step of 1, 2, 2.5 or 5 × 10ⁿ. A flat line gets one
// step of room on each side, so it sits in the middle instead of on an edge.
function axis(values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const niceStep = (raw) => {
    const mag = 10 ** Math.floor(Math.log10(raw));
    return [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  };
  let lo;
  let hi;
  let step;
  if (max === min) {
    step = niceStep(Math.max(max * 0.2, 1));
    lo = Math.max(0, min - step);
    hi = lo + 2 * step;
  } else {
    step = niceStep((max - min) / 3);
    lo = Math.floor(min / step) * step;
    hi = Math.ceil(max / step) * step;
  }
  const ticks = [];
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100);
  // % from the top of the plot; the top 14% stays free for the reps over each point.
  return { ticks, y: (v) => 14 + ((hi - v) / (hi - lo)) * 80 };
}

// Which dates get a label under the axis: all of them while they fit, else about five, always the last.
function labelled(n) {
  if (n <= 6) return () => true;
  const every = Math.ceil(n / 5);
  return (i) => i === n - 1 || (i % every === 0 && n - 1 - i >= every / 2);
}

function Chart({ points, unit, selected, onSelect }) {
  const { ticks, y } = axis(points.map((p) => p.value));
  const x = (i) => (points.length === 1 ? 50 : 6 + (i / (points.length - 1)) * 88);
  const line = points.map((p, i) => x(i) + ',' + y(p.value)).join(' ');
  const showLabel = labelled(points.length);
  const showReps = unit === 'kg' && points.length <= 8;
  const small = { fontSize: 10.5, color: 'var(--mut)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' };
  return (
    <div style={{ flex: '3 1 0', minHeight: 140, display: 'grid', gridTemplateColumns: '30px 1fr', gridTemplateRows: '1fr 18px', columnGap: 6 }}>
      <div style={{ position: 'relative' }}>
        <span style={{ ...small, position: 'absolute', top: 0, left: 0, letterSpacing: '.06em' }}>{unit === 'kg' ? 'KG' : 'RIP.'}</span>
        {ticks.map((v) => (
          <span key={v} style={{ ...small, position: 'absolute', right: 0, top: y(v) + '%', transform: 'translateY(-50%)' }}>{num(v)}</span>
        ))}
      </div>
      <div style={{ position: 'relative', minHeight: 0 }}>
        {ticks.map((v) => (
          <div key={v} style={{ position: 'absolute', left: 0, right: 0, top: y(v) + '%', borderTop: '1px solid var(--hair)' }} />
        ))}
        {selected >= 0 && <div style={{ position: 'absolute', top: '8%', bottom: 0, left: x(selected) + '%', borderLeft: '1px dashed var(--rule)' }} />}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'block' }}>
          {points.length > 1 && <polyline points={line} fill="none" stroke="var(--ac)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
        </svg>
        {points.map((p, i) => {
          const on = i === selected;
          return (
            <div key={p.date}>
              <div
                style={{
                  position: 'absolute', left: x(i) + '%', top: y(p.value) + '%', transform: 'translate(-50%, -50%)', borderRadius: '50%',
                  width: on ? 14 : 8, height: on ? 14 : 8,
                  background: on ? 'var(--ac)' : 'var(--surf)', border: '2px solid var(--ac)', boxShadow: '0 0 0 2px var(--surf)',
                }}
              />
              {(showReps || (unit === 'kg' && on)) && (
                <span style={{ ...small, position: 'absolute', left: x(i) + '%', top: y(p.value) + '%', transform: 'translate(-50%, -150%)', marginTop: -4, color: on ? 'var(--ink)' : 'var(--mut)', fontWeight: on ? 500 : 300 }}>
                  ×{p.reps}
                </span>
              )}
            </div>
          );
        })}
        <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
          {points.map((p, i) => (
            <button
              key={p.date}
              onClick={() => onSelect(p.date)}
              aria-label={fullDate(p.date) + ': ' + pointText(p, unit)}
              aria-pressed={i === selected}
              style={{ flex: 1, minWidth: 0, border: 0, background: 'transparent' }}
            />
          ))}
        </div>
      </div>
      <div />
      <div style={{ position: 'relative' }}>
        {points.map((p, i) => showLabel(i) && (
          <span
            key={p.date}
            style={{
              ...small, position: 'absolute', bottom: 0, left: x(i) + '%', transform: 'translateX(-50%)',
              color: i === selected ? 'var(--ink)' : 'var(--mut)', fontWeight: i === selected ? 500 : 300,
            }}
          >
            {dayMonth(p.date)}
          </span>
        ))}
      </div>
    </div>
  );
}

// Every session of the exercise, newest first: when and where, what the plan asked for and what was done.
const tag = { fontSize: 9.5, fontWeight: 300, letterSpacing: '.06em', color: 'var(--mut)', marginRight: 6 };

function SessionList({ points, selectedDate, onSelect }) {
  const rows = [...points].reverse();
  return (
    <div style={{ flex: '2 1 0', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 'none', display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 400, letterSpacing: '.06em', color: 'var(--mut)', paddingBottom: 4 }}>
        <span>SESSIONI</span>
        <span>{points.length}{points.length > MAX_POINTS ? ' · NEL GRAFICO LE ULTIME ' + MAX_POINTS : ''}</span>
      </div>
      <div className="no-scrollbar" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        {rows.map((p) => {
          const on = p.date === selectedDate;
          const { planText, doneText, color } = versusPlan(p);
          return (
            <button
              key={p.date}
              onClick={() => onSelect(p.date)}
              aria-pressed={on}
              style={{ width: '100%', border: 0, borderTop: '1px solid var(--hair)', background: on ? 'var(--surf2)' : 'transparent', borderRadius: on ? 12 : 0, padding: '5px 8px', display: 'flex', flexDirection: 'column', gap: 1, textAlign: 'left', fontVariantNumeric: 'tabular-nums' }}
            >
              <span style={{ width: '100%', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, lineHeight: '17px' }}>
                <span style={{ fontSize: 13, color: on ? 'var(--ink)' : 'var(--mut)', whiteSpace: 'nowrap' }}>{fullDate(p.date)}</span>
                <span style={{ flex: 'none', fontSize: 12.5, color: 'var(--mut)', whiteSpace: 'nowrap' }}>
                  <span style={tag}>PREVISTO</span>{planText || '—'}
                </span>
              </span>
              <span style={{ width: '100%', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, lineHeight: '17px' }}>
                <span style={{ minWidth: 0, fontSize: 11.5, color: 'var(--mut)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.where}</span>
                <span style={{ flex: 'none', fontSize: 12.5, fontWeight: 400, color, whiteSpace: 'nowrap' }}>
                  <span style={tag}>FATTO</span>{doneText}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ExerciseProgress({ exercise }) {
  const { unit } = exercise;
  const all = exercise.points;
  const points = all.slice(-MAX_POINTS);
  const [selectedDate, setSelectedDate] = useState(all[all.length - 1].date);
  const allIdx = Math.max(0, all.findIndex((p) => p.date === selectedDate));
  const point = all[allIdx];
  const first = all[0];
  const sinceFirst = compare(point, first, unit);
  return (
    <div style={{ flex: 1, minHeight: 0, borderRadius: 30, background: 'var(--surf)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10, fontVariantNumeric: 'tabular-nums' }}>
      <div style={{ flex: 'none' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 30, fontWeight: 200, lineHeight: 1.1, whiteSpace: 'nowrap' }}>{pointText(point, unit)}</span>
          <span style={{ fontSize: 12, color: 'var(--mut)', whiteSpace: 'nowrap' }}>{fullDate(point.date)}{point.rir == null ? '' : ' · RIR ' + point.rir}</span>
        </div>
        <div style={{ fontSize: 12.5, lineHeight: '16px', color: 'var(--mut)', marginTop: 4 }}>
          {all.length === 1
            ? 'Prima sessione: dalla prossima vedrai l\'andamento.'
            : point === first
              ? 'Prima sessione registrata'
              : (
                <>
                  <span style={{ color: TONE[sinceFirst.tone], fontWeight: 400 }}>
                    {sinceFirst.tone === 'same' ? 'Come' : sinceFirst.text + ' rispetto'}
                  </span>
                  {sinceFirst.tone === 'same' ? ' la prima sessione, il ' : ' alla prima sessione, il '}{dayMonth(first.date)}
                </>
              )}
        </div>
      </div>
      <Chart points={points} unit={unit} selected={points.indexOf(point)} onSelect={setSelectedDate} />
      <SessionList points={all} selectedDate={point.date} onSelect={setSelectedDate} />
    </div>
  );
}

function deltaOf(exercise) {
  const { points, unit } = exercise;
  if (points.length < 2) return null;
  const d = compare(points[points.length - 1], points[0], unit);
  return { text: d.tone === 'same' ? '±0' : d.text, color: TONE[d.tone] };
}

function Sparkline({ points }) {
  const pts = points.slice(-MAX_POINTS);
  if (pts.length < 2) return <span style={{ width: 44, flex: 'none' }} />;
  const { y } = axis(pts.map((p) => p.value));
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
          <div className="no-scrollbar" style={{ height: 44, flex: 'none', display: 'flex', gap: 2, borderRadius: 22, background: 'var(--surf2)', overflowX: 'auto' }}>
            {groups.map((g) => (
              <button
                key={g.key}
                onClick={() => setGroupKey(g.key)}
                aria-pressed={g.key === group.key}
                style={{
                  flex: '1 0 auto', padding: '0 12px', border: 0, borderRadius: 22, fontSize: 13.5, position: 'relative', whiteSpace: 'nowrap',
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
  useBackClose(picking, () => setPicking(false));
  const exercise = byName.get(name) || withData[0];

  if (!exercise) {
    return (
      <div style={{ flex: 'none', borderRadius: 26, border: '1px solid var(--rule)', padding: '14px 18px', fontSize: 13.5, color: 'var(--mut)', textWrap: 'pretty' }}>
        Nessun dato ancora. Registra qualche serie per vedere come cresce ogni esercizio.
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
            {(group ? group.label.toUpperCase() + ' · ' : '') + (idx + 1) + '/' + order.length + ' ▾'}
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
