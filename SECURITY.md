# Sicurezza

## Versioni supportate

Le correzioni, comprese quelle di sicurezza, escono solo come nuova versione. È supportata soltanto l'ultima versione rilasciata: chi usa una versione precedente deve aggiornare per ricevere le correzioni.

| Versione | Supportata |
|---|---|
| Ultima rilasciata | ✅ |
| Precedenti | ❌ |

## Segnalare una vulnerabilità

**Non aprire una issue pubblica** per un problema di sicurezza.

Usa la segnalazione privata di GitHub: nel [repository](https://github.com/mirkodonnarumma-rs/pbtracker), tab **Security** → **Report a vulnerability** (oppure direttamente da [qui](https://github.com/mirkodonnarumma-rs/pbtracker/security/advisories/new)). La segnalazione resta visibile solo a te e al maintainer finché non viene pubblicata una correzione.

Indica, se puoi:

- versione dell'app (in fondo alla schermata Scheda, es. `v1.0.0 · ab12cd3`) e piattaforma (Android, iOS, web);
- passi per riprodurre il problema e cosa succede;
- impatto che ti aspetti (es. perdita di dati, accesso a file);
- un file xlsx di esempio, se il problema nasce da una scheda importata. **Togli prima ogni dato personale.**

## Cosa aspettarti

PB Tracker è un progetto personale mantenuto da una sola persona nel tempo libero. Gli impegni sono quindi indicativi:

- conferma di ricezione entro 7 giorni;
- prima valutazione (confermata o no, gravità) entro 14 giorni;
- aggiornamenti sullo stato almeno ogni 14 giorni finché la segnalazione è aperta;
- per le vulnerabilità confermate, una nuova versione appena possibile, fuori dal normale calendario se serve, con un advisory di sicurezza su GitHub che ne descrive impatto e versione corretta. Chi ha segnalato viene citato, se lo desidera.

## Ambito

L'app non ha un server né account: i dati restano sul dispositivo (vedi [PRIVACY.md](PRIVACY.md)). Sono rilevanti, per esempio:

- file xlsx costruiti per bloccare l'app, corromperne i dati o eseguire codice;
- problemi che espongono i dati dell'app ad altre app o ad altri siti;
- problemi nel codice della shell iOS (`ios/`) o nella configurazione Android (`android/`);
- vulnerabilità note nelle dipendenze incluse nella build.

Sono fuori ambito i problemi che richiedono un dispositivo già compromesso (root/jailbreak) o l'accesso fisico a un telefono sbloccato, e le segnalazioni automatiche senza un impatto dimostrato.
