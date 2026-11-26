# Informativa privacy

*Ultimo aggiornamento: 26 novembre 2026. Vale per l'app PB Tracker by Mirko (già GymBro) dalla versione 1.0.0 su Android, iOS e web.*

## In breve

- **I tuoi dati restano sul tuo dispositivo.** L'app non ha server, account, pubblicità, analytics né tracciamento, e non invia nulla allo sviluppatore.
- Lo sviluppatore **non riceve né conserva** alcun dato inserito nell'app e quindi non può consultarlo, correggerlo o cancellarlo per te: lo controlli tu, sul tuo dispositivo.
- I dati escono dal dispositivo solo quando **tu** esporti e condividi la scheda, oppure tramite il **backup del sistema operativo** (Google su Android, iCloud o computer su iOS), se lo hai attivo.

## Quali dati tratta l'app

Solo quelli che inserisci tu:

- la scheda di allenamento importata (il file xlsx e il suo nome) e le sessioni già presenti nel suo foglio Log;
- le serie registrate: ripetizioni, carico, RIR e data;
- note per serie, serie di riscaldamento, giorni ed esercizi saltati;
- lo stato del recupero in corso, per ritrovarlo riaprendo l'app;
- una copia di backup dei dati sostituiti dall'ultimo import di una scheda diversa (o dall'ultimo ripristino di un backup).

Le **note sono testo libero**. Se ci scrivi informazioni sulla tua salute (dolori, infortuni, sensazioni), restano anche quelle solo sul dispositivo, con le stesse regole degli altri dati. Valuta cosa scrivere se poi condividi il file esportato.

L'app non raccoglie nome, email, posizione, contatti, identificativi del dispositivo o dati di utilizzo.

## Dove sono conservati

- **Android:** nella memoria privata dell'app (WebView e SharedPreferences), non accessibile alle altre app.
- **iOS:** nella memoria privata dell'app (WebView e un file nella cartella Application Support dell'app).
- **Web:** nella memoria del browser per il sito dell'app (`localStorage`). Il browser può cancellarla, per esempio se pulisci i dati di navigazione o, su Safari, dopo un lungo periodo senza usare il sito non installato.

I dati restano finché non li cancelli tu. Lo sviluppatore non applica scadenze, perché non li conserva.

## Quando i dati escono dal dispositivo

- **Esportazione e backup.** Con *Esporta xlsx aggiornato* o *Backup → Salva backup* l'app crea un file e apre il menu di condivisione del sistema (su Android puoi anche salvarlo sul telefono, nella cartella che scegli): il file va dove scegli tu (email, chat, cloud, il tuo personal trainer…). Da lì valgono le regole del servizio che usi. Il file di backup contiene tutti i dati dell'app, note comprese: conservalo in un posto sicuro.
- **Backup Android.** Se il backup di Google è attivo sul telefono, Android include i dati dell'app nel backup del tuo account Google, così puoi ritrovarli cambiando telefono. Lo gestisci da *Impostazioni → Google → Backup* (il percorso varia secondo il produttore). Il backup è trattato da Google secondo la sua informativa.
- **Backup iOS.** I dati dell'app sono inclusi nel backup iCloud o del computer, se lo hai attivo. Il backup è trattato da Apple secondo la sua informativa.
- **Versione web.** Per scaricare l'app web il browser si collega a GitLab Pages, che la ospita. Come ogni sito, GitLab riceve indirizzo IP e dati tecnici della richiesta e li tratta secondo la propria informativa. Dopo il primo caricamento l'app funziona anche offline; i dati che inserisci non vengono mai inviati a GitLab.

## Permessi

- **Notifiche** (Android 13+ e iOS): per avvisarti della fine del recupero anche a schermo bloccato. Vengono chieste la prima volta che parte un recupero; se le neghi, il suono c'è solo con l'app aperta.
- **Allarmi esatti** (Android): perché l'avviso di fine recupero arrivi all'orario giusto.
- **Accesso a Internet** (Android): dichiarato di base dal framework Capacitor. L'app non lo usa per inviare dati.
- **Schermo sempre acceso:** durante un esercizio o un recupero, solo mentre l'app è aperta.

## Cancellare i dati

- **Android:** *Impostazioni → App → PB Tracker → Spazio di archiviazione → Cancella dati*, oppure disinstalla l'app. Eventuali copie nel backup Google si gestiscono dalle impostazioni del backup.
- **iOS:** disinstalla l'app. Eventuali copie in iCloud si gestiscono dalle impostazioni di iCloud.
- **Web:** cancella i dati del sito dalle impostazioni del browser.

## I tuoi diritti

Lo sviluppatore non tratta i dati che inserisci nell'app, quindi non c'è nulla che possa fornirti, correggere o cancellare per te: hai già il pieno controllo dei dati sul tuo dispositivo, compresa l'esportazione. Per i dati trattati da Google, Apple o GitLab (backup, hosting) rivolgiti a loro secondo le rispettive informative. Puoi sempre presentare reclamo all'autorità di controllo, in Italia il Garante per la protezione dei dati personali.

## Contatti e modifiche

Per domande su questa informativa apri una issue nel [repository GitHub del progetto](https://github.com/mirkodonnarumma-rs/pbtracker/issues). Per problemi di sicurezza segui [SECURITY.md](SECURITY.md). Se l'informativa cambia, la nuova versione è pubblicata nel repository con la data di aggiornamento e le modifiche sono indicate nel [CHANGELOG](CHANGELOG.md).
