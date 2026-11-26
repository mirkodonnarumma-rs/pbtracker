# Installare PB Tracker su iPhone con il computer

Apple permette di installare app fuori dall'App Store solo passando da un computer. Usiamo un programma gratuito, **Sideloadly**, e il tuo account Apple (lo stesso che usi sull'iPhone).

Ti servono:

- un computer **Windows o Mac** (con Linux questi programmi non funzionano: usa la [versione dal browser](iphone-web.md));
- il cavo per collegare l'iPhone;
- il tuo Apple ID (email e password).

La parte sul computer si fa una volta sola. Poi l'app va rinnovata ogni 7 giorni: lo spiego in fondo.

## 1. Prepara il computer (una volta sola)

**Solo su Windows:** installa **iTunes** e **iCloud** scaricandoli dal sito di Apple, **non** dal Microsoft Store. I link giusti sono nella pagina di download di Sideloadly. Se li hai già presi dal Microsoft Store, disinstallali prima.

Poi, su Windows e su Mac:

1. Vai su **sideloadly.io**, scarica Sideloadly e installalo.
2. Dalla pagina **Releases** di PB Tracker (vedi [dove trovarla](README.md#dove-trovo-la-pagina-releases)) scarica il file che finisce con **`.ipa`** (per esempio `PBTracker-1.0.0.ipa`).

## 2. Installa l'app

1. Collega l'iPhone al computer con il cavo e sbloccalo. Se l'iPhone chiede **Autorizzare questo computer?**, tocca **Autorizza** e inserisci il codice.
2. Apri Sideloadly. In alto deve comparire il nome del tuo iPhone.
3. Trascina il file `.ipa` nella finestra di Sideloadly.
4. Nel campo **Apple account** scrivi la tua email Apple, poi premi **Start**.
5. Inserisci la password dell'Apple ID. Se ti arriva un codice sull'iPhone, scrivilo in Sideloadly.
6. Aspetta la scritta **Done**: l'icona di PB Tracker compare sull'iPhone.

> La password va solo ad Apple. Se preferisci, puoi creare un Apple ID nuovo apposta.

## 3. Sblocca l'app sull'iPhone (una volta sola)

Se tocchi l'icona adesso, l'iPhone dice che lo sviluppatore non è attendibile. Si sistema così:

1. **Impostazioni → Generali → VPN e gestione dispositivi.** Tocca la voce con la tua email, poi **Autorizza** e conferma.
2. **Impostazioni → Privacy e sicurezza → Modalità sviluppatore** (in fondo alla pagina). Attivala e tocca **Riavvia**. Dopo il riavvio, tocca **Attiva** e inserisci il codice.
   Se la voce non c'è, chiudi e riapri l'app PB Tracker una volta e torna a controllare.
3. Apri PB Tracker. Fatto!

La prima volta che fai partire un recupero, l'app chiede di mandarti notifiche: rispondi **Consenti**, così senti la fine del recupero anche a schermo spento.

## Ogni 7 giorni: rinnovare l'app

Con un Apple ID gratuito, Apple fa scadere l'app dopo 7 giorni: l'icona resta ma non si apre più. **I tuoi dati non si perdono**, basta rinnovarla:

- **In automatico:** in Sideloadly attiva **Auto refresh** (rinnovo automatico). Se il computer è acceso e l'iPhone è collegato alla stessa rete Wi-Fi, ci pensa lui.
- **A mano:** collega l'iPhone e rifai il passo 2 con lo stesso file `.ipa`. Si mette sopra quella vecchia e i dati restano.

## Aggiornare

Scarica il nuovo `.ipa` dalla pagina Releases e rifai il passo 2. **Non cancellare l'app** prima: cancellandola perdi anche i dati.

## In alternativa: AltStore

Se Sideloadly non va d'accordo con il tuo computer, puoi usare **AltStore** (altstore.io), un programma gratuito che fa la stessa cosa e rinnova l'app in automatico via Wi-Fi. Segui la guida sul loro sito per installare AltStore, poi da AltStore sull'iPhone tocca **+** e scegli il file `.ipa` di PB Tracker.

## Se qualcosa va storto

- **«Hai raggiunto il limite di app»:** con un Apple ID gratuito puoi avere al massimo 3 app installate in questo modo. Togline una che non usi.
- **Sideloadly non vede l'iPhone:** sblocca l'iPhone, prova un altro cavo o un'altra porta USB e, su Windows, controlla di aver installato iTunes dal sito di Apple.
- **Problemi di password:** se hai attivato l'autenticazione a due fattori, inserisci il codice che ti arriva sull'iPhone quando Sideloadly lo chiede.
