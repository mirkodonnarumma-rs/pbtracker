import TabBar from './TabBar';

export default function HistoryScreen({ progression, history, goToday, goProgram }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '8px 20px 12px' }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>TARGET VS ACTUAL</div>
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 34, lineHeight: 1, letterSpacing: '-.025em', marginTop: 6 }}>HISTORY</div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0, borderTop: '2px solid var(--ruleS)' }}>
        <div style={{ padding: '14px 20px 12px', borderBottom: '2px solid var(--rule)' }}>
          <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)', marginBottom: 10 }}>BACK SQUAT · LOAD × REPS BY WEEK</div>
          {progression.map((w) => (
            <div key={w.wk} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ width: 26, fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, color: 'var(--mut)' }}>{w.wk}</span>
              <div style={{ flex: 1, height: 26, background: 'var(--surf2)', position: 'relative' }}>
                <div style={{ width: w.pct + '%', height: '100%', background: 'var(--ac)' }} />
              </div>
              <span style={{ width: 78, textAlign: 'right', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>{w.load}</span>
              <span style={{ width: 62, textAlign: 'right', fontSize: 12, fontVariantNumeric: 'tabular-nums', color: 'var(--mut)' }}>{w.reps}</span>
            </div>
          ))}
        </div>

        {history.map((h) => (
          <div key={h.label} style={{ borderBottom: '2px solid var(--rule)' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: '13px 20px 8px' }}>
              <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 15 }}>{h.label}</span>
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.1em', color: 'var(--mut)' }}>{h.date}</span>
            </div>
            <div style={{ display: 'flex', gap: 16, padding: '0 20px 4px', fontVariantNumeric: 'tabular-nums' }}>
              <span style={{ fontSize: 12, color: 'var(--mut)' }}>TARGET {h.target} REPS</span>
              <span style={{ fontSize: 12, fontWeight: 600 }}>ACTUAL {h.actual}</span>
              {h.short && <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 12, color: 'var(--acL)' }}>{h.delta}</span>}
            </div>
            {h.planned && (
              <div style={{ padding: '0 20px 10px', fontSize: 11, fontWeight: 600, letterSpacing: '.08em', color: 'var(--mut2)', fontVariantNumeric: 'tabular-nums' }}>ON SETS LOGGED SO FAR · {h.planned}</div>
            )}
            {h.open && (
              <div style={{ padding: '0 20px 14px' }}>
                {h.lines.map((l) => (
                  <div key={l.name} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderTop: '2px solid var(--rule)' }}>
                    <span style={{ flex: 1, fontSize: 12, fontWeight: 600, letterSpacing: '.02em' }}>{l.name}</span>
                    <span style={{ fontSize: 12, color: 'var(--mut2)', fontVariantNumeric: 'tabular-nums' }}>{l.target}</span>
                    <span style={{ width: 88, textAlign: 'right', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>
                      <span style={{ color: l.short ? '#ff563c' : '#f3f2f2' }}>{l.actual}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        <div style={{ padding: '14px 20px 28px', fontSize: 12, color: 'var(--mut)', textWrap: 'pretty' }}>Red marks a set that fell short of the PT target — usually the last sets of a session.</div>
      </div>
      <TabBar screen="history" goToday={goToday} goProgram={goProgram} goHistory={() => {}} />
    </div>
  );
}
