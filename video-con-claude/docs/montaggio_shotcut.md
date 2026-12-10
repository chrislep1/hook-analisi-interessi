# Montaggio con Shotcut (e Code to Video)
Fonti: Shotcut User Guide (dic. 2026), Code to Video User Guide (Digital Paradise, ott. 2026).

## Shotcut: flusso base
1. Nuovo progetto → imposta subito la Video Mode (es. 1080p 30). In Automatic si blocca sul primo file; non cambiarla a metà.
2. Importa (File > Open, Playlist, drag & drop).
3. Source player: In (I), Out (O).
4. In timeline: Append (A), Insert (V), Overwrite (B).
5. Taglia: Split (S), Ripple delete (X), Lift (Z); Ripple on/off Ctrl+R; snapping Ctrl+P.
6. Testo, filtri, transizioni, audio.
7. Salva (Ctrl+S, MLT XML: contiene solo i link ai media) → Esporta (Ctrl+E), non chiudere finché il job non finisce.

## Concetti
- Tracce video: quella più alta copre la sotto (blend "Over"). Tracce audio A1, A2…
- Keyframe: Hold, Linear, Smooth + easing.
- Proxy (F9): copie leggere per montare fluido.
- Transizione: sovrapponi due clip sulla stessa traccia (X viola) = dissolvenza + crossfade audio; togli con Lift per non spostare nulla.

## Per video brevi
- Testo: Text Generator (Simple, Rich, Typewriter) o filtro Text: Simple (`#timecode#`, `#filename#`).
- Sottotitoli: Subtitles → Speech to Text (whisper.cpp) → revisione → Subtitle Burn-In su Output.
- Audio: Ducking automatico (Threshold, Max Reduction, Fade), Audio Mixing Assistant (ruoli + loudness obiettivo).
- Colore: Color Grading (ombre/mezzitoni/luci, non esposizione), Levels, LUT 3D; controlla con gli scope.
- Verticale: Video Mode Non-Broadcast (risoluzioni pari, max 8192) oppure filtro Reframe su Output (preset 9:16, keyframe, tracking; non con Linear 10-bit). Blur: Pad per orizzontale → verticale.

## Export
| Scenario | Contenitore | Codec | Risoluzione | Qualità |
|---|---|---|---|---|
| Default | MP4 | H.264 | come il progetto | alta |
| Anteprima | MP4 | H.264 hw | 1280×720 | 45–55% |
| Web | MP4 | H.264 | 1920×1080 | 60–70% |
| Master | MOV/MKV | ProRes / H.264 alta | sorgente | alta/lossless |
Encoder hardware (NVIDIA/AMD/Intel QSV) solo H.264/HEVC. Export da Timeline, Playlist, Source o Marker.

## Code to Video (browser)
- 24 template (Title reveal, Lower thirds, Kinetic caption, Countdown, End screen…) o codice TSX "stile Remotion" (sottoinsieme API).
- Formati 16:9, 9:16, 1:1, 4:5; frame = fps × secondi.
- Audio: 6 loop + 12 SFX, upload ≤ 20 MB, un solo effetto per video.
- Export MP4 (H.264), WebM, PNG ZIP (≤ 600 frame), MP3, TSX; niente GIF né alpha in MP4/WebM.
- Salva sempre MP4 + `.ctvproject` (≤ 50 MB, solo locale; logout dopo 10 min di inattività).
