import { CheckIcon, ChevronRightIcon } from '../icons';
import TabBar from './TabBar';

const codeCell = { flex: 1, height: 52, border: '2px solid var(--ruleS)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 24 };
const weekCell = (now) => ({
  flex: 1, height: 30, display: 'flex', alignItems: 'center', paddingLeft: 5,
  background: now ? 'var(--ac)' : 'var(--surf2)',
});

export default function ProgramScreen({ programTable, goToday, goHistory }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div style={{ padding: '8px 20px 12px' }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>ASSIGNED BY MAYA ORTIZ, PT</div>
        <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 34, lineHeight: 1, letterSpacing: '-.025em', marginTop: 6 }}>PROGRAM</div>
      </div>
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0, borderTop: '2px solid var(--ruleS)' }}>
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

        <div style={{ padding: '14px 20px 12px', borderBottom: '2px solid var(--rule)' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 22, letterSpacing: '-.02em' }}>POWERBUILDING · BLOCK A</div>
          <div style={{ fontSize: 12, color: 'var(--mut)', letterSpacing: '.06em', marginTop: 4, fontWeight: 600 }}>7 WEEKS · 4 DAYS / WEEK · 5–9 EXERCISES / DAY</div>
          <div style={{ display: 'flex', gap: 2, marginTop: 12 }}>
            {['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'].map((w) => (
              <div key={w} style={w === 'W3' ? weekCell(true) : { ...weekCell(false), border: w === 'W1' || w === 'W2' ? 'none' : '2px solid var(--rule)', background: w === 'W1' || w === 'W2' ? 'var(--surf2)' : 'transparent' }}>
                <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 11, color: w === 'W3' ? '#fff' : 'var(--mut)' }}>{w}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: 10, fontWeight: 600, letterSpacing: '.08em', color: 'var(--mut)' }}>
            <span>W1–5 PROGRESSIVE</span><span>W6 DELOAD</span><span>W7 TESTING</span>
          </div>
        </div>

        <div style={{ padding: '12px 20px 6px', fontSize: 11, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)' }}>TRAINING DAYS</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '2px solid var(--rule)', background: 'var(--surf)' }}>
          <div style={{ width: 26, fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 13, color: 'var(--acL)' }}>01</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 16 }}>LOWER · SQUAT FOCUS</div>
            <div style={{ fontSize: 12, color: 'var(--mut)' }}>7 exercises · 24 sets</div>
          </div>
          <ChevronRightIcon stroke="rgba(243,242,242,.5)" />
        </div>

        <div style={{ padding: '12px 20px 14px', borderBottom: '2px solid var(--rule)' }}>
          <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.14em', color: 'var(--mut)', marginBottom: 8 }}>WEEK 3 TARGETS — PER SET</div>
          {programTable.map((p) => (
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
        <div style={{ padding: '14px 20px 28px', fontSize: 12, color: 'var(--mut)', textWrap: 'pretty' }}>Loads and RIR are set by your PT per week and per set. You log actual reps only.</div>
      </div>
      <TabBar screen="program" goToday={goToday} goProgram={() => {}} goHistory={goHistory} />
    </div>
  );
}
