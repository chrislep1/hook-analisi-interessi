# Progetto: sito di studio "Hook e analisi degli interessi"

Sito statico in italiano per studiare le fonti di ricerca su hook, attenzione, curiosità, viralità, segmentazione e predizione degli interessi. Repo GitHub privato: `hook-analisi-interessi`.

## Struttura
- `index.html` + `css/style.css` + `js/app.js` (logica) + `js/data.js` (tutti i contenuti).
- Contenuti in `js/data.js`: `SOURCES` (schede: thesis, concepts, findings, practice, caution, quiz, cats, type, status), `GLOSSARY`, `STATS`. Le categorie stanno in `CATS`, i tipi in `TYPES`.
- `pdf/`: PDF locali (Carapellese, Berger & Milkman GfK).
- Anteprima: `.claude/launch.json` → `python -m http.server 8765`. Il sito funziona anche aprendo `index.html` direttamente.

## Regole
- Testi in italiano, parafrasati dalle fonti (niente copie letterali), basati su ciò che si legge nelle fonti, non sulla memoria.
- Segnare il livello di evidenza (`type`) e lo `status` (full/partial/abstract/blocked); mettere in `caution` i dati non verificati.
- Per aggiungere una fonte: nuovo oggetto in `SOURCES` (+ eventuali voci in `GLOSSARY`/`STATS` con l'`id`). Nessun build step.
- Risposte all'utente brevi (vuole ridurre i token).
- Fonti bloccate (anti-bot): theseus.fi, SSRN 6676438, ResearchGate 410605178. Lo scan di Loewenstein non ha testo: va letto come immagini (PyMuPDF installato nel Python 3.10 utente).

## Seconda ricerca nello stesso repo
- `video-con-claude/` è una COPIA della cartella `D:\RICERCA\video con claude` (sorgente principale, con il suo CLAUDE.md e i docs). Modifica là, poi ricopia qui e fai commit/push.
- `APRI.html` = pagina iniziale con entrambe le ricerche. `crea-zip.ps1` crea `D:\RICERCA\Ricerche.zip`.
