# Progetto: "Video con Claude" – sito di studio + docs operativi

Sito statico (index.html, css/, js/data.js = contenuti, js/app.js = logica) sulle fonti di regia, storyboard, Remotion, Blender/bpy, FFmpeg, sottotitoli. Pubblicato anche nel repo GitHub privato `hook-analisi-interessi`, sottocartella `video-con-claude/` (copia sincronizzata: vedi sotto).

## Regola salva-token: leggi i docs SOLO quando servono
Non leggere i PDF originali né tutti i docs. Apri solo il file pertinente al compito:
- Scrivere storyboard / scegliere inquadrature → `docs/regole_camera.md` (+ `docs/storyboard.md` per template e shot list)
- Convertire storyboard in codice → `docs/storyboard.md`
- Scrivere/modificare codice Remotion → `docs/pattern_remotion.md`
- Sottotitoli/caption animati → `docs/sottotitoli_animati.md`
- Generare uno script 3D Blender (camera, animazione, render) → `docs/bpy_camera.md`
- Lanciare Blender da terminale → `docs/blender_cli.md`
- FFmpeg o chiamarlo da Java → `docs/ffmpeg_java.md`
- Montaggio manuale / export Shotcut → `docs/montaggio_shotcut.md`
Ogni doc è ≤ 200 righe e contiene solo regole, tabelle e codice. Se aggiungi materiale, estrai solo l'essenziale in un .md piccolo, non incollare PDF interi.

## Regole sui contenuti
- Italiano, parafrasato, basato sulle fonti lette; segnare "da verificare" ciò che non è confermato (es. API bpy 2.61 vs 4.x/5.x).
- Fonti escluse: bookpremiumfree.com e kingofdata.live (download non autorizzati di libri protetti).
- Risposte all'utente brevi.

## Sincronizzazione col repo
Dopo modifiche: copiare questa cartella (senza `.git`) in `D:\RICERCA\hook e analisi degli interessi\video-con-claude\`, poi commit e push da lì. Lo zip unico si rigenera con `crea-zip.ps1` nel repo.
