# Security / Sicurezza

**[English](#english)** · **[Italiano](#italiano)**

## English

Big Money keeps your work and invoice data on the device and never goes online. The main risks are a backup file built on purpose by someone else, and whoever gets hold of your unlocked phone or of an exported file.

**How to report.** Use GitHub's private reporting on this repository (Security tab › Report a vulnerability), not a public issue. Include the app version, the phone model or the browser, and the steps. Never send real data of yours or of your clients.

**What happens next.** An answer within 7 days. A confirmed problem is fixed in a new version and listed in the [CHANGELOG](CHANGELOG.md). Whoever reported it is credited, if they wish.

**Supported versions.** Only the latest release.

**How it is checked.** Before each release: the automated tests of the calculation (`tools/test_engine.js`); a search of the HTML for network calls and unescaped text; a check of the libraries in the Android package against the OSV database; a search for personal data in every file.

**Known limits.** No independent audit and no fuzzing. Data are not encrypted by the app, neither on the device nor in exported files. The page has no content security policy. Importing a backup replaces your data: import only files you exported yourself.

## Italiano

Big Money tiene sul dispositivo i dati del tuo lavoro e delle tue fatture e non va mai in rete. I rischi principali sono un file di backup costruito apposta da qualcun altro, e chi mette le mani sul tuo telefono sbloccato o su un file esportato.

**Come segnalare.** Con la segnalazione privata di GitHub su questo repository (scheda Security › Report a vulnerability), non con una issue pubblica. Indica la versione dell'app, il modello del telefono o il browser, e i passi. Non mandare mai dati veri tuoi o dei tuoi committenti.

**Cosa succede dopo.** Una risposta entro 7 giorni. Un problema confermato si corregge in una nuova versione, elencato nel [CHANGELOG](CHANGELOG.md). Chi segnala viene citato, se lo desidera.

**Versioni seguite.** Solo l'ultima release.

**Come si controlla.** Prima di ogni versione: le prove automatiche del calcolo (`tools/test_engine.js`); una ricerca nell'HTML di chiamate di rete e di testi non protetti; un controllo delle librerie del pacchetto Android sulla banca dati OSV; una ricerca di dati personali in ogni file.

**Limiti noti.** Nessun controllo indipendente e nessuna prova con dati casuali. L'app non cifra i dati, né sul dispositivo né nei file esportati. La pagina non ha una politica di sicurezza dei contenuti. Importare un backup sostituisce i tuoi dati: importa solo file che hai esportato tu.
