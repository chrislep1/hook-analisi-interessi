# FFmpeg (e come guidarlo da Java)
Fonti: Cheatography ffmpeg (2017–18, datato), Mark Santos "Driving FFmpeg from Java" (foojay, nov. 2026; OpenJDK 21/27, FFmpeg 9.0.2), Baeldung ProcessBuilder (ago. 2026), Kevin Singh 2026, dolly-rotate SKILL, captions.js.
⚠️ Taglio con -ss/-t, scale, crop 9:16, burn-in, CRF NON sono nelle fonti lette: verificali con `ffmpeg -h full` prima di usarli.

## Sintassi
`ffmpeg [globali] [[opzioni input] -i input]... {[opzioni output] output}...`
- `-y` sovrascrive, `-n` mai; `-i file` senza output = info sui flussi.
- `-hide_banner -nostdin -loglevel error` per uso da programma.

## Comandi dalle fonti
```bash
# frame PNG + audio → MP4 compatibile (Singh)
ffmpeg -framerate 24 -i frames/%04d.png -i audio.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest animation.mp4
# frame con alpha → ProRes 4444 (dolly-rotate)
#   pix_fmt yuva444p10le
# estrarre frame (cheatography)
ffmpeg -i foo.avi -r 1 -s WxH -f image2 out%03d.png
# immagini → video
ffmpeg -f image2 -i foo-%03d.jpeg -r 12 -s WxH foo.avi
# audio di un file + video di un altro senza ricodifica
ffmpeg -i audio.mp4 -i video.mp4 -c copy -map 0:a -map 1:v out.mp4
# audio per Whisper (captions)
ffmpeg -i in.mp4 -vn -ac 1 -ar 16000 audio.wav
# encode con progresso leggibile (Santos)
ffmpeg -hide_banner -nostdin -y -loglevel error -i in -c:v libx264 -preset medium -c:a aac -progress pipe:1 -nostats out.mp4
# info in JSON
ffprobe -v error -print_format json -show_format -show_streams in.mp4
```
- Audio: `-an` (niente), `-c:a aac -b:a 192k -ar 48000`; `-vol 256` = 100%.
- Filtri video semplici: `-vf hflip|vflip|transpose|drawbox|delogo`.
- Loudnorm a 2 passate: misura → secondo passaggio `linear=true` coi valori misurati (controlla `normalization_type`).

## ProcessBuilder: base (Baeldung)
```java
ProcessBuilder pb = new ProcessBuilder("ffmpeg", "-i", "in.mp4", "out.mp4"); // argomenti separati, in ordine
pb.directory(new File("work"));          // cartella di lavoro
pb.environment().put("KEY", "value");    // variabili d'ambiente
pb.redirectErrorStream(true);            // stderr nello stdout
pb.redirectOutput(Redirect.appendTo(log)); // oppure inheritIO()
Process p = pb.start();
int code = p.waitFor();                  // 0 = ok
```
- Leggi l'output PRIMA di `waitFor()`; ProcessBuilder non è sincronizzato tra thread.

## Senza deadlock (Santos)
- La pipe ha un buffer di ~64 KiB: se non leggi stderr, FFmpeg si blocca e `waitFor()` non torna.
- Soluzioni: `redirectError(Redirect.DISCARD | INHERIT | to(file))`, `redirectErrorStream(true)`, oppure leggi stdout e stderr in parallelo:
```java
Process p = new ProcessBuilder(cmd).start();
try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
  Future<String> err = pool.submit(() -> new String(p.getErrorStream().readAllBytes()));
  String out = new String(p.getInputStream().readAllBytes());
  return new Result(p.waitFor(), out, err.get());
}
```
- Progresso: leggi `out_time_us` da `-progress pipe:1` (`N/A` a inizio/fine).
- Timeout e stop pulito:
```java
if (p.waitFor(limit.toMillis(), TimeUnit.MILLISECONDS)) return p.exitValue();
p.destroy();                                  // SIGTERM → MP4 chiuso bene (exit 255)
if (!p.waitFor(10, TimeUnit.SECONDS)) p.destroyForcibly(); // SIGKILL → MP4 rotto (137)
```
- Alternativa: scrivere `q` su stdin. Lavori lunghi: scrivi MKV e rimuxa a fine job.
- ffprobe JSON: numeri come stringhe, larghezza assente sui flussi audio, `avg_frame_rate` è una frazione ("30000/1001").
- Concorrenza: `Semaphore` dimensionato sull'encoder (libx264 ≈ 1 GB RAM e molta CPU per processo).
