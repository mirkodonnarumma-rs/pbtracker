import { CheckIcon, ChevronRightIcon } from '../icons';
import TabBar from './TabBar';
import pillStyle from './pillStyle';
import { DayStrip, Ring, WeekStrip } from './ui';

const ellipsis = { display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };

function ExerciseRow({ row }) {
  return (
    <button
      onClick={row.open}
      style={{
        flex: '1 1 0', minHeight: 44, maxHeight: 58, display: 'flex', alignItems: 'center', gap: 10, padding: '0 14px 0 8px', borderRadius: 28, textAlign: 'left',
        border: row.isDone ? 0 : '1px solid var(--rule)',
        background: row.isDone ? 'var(--surf)' : 'transparent',
        color: 'var(--mut)',
      }}
    >
      {row.isDone ? (
        <span
          style={{
            width: 34, height: 34, flex: 'none', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: row.isSkipped ? 'transparent' : 'var(--okTint)',
            border: row.isSkipped ? '1px solid var(--ruleS)' : 0,
          }}
        >
          {row.isSkipped ? <span style={{ fontSize: 15 }}>—</span> : <CheckIcon size={17} stroke="var(--ok)" strokeWidth={2} />}
        </span>
      ) : (
        <span style={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', border: '1px solid var(--ruleS)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 400 }}>
          {row.idx + 1}
        </span>
      )}
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ ...ellipsis, fontSize: 15, lineHeight: '19px', fontWeight: 400, color: 'var(--ink)' }}>{row.name}</span>
        <span style={{ ...ellipsis, fontSize: 12, lineHeight: '15px', fontVariantNumeric: 'tabular-nums' }}>{row.isDone ? row.actual : row.target}</span>
      </span>
      {row.short && (
        <span style={{ height: 24, flex: 'none', padding: '0 8px', borderRadius: 12, border: '1px solid var(--warn)', color: 'var(--warn)', fontSize: 11, fontWeight: 400, display: 'flex', alignItems: 'center', whiteSpace: 'nowrap' }}>
          {row.delta}
        </span>
      )}
      {!row.isDone && row.open && <ChevronRightIcon stroke="var(--mut)" strokeWidth={1.5} />}
    </button>
  );
}

export default function TodayScreen({
  todayRows, doneCount, totalCount, dayLabel,
  weeksStrip, daysStrip, programComplete, isSkipped, onToggleSkip, goProgram, goHistory,
}) {
  const canSkip = doneCount < totalCount;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, padding: 8 + 'px 16px' }}>
      <div style={{ height: 56, flex: 'none', display: 'flex', alignItems: 'center', gap: 12 }}>
        <Ring size={56} pct={isSkipped ? 0 : (doneCount / totalCount) * 100} stroke={8} hot dashed={isSkipped} label={doneCount + ' esercizi su ' + totalCount}>
          {!isSkipped && <span style={{ fontSize: 14, fontWeight: 400 }}>{doneCount}/{totalCount}</span>}
        </Ring>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...ellipsis, fontSize: 30, fontWeight: 200, lineHeight: 1.1, letterSpacing: '-.01em', opacity: isSkipped ? .6 : 1 }}>{dayLabel}</div>
          {isSkipped
            ? <div style={{ fontSize: 12, fontWeight: 500, letterSpacing: '.06em', color: 'var(--acL)', marginTop: 2 }}>SALTATO</div>
            : <div style={{ fontSize: 12, color: 'var(--mut)', marginTop: 2 }}>{doneCount} di {totalCount} esercizi registrati</div>}
        </div>
        {canSkip && (
          <button onClick={onToggleSkip} style={{ ...pillStyle(isSkipped), height: 44, flex: 'none', padding: '0 14px', borderRadius: 22, fontSize: 13 }}>
            {isSkipped ? 'Saltato' : 'Salta giorno'}
          </button>
        )}
      </div>

      <WeekStrip weeks={weeksStrip} />
      {daysStrip.length > 1 && <DayStrip days={daysStrip} />}

      <div className="no-scrollbar" style={{ flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4, opacity: isSkipped ? .55 : 1, transition: 'opacity .15s' }}>
        {todayRows.map((row) => <ExerciseRow key={row.idx} row={row} />)}
      </div>

      {programComplete && (
        <div style={{ height: 40, flex: 'none', borderRadius: 20, background: 'var(--surf2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 500, letterSpacing: '.08em' }}>
          SCHEDA COMPLETATA
        </div>
      )}
      <TabBar screen="today" goToday={() => {}} goProgram={goProgram} goHistory={goHistory} />
    </div>
  );
}
