# Blender da riga di comando (headless)
Fonti: Blender StackExchange (q. 80, 3061, 259396), TerminalSkills blender-render-automation (2026), Kevin Singh (2026).

## Regola chiave
Gli argomenti sono eseguiti IN ORDINE: prima il file .blend e le opzioni, per ultimi `-f`/`-a`.

## Flag
| Flag | Lungo | Significato |
|---|---|---|
| `-b` | `--background` | Senza interfaccia |
| `-P x.py` | `--python` | Esegue uno script |
| `-o path` | `--render-output` | Percorso output (`//` = relativo al .blend, `####` = numero frame) |
| `-F PNG` | `--render-format` | Formato (TGA, JPEG, PNG, BMP, EXR, TIFF…; H264 NON valido qui) |
| `-E CYCLES` | `--engine` | Motore |
| `-x 1` | `--use-extension` | Aggiunge l'estensione |
| `-s N` / `-e N` | | Frame iniziale / finale |
| `-f N` | `--render-frame` | Un frame |
| `-a` | `--render-anim` | Tutta l'animazione |
| `--` | | Gli argomenti dopo vanno allo script (`sys.argv`) |
| `--factory-startup` | | Ignora le preferenze utente |
| `--python-exit-code 1` | | Esce con errore se lo script fallisce (CI) |
| `--disable-autoexec` | | Non eseguire script di .blend non tuoi |

## Esempi
```bash
blender -b file.blend -o //test_ -E CYCLES -F PNG -x 1 -f 5      # → test_0005.png
blender -b scene.blend -s 1 -e 100 -o //renders/shot_#### -a
blender -b scene.blend --python setup_render.py -f 1 -- --cycles-device OPTIX
blender -b -P build_scene.py          # costruisce e salva la scena
blender -b scene.blend -a             # renderizza
blender -b --factory-startup file.blend --python script.py --python-exit-code 1
```

## Impostazioni via Python
Risoluzione/formato video non hanno tutti un flag: imposta `scene.render.*` in uno script (vedi `bpy_camera.md`), poi:
- passa `-a`, oppure
- chiama `bpy.ops.render.render(animation=True)` nello script: se lo script fallisce il render non parte; permette più render con range diversi.

## Limiti
- Viewport Render (`bpy.ops.render.opengl(animation=True)`) NON funziona in background: "Cannot use OpenGL render in background mode" (limite nel codice, Blender 3.1.2). Usa EEVEE/Cycles.
- Alternativa interattiva: server MCP Blender, ma non ha autenticazione e esegue qualsiasi Python (Singh): usalo solo in locale.

## Dopo il render
Unisci frame e audio con FFmpeg (vedi `ffmpeg_java.md`).
