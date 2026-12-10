# Sottotitoli animati (word highlight)
Fonti: captions.js guida "Whisper animated captions"; repo 0x00000003/remotion-word-highlight-subtitles (MIT-0, skill v0.1.4); Shotcut User Guide (Speech to Text, Subtitle Burn-In); Code to Video (SRT/VTT).

## Pipeline
1. Estrai audio se serve: `ffmpeg -vn -ac 1 -ar 16000` (mono 16 kHz).
2. Trascrivi con timestamp PER PAROLA (non per segmento):
   - API OpenAI `whisper-1`, `response_format: "verbose_json"`, `timestamp_granularities: ["word"]`;
   - oppure openai-whisper (`word_timestamps=True`) o faster-whisper.
3. Pulisci: trim degli spazi, elimina token di sola punteggiatura e parole vuote; correggi nomi, numeri, termini stranieri (`--replace`, `--replace-phrase`). Revisione OBBLIGATORIA prima del render.
4. Salva una volta `words.json` e riusalo.
5. Converti in caption: spezza per punteggiatura, gap tra parole (~260 ms), durata (~4,2 s), lunghezza (~28 caratteri).
6. Rendering evidenziato sincronizzato al tempo del video.
7. Verifica: still a campione, poi `ffprobe` su durata e audio.

## Formati dati
```ts
// Whisper → browser (captions.js)
words.map(w => ({ word: w.word.trim(), startTime: w.start, endTime: w.end }))
```
```json
{ "text": "frase", "startMs": 11860, "endMs": 13180,
  "tokens": [ { "text": "parola", "startMs": 11860, "endMs": 12360, "keyword": false } ] }
```
Forme accettate da captions.js server: `words` in cima, `segments[].words`, oppure `[{word,start,end}]`.

## Logica di evidenziazione (Remotion)
```tsx
const frame = useCurrentFrame();
const {fps, height, width} = useVideoConfig();
const currentMs = (frame / fps) * 1000;
const cap = captions.find(c => currentMs >= c.startMs && currentMs < c.endMs);
// per ogni token: attivo se currentMs >= t.startMs && currentMs < t.endMs
```
(La logica è descritta nella skill; questo snippet è una riscrittura, il componente completo non era nei file letti.)

## Stile e leggibilità (repo word-highlight)
- Base bianca; parola attiva gialla `#FFE45C`; parole chiave (poche) `#D6FFF8`.
- Font: ~60 px su 1080p landscape, mai < 56 px. Formula del repo: `height * (isLandscape ? 0.056 : 0.032)`.
- Posizione: banda bassa, `bottom = height * 0.28`; non coprire volto/mento nei talking head.
- Contorno con `textShadow` multidirezionale; `WebkitTextStroke` al massimo 1.5 px.
- Niente box neri grandi; eventuale backing con opacità ≤ 0.16.
- Punteggiatura nascosta a schermo ma usata per spezzare.

## Alternative senza codice
- captions.js: `npx captions.js burn ... --preset Karaoke` o `burnCaptions` in Node (servono ffmpeg + ffprobe nel PATH). Stesso renderer per anteprima ed export.
- Shotcut: pannello Subtitles → Speech to Text (whisper.cpp, 2 job) → revisione → filtro Subtitle Burn-In sull'Output.
- Code to Video: SRT/VTT (< 2 MB) o generati da script (timing stimato, non allineato al parlato).
