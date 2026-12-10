# Storyboard e shot list
Fonti: template "What's Your Story?" (template.net), Utah Film Center, Toon Boom Storyboard Pro (2007), Pearson BTEC.
Per le regole di inquadratura vedi `regole_camera.md`.

## Principi
- Lo storyboard è uno "script visivo": un pannello per inquadratura, non ogni fotogramma.
- Deve essere una mappa che qualunque regista potrebbe seguire; disegno semplice ok (omini).
- Compila ogni campo; scrivi N/A se non serve.
- Prima di disegnare: script completo, struttura in sequenza di inquadrature, formato di destinazione.
- Esercizio Utah "Nine Sentence Story": 9 frasi → 9 pannelli → 9 inquadrature, 30–60 s, senza dialoghi.
- Test di qualità: un altro gruppo deve poter raccontare la storia solo dal tuo storyboard.

## Template pannello (testo)
```
PROGETTO: ___  SCENA: __  SHOT: __ (es. 6A)  PANNELLO: __/__  DURATA: __ s
FORMATO: 16:9 | 9:16 | 1:1 | 4:5      LOCATION: ___
VISUAL: [descrizione/disegno; frecce = moto del soggetto;
         camera: inizio (verde) → fine (rosso)]
INQUADRATURA: EST | WS | MS | CU | ECU | 2S | OTS
ANGOLO: occhi | alto | basso | dutch
MOVIMENTO CAMERA: fissa | pan | tilt | track | zoom | dolly-rotate  (ease: in/out)
ACTION NOTES: ___
DIALOGUE / VO: ___          SLUGGING (inizio-fine battuta): ___
AUDIO: musica | sfx | ambiente: ___
TESTO A SCHERMO / SOTTOTITOLI: ___
TRANSIZIONE OUT: stacco | tendina | dissolvenza (durata __)
NOTES: oggetti, costumi, luci, effetti, continuità (N/A se vuoto)
```

## Shot list (dopo lo storyboard)
| LOCATION | N. | TIPO | VISUAL | AUDIO | DURATA |
|---|---|---|---|---|---|
Raggruppa per location: si gira fuori ordine cronologico.

## Sinossi (Pearson)
Chi / dove / quando + trama in 3 atti: introduzione → conflitto → risoluzione.
Struttura dei video brevi (vedi hook): hook → corpo → chiusura/CTA.

## Flusso Storyboard Pro → animatic
1. Scomponi lo script, valuta ogni inquadratura, scrivi la shot list.
2. Pannelli (P = Add Panel) o nuove inquadrature (Add Shot); duplica/unisci/dividi, onion skin.
3. Transizioni: default stacco; inserita = tendina → dissolvenza, durata regolabile.
4. Camera Transform + Spread Camera Motion per movimenti su più pannelli.
5. Didascalie: Dialogue, Action Notes, Slugging, Notes. Traccia audio in Timeline.
6. Animatic ("Leica reel"): pannelli sincronizzati col sonoro → correggi il ritmo ora, costa meno.
7. Export: movie (SWF/MOV/TGA-JPG, Ctrl+E), PDF (3 pannelli/pagina), EDL/AAF, PSD, CSV.

## Storyboard → codice (uso con Claude)
- Ogni pannello = una `<Sequence>` Remotion (durata = s × fps) o un intervallo di frame in Blender.
- Transizione OUT → `<TransitionSeries.Transition>` (vedi `pattern_remotion.md`).
- Movimento camera 3D → keyframe/rig (vedi `bpy_camera.md`).
- Verifica: still a frame 0, metà, ultimo di ogni pannello.
