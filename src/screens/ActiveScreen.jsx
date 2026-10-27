import { useEffect, useRef, useState } from 'react';
import { BackIcon, ResetIcon } from '../icons';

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
      <div style={{ width: 92, flex: 'none' }} />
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

function SetRow({ row, inc, dec, log, setRir, incLoad, decLoad, setLoad }) {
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
          <button onClick={log} style={{ width: 92, height: 62, flex: 'none', border: 0, background: 'var(--ac)', color: '#fff', cursor: 'pointer', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 15, letterSpacing: '.04em', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>LOG</button>
        </div>
        <RirRow row={row} setRir={setRir} />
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

// Swipe right (from anywhere, once the gesture is clearly horizontal) to go back: the screen follows
// the finger and either slides out (past 1/4 of the width, or a quick flick) or snaps back.
function useSwipeBack(onBack) {
  const start = useRef(null);
  const [dx, setDx] = useState(0);
  const [animating, setAnimating] = useState(false);

  const onTouchStart = (e) => {
    if (animating || e.touches.length !== 1) return;
    const t = e.touches[0];
    start.current = { x: t.clientX, y: t.clientY, time: Date.now(), dir: null };
  };
  const onTouchMove = (e) => {
    const s = start.current;
    if (!s) return;
    const t = e.touches[0];
    const mx = t.clientX - s.x;
    const my = t.clientY - s.y;
    if (!s.dir) {
      if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      s.dir = mx > 0 && Math.abs(mx) > Math.abs(my) * 1.5 ? 'back' : 'other';
    }
    if (s.dir === 'back') setDx(Math.max(0, mx));
  };
  const onTouchEnd = (e) => {
    const s = start.current;
    start.current = null;
    if (!s || s.dir !== 'back') return;
    const width = e.currentTarget.offsetWidth;
    const mx = (e.changedTouches[0]?.clientX ?? s.x) - s.x;
    const fast = mx > 40 && mx / Math.max(1, Date.now() - s.time) > 0.5;
    setAnimating(true);
    if (mx > width / 4 || fast) {
      setDx(width);
      setTimeout(onBack, 180);
    } else {
      setDx(0);
      setTimeout(() => setAnimating(false), 180);
    }
  };

  const style = dx || animating
    ? { transform: `translateX(${dx}px)`, transition: animating ? 'transform .18s ease-out' : 'none' }
    : null;
  return { handlers: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: onTouchEnd }, style };
}

export default function ActiveScreen({
  ex, setRows, nextSetNo, timer, goToday, startRest, toggleRest, resetRest,
  inc, dec, log, setRir, incLoad, decLoad, setLoad, hasLoggedSets, undoLastSet, resetExercise,
}) {
  const swipe = useSwipeBack(goToday);
  return (
    <div {...swipe.handlers} style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, ...swipe.style }}>
      <div style={{ display: 'flex', alignItems: 'center', padding: '20px 14px 0' }}>
        <button onClick={goToday} style={{ width: 44, height: 44, flex: 'none', border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'flex-start', padding: 0 }}>
          <BackIcon />
        </button>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 34, lineHeight: .98, letterSpacing: '-.025em' }}>{ex.name}</div>
          {ex.isInProgress && (
            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--acL)', marginTop: 6 }}>IN PROGRESS</div>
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
        {setRows.map((row) => (
          <SetRow
            key={row.no}
            row={row}
            inc={() => inc(row.no)}
            dec={() => dec(row.no)}
            log={() => log(row.no)}
            setRir={(v) => setRir(row.no, v)}
            incLoad={() => incLoad(row.no)}
            decLoad={() => decLoad(row.no)}
            setLoad={(v) => setLoad(row.no, v)}
          />
        ))}
        {hasLoggedSets && <ExerciseActions key={ex.name} undoLastSet={undoLastSet} resetExercise={resetExercise} />}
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
    </div>
  );
}
