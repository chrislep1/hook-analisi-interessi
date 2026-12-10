# Pattern Remotion
Fonti: remotion-best-practices SKILL (openai/plugins, v4.0.506), docs remotion.dev (transitions; video come texture Three.js), skill iart-ai/remotion-video (terza parte), awesome-remotion, Code to Video user guide (2026), Itai Spector (Medium, solo intro).

## Regole d'oro
- Tutto deriva dal frame: `useCurrentFrame()` + `useVideoConfig()`. Mai `setState`, timer, `requestAnimationFrame`, `Date.now()`, `Math.random()` (usa `random(seed)`), animazioni CSS.
- `interpolate` sempre con `extrapolateLeft/Right: 'clamp'` (salvo overshoot voluto).
- Entrate naturali: `spring({frame, fps, config})`.
- Frame dentro `<Sequence>` è locale (riparte da 0).
- Frame totali = fps × secondi.
- Asset con `staticFile()`; font con `delayRender`/`continueRender`.
- Dati esterni (beat, trascrizioni) calcolati offline e passati come props.

## Snippet
```tsx
const frame = useCurrentFrame();
const {fps} = useVideoConfig();
const opacity = interpolate(frame, [0, 30], [0, 1], {
  extrapolateLeft: 'clamp', extrapolateRight: 'clamp',
});
const scale = spring({frame, fps, config: {damping: 200, mass: 1, stiffness: 100}});
```
```tsx
<Series>
  <Series.Sequence durationInFrames={60}><ShotA /></Series.Sequence>
  <Series.Sequence durationInFrames={60} offset={-15}><ShotB /></Series.Sequence>
</Series>
```
- `offset` negativo = sovrapposizione (crossfade).
- `<Composition>` con `schema` zod + `defaultProps`; durata dai dati con `calculateMetadata`.

## Transizioni (`@remotion/transitions`, da v4.0.53)
- Installa: `npx remotion add @remotion/transitions`.
- `<TransitionSeries>` = `<Series>` con transizioni tra scene.
- `useTransitionProgress()` dà il progresso dentro la scena; esistono audio transitions e `makeHtmlInCanvasPresentation()`.
- Dettagli (presentazioni, timing) nelle sottopagine della doc: da verificare prima dell'uso.

## Three.js e video come texture
- `<ThreeCanvas>` da `@remotion/three`.
- Video su mesh: `<Video src headless muted onVideoFrame={...}>` di `@remotion/media` (≥ v4.0.387) → disegna su `OffscreenCanvas` → `CanvasTexture` con `needsUpdate = true`.
- In rendering ThreeCanvas usa `frameloop='never'`: in `onVideoFrame` chiama `advance()` (sincrono), NON `invalidate()` (asincrono → frame vecchi con concurrency > 1). In preview basta `invalidate()`.
- `useVideoTexture` / `useOffthreadVideoTexture` sono deprecati.
- react-three-fiber (r186 / fiber 9.8): con `frameloop="never"`, `advance()` vuole secondi; in `useFrame` usa `delta`, muta via ref, niente `setState`.

## Verifica e render
```bash
npx remotion still <id> out/f0.png --frame=0          # anche metà e durationInFrames-1
npx remotion render <id> out/video.mp4 --props='{"title":"..."}'
npx remotion render <id> out.gif --codec=gif
```
- Testa le still con le props reali, non solo i default.
- Batch: `@remotion/renderer` (bundle una volta, render molti).
- Studio in sandbox: `npx remotion studio --no-open`; solo su errore EMFILE aggiungi `--webpack-poll 1000`; se non parte, avvialo dal terminale dell'utente.

## Struttura per video brevi
- Hook → corpo → CTA; formati: 1920×1080, 1080×1920, 1080×1080, 1080×1350 (Code to Video).
- Safe area: le guide non vanno nel video; testo lontano dai bordi.
- Estetica (opinabile, iart-ai): evita navy/nero + neon + glow; soggetto grande; poche parole per beat; niente numeri di step/cornici.

## Codice "single file" compatibile (Code to Video)
Un solo TSX; import consentiti: AbsoluteFill, Composition, useCurrentFrame, useVideoConfig, interpolate, spring, Sequence, Easing. Root `Composition id="MainComposition"` 1920×1080, 30 fps, 150 frame. Niente pacchetti esterni.

## Pipeline completa (Spector, intro)
Descrizione in linguaggio naturale → Claude Code scrive la composizione → visual → voiceover → trascrizione per i caption (vedi `sottotitoli_animati.md`) → render MP4.
