# GymBro — Powerbuilding Tracker

React + Vite web app, impacchettata con [Capacitor](https://capacitorjs.com) per Android e iOS. Nessun backend, stato tutto in-memory/localStorage nel client.

## Sviluppo

```bash
npm install
npm run dev       # server di sviluppo Vite
npm run build     # build di produzione in dist/
npm run preview   # anteprima della build di produzione
npm run lint       # oxlint
```

### Ripulire lo stato locale (localStorage)

L'app persiste programma importato, log delle serie e giorni saltati in `localStorage`, sotto queste chiavi:

- `gymbro.program` — programma attivo (fallback al programma demo se assente)
- `gymbro.logs` — serie loggate per giorno
- `gymbro.skips` — giorni marcati come saltati

`localStorage` non è un file di progetto: è gestito dal browser (o dalla WebView, su Android) ed è legato all'origine (dominio+porta) su cui gira l'app — non c'è una singola "directory" universale da ripulire a mano, il percorso cambia per browser/piattaforma. Il modo giusto è sempre uno di quelli sotto, non modificare i file del browser direttamente.

**Da console (qualsiasi browser)**, sulla pagina dell'app:

```js
['gymbro.program', 'gymbro.logs', 'gymbro.skips'].forEach((k) => localStorage.removeItem(k));
location.reload();
```

**Chrome / Chromium (dev, es. `localhost:5173`)**: DevTools (`F12`) → tab *Application* → *Storage* → *Local Storage* → seleziona l'origine dell'app → elimina le tre chiavi col tasto destro, o *Clear site data* in alto per ripulire tutto. Dati salvati fisicamente sotto il profilo del browser, es. `~/.config/google-chrome/Default/Local Storage/leveldb/` (o `~/.config/chromium/...`) — è un DB leveldb binario, va gestito da DevTools, non a mano.

**Firefox (dev)**: DevTools (`F12`) → tab *Archiviazione* (*Storage*) → *Archiviazione locale* → seleziona l'origine → elimina le chiavi (tasto destro → *Delete*), o l'icona del cestino per tutte. Dati sotto `~/.mozilla/firefox/<profilo>/storage/default/http+++localhost+5173/ls/`.

**Android (app installata via Capacitor)**: i dati vivono nello storage privato dell'app, tipicamente sotto:

```
/data/data/com.gymbro.powerbuilding/app_webview/Default/Local Storage/leveldb/
```

(percorso indicativo, cambia leggermente per versione di Android/WebView — è la System WebView del telefono, che salva `localStorage` in formato leveldb come Chrome desktop.) Non accessibile da file manager normale né senza root.

- **Modo pratico, dal telefono, senza root/adb** — per ripulire (ma cancella *tutti* i dati dell'app, non solo `localStorage`, equivalente a disinstalla/reinstalla):
  Impostazioni → App → GymBro (Powerbuilding Tracker) → Archiviazione → *Cancella dati* (o *Svuota cache e dati*).

- **Stessa cosa da `adb`**, con device/emulatore collegato:
  ```bash
  adb shell pm clear com.gymbro.powerbuilding
  ```

- **Per ispezionare/cancellare solo le singole chiavi `localStorage`** (non tutto l'app storage), serve accedere alla WebView via Chrome remote debugging: attiva *Opzioni sviluppatore → Debug USB* sul telefono, collega via USB, apri `chrome://inspect` su Chrome desktop, trova la WebView dell'app nella lista (visibile solo se il build è debuggable — build di debug/dev, non le release firmate) e apri i suoi DevTools: stessa interfaccia *Application → Local Storage* già vista sopra per il browser, ma sui dati reali del telefono.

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

Un `assembleRelease` senza keystore configurato produce un APK non firmato (non installabile su un device senza firma manuale). Per firmare:

1. Genera un keystore (una tantum):
   ```bash
   keytool -genkey -v -keystore gymbro-release.keystore -alias gymbro -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Configura `android/app/build.gradle` con un blocco `signingConfigs` che referenzi il keystore, oppure imposta le proprietà in `android/keystore.properties` (file da **non** committare — contiene le password).
3. Per pubblicare su Play Store serve un **App Bundle** (`.aab`), non un APK:
   ```bash
   cd android
   ./gradlew bundleRelease
   ```
   Output in `android/app/build/outputs/bundle/release/`.

## Generare il pacchetto iOS

La piattaforma iOS **non è ancora presente** in questo repo (solo `android/` esiste). Serve un Mac con Xcode installato — non è possibile buildare per iOS da Linux/Windows.

1. Aggiungi la dipendenza e la piattaforma (una tantum):
   ```bash
   npm install @capacitor/ios
   npx cap add ios
   ```
   Questo crea la cartella `ios/`.
2. Ad ogni modifica del codice web:
   ```bash
   npm run build
   npx cap sync ios
   ```
3. Apri il progetto in Xcode:
   ```bash
   npx cap open ios
   ```
4. Da Xcode: seleziona un Team di firma (*Signing & Capabilities*), poi *Product → Archive* per generare un `.ipa` da distribuire (TestFlight / App Store) o *Product → Run* per testare su simulatore/device.

## Stack

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) (Oxc) per l'HMR di React
- [Oxlint](https://oxc.rs) per il lint (config in `.oxlintrc.json`)
- Nessun TypeScript, nessun test suite configurato
