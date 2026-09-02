import { TodayTabIcon, ProgramTabIcon, HistoryTabIcon } from '../icons';

const tabBtn = (active) => ({
  flex: 1,
  height: 58,
  border: 0,
  borderLeft: '2px solid var(--rule)',
  background: active ? 'var(--surf)' : 'transparent',
  color: active ? 'var(--acL)' : 'var(--mut)',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 3,
});

const tabLabel = { fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: 9, letterSpacing: '.1em' };

export default function TabBar({ screen, goToday, goProgram, goHistory }) {
  return (
    <div style={{ display: 'flex', borderTop: '2px solid var(--ruleS)' }}>
      <button style={{ ...tabBtn(screen === 'today'), borderLeft: 0 }} onClick={goToday}>
        <TodayTabIcon />
        <span style={tabLabel}>TODAY</span>
      </button>
      <button style={tabBtn(screen === 'program')} onClick={goProgram}>
        <ProgramTabIcon />
        <span style={tabLabel}>PROGRAM</span>
      </button>
      <button style={tabBtn(screen === 'history')} onClick={goHistory}>
        <HistoryTabIcon />
        <span style={tabLabel}>HISTORY</span>
      </button>
    </div>
  );
}
