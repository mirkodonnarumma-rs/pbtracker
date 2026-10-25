import { useState } from 'react';
import { ChevronRightIcon } from '../icons';
import TabBar from './TabBar';

// codeCell — dormant with the PROGRAM CODE section below (see body).
// const codeCell = { flex: 1, height: 52, border: '2px solid var(--ruleS)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 24 };
const weekCell = (now) => ({
  flex: '1 0 44px', height: 30, cursor: 'pointer', display: 'flex', alignItems: 'center', paddingLeft: 5,
  background: now ? 'var(--ac)' : 'var(--surf2)',
});

function DayAccordion({ day, isOpen, onToggle }) {
  return (
    <div style={{ borderBottom: '2px solid var(--rule)' }}>
      <button
        onClick={onToggle}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', cursor: 'pointer', border: 0, background: isOpen ? 'var(--surf)' : 'transparent', color: 'var(--ink)', textAlign: 'left' }}
      >
        <div style={{ width: 26, fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 13, color: 'var(--acL)' }}>{day.key}</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16 }}>{day.label}</div>
          <div style={{ fontSize: 12, color: 'var(--mut)' }}>{day.summary}</div>
        </div>
        <span style={{ display: 'flex', transform: isOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
          <ChevronRightIcon stroke="rgba(243,242,242,.5)" />
        </span>
      </button>
      {isOpen && (
        <div style={{ padding: '4px 20px 16px' }}>
          {day.programTable.map((p) => (
            <div key={p.name} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 14 }}>{p.name}</span>
                <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)' }}>REST {p.rest}</span>
              </div>
              <div style={{ display: 'flex', marginTop: 4, borderBottom: '2px solid var(--rule)', paddingBottom: 3, fontSize: 9, fontWeight: 600, letterSpacing: '.12em', color: 'var(--mut2)' }}>
                <span style={{ width: 44 }}>SET</span><span style={{ flex: 1 }}>REPS</span><span style={{ flex: 1 }}>LOAD</span><span style={{ width: 52 }}>RIR</span>
              </div>
              {p.rows.map((s) => (
                <div key={s.no} style={{ display: 'flex', padding: '6px 0', borderBottom: '2px solid var(--rule)', fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                  <span style={{ width: 44, color: 'var(--mut)' }}>{s.no}</span>
                  <span style={{ flex: 1, fontWeight: 600 }}>{s.reps}</span>
                  <span style={{ flex: 1, fontWeight: 600 }}>{s.load}</span>
                  <span style={{ width: 52, color: 'var(--acL)', fontWeight: 600 }}>{s.rir}</span>
                </div>
              ))}
              {p.varies && (
                <div style={{ fontSize: 10, color: 'var(--mut)', marginTop: 4, letterSpacing: '.04em' }}>Top set heavier, back-off sets at fixed RIR</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProgramScreen({
  programSummary, weeksStrip, trainingDays,
  onImportFile, importError, hasImportedProgram,
  onExportFile, exportError,
  goToday, goHistory,
}) {
  const [expandedDays, setExpandedDays] = useState(() => new Set());
  const toggleDay = (key) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        {/* PROGRAM CODE — dormant until PT-to-client code redemption ships.
        <div style={{ padding: '14px 20px 16px', borderBottom: '2px solid var(--rule)' }}>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)', marginBottom: 8 }}>PROGRAM CODE</div>
          <div style={{ display: 'flex', gap: 4 }}>
            {['T', 'R', '8', 'F', 'Q', '2'].map((c, i) => (
              <div key={i} style={codeCell}>{c}</div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 10 }}>
            <CheckIcon size={14} stroke="#ff563c" />
            <span style={{ fontSize: 12, color: 'var(--acL)', fontWeight: 600 }}>Redeemed 12 Aug · targets sync each week</span>
          </div>
        </div>
        */}

        <div style={{ padding: '20px 20px 18px', borderBottom: '2px solid var(--rule)' }}>
          <label
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52,
              border: '2px dashed var(--rule)', cursor: 'pointer',
              fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 13, letterSpacing: '.08em', color: 'var(--acL)',
            }}
          >
            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>
            {hasImportedProgram ? 'UPDATE PROGRAM' : 'UPLOAD PROGRAM'}
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => { if (e.target.files[0]) onImportFile(e.target.files[0]); e.target.value = ''; }}
              style={{ display: 'none' }}
            />
          </label>
          {importError && (
            <div style={{ marginTop: 8, fontSize: 12, color: '#ff563c', fontWeight: 600, textWrap: 'pretty' }}>{importError}</div>
          )}
          <button
            onClick={onExportFile}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: 52, width: '100%',
              marginTop: 10, border: '2px solid var(--rule)', cursor: 'pointer', background: 'transparent',
              fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 13, letterSpacing: '.08em', color: 'var(--acL)',
            }}
          >
            EXPORT UPDATED XLSX
          </button>
          {exportError && (
            <div style={{ marginTop: 8, fontSize: 12, color: '#ff563c', fontWeight: 600, textWrap: 'pretty' }}>{exportError}</div>
          )}
        </div>

        <div style={{ padding: '14px 20px 12px', borderBottom: '2px solid var(--rule)' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 22, letterSpacing: '-.02em' }}>{programSummary}</div>
          <div style={{ display: 'flex', gap: 2, marginTop: 12, overflowX: 'auto' }}>
            {weeksStrip.map((w) => (
              <div key={w.key} onClick={w.onClick} style={weekCell(w.isSelected)}>
                <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 11, color: w.isSelected ? '#fff' : 'var(--mut)' }}>{w.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ padding: '12px 20px 6px', fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>TARGETS FOR TRAINING DAYS</div>
        {trainingDays.map((d) => (
          <DayAccordion key={d.key} day={d} isOpen={expandedDays.has(d.key)} onToggle={() => toggleDay(d.key)} />
        ))}
      </div>
      <TabBar screen="program" goToday={goToday} goProgram={() => {}} goHistory={goHistory} />
    </div>
  );
}
