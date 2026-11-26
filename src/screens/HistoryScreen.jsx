import { useState } from 'react';
import { ChevronRightIcon } from '../icons';
import ProgressView from './ProgressView';
import { useBackClose } from '../backButton';
import TabBar from './TabBar';
import pillStyle from './pillStyle';
import { Ring } from './ui';

const STATUS_TEXT = { PARZIALE: 'var(--warn)', SALTATO: 'var(--skip)' };

function summaryOf(h) {
  const volume = h.volumePct != null ? h.volumePct + '%' : '';
  const status = h.status && h.status !== h.date ? h.status : '';
  return [volume, status].filter(Boolean).join(' · ');
}

function SubTag({ children }) {
  return <span style={{ flex: 'none', fontSize: 10, lineHeight: '14px', fontWeight: 400, color: 'var(--mut)', padding: '0 5px', borderRadius: 8, border: '1px solid var(--ruleS)' }}>{children}</span>;
}

function HistoryRow({ h, first, onOpen }) {
  const canOpen = h.exercises.length > 0;
  return (
    <button
      onClick={canOpen ? onOpen : undefined}
      style={{ width: '100%', height: 44, flex: 'none', border: 0, borderTop: first ? 0 : '1px solid var(--hair)', background: 'transparent', display: 'flex', alignItems: 'center', gap: 7, textAlign: 'left', fontVariantNumeric: 'tabular-nums', cursor: canOpen ? 'pointer' : 'default' }}
    >
      <Ring size={26} stroke={12} pct={h.volumePct ?? 100} color={h.dotColor} />
      <span style={{ minWidth: 0, fontSize: 13.5, fontWeight: 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.label}</span>
      <SubTag>{h.sub}</SubTag>
      <span style={{ flex: '1 0 auto', textAlign: 'right', fontSize: 12, color: STATUS_TEXT[h.status] || 'var(--mut)', whiteSpace: 'nowrap' }}>{summaryOf(h)}</span>
      {h.status !== h.date && <span style={{ flex: 'none', fontSize: 11, color: 'var(--mut)' }}>{h.date}</span>}
    </button>
  );
}

const TONE_COLOR = { ok: 'var(--ok)', short: 'var(--warn)', plain: 'var(--ink)' };
const rowLabel = { width: 64, flex: 'none', fontSize: 9.5, lineHeight: '18px', letterSpacing: '.06em', color: 'var(--mut)' };

// One exercise of a session: what the program asked for, then what was done, in the same form, coloured
// green when every set reached its target.
function SessionExercise({ ex }) {
  return (
    <div style={{ padding: '7px 0', borderTop: '1px solid var(--hair)', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ minWidth: 0, fontSize: 13.5, lineHeight: '17px', fontWeight: 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{ex.name}</span>
        <span style={{ flex: 'none', fontSize: 11, color: ex.isSkipped ? 'var(--skip)' : ex.isDone ? 'var(--ok)' : 'var(--warn)' }}>
          {ex.isSkipped ? 'SALTATO' : ex.done + '/' + ex.total + ' SERIE'}
        </span>
      </div>
      {ex.target && (
        <div style={{ display: 'flex', gap: 6 }}>
          <span style={rowLabel}>PREVISTO</span>
          <span style={{ fontSize: 12.5, lineHeight: '18px', color: 'var(--mut)' }}>{ex.target}</span>
        </div>
      )}
      <div style={{ display: 'flex', gap: 6 }}>
        <span style={rowLabel}>FATTO</span>
        <span style={{ fontSize: 12.5, lineHeight: '18px', fontWeight: 400, color: ex.doneText ? TONE_COLOR[ex.tone] : 'var(--mut)' }}>
          {ex.doneText || '—'}
        </span>
      </div>
    </div>
  );
}

// A session's exercises, on a sheet over the list so the list itself never grows.
function SessionSheet({ h, onClose }) {
  const stop = (e) => e.stopPropagation();
  return (
    <div
      onClick={onClose}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,.7)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}
    >
      <div onClick={stop} className="no-scrollbar" style={{ width: '100%', maxWidth: 480, maxHeight: '92%', overflowY: 'auto', borderRadius: '40px 40px 0 0', background: 'var(--surf)', padding: '18px 18px 22px', display: 'flex', flexDirection: 'column', gap: 12, fontVariantNumeric: 'tabular-nums' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 'none' }}>
          <Ring size={56} stroke={8} pct={h.volumePct ?? 100} color={h.dotColor}>
            {h.volumePct != null && <span style={{ fontSize: 14, fontWeight: 400 }}>{h.volumePct}</span>}
          </Ring>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 18, fontWeight: 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.label}</span>
              <SubTag>{h.sub}</SubTag>
            </div>
            <div style={{ fontSize: 12, color: 'var(--mut)', marginTop: 2 }}>
              {[h.volumePct != null ? 'VOLUME ' + h.volumePct + '%' : '', h.status !== h.date ? h.status : '', h.date].filter(Boolean).join(' · ')}
            </div>
          </div>
          <button onClick={onClose} aria-label="Chiudi" style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: 0, background: 'var(--surf2)', fontSize: 22 }}>×</button>
        </div>
        <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--mut)' }}>
          <span><span style={{ color: 'var(--ok)' }}>●</span> obiettivo raggiunto</span>
          <span><span style={{ color: 'var(--warn)' }}>●</span> sotto l'obiettivo</span>
        </div>
        <div>
          {h.exercises.map((ex) => <SessionExercise key={ex.name} ex={ex} />)}
        </div>
      </div>
    </div>
  );
}

function PagerButton({ onClick, label, flip }) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      aria-label={label}
      style={{ width: 44, height: 44, flex: 'none', border: 0, borderRadius: '50%', background: 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: onClick ? 1 : .3, transform: flip ? 'scaleX(-1)' : 'none' }}
    >
      <ChevronRightIcon size={18} stroke="var(--ink)" strokeWidth={1.5} />
    </button>
  );
}

export default function HistoryScreen({ historyGroups, progress, progressGroups, goToday, goProgram }) {
  const [view, setView] = useState('sessions');
  const [page, setPage] = useState(0); // Groups are newest first.
  const [openKey, setOpenKey] = useState(null);
  useBackClose(openKey != null, () => setOpenKey(null));
  const pageIdx = Math.min(page, Math.max(0, historyGroups.length - 1));
  const group = historyGroups[pageIdx];
  const open = group && group.entries.find((h) => h.key === openKey);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, minHeight: 0, padding: '8px 16px' }}>
      <div style={{ height: 44, flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingLeft: 6 }}>
        <div>
          <div style={{ fontSize: 28, fontWeight: 200, lineHeight: '30px', letterSpacing: '-.01em' }}>Storico</div>
          <div style={{ fontSize: 10, fontWeight: 400, lineHeight: '12px', letterSpacing: '.06em', color: 'var(--mut)' }}>PREVISTO VS FATTO</div>
        </div>
        <div style={{ height: 44, display: 'flex', gap: 4 }}>
          {[['sessions', 'Sessioni'], ['progress', 'Progressi']].map(([key, label]) => (
            <button key={key} onClick={() => setView(key)} aria-pressed={view === key} style={{ ...pillStyle(view === key), padding: '0 12px', borderRadius: 22, fontSize: 12.5 }}>{label}</button>
          ))}
        </div>
      </div>

      {view === 'progress' && <ProgressView exercises={progress} groups={progressGroups} />}
      {view === 'sessions' && !group && (
        <div style={{ flex: 'none', borderRadius: 26, border: '1px solid var(--rule)', padding: '14px 18px', fontSize: 13.5, color: 'var(--mut)', textWrap: 'pretty' }}>
          Nessuna sessione ancora. Registra un giorno o importa una scheda con il foglio Log compilato.
        </div>
      )}
      {view === 'sessions' && group && (
        <div style={{ height: 44, flex: 'none', display: 'flex', alignItems: 'center', borderRadius: 22, background: 'var(--surf2)' }}>
          <PagerButton flip label="Mese precedente" onClick={pageIdx < historyGroups.length - 1 ? () => setPage(pageIdx + 1) : null} />
          <div style={{ flex: 1, minWidth: 0, textAlign: 'center', fontSize: 14, fontWeight: 400 }}>
            {group.label} <span style={{ fontSize: 12, fontWeight: 300, color: 'var(--mut)' }}>· {group.entries.length} {group.entries.length === 1 ? 'GIORNO' : 'GIORNI'}</span>
          </div>
          <PagerButton label="Mese successivo" onClick={pageIdx > 0 ? () => setPage(pageIdx - 1) : null} />
        </div>
      )}
      {view === 'sessions' && group && (
        <div className="no-scrollbar" style={{ flex: '0 1 auto', minHeight: 0, overflowY: 'auto', borderRadius: 30, background: 'var(--surf)', padding: '0 12px', display: 'flex', flexDirection: 'column' }}>
          {group.entries.map((h, i) => <HistoryRow key={h.key} h={h} first={i === 0} onOpen={() => setOpenKey(h.key)} />)}
        </div>
      )}

      <div style={{ marginTop: 'auto', flex: 'none' }}>
        <TabBar screen="history" goToday={goToday} goProgram={goProgram} goHistory={() => {}} />
      </div>
      {open && <SessionSheet h={open} onClose={() => setOpenKey(null)} />}
    </div>
  );
}
