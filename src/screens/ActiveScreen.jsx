import { useEffect, useState } from 'react';
import { BackIcon, NoteIcon, ResetIcon } from '../icons';

const statCell = (border) => ({
  flex: 1, padding: '9px 0 10px 12px', borderRight: border ? '2px solid var(--rule)' : 'none',
});
const statLabel = { fontSize: 9, fontWeight: 600, letterSpacing: '.16em', color: 'var(--mut)' };
const statValue = { fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 22, fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 };

const stepBtn = { width: 58, height: 62, flex: 'none', border: '2px solid var(--ruleS)', background: 'transparent', color: 'var(--ink)', cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' };

// Load in kg, typed directly (decimal keypad); commits on blur/Enter. Blank means no load.
function KgInput({ value, onCommit, style }) {
  return (
    <input
      key={String(value)}
      type="text"
      inputMode="decimal"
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
        fontFamily: 'var(--font-heading)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', padding: 0, ...style,
      }}
    />
  );
}

const loadStepBtn = { ...stepBtn, height: 48, fontSize: 22 };

function LoadRow({ row, incLoad, decLoad, setLoad }) {
  return (
    <div style={{ display: 'flex', alignItems: 'stretch', gap: 8, marginBottom: 8 }}>
      <button onClick={decLoad} style={loadStepBtn}>−</button>
      <div style={{ flex: 1, height: 48, border: '2px solid ' + (row.loadChanged ? 'var(--acD)' : 'var(--rule)'), display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
        <KgInput value={row.load} onCommit={setLoad} style={{ width: 96, fontSize: 28, lineHeight: 1 }} />
        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>KG</span>
      </div>
      <button onClick={incLoad} style={loadStepBtn}>+</button>
    </div>
  );
}

function RirRow({ row, setRir }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: row.isLogged ? 8 : 10 }}>
      <div style={{ height: 46, minWidth: 60, padding: '0 12px', border: '2px solid var(--rule)', color: 'var(--mut)', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, letterSpacing: '.1em', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {row.rirLabel}
      </div>
      <div style={{ display: 'flex', gap: 4, flex: 1 }}>
        {[0, 1, 2, 3, 4, 5, 6].map((v) => (
          <button
            key={v}
            onClick={() => setRir(v)}
            style={{
              flex: 1, height: 46, cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800,
              fontSize: 15, fontVariantNumeric: 'tabular-nums',
              border: '2px solid ' + (v === row.rir ? 'var(--ac)' : 'var(--rule)'),
              background: v === row.rir ? 'var(--ac)' : 'transparent',
              color: v === row.rir ? '#fff' : 'var(--mut)',
            }}
          >
            {v}
          </button>
        ))}
      </div>
    </div>
  );
}

function NoteLine({ text }) {
  if (!text) return null;
  return <div style={{ marginTop: 8, fontSize: 12, color: 'var(--acL)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{text}</div>;
}

function SetRow({ row, inc, dec, setRir, incLoad, decLoad, setLoad }) {
  if (row.isActive) {
    return (
      <div style={{ borderBottom: '2px solid var(--ruleS)', background: 'var(--surf)', padding: '12px 16px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, letterSpacing: '.14em', color: 'var(--acL)' }}>SET {row.no} · NOW</span>
          <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.04em', color: 'var(--mut)', fontVariantNumeric: 'tabular-nums' }}>TARGET {row.targetText}</span>
        </div>
        <LoadRow row={row} incLoad={incLoad} decLoad={decLoad} setLoad={setLoad} />
        <div style={{ display: 'flex', alignItems: 'stretch', gap: 8 }}>
          <button onClick={dec} style={stepBtn}>−</button>
          <div style={{ flex: 1, height: 62, border: '2px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 40, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{row.actual}</span>
            <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>REPS</span>
          </div>
          <button onClick={inc} style={stepBtn}>+</button>
        </div>
        <RirRow row={row} setRir={setRir} />
        <NoteLine text={row.note} />
      </div>
    );
  }
  if (row.isLogged) {
    return (
      <div style={{ borderBottom: '2px solid var(--rule)', padding: '11px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>
              <span>SET {row.no} · LOGGED ·</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 24, padding: '0 6px', border: '2px solid ' + (row.loadChanged ? 'var(--acD)' : 'var(--rule)') }}>
                <KgInput value={row.load} onCommit={setLoad} style={{ width: 48, fontSize: 16 }} />
                <span>KG</span>
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--mut)', fontVariantNumeric: 'tabular-nums', letterSpacing: '.03em', marginTop: 2, whiteSpace: 'nowrap' }}>TARGET {row.targetText}</div>
          </div>
          {row.short && (
            <span style={{ flex: 'none', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, color: 'var(--acL)', border: '2px solid var(--acD)', padding: '2px 5px', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
              {row.delta}
            </span>
          )}
          <button onClick={dec} style={{ width: 44, height: 44, flex: 'none', border: '2px solid var(--rule)', background: 'transparent', color: 'var(--mut)', cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 20 }}>−</button>
          <div style={{ width: 54, textAlign: 'center', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 30, fontVariantNumeric: 'tabular-nums', lineHeight: 1, flex: 'none' }}>
            <span style={{ color: row.short ? '#ff563c' : '#f3f2f2' }}>{row.actual}</span>
          </div>
          <button onClick={inc} style={{ width: 44, height: 44, flex: 'none', border: '2px solid var(--rule)', background: 'transparent', color: 'var(--mut)', cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 20 }}>+</button>
        </div>
        <RirRow row={row} setRir={setRir} />
        <NoteLine text={row.note} />
      </div>
    );
  }
  return (
    <div style={{ borderBottom: '2px solid var(--rule)', padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12, opacity: .55 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>SET {row.no}</div>
        <div style={{ fontSize: 12, color: 'var(--mut)', fontVariantNumeric: 'tabular-nums', letterSpacing: '.03em', marginTop: 2 }}>TARGET {row.targetText}</div>
      </div>
      <div style={{ width: 54, textAlign: 'center', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 26, color: 'var(--mut2)', flex: 'none' }}>—</div>
    </div>
  );
}

const smallBtn = { width: 36, height: 36, flex: 'none', border: '2px solid var(--rule)', background: 'transparent', color: 'var(--mut)', cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16, padding: 0 };

// Warm-up sets: free-form load and reps, recorded as soon as added, never counted as working sets.
function Warmups({ warmups, addWarmup, updateWarmup, removeWarmup }) {
  return (
    <div style={{ borderBottom: '2px solid var(--rule)', padding: '10px 16px' }}>
      {warmups.map((w, k) => (
        <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <span style={{ width: 26, flex: 'none', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, color: 'var(--mut)' }}>A{k + 1}</span>
          <span style={{ flex: 1, minWidth: 0, height: 36, border: '2px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <KgInput value={w.load} onCommit={(v) => updateWarmup(k, { load: v })} style={{ width: 54, fontSize: 18 }} />
            <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>KG</span>
          </span>
          <button onClick={() => updateWarmup(k, { reps: Math.max(0, w.reps - 1) })} style={smallBtn}>−</button>
          <span style={{ width: 28, flex: 'none', textAlign: 'center', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 18, fontVariantNumeric: 'tabular-nums' }}>{w.reps}</span>
          <button onClick={() => updateWarmup(k, { reps: Math.min(50, w.reps + 1) })} style={smallBtn}>+</button>
          <button onClick={() => removeWarmup(k)} aria-label="Rimuovi" style={{ ...smallBtn, border: 0 }}>×</button>
        </div>
      ))}
      <button
        onClick={addWarmup}
        style={{ width: '100%', height: 36, border: '2px dashed var(--rule)', background: 'transparent', color: 'var(--mut)', cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 11, letterSpacing: '.1em' }}
      >
        + AVVICINAMENTO
      </button>
    </div>
  );
}

// Notes per set, written to the Note column of the xlsx Log on export.
function NotesModal({ setRows, defaultSetNo, onSave, onClose }) {
  const [no, setNo] = useState(defaultSetNo);
  const [texts, setTexts] = useState(() => Object.fromEntries(setRows.map((r) => [r.no, r.note])));
  const stop = (e) => e.stopPropagation();
  const btn = { flex: 1, height: 46, cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 13, letterSpacing: '.08em' };
  return (
    <div
      onClick={onClose}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,.7)', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '12vh 16px 0' }}
    >
      <div onClick={stop} style={{ width: '100%', maxWidth: 448, background: 'var(--surf)', border: '2px solid var(--ruleS)', padding: 16 }}>
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 20, marginBottom: 12 }}>NOTE</div>
        <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
          {setRows.map((r) => (
            <button
              key={r.no}
              onClick={() => setNo(r.no)}
              style={{
                flex: 1, height: 38, cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12,
                border: '2px solid ' + (r.no === no ? 'var(--ac)' : 'var(--rule)'),
                background: r.no === no ? 'var(--ac)' : 'transparent',
                color: r.no === no ? '#fff' : (texts[r.no] || '').trim() ? 'var(--acL)' : 'var(--mut)',
              }}
            >
              SET {r.no}
            </button>
          ))}
        </div>
        <textarea
          key={no}
          autoFocus
          value={texts[no] || ''}
          onChange={(e) => setTexts((prev) => ({ ...prev, [no]: e.target.value }))}
          rows={4}
          placeholder={'Nota per il set ' + no}
          style={{ display: 'block', width: '100%', resize: 'none', padding: 10, border: '2px solid var(--rule)', outline: 'none', background: 'var(--bg)', color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: 16 }}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button onClick={onClose} style={{ ...btn, border: '2px solid var(--rule)', background: 'transparent', color: 'var(--mut)' }}>ANNULLA</button>
          <button onClick={() => { onSave(texts); onClose(); }} style={{ ...btn, border: 0, background: 'var(--ac)', color: '#fff' }}>SALVA</button>
        </div>
      </div>
    </div>
  );
}

// Undo the last logged set (one tap) or wipe every set of this exercise (tap twice within 3s).
function ExerciseActions({ undoLastSet, resetExercise }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);

  const btn = {
    flex: 1, height: 48, cursor: 'pointer', background: 'transparent', border: '2px solid var(--rule)', color: 'var(--mut)',
    fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, letterSpacing: '.08em',
  };
  return (
    <div style={{ display: 'flex', gap: 8, padding: '14px 16px 18px' }}>
      <button onClick={undoLastSet} style={btn}>UNDO LAST SET</button>
      <button
        onClick={() => { if (armed) { setArmed(false); resetExercise(); } else setArmed(true); }}
        style={armed ? { ...btn, background: '#ff563c', borderColor: '#ff563c', color: '#fff' } : btn}
      >
        {armed ? 'TAP AGAIN TO RESET' : 'RESET EXERCISE'}
      </button>
    </div>
  );
}

export default function ActiveScreen({
  ex, setRows, nextSetNo, timer, goToday, startRest, toggleRest, resetRest,
  inc, dec, setRir, incLoad, decLoad, setLoad, hasLoggedSets, undoLastSet, resetExercise,
  toggleSkip, defaultNoteSetNo, saveNotes, warmups, addWarmup, updateWarmup, removeWarmup,
}) {
  const [notesOpen, setNotesOpen] = useState(false);
  const hasNotes = setRows.some((r) => r.note);
  const allLogged = setRows.every((r) => r.isLogged);
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', padding: '20px 14px 0' }}>
        <button onClick={goToday} style={{ width: 44, height: 44, flex: 'none', border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', padding: 0 }}>
          <BackIcon />
        </button>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 34, lineHeight: .98, letterSpacing: '-.025em' }}>{ex.name}</div>
          {ex.isInProgress && (
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--acL)', marginTop: 6 }}>IN PROGRESS</div>
          )}
          {ex.isSkipped && (
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)', marginTop: 6 }}>SKIPPED</div>
          )}
        </div>
        <div style={{ width: 44, flex: 'none' }} />
      </div>

      <div style={{ padding: '2px 20px 14px', textAlign: 'center' }}>
        <div style={{ fontSize: 13, color: 'var(--acL)', textWrap: 'pretty' }}>{ex.note}</div>
      </div>

      <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)', padding: '0 20px 6px' }}>OBBIETTIVO</div>

      <div style={{ display: 'flex', borderTop: '2px solid var(--ruleS)', borderBottom: '2px solid var(--ruleS)' }}>
        <div style={{ flex: 1, padding: '9px 0 10px 20px', borderRight: '2px solid var(--rule)' }}>
          <div style={statLabel}>SETS</div>
          <div style={statValue}>{ex.setCount}</div>
        </div>
        <div style={statCell(true)}>
          <div style={statLabel}>REPS</div>
          <div style={statValue}>{ex.repRange}</div>
        </div>
        <div style={{ ...statCell(true), flex: 1.4 }}>
          <div style={statLabel}>LOAD KG</div>
          <div style={statValue}>{ex.loadRange}</div>
        </div>
        <div style={statCell(false)}>
          <div style={statLabel}>RIR</div>
          <div style={statValue}>{ex.rirRange}</div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        <Warmups warmups={warmups} addWarmup={addWarmup} updateWarmup={updateWarmup} removeWarmup={removeWarmup} />
        {setRows.map((row) => (
          <SetRow
            key={row.no}
            row={row}
            inc={() => inc(row.no)}
            dec={() => dec(row.no)}
            setRir={(v) => setRir(row.no, v)}
            incLoad={() => incLoad(row.no)}
            decLoad={() => decLoad(row.no)}
            setLoad={(v) => setLoad(row.no, v)}
          />
        ))}
        {hasLoggedSets && <ExerciseActions key={ex.name} undoLastSet={undoLastSet} resetExercise={resetExercise} />}
        {(!allLogged || ex.isSkipped) && (
          <div style={{ padding: hasLoggedSets ? '0 16px 18px' : '14px 16px 18px' }}>
            <button
              onClick={toggleSkip}
              style={{
                height: 36, padding: '0 14px', cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 11, letterSpacing: '.08em',
                border: '2px solid ' + (ex.isSkipped ? 'var(--acL)' : 'var(--rule)'),
                background: ex.isSkipped ? 'var(--acL)' : 'transparent',
                color: ex.isSkipped ? '#fff' : 'var(--mut)',
              }}
            >
              {ex.isSkipped ? 'SKIPPED — TAP TO UNDO' : 'SKIP EXERCISE'}
            </button>
          </div>
        )}
        <div style={{ height: 64 }} />
        <div style={{ position: 'sticky', bottom: 14, height: 0, display: 'flex', justifyContent: 'flex-end', paddingRight: 14 }}>
          <button
            onClick={() => setNotesOpen(true)}
            aria-label="Note"
            style={{ position: 'absolute', bottom: 0, width: 52, height: 52, border: hasNotes ? 0 : '2px solid var(--ruleS)', borderRadius: '50%', background: hasNotes ? 'var(--ac)' : 'var(--surf2)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 14px rgba(0,0,0,.6)' }}
          >
            <NoteIcon />
          </button>
        </div>
      </div>

      <div style={{ borderTop: '2px solid var(--ruleS)', background: 'var(--bg)' }}>
        {timer.isSuggest && (
          <button
            onClick={startRest}
            style={{ width: '100%', height: 92, border: 0, color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', animation: 'restPulse 1.6s ease-in-out infinite' }}
          >
            <span style={{ textAlign: 'left' }}>
              <span style={{ display: 'block', fontSize: 11, fontWeight: 600, letterSpacing: '.16em', opacity: .85 }}>SET LOGGED — TAP TO START REST</span>
              <span style={{ display: 'block', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 26, letterSpacing: '-.01em', marginTop: 2 }}>START REST</span>
            </span>
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 40, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{timer.label}</span>
          </button>
        )}
        {timer.isIdle && (
          <button
            onClick={startRest}
            style={{ width: '100%', height: 92, border: 0, background: 'var(--bg)', color: 'var(--ink)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px' }}
          >
            <span style={{ textAlign: 'left' }}>
              <span style={{ display: 'block', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 26, letterSpacing: '-.01em' }}>START REST</span>
            </span>
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 40, fontVariantNumeric: 'tabular-nums', lineHeight: 1, color: 'var(--mut)' }}>{timer.label}</span>
          </button>
        )}
        {timer.isCounting && (
          <div>
            <div style={{ height: 4, background: 'var(--surf2)' }}>
              <div style={{ width: timer.pct + '%', height: '100%', background: 'var(--ac)' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'stretch', height: 88 }}>
              <button onClick={toggleRest} style={{ flex: 1, border: 0, background: 'transparent', color: 'var(--ink)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, padding: '0 0 0 20px', textAlign: 'left' }}>
                <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 52, fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>{timer.label}</span>
                <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--acL)' }}>{timer.hint}</span>
              </button>
              <button onClick={resetRest} style={{ width: 72, flex: 'none', border: 0, borderLeft: '2px solid var(--rule)', background: 'transparent', color: 'var(--mut)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ResetIcon />
              </button>
            </div>
          </div>
        )}
        {timer.isDone && (
          <button
            onClick={resetRest}
            style={{ width: '100%', height: 92, border: 0, borderTop: '2px solid var(--ac)', background: 'var(--surf)', color: 'var(--ink)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px' }}
          >
            <span style={{ textAlign: 'left' }}>
              <span style={{ display: 'block', fontSize: 11, fontWeight: 600, letterSpacing: '.16em', color: 'var(--acL)' }}>REST COMPLETE</span>
              <span style={{ display: 'block', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 26, marginTop: 2 }}>GO — SET {nextSetNo}</span>
            </span>
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 40, fontVariantNumeric: 'tabular-nums', color: 'var(--acL)' }}>0:00</span>
          </button>
        )}
      </div>
      {notesOpen && <NotesModal setRows={setRows} defaultSetNo={defaultNoteSetNo} onSave={saveNotes} onClose={() => setNotesOpen(false)} />}
    </div>
  );
}
