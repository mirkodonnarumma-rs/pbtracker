# PB Tracker by Mirko

React + Vite web app, impacchettata con [Capacitor](https://capacitorjs.com) per Android e con una shell SwiftUI ([xtool](https://github.com/xtool-org/xtool)) per iOS. Nessun backend: i dati restano sul telefono, in `localStorage` e in una copia nello storage nativo (vedi sotto).

Fino alla `1.0.0-rc.3` l'app si chiamava **GymBro** (identificativo `com.gymbro.powerbuilding`); dalla `1.0.0-rc.4` è **PB Tracker by Mirko**, "PB Tracker" sotto l'icona, con identificativo `it.mirkodonnarumma.pbtracker`. Per il telefono è un'app nuova, che si installa accanto alla vecchia: i dati si portano con un backup (passi nel [CHANGELOG](CHANGELOG.md)). Gli identificativi interni mantengono apposta il vecchio nome (chiavi `gymbro.*`, `app: "gymbro"` nei backup, i message handler `gymbroStore` su iOS, il target Swift `GymBro`, le variabili `GYMBRO_KEY*`): rinominarli renderebbe illeggibili i dati e i backup già esistenti.

## Installazione

L'app non è sugli store: si scarica dalla pagina Releases del progetto. Le guide passo passo, scritte per chi non è tecnico, sono in [docs/installazione](docs/installazione/README.md):

- **Android:** APK firmato, da installare direttamente sul telefono.
- **iPhone con computer:** file `.ipa` da installare con Sideloadly o AltStore e da rinnovare ogni 7 giorni (Apple ID gratuito).
- **iPhone dal browser:** web app da aggiungere alla schermata Home, pubblicata su GitLab Pages solo quando esce una versione (tag `vX.Y.Z`). Per una release candidate (tag `vX.Y.Z-rc.N`) la build web non viene pubblicata: si scarica dalla pipeline del tag (job `rc-build`, voce *Download artifacts*), resta disponibile 90 giorni.

## Sviluppo

```bash
npm install
npm run dev       # server di sviluppo Vite
npm run build     # build di produzione in dist/
npm run preview   # anteprima della build di produzione
npm run lint      # oxlint
npm test          # test della logica e del round trip xlsx (node --test, cartella test/)
```

### Ripulire lo stato locale

L'app salva tutto sotto chiavi con il prefisso `gymbro.`:

- `gymbro.program` — scheda attiva (se manca, si usa il giorno demo)
- `gymbro.logs` — serie registrate, per giorno
- `gymbro.skips`, `gymbro.exSkips` — giorni ed esercizi saltati
- `gymbro.notes`, `gymbro.warmups` — note per serie e serie di avvicinamento
- `gymbro.sourceXlsx`, `gymbro.sourceName`, `gymbro.sheetHistory` — l'xlsx importato, il suo nome e le sessioni del suo foglio Log
- `gymbro.timer` — il recupero in corso, per ritrovarlo riaprendo l'app
- `gymbro.backup` — i dati sostituiti dall'ultimo import di una scheda diversa o dall'ultimo ripristino di un backup

Dall'app, *Scheda → Backup* salva tutte queste chiavi (tranne `gymbro.timer` e `gymbro.backup`) in un file JSON e lo ripristina: è il modo previsto per spostare i dati su un altro telefono.

Ogni scrittura va in `localStorage` e, nelle app native, anche nello storage nativo, perché il sistema operativo può cancellare il `localStorage` di una web view: su Android in `@capacitor/preferences` (SharedPreferences), su iOS in `gymbro-store.json` nella cartella Application Support dell'app. All'avvio lo storage nativo vince su `localStorage`: **sul telefono, cancellare solo `localStorage` non basta**, i dati tornano al riavvio.

`localStorage` non è un file di progetto: è gestito dal browser (o dalla WebView, su Android) ed è legato all'origine (dominio+porta) su cui gira l'app — non c'è una singola "directory" universale da ripulire a mano, il percorso cambia per browser/piattaforma. Il modo giusto è sempre uno di quelli sotto, non modificare i file del browser direttamente.

**Da console (qualsiasi browser)**, sulla pagina dell'app:

```js
Object.keys(localStorage).filter((k) => k.startsWith('gymbro.')).forEach((k) => localStorage.removeItem(k));
location.reload();
```

**Chrome / Chromium (dev, es. `localhost:5173`)**: DevTools (`F12`) → tab *Application* → *Storage* → *Local Storage* → seleziona l'origine dell'app → elimina le chiavi `gymbro.` col tasto destro, o *Clear site data* in alto per ripulire tutto. Dati salvati fisicamente sotto il profilo del browser, es. `~/.config/google-chrome/Default/Local Storage/leveldb/` (o `~/.config/chromium/...`) — è un DB leveldb binario, va gestito da DevTools, non a mano.

**Firefox (dev)**: DevTools (`F12`) → tab *Archiviazione* (*Storage*) → *Archiviazione locale* → seleziona l'origine → elimina le chiavi (tasto destro → *Delete*), o l'icona del cestino per tutte. Dati sotto `~/.mozilla/firefox/<profilo>/storage/default/http+++localhost+5173/ls/`.

**Android (app installata via Capacitor)**: i dati vivono nello storage privato dell'app (`localStorage` della WebView sotto `/data/data/it.mirkodonnarumma.pbtracker/app_webview/`, la copia nativa nelle SharedPreferences), non accessibile da file manager né senza root. Per ripulire vanno cancellati entrambi, quindi tutti i dati dell'app:

- **Dal telefono, senza root/adb** (equivale a disinstallare e reinstallare):
  Impostazioni → App → PB Tracker → Archiviazione → *Cancella dati* (o *Svuota cache e dati*).

- **Stessa cosa da `adb`**, con device/emulatore collegato:
  ```bash
  adb shell pm clear it.mirkodonnarumma.pbtracker
  ```

- **Per ispezionare le singole chiavi**: attiva *Opzioni sviluppatore → Debug USB* sul telefono, collegalo via USB, apri `chrome://inspect` su Chrome desktop e apri i DevTools della WebView dell'app (visibile solo con una build debuggable, non con le release firmate): *Application → Local Storage*. Serve per leggere, non per cancellare: una chiave tolta da lì torna dallo storage nativo al riavvio.

**iOS (app installata con xtool)**: per ripulire, disinstalla l'app. Un nuovo `xtool dev` invece mantiene i dati.

## Generare il pacchetto Android (APK)

Prerequisiti: [Android Studio](https://developer.android.com/studio) installato (fornisce SDK + Gradle) e la piattaforma `android/` già presente in questo repo.

1. Build della web app:
   ```bash
   npm run build
   ```
2. Sincronizza i file compilati (`dist/`) nel progetto nativo:
   ```bash
   npx cap sync android
   ```
3. Genera l'APK:
   - **Da CLI**, con Gradle wrapper:
     ```bash
     cd android
     ./gradlew assembleDebug     # APK di debug, non firmato
     # oppure
     ./gradlew assembleRelease   # APK di release (richiede firma, vedi sotto)
     ```
     L'APK viene generato in `android/app/build/outputs/apk/debug/` o `.../release/`.
   - **Da Android Studio**: apri la cartella `android/`, poi *Build → Build Bundle(s) / APK(s) → Build APK(s)*.

### Firma per la release

`android/app/build.gradle` firma le build release con il keystore indicato in `android/keystore.properties` (oppure, in CI, nelle variabili `GYMBRO_KEYSTORE_FILE`, `GYMBRO_KEYSTORE_PASSWORD`, `GYMBRO_KEY_ALIAS`, `GYMBRO_KEY_PASSWORD`). Senza nessuno dei due l'APK release esce non firmato e non si installa; le build di debug non cambiano. Keystore (`*.jks`, `*.keystore`, `*.p12`) e `keystore.properties` sono esclusi da git.

1. Genera il keystore una volta sola, **fuori dal repository**:
   ```bash
   mkdir -p ~/.android-keystores
   keytool -genkeypair -v -keystore ~/.android-keystores/pbtracker-release.jks -alias pbtracker -keyalg RSA -keysize 4096 -validity 10000
   ```
2. Copia `android/keystore.properties.example` in `android/keystore.properties` e compila percorso, alias e password.
3. Fai un backup del keystore e delle password in un posto sicuro (es. password manager): senza lo stesso keystore nessun aggiornamento si installa sopra l'APK già distribuito, bisogna disinstallare e si perdono i dati.
4. Builda:
   ```bash
   npm run build && npx cap sync android
   cd android
   ./gradlew assembleRelease   # APK firmato in app/build/outputs/apk/release/
   ```
   Gradle lo chiama `app-release.apk`: per le Releases rinominalo `PBTracker-<versione>.apk`, il nome usato nelle guide.
   Per il Play Store servirebbe invece un App Bundle (`./gradlew bundleRelease`).

## Generare il pacchetto iOS

`ios/` è una shell SwiftUI con `WKWebView` (non un progetto Capacitor) che si builda con [xtool](https://github.com/xtool-org/xtool), senza Mac.

### Prima volta

1. Installa xtool seguendo la [guida Linux](https://github.com/xtool-org/xtool/blob/main/Documentation/xtool.docc/Installation-Linux.md). Tra i prerequisiti c'è `usbmuxd`, per parlare con l'iPhone (`usbmuxd --help` per controllare che ci sia).
2. Configura l'ambiente e il login Apple (una tantum):
   ```bash
   xtool setup
   ```

### Build e installazione

Con iPhone collegato via USB e sbloccato:

```bash
npm install
ios/build-web.sh     # builda il web e copia dist/ in ios/Sources/GymBro/web
cd ios
xtool dev            # compila, firma e installa sull'iPhone
```

`build-web.sh` va rilanciato a ogni modifica del codice web, altrimenti l'app resta con la versione precedente.

Per ottenere solo il file `.ipa`, senza iPhone collegato (sempre da `ios/`):

```bash
xtool dev build --sign --ipa   # scrive xtool/GymBro.ipa (dal nome del target Swift)
mv xtool/GymBro.ipa xtool/PBTracker-<versione>.ipa   # il nome usato nelle Releases e nelle guide
xtool install xtool/PBTracker-<versione>.ipa         # per installarlo quando colleghi l'iPhone
```

Il percorso di `xtool install` è relativo alla cartella da cui lo lanci: da `ios/` è `xtool/PBTracker-<versione>.ipa`, dalla radice del progetto `ios/xtool/PBTracker-<versione>.ipa`. Se il file non c'è, xtool si ferma con un poco chiaro `Error: exited(9)`. Senza `--sign` l'`.ipa` non è firmato (va bene per Sideloadly o AltStore, che lo firmano loro).

### Limiti

- Con un Apple ID gratuito il certificato dura 7 giorni: poi va rifirmato e reinstallato con `xtool dev`.
- Con un Apple ID gratuito sull'iPhone possono stare al massimo 3 app firmate da te. Se sono già 3, l'installazione fallisce con `ApplicationVerificationFailed` ("maximum number of installed apps using a free developer profile"), a volte anche quando aggiorni un'app già presente: disinstalla una delle **altre** app e riprova. Non disinstallare PB Tracker per aggiornarla: cancellarla cancella anche i dati (prima fai *Scheda → Backup*).
- La fine del recupero arriva anche a telefono bloccato con una notifica locale (`RestNotifier` in `WebView.swift`): iOS chiede il permesso la prima volta che parte un recupero. Se lo neghi, il suono c'è solo con l'app aperta.

## Versione e changelog

La versione è definita una sola volta in `package.json`: la build web la mostra nella schermata Scheda insieme al commit, la build Android la usa per `versionName` e ne ricava `versionCode` (`1.0.0-rc.1` → 1000001, `1.0.0` → 1000099). `ios/Info.plist` va aggiornato a mano: `CFBundleShortVersionString` con la stessa versione senza `-rc` (`npm test` lo verifica) e `CFBundleVersion`, il numero di build, aumentato di uno a ogni release candidate. Le modifiche di ogni versione sono in [CHANGELOG.md](CHANGELOG.md).

## Privacy, sicurezza e supporto

- **Privacy:** i dati restano sul dispositivo; nessun server, account o tracciamento. Dettagli in [PRIVACY.md](PRIVACY.md), mostrata anche nell'app (Scheda → *Privacy*): la build la converte in `privacy.txt`.
- **Sicurezza:** le vulnerabilità si segnalano in privato, come spiegato in [SECURITY.md](SECURITY.md); è supportata solo l'ultima versione rilasciata.
- **Supporto:** bug e domande nelle Issues del repository GitHub.

## Licenza

Copyright (C) 2026 Mirko

Questo programma è software libero: puoi ridistribuirlo e/o modificarlo secondo i termini della GNU General Public License pubblicata dalla Free Software Foundation, versione 3 o (a tua scelta) qualsiasi versione successiva (`GPL-3.0-or-later`). È distribuito nella speranza che sia utile, ma SENZA ALCUNA GARANZIA. Il testo completo è in [LICENSE](LICENSE). Il codice sorgente è pubblico su [GitHub](https://github.com/mirkodonnarumma-rs/pbtracker).

La build include componenti di terze parti con le proprie licenze (MIT, ISC, Apache-2.0, OFL-1.1): `npm run build` genera `third-party-licenses.txt` con l'elenco e i testi, consultabile anche nell'app (Scheda → *Licenze*). Le librerie native dell'app Android (AndroidX, Kotlin, Cordova, runtime Capacitor) non passano dal bundle web: il loro elenco è in `android/native-licenses.txt`, aggiunto in coda allo stesso file. Dopo aver cambiato le dipendenze Android (e averle scaricate con una build), rigeneralo con `npm run licenses:android`.

## Stack

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) (Oxc) per l'HMR di React
- [Oxlint](https://oxc.rs) per il lint (config in `.oxlintrc.json`)
- Test con `node --test` (`test/`), senza dipendenze in più
- Nessun TypeScript
