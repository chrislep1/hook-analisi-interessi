# Hook e analisi degli interessi – sito di studio

Sito statico (HTML/CSS/JS, nessuna dipendenza) per studiare le ricerche su hook, attenzione, curiosità, viralità e analisi/segmentazione degli interessi.

## Come usarlo
- **Locale:** apri `index.html` con doppio clic (funziona offline).
- **Da un altro PC:** `git clone` del repo (o "Download ZIP" da GitHub) e apri `index.html`.

## Sezioni
Panoramica (mappa) · Fonti (schede filtrabili, autoverifica, note) · Modelli interattivi · Numeri chiave · Glossario · Tabella di confronto · Analizza un hook · Ripasso (flashcard, quiz) · Note.

I progressi (fonti studiate, note, flashcard) sono salvati nel browser: usa **Esporta/Importa progressi** per trasferirli.

## Struttura
- `index.html` – pagina
- `css/style.css` – stile (tema chiaro/scuro)
- `js/data.js` – contenuti: `SOURCES`, `GLOSSARY`, `STATS`
- `js/app.js` – logica
- `pdf/` – PDF locali delle fonti

## Fonti non accessibili
Theseus (tesi finlandese), SSRN 6676438 e ResearchGate "Stopping the Scroll" bloccano l'accesso automatico. Salva i PDF in `pdf/` per integrarli.

## Seconda ricerca: Video con Claude
Nella cartella `video-con-claude/` (regia, storyboard, Remotion, Blender, FFmpeg). `APRI.html` mostra entrambe le ricerche.
`crea-zip.ps1` rigenera `Ricerche.zip` con tutto.
