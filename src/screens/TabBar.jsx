import { TodayTabIcon, ProgramTabIcon, HistoryTabIcon } from '../icons';

function Tab({ active, onClick, Icon, label }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1, border: 0, borderRadius: 27, fontSize: 11,
        fontWeight: active ? 600 : 400,
        background: active ? 'var(--hot)' : 'transparent',
        color: active ? 'var(--onHot)' : 'var(--mut)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1,
      }}
    >
      <Icon size={20} strokeWidth={active ? 1.8 : 1.5} />
      {label}
    </button>
  );
}

export default function TabBar({ screen, goToday, goProgram, goHistory }) {
  return (
    <div style={{ height: 62, flex: 'none', display: 'flex', gap: 4, padding: 4, borderRadius: 31, background: 'var(--surf2)' }}>
      <Tab active={screen === 'today'} onClick={goToday} Icon={TodayTabIcon} label="Today" />
      <Tab active={screen === 'program'} onClick={goProgram} Icon={ProgramTabIcon} label="Program" />
      <Tab active={screen === 'history'} onClick={goHistory} Icon={HistoryTabIcon} label="History" />
    </div>
  );
}
