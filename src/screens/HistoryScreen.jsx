import { useState } from 'react';
import { ChevronRightIcon } from '../icons';
import TabBar from './TabBar';

function HistoryEntry({ h }) {
  const [open, setOpen] = useState(false);
  const canExpand = h.exercises.some((ex) => ex.detail);
  return (
    <div style={{ borderBottom: '2px solid var(--rule)' }}>
      <div
        onClick={canExpand ? () => setOpen((o) => !o) : undefined}
        style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '13px 20px 8px', cursor: canExpand ? 'pointer' : 'default' }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {h.dotColor && <span style={{ width: 9, height: 9, borderRadius: '50%', background: h.dotColor, flex: 'none' }} />}
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 15 }}>{h.label}</span>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.1em', color: 'var(--mut)', border: '2px solid var(--rule)', padding: '1px 5px' }}>{h.sub}</span>
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)', fontVariantNumeric: 'tabular-nums' }}>{h.date}</span>
          {canExpand && (
            <span style={{ display: 'flex', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
              <ChevronRightIcon stroke="rgba(243,242,242,.5)" />
            </span>
          )}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 6, padding: '0 20px 14px', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
        {h.volumePct != null && (
          <>
            <span style={{ color: 'var(--mut)' }}>VOLUME</span>
            <span style={{ fontWeight: 700, color: h.volumePct <= 50 ? 'var(--acL)' : 'var(--ok)' }}>{h.volumePct}%</span>
          </>
        )}
        {h.status && h.status !== h.date && (
          <span style={{ color: 'var(--mut)' }}>{h.volumePct != null ? '· ' : ''}{h.status}</span>
        )}
      </div>
      {canExpand && open && (
        <div style={{ padding: '0 20px 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {h.exercises.map((ex) => (
            <div key={ex.name} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12 }}>
              <span style={{ color: ex.isDone ? 'var(--ink)' : 'var(--mut)' }}>{ex.name}</span>
              <span style={{ color: ex.isDone ? 'var(--ok)' : 'var(--acL)', fontWeight: 600, fontVariantNumeric: 'tabular-nums', flex: 'none', textAlign: 'right' }}>
                {ex.detail}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function GroupSection({ group, isOpen, onToggle }) {
  return (
    <div style={{ borderBottom: '2px solid var(--ruleS)' }}>
      <button
        onClick={onToggle}
        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', border: 0, background: 'var(--surf)', color: 'var(--ink)', cursor: 'pointer', textAlign: 'left' }}
      >
        <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16, letterSpacing: '-.01em' }}>{group.label}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)' }}>{group.entries.length} {group.entries.length === 1 ? 'DAY' : 'DAYS'}</span>
          <span style={{ display: 'flex', transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
            <ChevronRightIcon stroke="rgba(243,242,242,.5)" />
          </span>
        </span>
      </button>
      {isOpen && group.entries.map((h) => <HistoryEntry key={h.key} h={h} />)}
    </div>
  );
}

export default function HistoryScreen({ historyGroups, goToday, goProgram }) {
  const [expanded, setExpanded] = useState(() => new Set(historyGroups.length ? [historyGroups[0].key] : []));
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
        {historyGroups.length === 0 && (
          <div style={{ padding: '24px 20px', fontSize: 13, color: 'var(--mut)', textWrap: 'pretty' }}>
            Nessuna sessione ancora. Registra un giorno o importa una scheda con il foglio Log compilato.
          </div>
        )}
        {historyGroups.map((g) => (
          <GroupSection key={g.key} group={g} isOpen={expanded.has(g.key)} onToggle={() => toggle(g.key)} />
        ))}
      </div>
      <TabBar screen="history" goToday={goToday} goProgram={goProgram} goHistory={() => {}} />
    </div>
  );
}
