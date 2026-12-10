# bpy: camera, animazione, render (script 3D)
Fonti: Blender Python API 2.61 (2011), Kent 2013 arXiv:1306.3481, kevinbadi dolly-rotate SKILL, TerminalSkills blender-render-automation (Blender 4.x/5.x, 2026), huanngzh bpy-renderer, ArdCarraigh Icon Generator (Blender 5.0, CC BY-NC), Kevin Singh 2026.
⚠️ L'API 2.61 è vecchia: verifica i nomi con `bpy.app.version` e gli `enum_items`. "da verificare" = non confermato per versioni recenti.

## Prima di scrivere lo script
- Leggi la versione: `bpy.app.version`.
- Engine: Cycles per il finale, EEVEE per anteprime. Nome EEVEE: `BLENDER_EEVEE_NEXT` in 4.2–4.5, `BLENDER_EEVEE` dalla 5.0 → leggilo da `bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items`.
- Output: sequenza PNG (un crash non perde i frame già fatti), poi FFmpeg.
- Percorsi relativi al .blend con `//`; su Windows niente `/tmp/`.

## Camera e lente
```python
import bpy
scn = bpy.context.scene
cam_data = bpy.data.cameras.new("Cam")
cam_data.type = 'PERSP'            # o 'ORTHO' (+ cam_data.ortho_scale)
cam_data.lens = 35.0               # mm
cam_data.sensor_width = 32.0
cam_data.clip_start, cam_data.clip_end = 0.1, 500.0
cam = bpy.data.objects.new("Camera", cam_data)
scn.collection.objects.link(cam)   # 2.61 usava scn.objects.link (da verificare)
scn.camera = cam
cam.location = (10.0, -10.0, 6.0)
```

## Keyframe
```python
for f, loc in [(1, (10, -10, 6)), (300, (-10, -10, 6)), (600, (10, -10, 6))]:
    cam.location = loc
    cam.keyframe_insert(data_path="location", frame=f)
cam.data.lens = 35.0; cam.data.keyframe_insert(data_path="lens", frame=1)
cam.data.lens = 70.0; cam.data.keyframe_insert(data_path="lens", frame=600)
```
Basso livello: `animation_data_create()`, `action.fcurves.new(data_path, index)`, `keyframe_points.add()`. Interpolazione di default: Bezier (ease in/out).

## Track To (camera che guarda un oggetto)
```python
c = cam.constraints.new('TRACK_TO')
c.target = bpy.data.objects["Cube"]
c.track_axis = 'TRACK_NEGATIVE_Z'
c.up_axis = 'UP_Y'
```
2.61 lo definisce "legacy, può torcersi"; alternativa `DAMPED_TRACK`. Orbita: `FOLLOW_PATH` su un cerchio + Track To (Kent).

## Rig dolly-rotate (prodotto)
Default skill: 5 s, 24 fps, rotazione 90°, distanza 4.0→2.5, altezza 2.0→1.5, lente 40→50 mm.
```python
import math
tgt = bpy.data.objects.new("DollyTarget", None); scn.collection.objects.link(tgt)
cam.parent = tgt                                   # camera figlia dell'empty
tc = cam.constraints.new('TRACK_TO'); tc.target = tgt
T = 5 * 24
tgt.rotation_euler = (0, 0, 0);                tgt.keyframe_insert("rotation_euler", frame=1)
tgt.rotation_euler = (0, 0, math.radians(90)); tgt.keyframe_insert("rotation_euler", frame=T)
cam.location = (1.5, -4.0, 2.0); cam.keyframe_insert("location", frame=1)
cam.location = (1.5, -2.5, 1.5); cam.keyframe_insert("location", frame=T)
```
Orbita = rotazione dell'empty; dolly = location della camera: restano separati.

## Altre camere
- Su sfera (bpy-renderer): raggio 2.7, elevazioni/azimut, EEVEE 1280×720, 24 fps; output colore, profondità, normali; `rgb = rgb*alpha + bianco*(1-alpha)` per lo sfondo bianco.
- Icone: luci a tre punti (key = forma, fill = ombre, back = contorno), camera ORTHO o PERSP con FOV adattato al bounding box, shadow catcher; `outliner.orphans_purge` tra un oggetto e l'altro.
- Animazione "a primitive" (Singh): personaggio da primitive, salti con anticipazione e squash, push-in della camera, 1920×1080, 24 fps, frame 1–360 (= 15 s).

## Impostazioni di render
```python
r = scn.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y, r.resolution_percentage = 1920, 1080, 100
r.fps = 24
scn.frame_start, scn.frame_end = 1, 120
r.image_settings.file_format = 'PNG'
r.filepath = "//frames/frame_####"
# Video diretto in 5.0: if hasattr(r.image_settings, "media_type"): r.image_settings.media_type = 'VIDEO'
#   PRIMA di r.image_settings.file_format = 'FFMPEG'
bpy.ops.wm.save_as_mainfile(filepath="//scena.blend")
bpy.ops.render.render(animation=True)   # write_still=True per un frame singolo
```
- Tutte le scene: `for s in bpy.data.scenes: ...` (StackExchange).
- Cycles: denoise `OPENIMAGEDENOISE`, device GPU (`get_devices()` dopo aver impostato il compute type). Kent: GPU ~3,4× CPU.
- `r.use_stamp = True` per metadati di controllo (Kent).

## Volumi di dati (Kent)
Cubo con materiale volumetrico + texture Voxel Data da Image Sequence (un'immagine per canale), proiezione Cube, influenza su density/emission; animazione 600 frame (20 s a 30 fps) ruotando il cubo o la camera.

Per lanciare questi script da terminale vedi `blender_cli.md`.
