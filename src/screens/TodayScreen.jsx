import { CheckIcon, ChevronRightIcon, ArrowRightIcon } from '../icons';
import TabBar from './TabBar';

const weeks = [
  { k: 'W1' }, { k: 'W2' }, { k: 'W3', now: true }, { k: 'W4' }, { k: 'W5' },
  { k: 'W6', sub: 'DELOAD' }, { k: 'W7', sub: 'TEST' },
];

export default function TodayScreen({ todayRows, doneCount, currentName, continueSession, goProgram, goHistory }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '8px 20px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>POWERBUILDING · BLOCK A</div>
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.14em', color: 'var(--acL)', fontFamily: 'var(--font-heading)' }}>WEEK 3 / 7</div>
      </div>
      <div style={{ padding: '10px 20px 12px' }}>
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 44, lineHeight: .92, letterSpacing: '-.025em' }}>DAY 1</div>
        <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)', marginTop: 8 }}>
          LOWER · SQUAT FOCUS · {doneCount} OF 7 LOGGED
        </div>
      </div>

      <div style={{ display: 'flex', gap: 2, padding: '0 20px 14px' }}>
        {weeks.map((w) => (
          <div
            key={w.k}
            style={{
              flex: 1, height: 38,
              border: w.now ? 'none' : '2px solid var(--rule)',
              background: w.now ? 'var(--ac)' : 'transparent',
              display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: 5,
            }}
          >
            <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, color: w.now ? '#fff' : 'var(--mut2)' }}>{w.k}</span>
            {w.sub && <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.02em', color: 'var(--mut)' }}>{w.sub}</span>}
          </div>
        ))}
      </div>

      <div style={{ height: 2, background: 'var(--ruleS)' }} />
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        {todayRows.map((row) => {
          if (row.isCurrent) {
            return (
              <div
                key={row.idx}
                onClick={row.open}
                style={{ display: 'flex', gap: 0, cursor: 'pointer', borderBottom: '2px solid var(--ruleS)', background: 'var(--surf)' }}
              >
                <div style={{ width: 6, background: 'var(--ac)', flex: 'none' }} />
                <div style={{ flex: 1, minWidth: 0, padding: '14px 18px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 11, letterSpacing: '.14em', color: 'var(--acL)' }}>
                      IN PROGRESS · {row.progress}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)' }}>REST {row.rest}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 26, lineHeight: 1.05, letterSpacing: '-.02em', marginTop: 6 }}>{row.name}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)', fontVariantNumeric: 'tabular-nums', marginTop: 6, letterSpacing: '.02em' }}>{row.target}</div>
                </div>
              </div>
            );
          }
          if (row.isDone) {
            return (
              <div key={row.idx} onClick={row.open} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 20px', cursor: 'pointer', borderBottom: '2px solid var(--rule)' }}>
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
            <div key={row.idx} onClick={row.open} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 20px', cursor: 'pointer', borderBottom: '2px solid var(--rule)' }}>
              <div style={{ width: 26, fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 13, color: 'var(--mut2)', flex: 'none' }}>{row.n}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16 }}>{row.name}</div>
                <div style={{ fontSize: 12, color: 'var(--mut)', fontVariantNumeric: 'tabular-nums', letterSpacing: '.04em', marginTop: 2 }}>{row.target}</div>
              </div>
              <ChevronRightIcon />
            </div>
          );
        })}
      </div>

      <div style={{ borderTop: '2px solid var(--ruleS)' }}>
        <button
          onClick={continueSession}
          style={{ width: '100%', height: 74, border: 0, background: 'var(--ac)', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 19, letterSpacing: '-.01em' }}
        >
          <span style={{ textAlign: 'left' }}>CONTINUE · {currentName}</span>
          <ArrowRightIcon />
        </button>
      </div>
      <TabBar screen="today" goToday={() => {}} goProgram={goProgram} goHistory={goHistory} />
    </div>
  );
}
