import { useEffect, useState } from 'react';
import { BackIcon, NoteIcon, ResetIcon } from '../icons';
import pillStyle from './pillStyle';
import { Ring, StepButton } from './ui';
import { useBackClose } from '../backButton';

const RIRS = [0, 1, 2, 3, 4, 5, 6];
const statLabel = { fontSize: 10, color: 'var(--mut)' };
const statValue = { fontSize: 16, lineHeight: '18px', fontWeight: 400, fontVariantNumeric: 'tabular-nums' };
const ringSize = 'min(148px, 19dvh)';

// Load in kg, typed directly (decimal keypad); commits on blur/Enter. Blank means no load.
function KgInput({ value, onCommit, style }) {
  return (
    <input
      key={String(value)}
      type="text"
      inputMode="decimal"
      aria-label="Carico in kg"
      defaultValue={value == null ? '' : String(value)}
      placeholder="—"
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => { if (e.key === 'Enter') e.target.blur(); }}
      onBlur={(e) => {
        const txt = e.target.value.trim().replace(',', '.');
        const v = txt === '' ? null : Number(txt);
        if (Number.isNaN(v)) { e.target.value = value == null ? '' : String(value); return; }
        if (v !== value) onCommit(v);
      }}
      style={{
        minWidth: 0, border: 0, outline: 'none', background: 'transparent', color: 'var(--ink)', textAlign: 'center',
        fontFamily: 'var(--font)', fontWeight: 300, fontVariantNumeric: 'tabular-nums', padding: 0, ...style,
      }}
    />
  );
}

function PanelHead({ left, leftColor, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, padding: '0 6px', flex: 'none' }}>
      <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.06em', color: leftColor, whiteSpace: 'nowrap' }}>{left}</span>
      <span style={{ fontSize: 12.5, color: 'var(--mut)', fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>{right}</span>
    </div>
  );
}

function LastTime({ row, date }) {
  if (!row.lastText) return null;
  return (
    <div style={{ flex: 'none', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, padding: '0 6px', fontVariantNumeric: 'tabular-nums' }}>
      <span style={{ fontSize: 11, fontWeight: 400, letterSpacing: '.04em', color: 'var(--mut)', whiteSpace: 'nowrap' }}>ULTIMA VOLTA{date && ' · ' + date}</span>
      <span style={{ fontSize: 13, fontWeight: 400, textAlign: 'right' }}>{row.lastText}</span>
    </div>
  );
}

function LoadRow({ row, incLoad, decLoad, setLoad }) {
  return (
    <div style={{ height: 52, flex: 'none', display: 'flex', alignItems: 'center', padding: '0 4px', borderRadius: 26, background: 'var(--surf2)', boxShadow: row.loadChanged ? 'inset 0 0 0 1.5px var(--acL)' : 'none' }}>
      <StepButton onClick={decLoad} label="Meno carico" filled>−</StepButton>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 4 }}>
        <KgInput value={row.load} onCommit={setLoad} style={{ width: 80, fontSize: 28, lineHeight: 1 }} />
        <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--mut)' }}>KG</span>
      </div>
      <StepButton onClick={incLoad} label="Più carico" filled>+</StepButton>
    </div>
  );
}

function RepsDial({ row, inc, dec }) {
  const short = row.isLogged && row.short;
  const paint = short ? { color: 'var(--warn)' } : { hot: true };
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px', flex: 'none' }}>
      <StepButton onClick={dec} label="Meno reps" size={64}>−</StepButton>
      <Ring size={ringSize} stroke={2.6} pct={(row.actual / Math.max(1, row.targetReps)) * 100} {...paint} label={row.actual + ' reps su ' + row.targetReps}>
        <div style={{ fontSize: 'min(72px, 9.5dvh)', fontWeight: 200, lineHeight: 1, fontVariantNumeric: 'tabular-nums', color: short ? 'var(--warn)' : 'var(--ink)' }}>{row.actual}</div>
        <div style={{ fontSize: 11, fontWeight: 400, letterSpacing: short ? 0 : '.08em', color: short ? 'var(--warn)' : 'var(--mut)' }}>{short ? row.delta + ' RIP.' : 'RIPETIZIONI'}</div>
      </Ring>
      <StepButton onClick={inc} label="Più reps" size={64}>+</StepButton>
    </div>
  );
}

function RirRow({ row, setRir }) {
  return (
    <div style={{ flex: 'none' }}>
      <div style={{ fontSize: 12, fontWeight: 400, color: 'var(--mut)', padding: '0 6px 4px' }}>{row.rirLabel}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        {RIRS.map((v) => {
          const on = v === row.rir;
          return (
            <button
              key={v}
              onClick={() => setRir(v)}
              aria-label={'RIR ' + v}
              style={{
                width: 44, height: 44, borderRadius: '50%', fontSize: 15, fontVariantNumeric: 'tabular-nums',
                border: on ? 0 : '1px solid var(--ruleS)',
                background: on ? 'var(--hot)' : 'transparent',
                color: on ? 'var(--onHot)' : 'var(--ink)',
                fontWeight: on ? 600 : 300,
              }}
            >
              {v}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const panelStyle = { flex: 1, minHeight: 0, overflowY: 'auto', borderRadius: 34, background: 'var(--surf)', padding: '12px 12px 10px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8 };

// The one selected set: the set to do next, or a logged one (still editable), or a later one (read only).
function SetPanel({ row, lastDate, inc, dec, setRir, incLoad, decLoad, setLoad }) {
  if (row.isUpcoming) {
    return (
      <div className="no-scrollbar" style={{ ...panelStyle, justifyContent: 'flex-start', gap: 24 }}>
        <PanelHead left={'SERIE ' + row.no} leftColor="var(--mut)" right={'OBIETTIVO ' + row.targetText} />
        <LastTime row={row} date={lastDate} />
        <Ring size={ringSize} stroke={1.6} dashed style={{ margin: 'auto' }}>
          <div style={{ fontSize: 'min(72px, 9.5dvh)', fontWeight: 200, lineHeight: 1, color: 'var(--mut)' }}>{row.actual}</div>
          <div style={{ fontSize: 11, fontWeight: 400, letterSpacing: '.08em', color: 'var(--mut)' }}>RIPETIZIONI</div>
        </Ring>
      </div>
    );
  }
  return (
    <div className="no-scrollbar" style={{ ...panelStyle, boxShadow: row.isLogged ? 'inset 0 0 0 1px var(--okLine)' : 'none' }}>
      <PanelHead
        left={'SERIE ' + row.no + (row.isLogged ? ' · REGISTRATA' : ' · ORA')}
        leftColor={row.isLogged ? 'var(--ok)' : 'var(--acL)'}
        right={'OBIETTIVO ' + row.targetText}
      />
      <LastTime row={row} date={lastDate} />
      <LoadRow row={row} incLoad={incLoad} decLoad={decLoad} setLoad={setLoad} />
      <RepsDial row={row} inc={inc} dec={dec} />
      <RirRow row={row} setRir={setRir} />
      {row.note && (
        <div style={{ flex: 'none', fontSize: 12.5, lineHeight: '16px', color: 'var(--note)', padding: '0 6px', overflowWrap: 'anywhere', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {row.note}
        </div>
      )}
    </div>
  );
}

// A warm-up: free-form load and reps, recorded as soon as added, never counted as a working set.
function WarmupPanel({ warmup, index, update, remove }) {
  return (
    <div className="no-scrollbar" style={{ ...panelStyle, justifyContent: 'flex-start', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 6, flex: 'none' }}>
        <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.06em' }}>AVVICINAMENTO A{index + 1}</span>
        <button onClick={remove} aria-label="Rimuovi" style={{ width: 44, height: 44, borderRadius: '50%', border: 0, background: 'var(--surf2)', fontSize: 22 }}>×</button>
      </div>
      <div style={{ height: 56, flex: 'none', borderRadius: 28, background: 'var(--surf2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <KgInput value={warmup.load} onCommit={(v) => update({ load: v })} style={{ width: 80, fontSize: 30 }} />
        <span style={{ fontSize: 11, fontWeight: 400, color: 'var(--mut)' }}>KG</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px', flex: 'none' }}>
        <StepButton onClick={() => update({ reps: Math.max(0, warmup.reps - 1) })} label="Meno reps" size={64}>−</StepButton>
        <Ring size={ringSize} stroke={1.6} dashed>
          <div style={{ fontSize: 'min(72px, 9.5dvh)', fontWeight: 200, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{warmup.reps}</div>
          <div style={{ fontSize: 11, fontWeight: 400, letterSpacing: '.08em', color: 'var(--mut)' }}>RIPETIZIONI</div>
        </Ring>
        <StepButton onClick={() => update({ reps: Math.min(50, warmup.reps + 1) })} label="Più reps" size={64}>+</StepButton>
      </div>
    </div>
  );
}

function Chip({ on, onClick, label, sub, tone, width, dashed, ariaLabel }) {
  const toneStyle = {
    ok: { background: 'var(--okTint)', color: 'var(--ok)', border: 0 },
    warn: { background: 'var(--warnTint)', color: 'var(--warn)', border: 0 },
    now: { background: 'transparent', color: 'var(--acL)', border: '1px solid var(--acL)' },
    plain: { background: 'transparent', color: 'var(--mut)', border: '1px solid var(--ruleS)' },
    add: { background: 'transparent', color: 'var(--ink)', border: '1px dashed var(--ruleS)' },
  }[tone];
  return (
    <button
      onClick={onClick}
      aria-label={ariaLabel}
      aria-pressed={on}
      style={{
        ...(on ? { background: 'var(--hot)', color: 'var(--onHot)', border: 0 } : toneStyle),
        flex: width ? 'none' : '1 0 62px', width, borderRadius: 25, lineHeight: 1.2,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        borderStyle: dashed ? 'dashed' : undefined,
      }}
    >
      <span style={{ fontSize: 12, fontWeight: on ? 600 : 500, whiteSpace: 'nowrap' }}>{label}</span>
      <span style={{ fontSize: 10.5, fontWeight: on ? 500 : 300, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{sub}</span>
    </button>
  );
}

// Notes per set, written to the Note column of the xlsx Log on export.
function NotesModal({ setRows, defaultSetNo, onSave, onClose }) {
  const [no, setNo] = useState(defaultSetNo);
  const [texts, setTexts] = useState(() => Object.fromEntries(setRows.map((r) => [r.no, r.note])));
  const stop = (e) => e.stopPropagation();
  const btn = { flex: 1, height: 46, borderRadius: 23, fontSize: 13, letterSpacing: '.05em' };
  return (
    <div
      onClick={onClose}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '16px 14px' }}
    >
      <div onClick={stop} style={{ width: '100%', maxWidth: 448, borderRadius: 36, background: 'var(--surf)', boxShadow: '0 20px 50px rgba(0,0,0,.5)', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 26, fontWeight: 200, paddingLeft: 4 }}>Note</div>
        <div style={{ display: 'flex', gap: 4 }}>
          {setRows.map((r) => {
            const on = r.no === no;
            const has = (texts[r.no] || '').trim();
            return (
              <button
                key={r.no}
                onClick={() => setNo(r.no)}
                style={{
                  flex: 1, height: 44, borderRadius: 22, fontSize: 12,
                  border: on ? 0 : '1px solid ' + (has ? 'var(--acLine)' : 'var(--ruleS)'),
                  background: on ? 'var(--hot)' : 'transparent',
                  color: on ? 'var(--onHot)' : has ? 'var(--acL)' : 'var(--mut)',
                  fontWeight: on ? 600 : has ? 500 : 400,
                }}
              >
                SERIE {r.no}
              </button>
            );
          })}
        </div>
        <textarea
          key={no}
          autoFocus
          value={texts[no] || ''}
          onChange={(e) => setTexts((prev) => ({ ...prev, [no]: e.target.value }))}
          rows={4}
          placeholder={'Nota per il set ' + no}
          style={{ display: 'block', width: '100%', resize: 'none', padding: '14px 16px', border: '1px solid var(--rule)', borderRadius: 24, outline: 'none', background: 'var(--bg)', color: 'var(--ink)', fontFamily: 'var(--font)', fontWeight: 300, fontSize: 16 }}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onClose} style={{ ...btn, ...pillStyle(false) }}>ANNULLA</button>
          <button onClick={() => { onSave(texts); onClose(); }} style={{ ...btn, ...pillStyle(true) }}>SALVA</button>
        </div>
      </div>
    </div>
  );
}

// Undo the last logged set (one tap) or wipe every set of this exercise (tap twice within 3s).
function ExerciseActions({ hasLoggedSets, undoLastSet, resetExercise, showSkip, isSkipped, toggleSkip }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  const btn = { flex: 1, minWidth: 0, padding: '0 6px', borderRadius: 22, fontSize: 11, lineHeight: '13px' };
  return (
    <div style={{ height: 44, flex: 'none', display: 'flex', gap: 6 }}>
      {hasLoggedSets && <button onClick={undoLastSet} style={{ ...btn, ...pillStyle(false) }}>ANNULLA ULTIMA SERIE</button>}
      {hasLoggedSets && (
        <button
          onClick={() => { if (armed) { setArmed(false); resetExercise(); } else setArmed(true); }}
          style={{ ...btn, ...pillStyle(armed) }}
        >
          {armed ? 'TOCCA ANCORA PER AZZERARE' : 'AZZERA ESERCIZIO'}
        </button>
      )}
      {showSkip && (
        <button onClick={toggleSkip} style={{ ...btn, ...pillStyle(isSkipped) }}>
          {isSkipped ? 'SALTATO — TOCCA PER ANNULLARE' : 'SALTA ESERCIZIO'}
        </button>
      )}
    </div>
  );
}

function RestBar({ timer, nextSetNo, startRest, toggleRest, resetRest }) {
  const box = { flex: 1, minWidth: 0, height: 72, borderRadius: 36, display: 'flex', alignItems: 'center' };
  const time = { fontVariantNumeric: 'tabular-nums', fontWeight: 200 };
  // One line each, never wrapping out of the bar on narrow phones (about 320 pt wide).
  const oneLine = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
  if (timer.isSuggest) {
    return (
      <button onClick={startRest} style={{ ...box, padding: '0 7px 0 18px', border: 0, background: 'var(--hot)', color: 'var(--onHot)', justifyContent: 'space-between', gap: 6, textAlign: 'left', animation: 'restPulse 1.6s ease-in-out infinite' }}>
        <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <span style={{ ...oneLine, fontSize: 9.5, fontWeight: 500, lineHeight: '12px' }}>SERIE REGISTRATA</span>
          <span style={{ ...oneLine, fontSize: 'clamp(15px, 4.6vw, 18px)', fontWeight: 500 }}>Avvia recupero</span>
        </span>
        <span style={{ ...time, height: 58, flex: 'none', padding: '0 clamp(9px, 3.5vw, 14px)', borderRadius: 29, background: 'rgba(0,0,0,.25)', color: '#fff', display: 'flex', alignItems: 'center', fontSize: 'clamp(22px, 6.6vw, 26px)' }}>{timer.label}</span>
      </button>
    );
  }
  if (timer.isCounting) {
    return (
      <div style={{ ...box, padding: '0 7px', gap: 6, background: timer.isPaused ? 'transparent' : 'var(--surf)', border: timer.isPaused ? '1px dashed var(--ruleS)' : 0 }}>
        <button onClick={toggleRest} style={{ flex: 1, minWidth: 0, height: 62, border: 0, background: 'transparent', display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left' }}>
          <Ring size={50} stroke={9} pct={timer.pct} hot={!timer.isPaused} color="var(--mut)" />
          <span style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <span style={{ ...time, fontSize: 30, lineHeight: 1 }}>{timer.label}</span>
            <span style={{ ...oneLine, fontSize: 10, fontWeight: 500, color: 'var(--acL)', marginTop: 2 }}>{timer.hint}</span>
          </span>
        </button>
        <button onClick={resetRest} aria-label="Azzera timer" style={{ width: 50, height: 50, flex: 'none', borderRadius: '50%', border: 0, background: 'var(--surf2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <ResetIcon size={20} strokeWidth={1.6} />
        </button>
      </div>
    );
  }
  if (timer.isDone) {
    return (
      <button onClick={resetRest} style={{ ...box, padding: '0 22px', border: 0, background: 'var(--surf)', boxShadow: 'inset 0 0 0 1.5px var(--ac)', justifyContent: 'space-between', textAlign: 'left' }}>
        <span style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 10, fontWeight: 500, color: 'var(--acL)' }}>RECUPERO FINITO</span>
          <span style={{ fontSize: 19, fontWeight: 400 }}>Vai — serie {nextSetNo}</span>
        </span>
        <span style={{ ...time, fontSize: 30, color: 'var(--acL)' }}>0:00</span>
      </button>
    );
  }
  return (
    <button onClick={startRest} style={{ ...box, padding: '0 6px 0 22px', border: '1px solid var(--ruleS)', background: 'var(--surf)', justifyContent: 'space-between' }}>
      <span style={{ fontSize: 18, fontWeight: 400 }}>Avvia recupero</span>
      <span style={{ ...time, height: 58, padding: '0 18px', borderRadius: 29, background: 'var(--surf2)', display: 'flex', alignItems: 'center', fontSize: 28 }}>{timer.label}</span>
    </button>
  );
}

export default function ActiveScreen({
  ex, setRows, nextSetNo, timer, goToday, startRest, toggleRest, resetRest,
  inc, dec, setRir, incLoad, decLoad, setLoad, hasLoggedSets, undoLastSet, resetExercise,
  toggleSkip, defaultNoteSetNo, saveNotes, warmups, addWarmup, updateWarmup, removeWarmup,
}) {
  const [notesOpen, setNotesOpen] = useState(false);
  useBackClose(notesOpen, () => setNotesOpen(false));
  // What the panel shows: { warm: k } or { no: setNumber }; null follows the set to do next.
  const [pick, setPick] = useState(null);
  const hasNotes = setRows.some((r) => r.note);
  const allLogged = setRows.every((r) => r.isLogged);

  const followed = setRows.find((r) => r.isActive) || setRows[setRows.length - 1];
  const pickedWarm = pick && pick.warm !== undefined && warmups[pick.warm] ? pick.warm : null;
  const row = (pick && pick.no !== undefined && setRows.find((r) => r.no === pick.no)) || followed;
  const logRir = (v) => {
    if (row.isActive) setPick(null); // Logging moves on to the next set.
    setRir(row.no, v);
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9, minHeight: 0, padding: '8px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 'none' }}>
        <button onClick={goToday} aria-label="Indietro" style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: 0, background: 'var(--surf)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <BackIcon size={20} stroke="var(--ink)" strokeWidth={1.5} />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: ex.name.length > 22 ? 20 : 26, fontWeight: 200, lineHeight: 1.1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{ex.name}</div>
          {ex.isInProgress && <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '.08em', color: 'var(--acL)' }}>IN CORSO</div>}
          {ex.isSkipped && <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '.08em', color: 'var(--mut)' }}>SALTATO</div>}
        </div>
      </div>
      {ex.note && <div style={{ flex: 'none', fontSize: 12.5, lineHeight: '16px', color: 'var(--note)', textWrap: 'pretty' }}>{ex.note}</div>}

      <div style={{ height: 46, flex: 'none', display: 'flex', alignItems: 'center', borderRadius: 23, background: 'var(--surf)', padding: '0 14px' }}>
        <div style={{ fontSize: 10, fontWeight: 400, letterSpacing: '.06em', color: 'var(--mut)', marginRight: 10 }}>OBIETTIVO</div>
        <div style={{ flex: 1, textAlign: 'center' }}><div style={statLabel}>SERIE</div><div style={statValue}>{ex.setCount}</div></div>
        <div style={{ flex: 1, textAlign: 'center' }}><div style={statLabel}>RIP.</div><div style={statValue}>{ex.repRange}</div></div>
        <div style={{ flex: 1.5, textAlign: 'center' }}><div style={statLabel}>CARICO KG</div><div style={{ ...statValue, whiteSpace: 'nowrap' }}>{ex.loadRange}</div></div>
        <div style={{ flex: 1, textAlign: 'center' }}><div style={statLabel}>RIR</div><div style={statValue}>{ex.rirRange}</div></div>
      </div>

      <div className="no-scrollbar" style={{ height: 50, flex: 'none', display: 'flex', gap: 5, overflowX: 'auto' }}>
        {warmups.map((w, k) => (
          <Chip
            key={'w' + k}
            width={58}
            tone="plain"
            on={pickedWarm === k}
            onClick={() => setPick({ warm: k })}
            label={'A' + (k + 1)}
            sub={(w.load == null ? '' : w.load + '×') + w.reps}
          />
        ))}
        <Chip
          width={58}
          tone="add"
          onClick={() => { setPick({ warm: warmups.length }); addWarmup(); }}
          label="+"
          sub="AVVIC."
          ariaLabel="Aggiungi avvicinamento"
        />
        {setRows.map((r) => (
          <Chip
            key={r.no}
            tone={r.isLogged ? (r.short ? 'warn' : 'ok') : r.isActive ? 'now' : 'plain'}
            on={pickedWarm === null && r.no === row.no}
            onClick={() => setPick(r.isActive ? null : { no: r.no })}
            label={'SERIE ' + r.no}
            sub={r.isLogged ? r.actual + (r.rir == null ? '' : ' · RIR ' + r.rir) : r.isActive ? 'ORA' : '—'}
          />
        ))}
      </div>

      {pickedWarm !== null ? (
        <WarmupPanel
          warmup={warmups[pickedWarm]}
          index={pickedWarm}
          update={(patch) => updateWarmup(pickedWarm, patch)}
          remove={() => { setPick(null); removeWarmup(pickedWarm); }}
        />
      ) : (
        <SetPanel
          row={row}
          lastDate={ex.lastDate}
          inc={() => inc(row.no)}
          dec={() => dec(row.no)}
          setRir={logRir}
          incLoad={() => incLoad(row.no)}
          decLoad={() => decLoad(row.no)}
          setLoad={(v) => setLoad(row.no, v)}
        />
      )}

      <ExerciseActions
        key={ex.name}
        hasLoggedSets={hasLoggedSets}
        undoLastSet={undoLastSet}
        resetExercise={resetExercise}
        showSkip={!allLogged || ex.isSkipped}
        isSkipped={ex.isSkipped}
        toggleSkip={toggleSkip}
      />

      <div style={{ height: 72, flex: 'none', display: 'flex', gap: 8 }}>
        <RestBar timer={timer} nextSetNo={nextSetNo} startRest={startRest} toggleRest={toggleRest} resetRest={resetRest} />
        <button
          onClick={() => setNotesOpen(true)}
          aria-label="Note"
          style={{ width: 72, height: 72, flex: 'none', borderRadius: '50%', border: hasNotes ? 0 : '1px solid var(--ruleS)', background: hasNotes ? 'var(--hot)' : 'var(--surf2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          <NoteIcon size={26} stroke={hasNotes ? 'var(--onHot)' : 'var(--ink)'} strokeWidth={1.6} />
        </button>
      </div>
      {notesOpen && <NotesModal setRows={setRows} defaultSetNo={defaultNoteSetNo} onSave={saveNotes} onClose={() => setNotesOpen(false)} />}
    </div>
  );
}
