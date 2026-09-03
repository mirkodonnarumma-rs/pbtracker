import { useState } from 'react';
import { ChevronRightIcon } from '../icons';
import TabBar from './TabBar';

function HistoryEntry({ h }) {
  return (
    <div style={{ borderBottom: '2px solid var(--rule)' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '13px 20px 8px' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {h.dotColor && <span style={{ width: 9, height: 9, borderRadius: '50%', background: h.dotColor, flex: 'none' }} />}
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 15 }}>{h.label}</span>
        </span>
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)' }}>{h.date}</span>
      </div>
      <div style={{ display: 'flex', gap: 16, padding: '0 20px 14px', fontVariantNumeric: 'tabular-nums' }}>
        <span style={{ fontSize: 12, color: 'var(--mut)' }}>TARGET {h.target} REPS</span>
        <span style={{ fontSize: 12, fontWeight: 600 }}>ACTUAL {h.actual}</span>
        {h.short && <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, color: 'var(--acL)' }}>{h.delta}</span>}
      </div>
    </div>
  );
}

function WeekSection({ week, isOpen, onToggle }) {
  return (
    <div style={{ borderBottom: '2px solid var(--ruleS)' }}>
      <button
        onClick={onToggle}
        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', border: 0, background: 'var(--surf)', color: 'var(--ink)', cursor: 'pointer', textAlign: 'left' }}
      >
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16, letterSpacing: '-.01em' }}>{week.label}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)' }}>{week.entries.length} {week.entries.length === 1 ? 'DAY' : 'DAYS'}</span>
          <span style={{ display: 'flex', transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
            <ChevronRightIcon stroke="rgba(243,242,242,.5)" />
          </span>
        </span>
      </button>
      {isOpen && week.entries.map((h) => <HistoryEntry key={h.label} h={h} />)}
    </div>
  );
}

export default function HistoryScreen({ historyWeeks, pointerWeekKey, goToday, goProgram }) {
  const [expanded, setExpanded] = useState(() => new Set([pointerWeekKey]));
  const toggle = (key) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '8px 20px 12px' }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>TARGET VS ACTUAL</div>
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 34, lineHeight: 1, letterSpacing: '-.025em', marginTop: 6 }}>HISTORY</div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0, borderTop: '2px solid var(--ruleS)' }}>
        {historyWeeks.map((w) => (
          <WeekSection key={w.key} week={w} isOpen={expanded.has(w.key)} onToggle={() => toggle(w.key)} />
        ))}
        <div style={{ padding: '14px 20px 28px', fontSize: 12, color: 'var(--mut)', textWrap: 'pretty' }}>Red marks a set that fell short of the PT target — usually the last sets of a session.</div>
      </div>
      <TabBar screen="history" goToday={goToday} goProgram={goProgram} goHistory={() => {}} />
    </div>
  );
}
