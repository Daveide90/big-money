# Big Money

**[English](#english)** · **[Italiano](#italiano)**

The work you did, the work still to do, and what is left after taxes: a pocket ledger for freelance healthcare professionals in Italy. · Il lavoro fatto, quello da fare e quanto resta dopo tasse e contributi: per chi esercita una professione sanitaria con partita IVA.

Version 1.5.0 · Android 8 or later, or any browser · works offline · not on Google Play.

<p align="center">
  <a href="https://github.com/Daveide90/big-money/releases/latest/download/BigMoney.apk"><img src="docs/pulsante-download.svg" width="340" alt="Download APK · Scarica l'APK"></a>
</p>
<p align="center"><sub><a href="https://github.com/Daveide90/big-money/releases/latest/download/BigMoney.html">Or the single HTML file, for any browser · Oppure il file HTML unico, per qualsiasi browser</a></sub></p>
<p align="center"><sub><a href="https://github.com/Daveide90/big-money/releases">All versions, notes and SHA-256 · Tutte le versioni, note e SHA-256</a></sub></p>

<table>
<tr><td align="center" width="25%"><img src="docs/schermate/01_home.png" width="190" alt="Summary: payments expected, cashed in, taxes / Riepilogo: pagamenti attesi, incassato, tasse"></td><td align="center" width="25%"><img src="docs/schermate/02_mesi.png" width="190" alt="A month: hours per client on the calendar / Un mese: le ore per committente sul calendario"></td><td align="center" width="25%"><img src="docs/schermate/03_fatture.png" width="190" alt="Invoices: issued, overdue, paid / Fatture: emesse, scadute, incassate"></td><td align="center" width="25%"><img src="docs/schermate/04_setup.png" width="190" alt="Setup: the tax figures, all editable / Setup: i parametri fiscali, tutti modificabili"></td></tr>
<tr><td align="center"><b>Summary</b> · Riepilogo</td><td align="center"><b>Months</b> · Mesi</td><td align="center"><b>Invoices</b> · Fatture</td><td align="center"><b>Setup</b> · Setup</td></tr>
</table>

<sub>Screens taken from the app with made-up data: «Studio Alfa» and «Residenza Beta» do not exist. The interface is in Italian. · Schermate prese dall'app con dati inventati: «Studio Alfa» e «Residenza Beta» non esistono.</sub>

---

## English

I designed Big Money for people who, like me, run a professional activity as freelancers with an Italian VAT number (*partita IVA*) and want to keep track of the work done and the work still to do. The typical user is a healthcare professional on the flat-rate tax scheme (*regime forfettario*).

### What it does

| Area | What you can do |
|---|---|
| **Work** | Write the hours, or the days, worked for each client on a monthly calendar, with a rate per client. Notes on each shift. Workplaces per client, if you move between sites. |
| **Invoices** | Each month's work becomes invoices to issue. Mark them issued and paid, set the payment terms per client, join several activities in one invoice. Overdue invoices are flagged, with a ready-made reminder to send from your mail app. |
| **Taxes and contributions** | An estimate of pension contributions, flat tax, stamp duty and what is left, both on what you cashed in (what you actually pay taxes on) and on what you worked. |
| **Expenses** | Personal and professional expenses, to see the real net amount after what goes out. |
| **Years** | One year at a time, from 2026 on; the other years stay archived. |
| **Your data** | Export a backup, or save a single HTML file with your data inside. Import them on another device. |

### Limits

It is an estimate, not tax advice. It does not replace an accountant, it does not file the tax return, it does not compute advance payments and it does not pay anything. Check every figure before you pay.

The built-in figures are those of the flat-rate scheme and of ENPAPI, the nurses' pension fund: they were checked against the official texts on 16 December 2026. If you belong to another fund, choose «Personalizzata» in Setup and enter your own rates. For people who pay into the INPS *Gestione separata* the calculation was not verified.

[FONTI.md](FONTI.md) lists each figure with its source, the points that could not be confirmed and the simplifications of the calculation. The figures do not update by themselves: check them again every year.

The interface is in Italian only.

### Privacy and permissions

There is no account, no server, no advertising, no usage statistics. The Android app has no Internet permission, so it cannot send anything anywhere.

| Item | Big Money |
|---|---|
| Data collected by the author | None |
| Data shared with third parties | None by the app. Only on your request: an exported file goes to the app you choose; a payment reminder opens your mail app with a ready text |
| Where the data are | In the app's private storage on the phone, or in the browser's storage if you use the HTML file. Not encrypted by the app |
| Android backup | Switched off for this app (`allowBackup="false"`). To move to a new phone, export a backup from Setup and import it there |
| Permissions | None requested. The package contains one internal permission that the AndroidX library adds for itself |

An exported backup is a plain file: keep it as you would keep your invoices. Full text: [privacy policy](PRIVACY.md).

### How I approached security

The app opens no documents from other people and never goes online, which removes most of the usual risks. Before this release the Android code was read in full and the HTML was searched for network calls, unescaped text and unsafe file names; the 16 libraries in the Android package were checked against the public OSV vulnerability database (none known on 16 December 2026); 87 automated tests cover the calculation, one of them redone by hand from the law.

There has been no independent audit and no fuzzing. A backup file from someone you do not know should not be imported. How to report a problem: [SECURITY.md](SECURITY.md).

### Install

On the phone: download `BigMoney.apk`, open it and allow installation from your browser or file manager when Android asks. Android 8 or later.

On a computer, or without installing anything: download `BigMoney.html` and open it in a browser. Your data stay in that browser.

### About the author

I am not a professional programmer but an enthusiast. This app was written with the help of AI tools and comes with no warranty. I played an active role in its architecture, features, project direction, design and technical review.

### Build

JDK 17 and the Android SDK:

```bash
./gradlew assembleDebug
```

The whole app is one file, `app/src/main/assets/index.html`; the Android project only wraps it. The tests of the calculation need Python 3 and Node.js:

```bash
python3 tools/extract_engine.py app/src/main/assets/index.html tools/engine.js
```

```bash
node tools/test_engine.js
```

### Licences

[PolyForm Small Business 1.0.0](LICENSE) for the app: free to use, change and share for individuals and for businesses with fewer than 100 people and less than 1,000,000 US dollars (2019 value) of revenue in the previous tax year. Larger companies need a separate agreement with the author.

The Android package contains AndroidX and Kotlin libraries under the Apache License 2.0: [LICENZE-DI-TERZI.md](LICENZE-DI-TERZI.md).

### Feedback

Problems and ideas: open an issue on this repository. Security problems: see [SECURITY.md](SECURITY.md). Do not post real data of yours or of your clients.

---

## Italiano

Ho pensato Big Money per chi, come me, gestisce un'attività professionale con partita IVA e vuole tenere traccia del lavoro svolto e di quello da svolgere. L'utente tipico è un esercente delle professioni sanitarie in regime forfettario.

### Cosa fa

| Area | Cosa puoi fare |
|---|---|
| **Lavoro** | Segnare su un calendario mensile le ore, o le giornate, fatte per ogni committente, ognuno con la sua tariffa. Appunti su ogni turno. Presidi per committente, se lavori in più sedi. |
| **Fatture** | Il lavoro del mese diventa fatture da emettere. Le segni emesse e incassate, imposti i termini di pagamento di ogni committente, unisci più attività in una fattura. Le fatture scadute vengono segnalate, con un sollecito già scritto da mandare dalla tua app di posta. |
| **Tasse e contributi** | Una stima di contributi previdenziali, imposta sostitutiva, marche da bollo e di quello che resta, sia sull'incassato (quello su cui paghi davvero) sia sul lavorato. |
| **Spese** | Spese personali e professionali, per vedere il netto vero dopo le uscite. |
| **Anni** | Un anno alla volta, dal 2026 in poi; gli altri anni restano in archivio. |
| **I tuoi dati** | Esporti un backup, oppure salvi un file HTML unico con i dati dentro. Li importi su un altro dispositivo. |

### Limiti

È una stima, non una consulenza fiscale. Non sostituisce il commercialista, non compila la dichiarazione, non calcola acconti e saldi e non versa niente. Prima di pagare, controlla ogni cifra.

I numeri già inseriti sono quelli del regime forfettario e dell'ENPAPI, la cassa degli infermieri: sono stati confrontati con i testi ufficiali il 16 dicembre 2026. Se sei iscritto a un'altra cassa, scegli «Personalizzata» nel Setup e scrivi le tue aliquote. Per chi versa alla Gestione separata INPS il calcolo non è stato verificato.

[FONTI.md](FONTI.md) riporta ogni numero con la sua fonte, i punti che non è stato possibile confermare e le semplificazioni del calcolo. I numeri non si aggiornano da soli: ogni anno vanno ricontrollati.

### Privacy e permessi

Non c'è un account, non c'è un server, non c'è pubblicità, non ci sono statistiche d'uso. L'app Android non ha il permesso di accedere a Internet: non può mandare niente a nessuno.

| Voce | Big Money |
|---|---|
| Dati raccolti dall'autore | Nessuno |
| Dati condivisi con terzi | Nessuno da parte dell'app. Solo su tua richiesta: un file esportato va all'app che scegli tu; un sollecito apre la tua app di posta con il testo pronto |
| Dove stanno i dati | Nella memoria privata dell'app sul telefono, o in quella del browser se usi il file HTML. L'app non li cifra |
| Backup di Android | Spento per questa app (`allowBackup="false"`). Per cambiare telefono, esporta un backup dal Setup e importalo sul nuovo |
| Permessi | Nessuno richiesto. Nel pacchetto c'è un permesso interno che la libreria AndroidX aggiunge da sola |

Un backup esportato è un file in chiaro: conservalo come conserveresti le tue fatture. Testo completo: [informativa sulla privacy](PRIVACY.md).

### Come ho affrontato la sicurezza

L'app non apre documenti di altri e non va mai in rete: questo toglie gran parte dei rischi soliti. Prima di questa versione il codice Android è stato letto per intero e nell'HTML sono state cercate chiamate di rete, testi non protetti e nomi di file pericolosi; le 16 librerie del pacchetto Android sono state confrontate con la banca dati pubblica delle vulnerabilità OSV (nessuna nota al 16 dicembre 2026); 87 prove automatiche coprono il calcolo, e una è rifatta a mano dalla legge.

Non c'è stato un controllo indipendente e non ci sono prove con dati casuali. Un file di backup di una persona che non conosci non va importato. Come segnalare un problema: [SECURITY.md](SECURITY.md).

### Installare

Sul telefono: scarica `BigMoney.apk`, aprilo e consenti l'installazione dal browser o dal gestore dei file quando Android lo chiede. Android 8 o successivo.

Sul computer, o senza installare niente: scarica `BigMoney.html` e aprilo nel browser. I dati restano in quel browser.

### Chi la sviluppa

Non sono un programmatore professionista ma un appassionato. Questa app è scritta con l'aiuto di strumenti di intelligenza artificiale ed è offerta senza garanzie. Ho svolto un ruolo attivo nell'architettura, nelle funzionalità, nella direzione del progetto, nel design e nel controllo tecnico.

### Compilare

JDK 17 e Android SDK:

```bash
./gradlew assembleDebug
```

Tutta l'app è un file, `app/src/main/assets/index.html`; il progetto Android lo avvolge soltanto. Le prove del calcolo chiedono Python 3 e Node.js:

```bash
python3 tools/extract_engine.py app/src/main/assets/index.html tools/engine.js
```

```bash
node tools/test_engine.js
```

### Licenze

[PolyForm Small Business 1.0.0](LICENSE) per l'app: si può usare, modificare e ridistribuire gratis se sei una persona o un'attività con meno di 100 persone e meno di 1.000.000 di dollari (valore 2019) di ricavi nell'anno fiscale precedente. Le aziende più grandi hanno bisogno di un accordo a parte con l'autore.

Il pacchetto Android contiene librerie AndroidX e Kotlin con licenza Apache 2.0: [LICENZE-DI-TERZI.md](LICENZE-DI-TERZI.md).

### Segnalazioni

Problemi e idee: apri una issue su questo repository. Problemi di sicurezza: vedi [SECURITY.md](SECURITY.md). Non pubblicare dati veri tuoi o dei tuoi committenti.
