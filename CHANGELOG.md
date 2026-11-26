# Changelog

Tutte le modifiche rilevanti di questo progetto sono annotate in questo file.

Il formato segue [Keep a Changelog](https://keepachangelog.com/it-IT/1.1.0/) e il progetto adotta il [Semantic Versioning](https://semver.org/lang/it/). La versione è definita in `package.json` ed è ripresa dalla build Android; `ios/Info.plist` riporta la stessa versione senza il suffisso `-rc` (controllato da `test/version.test.js`).

## [1.0.0-rc.3] - non rilasciata

Stesse funzioni della rc.2, per provare su iPhone le modifiche e le correzioni fatte per Android.

### Modificato

- La build web di una release candidate si può scaricare dalla pipeline (job `rc-build`), senza sostituire il sito pubblicato.

## [1.0.0-rc.2] - 2026-11-26

Correzioni emerse dalla prova su un telefono Android reale.

### Aggiunto

- Su Android, esportazione e backup si possono salvare direttamente sul telefono, nella cartella che scegli (*Salva sul telefono*), oltre che condividere.
- Su Android il tasto "indietro" chiude la finestra aperta, da un esercizio o da Scheda/Storico torna a Oggi e da Oggi manda l'app in background, invece di chiuderla sempre.

### Corretto

- Su Android l'app seguiva la dimensione del testo di sistema: con il testo grande titoli e pulsanti venivano tagliati. Ora il testo resta come progettato, come già su iPhone.
- Su Android la barra di stato e quella di navigazione erano bianche: ora sono scure come l'app.
- Su schermi stretti il testo della barra "Avvia recupero" usciva dal pulsante.

## [1.0.0-rc.1] - 2026-11-19

Prima release candidate. Raccoglie tutto lo sviluppo fatto finora.

### Aggiunto

- Import della scheda del personal trainer da xlsx: una riga per esercizio, settimane (`Settimana N`) e giorni (`Giorno N`), range di ripetizioni e RIR, AMRAP, superset, recuperi nei formati `3'`, `2'30"`, `90"`.
- Schede senza settimane trattate come modello settimanale che si ripete, con i carichi effettivamente usati come obiettivi della settimana successiva.
- Registrazione delle serie toccando il RIR, con ripetizioni e carico modificabili, annullamento dell'ultima serie, note per serie, serie di riscaldamento, esercizi e giorni saltati.
- Timer di recupero che resta corretto con l'app in background, con notifica a schermo bloccato su Android (allarme esatto) e iOS, e ripristino del recupero in corso alla riapertura.
- Ultima prestazione dello stesso esercizio mostrata durante l'allenamento.
- Storico per mese con confronto tra programma e serie svolte, e vista Progressi con grafico della serie migliore per data, anche dalle sessioni del foglio Log dell'xlsx.
- Export dei giorni completati nel foglio Log dell'xlsx originale, senza perderne formattazione e formule.
- Protezione dei dati all'import di una scheda diversa: conferma e backup ripristinabile.
- Backup completo dei dati in un file (Scheda → Backup), da conservare o da ripristinare su un altro telefono, con conferma prima di sostituire i dati.
- Persistenza su storage nativo (Android e iOS) oltre a `localStorage`.
- Web app installabile (PWA) e funzionante offline, pubblicata su GitLab Pages solo per le versioni rilasciate, come alternativa per iPhone senza computer.
- Guide d'installazione semplici per Android, iPhone con computer (Sideloadly/AltStore) e iPhone dal browser (`docs/installazione`).
- Shell iOS (xtool) e app Android (Capacitor).
- Design "Orbita": ogni schermata entra senza scorrimento su iPhone 14 Pro, interfaccia in italiano.
- Versione e commit della build visibili nella schermata Scheda, con l'elenco delle licenze di terze parti.
- Licenza GNU GPL v3 o successiva.
- Informativa privacy (`PRIVACY.md`, consultabile anche nell'app), policy di sicurezza con segnalazione privata delle vulnerabilità (`SECURITY.md`) e supporto tramite GitHub Issues.

### Corretto

- Una scheda con una settimana o un giorno senza esercizi faceva bloccare l'app a ogni avvio: ora settimane e giorni vuoti vengono ignorati, anche nei dati già salvati.
- Esportare un file già esportato e reimportato duplicava le righe nel foglio Log: ora vengono scritte solo le serie non ancora presenti.
- Se il telefono non riusciva a salvare i dati (memoria piena), l'app non diceva nulla e i dati andavano persi alla chiusura: ora compare un avviso che invita a salvare un backup, anche su iPhone. Nel browser l'app chiede anche di non cancellare i suoi dati.
- Una scheda con valori assurdi (es. 10.000.000 serie, carichi negativi) poteva bloccare l'app: ora i valori fuori limite vengono segnalati indicando foglio, riga ed esercizio, e i file oltre 5 MB sono rifiutati.

### Modificato

- La CI esegue lint, test, `npm audit` e build su ogni push e non pubblica più la web app a ogni push su `main`.

### Sicurezza

- Il file di esempio `scheda_allenamento.xlsx` non contiene più dati personali.
