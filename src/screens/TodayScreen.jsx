import { CheckIcon, ChevronRightIcon } from '../icons';
import TabBar from './TabBar';

export default function TodayScreen({
  todayRows, doneCount, totalCount, weekNumberLabel, dayLabel, daySubLabel,
  weeksStrip, daysStrip, programComplete, isSkipped, onToggleSkip, goProgram, goHistory,
}) {
  const canSkip = doneCount < totalCount;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '8px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>POWERBUILDING · BLOCK A</div>
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.14em', color: 'var(--acL)', fontFamily: 'var(--font-heading)' }}>{weekNumberLabel}</div>
      </div>
      <div style={{ padding: '10px 20px 12px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ opacity: isSkipped ? .45 : 1, transition: 'opacity .15s' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 44, lineHeight: .92, letterSpacing: '-.025em' }}>{dayLabel}</div>
          <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)', marginTop: 8 }}>
            {isSkipped ? 'SKIPPED' : daySubLabel + ' · ' + doneCount + ' OF ' + totalCount + ' LOGGED'}
          </div>
        </div>
        {canSkip && (
          <button
            onClick={onToggleSkip}
            style={{
              flex: 'none', marginTop: 6, height: 32, padding: '0 12px', cursor: 'pointer',
              fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 11, letterSpacing: '.1em',
              border: '2px solid ' + (isSkipped ? 'var(--acL)' : 'var(--rule)'),
              background: isSkipped ? 'var(--acL)' : 'transparent',
              color: isSkipped ? '#fff' : 'var(--mut)',
            }}
          >
            {isSkipped ? 'SKIPPED' : 'SKIP DAY'}
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 2, padding: '0 20px 10px' }}>
        {weeksStrip.map((w) => (
          <div
            key={w.key}
            onClick={w.onClick}
            style={{
              flex: 1, height: 38, cursor: 'pointer',
              border: w.isSelected ? 'none' : '2px solid var(--rule)',
              background: w.isSelected ? 'var(--ac)' : 'transparent',
              display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 5,
            }}
          >
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, color: w.isSelected ? '#fff' : 'var(--mut2)' }}>{w.label}</span>
            {w.sub && <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.02em', color: 'var(--mut)' }}>{w.sub}</span>}
          </div>
        ))}
      </div>

      {daysStrip.length > 1 && (
        <div style={{ display: 'flex', gap: 2, padding: '0 20px 14px' }}>
          {daysStrip.map((d) => (
            <div
              key={d.key}
              onClick={d.onClick}
              style={{
                flex: 1, height: 28, cursor: 'pointer',
                border: d.isSelected ? 'none' : '2px solid var(--ruleS)',
                background: d.isSelected ? 'var(--acD)' : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 11, color: d.isSelected ? '#fff' : 'var(--mut2)' }}>{d.label}</span>
            </div>
          ))}
        </div>
      )}

      <div style={{ height: 2, background: 'var(--ruleS)' }} />
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0, opacity: isSkipped ? .45 : 1, transition: 'opacity .15s' }}>
        {todayRows.map((row) => {
          if (row.isDone) {
            return (
              <div key={row.idx} onClick={row.open} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 20px', cursor: row.open ? 'pointer' : 'default', borderBottom: '2px solid var(--rule)' }}>
                <div style={{ width: 26, height: 26, border: '2px solid var(--mut)', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CheckIcon />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16, color: 'var(--mut)' }}>{row.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--mut2)', fontVariantNumeric: 'tabular-nums', letterSpacing: '.04em', marginTop: 2 }}>{row.actual}</div>
                </div>
                {row.short && (
                  <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, color: 'var(--acL)', border: '2px solid var(--acD)', padding: '2px 6px', fontVariantNumeric: 'tabular-nums' }}>
                    {row.delta}
                  </span>
                )}
              </div>
            );
          }
          return (
            <div key={row.idx} onClick={row.open} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 20px', cursor: row.open ? 'pointer' : 'default', borderBottom: '2px solid var(--rule)' }}>
              <div style={{ width: 26, fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 13, color: 'var(--mut2)', flex: 'none' }}>{row.n}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16 }}>{row.name}</div>
                <div style={{ fontSize: 12, color: 'var(--mut)', fontVariantNumeric: 'tabular-nums', letterSpacing: '.04em', marginTop: 2 }}>{row.target}</div>
              </div>
              {row.open && <ChevronRightIcon />}
            </div>
          );
        })}
      </div>

      {programComplete && (
        <div style={{ borderTop: '2px solid var(--ruleS)', height: 74, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surf)' }}>
          <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 17, letterSpacing: '.1em', color: 'var(--mut)' }}>PROGRAM COMPLETE</span>
        </div>
      )}
      <TabBar screen="today" goToday={() => {}} goProgram={goProgram} goHistory={goHistory} />
    </div>
  );
}
