import { useState } from 'react';
import TabBar from './TabBar';
import pillStyle from './pillStyle';
import { DayStrip, WeekStrip } from './ui';
import { useBackClose } from '../backButton';

// codeCell — dormant with the PROGRAM CODE section below (see body).
// const codeCell = { flex: 1, height: 52, border: '2px solid var(--ruleS)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 24 };

const tableCols = { display: 'grid', gridTemplateColumns: '44px repeat(3, minmax(0, 1fr))' };

function ConfirmImport({ pending, onConfirm, onCancel }) {
  const stop = (e) => e.stopPropagation();
  const btn = { flex: 1, height: 46, borderRadius: 23, fontSize: 13, letterSpacing: '.05em' };
  return (
    <div
      onClick={onCancel}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 14 }}
    >
      <div onClick={stop} role="alertdialog" aria-label="Sostituire la scheda?" style={{ width: '100%', maxWidth: 448, borderRadius: 36, background: 'var(--surf)', boxShadow: '0 20px 50px rgba(0,0,0,.5)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 26, fontWeight: 200 }}>Sostituire la scheda?</div>
        <div style={{ fontSize: 14, lineHeight: '20px', textWrap: 'pretty', overflowWrap: 'anywhere' }}>
          {pending.name} è una scheda diversa da quella attuale{pending.currentName ? ' (' + pending.currentName + ')' : ''}: si riparte da zero, senza i {pending.loggedSets} set registrati.
        </div>
        <div style={{ fontSize: 13, lineHeight: '18px', color: 'var(--mut)', textWrap: 'pretty' }}>I dati attuali restano in un backup, ripristinabile da questa schermata. Un altro import sostituisce il backup.</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onCancel} style={{ ...btn, ...pillStyle(false) }}>ANNULLA</button>
          <button onClick={onConfirm} style={{ ...btn, ...pillStyle(true) }}>SOSTITUISCI</button>
        </div>
      </div>
    </div>
  );
}

// The documents the app ships as text: its license with the third-party notices, and the privacy notice.
const DOC_SHEETS = {
  licenses: {
    title: 'Licenze',
    intro: 'Software libero distribuito con licenza GNU GPL, versione 3 o successiva, senza alcuna garanzia. Sotto, le licenze dei componenti di terze parti inclusi.',
  },
  privacy: {
    title: 'Privacy',
    intro: 'I tuoi dati restano su questo dispositivo: nessun server, account o tracciamento.',
  },
};

function DocSheet({ name, text, error, onClose }) {
  const { title, intro } = DOC_SHEETS[name];
  const stop = (e) => e.stopPropagation();
  return (
    <div
      onClick={onClose}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 14 }}
    >
      <div onClick={stop} role="dialog" aria-label={title} style={{ width: '100%', maxWidth: 448, maxHeight: '100%', borderRadius: 36, background: 'var(--surf)', boxShadow: '0 20px 50px rgba(0,0,0,.5)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
        <div style={{ fontSize: 26, fontWeight: 200 }}>{title}</div>
        <div style={{ fontSize: 13, lineHeight: '18px', color: 'var(--mut)', textWrap: 'pretty' }}>{intro}</div>
        <pre className="no-scrollbar" style={{ flex: 1, minHeight: 0, overflowY: 'auto', margin: 0, fontSize: 10.5, lineHeight: '14px', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: error ? 'var(--note)' : 'var(--mut)' }}>
          {error || text || 'Caricamento…'}
        </pre>
        <button onClick={onClose} style={{ ...pillStyle(false), flex: 'none', height: 46, borderRadius: 23, fontSize: 13, letterSpacing: '.05em' }}>CHIUDI</button>
      </div>
    </div>
  );
}

// Save every piece of data to a file, or restore one, e.g. to move to another phone.
function BackupSheet({ tools, onClose }) {
  const { save, pick, pending, confirm, cancel, error } = tools;
  const stop = (e) => e.stopPropagation();
  const btn = { flex: 1, minWidth: 0, height: 46, borderRadius: 23, fontSize: 12.5, letterSpacing: '.04em', display: 'flex', alignItems: 'center', justifyContent: 'center' };
  return (
    <div
      onClick={onClose}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: 14 }}
    >
      <div onClick={stop} role="dialog" aria-label="Backup" style={{ width: '100%', maxWidth: 448, borderRadius: 36, background: 'var(--surf)', boxShadow: '0 20px 50px rgba(0,0,0,.5)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 26, fontWeight: 200 }}>Backup</div>
        {pending ? (
          <>
            <div style={{ fontSize: 14, lineHeight: '20px', textWrap: 'pretty' }}>
              Backup{pending.savedOn ? ' del ' + pending.savedOn : ''}{pending.version ? ' (v' + pending.version + ')' : ''}, con {pending.loggedSets} serie {pending.loggedSets === 1 ? 'registrata' : 'registrate'}: sostituisce tutti i dati attuali e riavvia l'app.
            </div>
            {pending.keepsCurrent && <div style={{ fontSize: 13, lineHeight: '18px', color: 'var(--mut)', textWrap: 'pretty' }}>I dati attuali restano ripristinabili da questa schermata, come dopo un import.</div>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={cancel} style={{ ...btn, ...pillStyle(false) }}>ANNULLA</button>
              <button onClick={confirm} style={{ ...btn, ...pillStyle(true) }}>RIPRISTINA</button>
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 13, lineHeight: '18px', color: 'var(--mut)', textWrap: 'pretty' }}>
              Un file con tutti i tuoi dati: scheda, serie, note, riscaldamenti, giorni saltati. Salvalo ogni tanto e prima di cambiare telefono o reinstallare l'app; ripristinandolo ritrovi tutto.
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={save} style={{ ...btn, ...pillStyle(true) }}>SALVA BACKUP</button>
              <label style={{ ...btn, ...pillStyle(false), cursor: 'pointer' }}>
                RIPRISTINA…
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => { if (e.target.files[0]) pick(e.target.files[0]); e.target.value = ''; }}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </>
        )}
        {error && <div style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--note)', padding: '0 6px', textWrap: 'pretty' }}>{error}</div>}
        {!pending && <button onClick={onClose} style={{ ...btn, flex: 'none', ...pillStyle(false) }}>CHIUDI</button>}
      </div>
    </div>
  );
}

function ExerciseTargets({ p }) {
  return (
    <div style={{ flex: '1 0 auto', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '3px 0', borderTop: '1px solid var(--hair)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
        <span style={{ fontSize: 13.5, lineHeight: '17px', fontWeight: 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
        <span style={{ flex: 'none', fontSize: 10.5, color: 'var(--mut)' }}>RECUPERO {p.rest}</span>
      </div>
      {p.groups.map((g) => (
        <div key={g.sets} style={{ ...tableCols, fontSize: 12.5, lineHeight: '16px', fontVariantNumeric: 'tabular-nums' }}>
          <span style={{ color: 'var(--mut)' }}>{g.sets}</span>
          <span>{g.reps}</span>
          <span>{g.load}</span>
          <span style={{ color: 'var(--acL)', fontWeight: 400 }}>{g.rir}</span>
        </div>
      ))}
      {p.varies && <div style={{ fontSize: 11, lineHeight: '14px', color: 'var(--mut)' }}>Prima serie più pesante, le altre a RIR fisso</div>}
    </div>
  );
}

export default function ProgramScreen({
  weeksStrip, trainingDays, selectedDayIdx,
  onImportFile, importError, hasImportedProgram,
  onExportFile, exportError,
  pendingImport, confirmImport, cancelImport, backup, restoreBackup,
  goToday, goHistory, versionLabel, loadDoc, fullBackup,
}) {
  const [dayIdx, setDayIdx] = useState(selectedDayIdx);
  // The open document sheet: null when closed, else { name, text } once loaded or { name, error }.
  const [doc, setDoc] = useState(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const closeBackup = () => { fullBackup.cancel(); setBackupOpen(false); };
  useBackClose(!!doc, () => setDoc(null));
  useBackClose(backupOpen, closeBackup);
  const openDoc = (name) => {
    setDoc({ name });
    loadDoc(name).then((text) => setDoc({ name, text }), (err) => setDoc({ name, error: err.message }));
  };
  const linkStyle = { background: 'none', border: 'none', padding: 0, font: 'inherit', color: 'inherit', textDecoration: 'underline', cursor: 'pointer' };
  const day = trainingDays[Math.min(dayIdx, trainingDays.length - 1)];
  const dayTabs = trainingDays.map((d, i) => ({ key: d.key, label: d.name, isSelected: d === day, onClick: () => setDayIdx(i) }));
  const error = { fontSize: 12.5, fontWeight: 500, color: 'var(--note)', padding: '0 6px', textWrap: 'pretty' };

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0, padding: '8px 16px' }}>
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

      <div style={{ height: 44, flex: 'none', display: 'flex', gap: 6 }}>
        <label style={{ flex: 1, minWidth: 0, borderRadius: 22, border: '1px dashed var(--acLine)', color: 'var(--acL)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, fontSize: 11.5, fontWeight: 500 }}>
          <span style={{ fontSize: 16, fontWeight: 300 }}>+</span>
          {hasImportedProgram ? 'AGGIORNA SCHEDA' : 'CARICA SCHEDA'}
          <input
            type="file"
            accept=".xlsx"
            onChange={(e) => { if (e.target.files[0]) onImportFile(e.target.files[0]); e.target.value = ''; }}
            style={{ display: 'none' }}
          />
        </label>
        <button onClick={onExportFile} style={{ ...pillStyle(false), flex: 1, minWidth: 0, borderRadius: 22, fontSize: 11.5, fontWeight: 500 }}>
          ESPORTA XLSX AGGIORNATO
        </button>
      </div>
      {backup && (
        <button onClick={restoreBackup} style={{ ...pillStyle(false), height: 44, flex: 'none', padding: '0 14px', borderRadius: 22, fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          RIPRISTINA {backup.name || 'SCHEDA PRECEDENTE'} · {backup.savedAt.split('-').reverse().join('/')}
        </button>
      )}
      {importError && <div style={error}>{importError}</div>}
      {exportError && <div style={error}>{exportError}</div>}

      <WeekStrip weeks={weeksStrip} />

      <DayStrip days={dayTabs} />

      <div className="no-scrollbar" style={{ flex: 1, minHeight: 0, overflowY: 'auto', borderRadius: 30, background: 'var(--surf)', padding: '10px 16px 6px', display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 'none', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
          <span style={{ fontSize: 16, fontWeight: 400, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{day.label}</span>
          <span style={{ flex: 'none', fontSize: 12, color: 'var(--mut)' }}>{day.summary}</span>
        </div>
        <div style={{ ...tableCols, flex: 'none', fontSize: 10, fontWeight: 400, color: 'var(--mut)', margin: '4px 0 2px' }}>
          <span>SERIE</span><span>RIP.</span><span>CARICO</span><span>RIR</span>
        </div>
        {day.programTable.map((p) => <ExerciseTargets key={p.name} p={p} />)}
      </div>

      <div style={{ flex: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 6, fontSize: 10.5, lineHeight: '14px', color: 'var(--mut)' }}>
        <span>{versionLabel}</span>
        <span>·</span>
        <button onClick={() => openDoc('licenses')} style={linkStyle}>Licenze</button>
        <span>·</span>
        <button onClick={() => openDoc('privacy')} style={linkStyle}>Privacy</button>
        <span>·</span>
        <button onClick={() => setBackupOpen(true)} style={linkStyle}>Backup</button>
      </div>

      <TabBar screen="program" goToday={goToday} goProgram={() => {}} goHistory={goHistory} />
      {pendingImport && <ConfirmImport pending={pendingImport} onConfirm={confirmImport} onCancel={cancelImport} />}
      {backupOpen && <BackupSheet tools={fullBackup} onClose={closeBackup} />}
      {doc && <DocSheet name={doc.name} text={doc.text} error={doc.error} onClose={() => setDoc(null)} />}
    </div>
  );
}
