/* Logica del sito "Video con Claude" */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const byId = Object.fromEntries(SOURCES.map(s => [s.id, s]));
const STATUS = {full:"letta", partial:"parziale", abstract:"solo descrizione", blocked:"esclusa/non accessibile"};
const BADGE = {doc:"doc", corso:"corso", peer:"peer", skill:"skill", blog:"blog", na:"na"};

/* ---------- stato ---------- */
const KEY = "video-studio-v1";
const S = Object.assign({done:{}, notes:{}, global:"", box:{}, theme:"", panels:null}, JSON.parse(localStorage.getItem(KEY) || "{}"));
const save = () => { localStorage.setItem(KEY, JSON.stringify(S)); progress(); };
if (S.theme) document.documentElement.dataset.theme = S.theme;
$("#themeBtn").onclick = () => { S.theme = S.theme === "dark" ? "" : "dark"; document.documentElement.dataset.theme = S.theme; save(); };
$("#exportBtn").onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], {type:"application/json"})); a.download = "progressi-video-studio.json"; a.click(); };
$("#importIn").onchange = e => { const f = e.target.files[0]; if (f) f.text().then(t => { Object.assign(S, JSON.parse(t)); save(); location.reload(); }); };
function progress() {
  const usable = SOURCES.filter(s => s.status !== "blocked"), n = usable.filter(s => S.done[s.id]).length;
  $("#progTxt").textContent = `${n}/${usable.length} fonti studiate`;
  $("#progBar").style.width = (100 * n / usable.length) + "%";
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-copy]"); if (!b) return;
  navigator.clipboard.writeText($("#" + b.dataset.copy).textContent).then(() => { b.textContent = "Copiato ✓"; setTimeout(() => b.textContent = "Copia", 1200); });
});

/* ---------- navigazione ---------- */
const go = v => location.hash = v;
function route() {
  const [view, arg] = (location.hash.slice(1) || "home").split("/");
  $$("section.view").forEach(s => s.classList.toggle("active", s.id === "v-" + view));
  $$("#nav button").forEach(b => b.classList.toggle("active", b.dataset.v === view));
  $("aside").classList.remove("open");
  if (view === "fonti") arg ? showDetail(arg) : hideDetail();
  if (view === "note") renderNotes();
  window.scrollTo(0, 0);
}
$$("#nav button").forEach(b => b.onclick = () => go(b.dataset.v));
window.addEventListener("hashchange", route);
const badge = s => `<span class="badge b-${BADGE[s.type]}">${TYPES[s.type]}</span><span class="st ${s.status}">${STATUS[s.status]}</span>`;
const srcLink = id => byId[id] ? `<a href="#fonti/${id}">${esc(byId[id].authors.split(/[(–]/)[0].trim())}${byId[id].year ? " " + byId[id].year : ""}</a>` : id;

/* ---------- panoramica ---------- */
const PIPE = [
  ["Idea & brief", "Brief, pubblico, sinossi in 3 atti (introduzione, conflitto, risoluzione).", ["pearson","scribd"], "storyboard"],
  ["Regia", "Scegli piano, angolo e movimento in base a cosa vuoi far provare.", ["utah","pearson","dolly"], "regia"],
  ["Storyboard", "1 pannello = 1 inquadratura; shot list per location; animatic per il ritmo.", ["template","sbpro","utah"], "storyboard"],
  ["Codice 2D", "Remotion: tutto dal frame, interpolate con clamp, Series/TransitionSeries.", ["iart","transitions","remotion_skill"], "remotion"],
  ["Codice 3D", "bpy: camera, keyframe, Track To, rig dolly; render headless in PNG.", ["bpy261","dolly","blender_auto","singh"], "threed"],
  ["Sottotitoli", "Whisper con timestamp per parola → JSON → parola attiva evidenziata.", ["captionsjs","wordhl"], "sottotitoli"],
  ["Montaggio & export", "FFmpeg (frame+audio → MP4), Shotcut (Reframe 9:16, ducking), Java ProcessBuilder.", ["cheat","shotcut","foojay"], "montaggio"],
];
function renderPipe(k = 0) {
  $("#pipe").innerHTML = PIPE.map(([t], i) => `${i ? '<span class="arr">→</span>' : ""}<div class="step ${i === k ? "on" : ""}" data-i="${i}"><b style="font-size:.9rem">${t}</b></div>`).join("");
  const [t, d, ids, cat] = PIPE[k];
  $("#pipeInfo").innerHTML = `<p><b>${t}.</b> ${d}</p><p class="meta">Fonti: ${ids.map(srcLink).join(" · ")} · <a href="#" id="pipeCat">tutte le fonti del tema</a></p>`;
  $$("#pipe .step").forEach(s => s.onclick = () => renderPipe(+s.dataset.i));
  $("#pipeCat").onclick = e => { e.preventDefault(); activeCat = cat; renderChips(); renderCards(); go("fonti"); };
}
const TAKE = [
  ["Prima la carta, poi il codice", "Brief → sinossi → storyboard → shot list → animatic: correggere prima costa meno.", ["pearson","sbpro"]],
  ["Il piano è un'emozione", "WS orienta, CU fa sentire, basso dà potere, alto rende fragili.", ["utah","pearson"]],
  ["Remotion = funzione del frame", "Niente timer né random: useCurrentFrame, interpolate (clamp), spring. Verifica con still.", ["iart","remotion_skill"]],
  ["Blender headless, ordine conta", "blender -b file.blend [opzioni] -a: il render per ultimo; PNG poi FFmpeg.", ["blender_auto","singh","se80"]],
  ["Verifica la versione", "Nomi di engine e formati cambiano tra 2.61, 4.x e 5.0: leggi bpy.app.version ed enum_items.", ["blender_auto","bpy261"]],
  ["Sottotitoli per parola", "Timestamp per parola, revisione umana, ≤28 caratteri, font ≥56 px.", ["captionsjs","wordhl"]],
  ["FFmpeg da Java senza blocchi", "Leggi stderr in parallelo o redirigilo; SIGTERM, non SIGKILL.", ["foojay","baeldung"]],
];
const renderTake = () => $("#takeaways").innerHTML = TAKE.map(([t, d, ids]) => `<div class="card"><h4>${esc(t)}</h4><p style="margin:6px 0">${esc(d)}</p><div class="meta">${ids.map(srcLink).join(" · ")}</div></div>`).join("");

/* ---------- fonti ---------- */
let activeCat = "";
Object.entries(TYPES).forEach(([k, v]) => $("#fType").insertAdjacentHTML("beforeend", `<option value="${k}">${v}</option>`));
function renderChips() {
  $("#catChips").innerHTML = `<button class="chip ${activeCat ? "" : "on"}" data-c="">Tutti</button>` + Object.entries(CATS).map(([k, v]) => `<button class="chip ${activeCat === k ? "on" : ""}" data-c="${k}">${esc(v)}</button>`).join("");
  $$("#catChips .chip").forEach(b => b.onclick = () => { activeCat = b.dataset.c; renderChips(); renderCards(); });
}
const hay = s => [s.title, s.authors, s.thesis, ...s.concepts, ...s.findings, ...s.practice].join(" ").toLowerCase();
function renderCards() {
  const q = $("#q").value.trim().toLowerCase(), t = $("#fType").value, st = $("#fStatus").value;
  const list = SOURCES.filter(s => (!activeCat || s.cats.includes(activeCat)) && (!t || s.type === t) && (!st || (st === "done" ? S.done[s.id] : !S.done[s.id])) && (!q || hay(s).includes(q)));
  $("#cards").innerHTML = list.map(s => `<div class="card clickable ${S.done[s.id] ? "done" : ""}" data-id="${s.id}"><div>${badge(s)}</div>
    <h4>${esc(s.title)}</h4><div class="meta">${esc(s.authors)}${s.year ? " · " + s.year : ""}</div>
    <p style="font-size:.88rem;margin:8px 0 4px">${esc(s.thesis.slice(0, 140))}${s.thesis.length > 140 ? "…" : ""}</p>
    <div>${s.cats.map(c => `<span class="tag">${esc(CATS[c].split(" & ")[0])}</span>`).join("")}${s.doc ? `<span class="tag">📁 ${s.doc}</span>` : ""}</div></div>`).join("") || `<p class="meta">Nessuna fonte.</p>`;
  $$("#cards .card").forEach(c => c.onclick = () => go("fonti/" + c.dataset.id));
}
["#q", "#fType", "#fStatus"].forEach(x => $(x).addEventListener("input", renderCards));
const hl = (h, q) => q ? h.replace(new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>") : h;
const ul = (a, q) => a.length ? `<ul>${a.map(x => `<li>${hl(esc(x), q)}</li>`).join("")}</ul>` : "<p class='meta'>—</p>";
function showDetail(id) {
  const s = byId[id]; if (!s) return hideDetail();
  const q = $("#q").value.trim(), i = SOURCES.indexOf(s), prev = SOURCES[i - 1], next = SOURCES[i + 1];
  $("#fontiList").hidden = true; const d = $("#fonteDetail"); d.hidden = false;
  d.innerHTML = `<button class="back" onclick="go('fonti')">← Tutte le fonti</button><div class="detail">
    <div class="top"><div>${badge(s)}</div>${s.status !== "blocked" ? `<label><input type="checkbox" id="doneCk" ${S.done[id] ? "checked" : ""}> Studiata</label>` : ""}</div>
    <h3>${esc(s.title)}</h3><div class="meta">${esc(s.authors)}${s.year ? " · " + s.year : ""}${s.doc ? ` · approfondimento: <code>docs/${s.doc}</code>` : ""}</div>
    <p><a href="${esc(s.url)}" target="_blank" rel="noopener">Apri la fonte originale ↗</a></p>
    <div class="thesis"><b>In sintesi.</b> ${hl(esc(s.thesis), q)}</div>
    ${s.caution ? `<div class="caution">⚠️ ${esc(s.caution)}</div>` : ""}
    ${s.status === "blocked" ? "" : `
    <details open><summary>Concetti chiave</summary><div>${ul(s.concepts, q)}</div></details>
    <details open><summary>Dati e risultati</summary><div>${ul(s.findings, q)}</div></details>
    <details open><summary>Come usarlo</summary><div>${ul(s.practice, q)}</div></details>
    <details><summary>Autoverifica (${s.quiz.length})</summary><div>${s.quiz.map(([qq, a]) => `<div class="qa"><b>${esc(qq)}</b><div class="a">${esc(a)}</div><button>Mostra risposta</button></div>`).join("")}</div></details>
    <details><summary>Le mie note</summary><div><textarea class="note" id="srcNote">${esc(S.notes[id] || "")}</textarea></div></details>`}
  </div><p style="display:flex;justify-content:space-between">${prev ? `<a href="#fonti/${prev.id}">← ${esc(prev.title.slice(0, 40))}…</a>` : "<span></span>"}${next ? `<a href="#fonti/${next.id}">${esc(next.title.slice(0, 40))}… →</a>` : ""}</p>`;
  $$("#fonteDetail .qa button").forEach(b => b.onclick = () => { b.parentElement.classList.toggle("show"); b.textContent = b.parentElement.classList.contains("show") ? "Nascondi" : "Mostra risposta"; });
  const ck = $("#doneCk"); if (ck) ck.onchange = () => { S.done[id] = ck.checked; save(); };
  const nt = $("#srcNote"); if (nt) nt.oninput = () => { S.notes[id] = nt.value; save(); };
}
function hideDetail() { $("#fontiList").hidden = false; $("#fonteDetail").hidden = true; renderCards(); }

/* ---------- simulatore inquadrature ---------- */
const SHOTS = {EST:["Establishing",0.22,"Apre la scena: dove siamo e cosa fa il soggetto."], WS:["Wide shot",0.3,"Ambiente e posizione dei personaggi: orienta il pubblico."],
  MS:["Medium shot",0.75,"Parte del corpo e gesti: azione con un po' di contesto."], CU:["Close-up",1.9,"Volto ed emozione: avvicina e fa immedesimare."], ECU:["Extreme close-up",4.2,"Dettaglio estremo: intimità, si perde il contesto."]};
const ANG = {occhi:["Altezza occhi",0,"Neutro."], alto:["Dall'alto",1,"Il soggetto appare vulnerabile o inferiore."], basso:["Dal basso",-1,"Il soggetto appare importante e potente; può intimorire."], dutch:["Dutch",0,"Orizzonte inclinato (scopo non spiegato nelle fonti)."]};
function renderShotForm() {
  $("#shotForm").innerHTML = `<label>Piano<select id="shP">${Object.entries(SHOTS).map(([k, v]) => `<option value="${k}" ${k === "MS" ? "selected" : ""}>${k} · ${v[0]}</option>`).join("")}</select></label>
   <label>Angolo<select id="shA">${Object.entries(ANG).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join("")}</select></label>
   <label>Formato<select id="shF"><option value="h">16:9</option><option value="v">9:16</option></select></label>
   <label>Posizione<select id="shX"><option value="0.333">terzo sinistro</option><option value="0.5">centro</option><option value="0.667">terzo destro</option></select></label>
   <label>Guida terzi<select id="shG"><option value="1">mostra</option><option value="0">nascondi</option></select></label>
   <label>Sguardo verso<select id="shL"><option value="1">destra</option><option value="-1">sinistra</option></select></label>`;
  $$("#shotForm select").forEach(s => s.onchange = renderShot); renderShot();
}
function renderShot() {
  const p = SHOTS[$("#shP").value], a = ANG[$("#shA").value], v = $("#shF").value === "v", x = +$("#shX").value, look = +$("#shL").value;
  const W = v ? 90 : 160, H = v ? 160 : 90, k = p[1] * (v ? 0.9 : 1), cx = W * x, base = H * 0.95;
  const headR = 5 * k, bodyH = 30 * k, tilt = a[1] * 6;
  const rot = $("#shA").value === "dutch" ? `rotate(-12 ${W / 2} ${H / 2})` : "";
  const headY = base - bodyH * 2 - headR + tilt * k;
  let g = `<g transform="${rot}"><rect x="-20" y="${H * 0.72 - tilt}" width="${W + 40}" height="${H}" fill="#374151"/>
    <line x1="${cx}" y1="${headY + headR}" x2="${cx}" y2="${base - bodyH + tilt * k}" stroke="#fbbf24" stroke-width="${Math.max(1, 2 * k)}"/>
    <line x1="${cx}" y1="${base - bodyH + tilt * k}" x2="${cx - 6 * k}" y2="${base + 8 * k}" stroke="#fbbf24" stroke-width="${Math.max(1, 2 * k)}"/>
    <line x1="${cx}" y1="${base - bodyH + tilt * k}" x2="${cx + 6 * k}" y2="${base + 8 * k}" stroke="#fbbf24" stroke-width="${Math.max(1, 2 * k)}"/>
    <line x1="${cx}" y1="${headY + headR * 2.6}" x2="${cx + look * 10 * k}" y2="${headY + headR * 4}" stroke="#fbbf24" stroke-width="${Math.max(1, 2 * k)}"/>
    <circle cx="${cx}" cy="${headY}" r="${headR}" fill="#fbbf24"/><circle cx="${cx + look * headR * 0.45}" cy="${headY - headR * 0.15}" r="${headR * 0.15}" fill="#111"/></g>`;
  if ($("#shG").value === "1") g += [1, 2].map(i => `<line x1="${W * i / 3}" y1="0" x2="${W * i / 3}" y2="${H}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="2 2" stroke-width=".4"/><line x1="0" y1="${H * i / 3}" x2="${W}" y2="${H * i / 3}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="2 2" stroke-width=".4"/>`).join("");
  g += `<rect x="${W * .05}" y="${H * .05}" width="${W * .9}" height="${H * .9}" fill="none" stroke="#f87171" stroke-opacity=".5" stroke-width=".4"/>`;
  $("#frame").className = "frame" + (v ? " v" : "");
  $("#frame").innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${g}</svg>`;
  const lead = (x < 0.5 && look > 0) || (x > 0.5 && look < 0) ? "✓ lead room: c'è spazio nella direzione dello sguardo." : x === 0.5 ? "Soggetto al centro: la regola dei terzi suggerisce un incrocio laterale." : "✗ lo sguardo va verso il bordo vicino: manca lead room.";
  $("#shotTxt").innerHTML = `<b>${p[0]}</b> — ${p[2]}<br><b>${a[0]}</b> — ${a[2]}<br>${lead}<br><span class="meta">Rettangolo rosso = margine di sicurezza: niente di importante fuori. Fonti: ${["utah","pearson"].map(srcLink).join(" · ")} · docs/regole_camera.md</span>`;
}

/* ---------- storyboard → codice ---------- */
const DEF = () => [
  {shot:"EST", ang:"occhi", mov:"fissa", sec:2, visual:"Esterno della città all'alba", audio:"musica in entrata", trans:"stacco"},
  {shot:"CU", ang:"basso", mov:"dolly-rotate", sec:3, visual:"Il prodotto sul tavolo", audio:"VO: «Ecco cosa cambia»", trans:"dissolvenza"},
  {shot:"MS", ang:"occhi", mov:"pan", sec:4, visual:"Persona che lo usa", audio:"sfx click", trans:"stacco"},
];
let panels = S.panels || DEF();
const OPT = {shot:Object.keys(SHOTS).concat(["2S","OTS"]), ang:["occhi","alto","basso","dutch"], mov:["fissa","pan","tilt","track","zoom","dolly-rotate"], trans:["stacco","tendina","dissolvenza"]};
function renderPanels() {
  $("#panels").innerHTML = panels.map((p, i) => `<div class="panel"><b>Pannello ${i + 1}</b> <button class="chip" data-del="${i}" style="float:right">✕</button>
   <div class="form-grid" style="margin-top:6px">
    ${["shot","ang","mov","trans"].map(k => `<label>${{shot:"Inquadratura",ang:"Angolo",mov:"Movimento",trans:"Transizione out"}[k]}<select data-i="${i}" data-k="${k}">${OPT[k].map(o => `<option ${o === p[k] ? "selected" : ""}>${o}</option>`).join("")}</select></label>`).join("")}
    <label>Durata (s)<input type="number" step="0.5" min="0.5" data-i="${i}" data-k="sec" value="${p.sec}"></label>
    <label>Visual<input data-i="${i}" data-k="visual" value="${esc(p.visual)}"></label>
    <label>Audio<input data-i="${i}" data-k="audio" value="${esc(p.audio)}"></label></div></div>`).join("");
  $$("#panels [data-k]").forEach(el => el.oninput = () => { panels[+el.dataset.i][el.dataset.k] = el.dataset.k === "sec" ? +el.value : el.value; S.panels = panels; save(); genCode(); });
  $$("#panels [data-del]").forEach(b => b.onclick = () => { panels.splice(+b.dataset.del, 1); S.panels = panels; save(); renderPanels(); });
  genCode();
}
$("#addPanel").onclick = () => { panels.push({shot:"MS", ang:"occhi", mov:"fissa", sec:2, visual:"", audio:"", trans:"stacco"}); S.panels = panels; save(); renderPanels(); };
$("#resetPanels").onclick = () => { panels = DEF(); S.panels = panels; save(); renderPanels(); };
$("#sbFps").oninput = genCode; $("#sbFmt").onchange = genCode;
function genCode() {
  const fps = +$("#sbFps").value || 30, [w, h] = $("#sbFmt").value.split("x");
  const fr = panels.map(p => Math.round(p.sec * fps)), TR = 15;
  const ntr = panels.slice(0, -1).filter(p => p.trans !== "stacco").length;
  const total = fr.reduce((a, b) => a + b, 0) - ntr * TR;
  let c = `// ${panels.length} pannelli · ${fps} fps · ${w}×${h} · ${total} frame (${(total / fps).toFixed(1)} s)\n`;
  c += `// Transizioni: npx remotion add @remotion/transitions (vedi docs/pattern_remotion.md)\n`;
  c += `import {AbsoluteFill, useCurrentFrame, interpolate} from 'remotion';\nimport {TransitionSeries} from '@remotion/transitions';\n\n`;
  c += `export const Video = () => (\n  <TransitionSeries>\n`;
  panels.forEach((p, i) => {
    c += `    {/* ${i + 1}: ${p.shot} · ${p.ang} · ${p.mov} · ${p.visual || "—"} | audio: ${p.audio || "—"} */}\n`;
    c += `    <TransitionSeries.Sequence durationInFrames={${fr[i]}}>\n      <Shot${i + 1} />\n    </TransitionSeries.Sequence>\n`;
    if (i < panels.length - 1 && p.trans !== "stacco") c += `    <TransitionSeries.Transition /* ${p.trans}, ${TR} frame: scegli presentation e timing dalla doc */ />\n`;
  });
  c += `  </TransitionSeries>\n);\n\n// <Composition id="Video" component={Video} fps={${fps}} width={${w}} height={${h}} durationInFrames={${total}} />`;
  $("#sbCode").textContent = c;
  let m = `# Storyboard (${w}×${h}, ${fps} fps, ${(total / fps).toFixed(1)} s)\nLeggi docs/regole_camera.md e docs/pattern_remotion.md prima di scrivere il codice.\n\n| # | Inquadratura | Angolo | Movimento | Durata | Visual | Audio | Transizione |\n|---|---|---|---|---|---|---|---|\n`;
  panels.forEach((p, i) => m += `| ${i + 1} | ${p.shot} | ${p.ang} | ${p.mov} | ${p.sec}s (${fr[i]}f) | ${p.visual} | ${p.audio} | ${p.trans} |\n`);
  m += `\nVerifica: still a frame 0, metà e ultimo di ogni pannello prima del render.`;
  $("#sbMd").textContent = m;
}

/* ---------- generatore comandi ---------- */
function renderCmd() {
  $("#blForm").innerHTML = `
   <label>File .blend<input id="bF" value="scene.blend"></label>
   <label>Script Python (opz.)<input id="bP" value="setup_render.py"></label>
   <label>Engine<select id="bE"><option>CYCLES</option><option value="">(dal file)</option></select></label>
   <label>Formato<select id="bFo"><option>PNG</option><option>JPEG</option><option>EXR</option><option>TIFF</option></select></label>
   <label>Output<input id="bO" value="//frames/frame_####"></label>
   <label>Modo<select id="bM"><option value="a">animazione (-a)</option><option value="f">un frame (-f)</option></select></label>
   <label>Frame iniziale / singolo<input id="bS" type="number" value="1"></label>
   <label>Frame finale<input id="bEn" type="number" value="120"></label>
   <label>Opzioni sicure<select id="bSafe"><option value="1">--factory-startup + exit code</option><option value="0">no</option></select></label>`;
  $("#ffForm").innerHTML = `
   <label>Framerate<input id="fR" type="number" value="24"></label>
   <label>Pattern frame<input id="fI" value="frames/frame_%04d.png"></label>
   <label>Audio (opz.)<input id="fA" value="audio.wav"></label>
   <label>Uscita<select id="fC"><option value="mp4">MP4 H.264 compatibile</option><option value="prores">ProRes 4444 (alpha)</option></select></label>
   <label>File<input id="fO" value="video.mp4"></label>`;
  $$("#blForm input,#blForm select,#ffForm input,#ffForm select").forEach(e => e.oninput = genCmd); genCmd();
}
function genCmd() {
  const safe = $("#bSafe").value === "1", parts = ["blender", "-b"];
  if (safe) parts.push("--factory-startup");
  parts.push($("#bF").value);
  if ($("#bP").value) parts.push("--python", $("#bP").value);
  if (safe && $("#bP").value) parts.push("--python-exit-code", "1");
  if ($("#bE").value) parts.push("-E", $("#bE").value);
  parts.push("-o", $("#bO").value, "-F", $("#bFo").value, "-x", "1");
  if ($("#bM").value === "a") parts.push("-s", $("#bS").value, "-e", $("#bEn").value, "-a"); else parts.push("-f", $("#bS").value);
  $("#blOut").textContent = parts.join(" ");
  $("#blNote").innerHTML = `Ordine: file e opzioni prima, <code>-a</code>/<code>-f</code> per ultimo. H264 non è valido in <code>-F</code>: rendi in PNG e codifica con FFmpeg. Il viewport render non funziona con <code>-b</code>. Fonti: ${["blender_auto","se80","se3061","se259396"].map(srcLink).join(" · ")}`;
  const a = $("#fA").value.trim(), pro = $("#fC").value === "prores";
  const f = ["ffmpeg", "-hide_banner", "-y", "-framerate", $("#fR").value, "-i", $("#fI").value];
  if (a) f.push("-i", a);
  if (pro) f.push("-c:v", "prores_ks", "-profile:v", "4444", "-pix_fmt", "yuva444p10le"); else f.push("-c:v", "libx264", "-pix_fmt", "yuv420p");
  if (a) f.push("-c:a", "aac", "-shortest");
  f.push($("#fO").value.replace(/\.mp4$/, pro ? ".mov" : ".mp4"));
  $("#ffOut").textContent = f.join(" ") + (pro ? "\n# ProRes 4444 / yuva444p10le dalla skill dolly-rotate; nome encoder prores_ks e -profile:v da verificare con ffmpeg -h encoder=prores_ks" : "\n# dalla guida di Kevin Singh");
  const cmd = f.map(x => `"${x}"`).join(", ");
  $("#javaOut").textContent = `// Santos (foojay) + Baeldung: niente deadlock, stop pulito\nList<String> cmd = List.of(${cmd});\nProcess p = new ProcessBuilder(cmd)\n    .redirectError(ProcessBuilder.Redirect.DISCARD) // o to(file) / lettura in parallelo\n    .start();\nif (!p.waitFor(30, TimeUnit.MINUTES)) {\n    p.destroy();                                   // SIGTERM: FFmpeg chiude bene il file (exit 255)\n    if (!p.waitFor(10, TimeUnit.SECONDS)) p.destroyForcibly(); // SIGKILL: file rotto (137)\n}\nint code = p.exitValue(); // 0 = ok`;
}

/* ---------- interpolate & spring ---------- */
function springVal(f, fps, d, s, m = 1) { // integrazione semplice di una molla da 0 a 1 (solo didattica)
  let x = 0, v = 0; const dt = 1 / fps / 10;
  for (let i = 0; i < f * 10; i++) { const a = (-s * (x - 1) - d * v) / m; v += a * dt; x += v * dt; }
  return x;
}
function renderAnim() {
  const F = +$("#aF").value, N = Math.max(1, +$("#aN").value), D = +$("#aD").value, K = +$("#aS").value, fps = 30;
  const lin = f => f / N, cl = f => Math.min(1, Math.max(0, f / N));
  const X = f => 40 + f * 6, Y = v => 200 - v * 140;
  const path = fn => Array.from({length:91}, (_, f) => `${f ? "L" : "M"}${X(f)},${Y(fn(f))}`).join("");
  $("#aSvg").innerHTML = `<line x1="40" y1="${Y(0)}" x2="590" y2="${Y(0)}" stroke="var(--line)"/><line x1="40" y1="${Y(1)}" x2="590" y2="${Y(1)}" stroke="var(--line)" stroke-dasharray="3 3"/>
   <text x="6" y="${Y(1) + 4}" font-size="11" fill="var(--muted)">1</text><text x="6" y="${Y(0) + 4}" font-size="11" fill="var(--muted)">0</text>
   <path d="${path(f => Math.min(1.5, lin(f)))}" fill="none" stroke="var(--bad)" stroke-width="2" stroke-dasharray="5 4"/>
   <path d="${path(cl)}" fill="none" stroke="var(--accent)" stroke-width="3"/>
   <path d="${path(f => springVal(f, fps, D, K))}" fill="none" stroke="var(--ok)" stroke-width="2"/>
   <line x1="${X(F)}" y1="10" x2="${X(F)}" y2="230" stroke="var(--ink)"/>
   <text x="${X(F) + 4}" y="20" font-size="11" fill="var(--ink)">frame ${F}</text>`;
  const o1 = cl(F), o2 = lin(F), sc = springVal(F, fps, D, K);
  $("#b1").style.opacity = o1; $("#b2").style.opacity = Math.min(1, o2); $("#b3").style.transform = `scale(${Math.max(0, sc)})`;
  $("#aTxt").innerHTML = `Frame ${F}: clamp = <b>${o1.toFixed(2)}</b> · senza clamp = <b style="color:var(--bad)">${o2.toFixed(2)}</b>${o2 > 1 ? " (oltre 1: valore non valido per l'opacità)" : ""} · spring ≈ <b>${sc.toFixed(2)}</b>. <span class="meta">La curva spring è una simulazione didattica, non il codice di Remotion. Fonte: ${srcLink("iart")}</span>`;
}
["#aF", "#aN", "#aD", "#aS"].forEach(x => $(x).oninput = renderAnim);

/* ---------- numeri, glossario, docs ---------- */
let numCat = "";
function renderStats() {
  $("#numChips").innerHTML = `<button class="chip ${numCat ? "" : "on"}" data-c="">Tutti</button>` + Object.entries(CATS).map(([k, v]) => `<button class="chip ${numCat === k ? "on" : ""}" data-c="${k}">${esc(v.split(" & ")[0])}</button>`).join("");
  $$("#numChips .chip").forEach(b => b.onclick = () => { numCat = b.dataset.c; renderStats(); });
  $("#stats").innerHTML = STATS.filter(([, , id]) => !numCat || byId[id].cats.includes(numCat)).map(([v, l, id]) => `<div class="card stat clickable" onclick="go('fonti/${id}')"><div class="v">${esc(v)}</div><div class="l">${esc(l)}</div><div class="s">${esc(byId[id].title.slice(0, 50))}</div></div>`).join("");
}
function renderGloss() {
  const q = $("#gq").value.toLowerCase();
  $("#gloss").innerHTML = GLOSSARY.filter(([t, d]) => !q || (t + d).toLowerCase().includes(q)).sort((a, b) => a[0].localeCompare(b[0])).map(([t, d, ids]) => `<div class="card"><h4>${esc(t)}</h4><p style="margin:4px 0">${esc(d)}</p><div class="meta">${ids.map(srcLink).join(" · ")}</div></div>`).join("");
}
$("#gq").oninput = renderGloss;
const DOCS = [["regole_camera.md","Quando scrive lo storyboard o sceglie le inquadrature","Piani, angoli, movimenti, composizione, mappa emozione→scelta"],
  ["storyboard.md","Quando scrive storyboard/shot list o li converte in codice","Template pannello, shot list, animatic, pannello→Sequence"],
  ["pattern_remotion.md","Quando scrive o modifica codice Remotion","Regole frame, interpolate/spring, transizioni, Three.js, render"],
  ["sottotitoli_animati.md","Quando genera sottotitoli/caption","Whisper per parola, formato JSON, evidenziazione, stile"],
  ["bpy_camera.md","Quando genera uno script 3D Blender","Camera, keyframe, Track To, rig dolly, impostazioni render"],
  ["blender_cli.md","Quando lancia Blender da terminale","Flag, ordine argomenti, headless, limiti"],
  ["ffmpeg_java.md","Quando codifica con FFmpeg o lo chiama da Java","Comandi dalle fonti, ProcessBuilder senza deadlock"],
  ["montaggio_shotcut.md","Quando serve montaggio manuale/export","Shotcut e Code to Video: flusso, 9:16, export"]];
$("#docsTbl").innerHTML = `<tr><th>File</th><th>Claude lo legge…</th><th>Contiene</th></tr>` + DOCS.map(([f, w, c]) => `<tr><td><a href="docs/${f}" target="_blank"><code>${f}</code></a></td><td>${w}</td><td>${c}</td></tr>`).join("");

/* ---------- ripasso ---------- */
Object.entries(CATS).forEach(([k, v]) => $("#rCat").insertAdjacentHTML("beforeend", `<option value="${k}">${v}</option>`));
let mode = "flash", score = {ok:0, tot:0};
$$("[data-mode]").forEach(b => b.onclick = () => { mode = b.dataset.mode; $$("[data-mode]").forEach(x => x.classList.toggle("on", x === b)); nextR(); });
$("#rCat").onchange = () => nextR();
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const inCat = id => !$("#rCat").value || byId[id]?.cats.includes($("#rCat").value);
function deck() {
  const c = [];
  SOURCES.forEach(s => inCat(s.id) && s.quiz.forEach(([q, a], i) => c.push({k:s.id + i, q, a, id:s.id})));
  GLOSSARY.forEach(([t, d, ids]) => ids.some(inCat) && c.push({k:"g" + t, q:`Che cos'è: ${t}?`, a:d, id:ids[0]}));
  return c;
}
function nextR() {
  const box = $("#rBox");
  if (mode === "flash") {
    const d = deck(); if (!d.length) { box.innerHTML = "<p>Nessuna carta.</p>"; return; }
    const w = d.map(c => 1 / Math.pow(2, S.box[c.k] || 0)); let r = Math.random() * w.reduce((a, b) => a + b), c = d[0];
    for (let i = 0; i < d.length; i++) { r -= w[i]; if (r <= 0) { c = d[i]; break; } }
    box.innerHTML = `<p class="meta" style="text-align:center">${d.filter(x => (S.box[x.k] || 0) >= 2).length}/${d.length} carte consolidate · clicca per girare</p>
      <div class="flash" id="fc"><div class="inner"><div class="face"><small>${esc(byId[c.id].title.slice(0, 70))}</small><h3 style="margin:0">${esc(c.q)}</h3></div>
      <div class="face back"><small>Risposta</small><p style="font-size:1.05rem">${esc(c.a)}</p><a href="#fonti/${c.id}">apri la fonte</a></div></div></div>
      <div class="fc-actions"><button class="btn ghost" id="again">🔁 Da ripassare</button><button class="btn" id="ok">✓ La sapevo</button></div>`;
    $("#fc").onclick = e => { if (e.target.tagName !== "A") $("#fc").classList.toggle("flip"); };
    $("#again").onclick = () => { S.box[c.k] = 0; save(); nextR(); };
    $("#ok").onclick = () => { S.box[c.k] = (S.box[c.k] || 0) + 1; save(); nextR(); };
  } else if (mode === "num") {
    const pool = STATS.filter(([, , id]) => inCat(id)); if (pool.length < 2) { box.innerHTML = "<p>Pochi dati per questo tema.</p>"; return; }
    const [v, l, id] = pool[Math.floor(Math.random() * pool.length)];
    quiz(box, `Quale valore corrisponde?<br><i>«${esc(l)}»</i>`, shuffle([v, ...shuffle(STATS.filter(x => x[0] !== v)).slice(0, 3).map(x => x[0])]), v, id);
  } else {
    const pool = SOURCES.filter(s => s.concepts.length && s.status !== "blocked" && inCat(s.id));
    const s = pool[Math.floor(Math.random() * pool.length)], f = shuffle([...s.concepts, ...s.findings])[0];
    quiz(box, `Da quale fonte viene?<br><i>«${esc(f)}»</i>`, shuffle([s.title, ...shuffle(SOURCES.filter(x => x !== s && x.status !== "blocked")).slice(0, 3).map(x => x.title)]), s.title, s.id);
  }
}
function quiz(box, q, opts, right, id) {
  box.innerHTML = `<div class="card" style="max-width:700px;margin:auto"><p class="meta">Punteggio: ${score.ok}/${score.tot}</p><p>${q}</p><div class="opts">${opts.map(o => `<button>${esc(o)}</button>`).join("")}</div><p id="fb"></p></div>`;
  $$(".opts button").forEach(b => b.onclick = () => {
    if ($(".opts .right")) return;
    score.tot++; const ok = b.textContent === right; if (ok) score.ok++;
    $$(".opts button").forEach(x => x.textContent === right && x.classList.add("right")); if (!ok) b.classList.add("wrong");
    $("#fb").innerHTML = `${ok ? "✓ Giusto!" : "✗ Era: " + esc(right)} · <a href="#fonti/${id}">fonte</a> · <button class="btn" id="nx">Avanti →</button>`;
    $("#nx").onclick = nextR;
  });
}

/* ---------- note ---------- */
$("#globalNote").value = S.global; $("#globalNote").oninput = e => { S.global = e.target.value; save(); };
function renderNotes() {
  const ids = Object.keys(S.notes).filter(k => S.notes[k]?.trim());
  $("#noteList").innerHTML = ids.length ? ids.map(id => `<div class="card" style="margin:8px 0"><a href="#fonti/${id}">${esc(byId[id]?.title || id)}</a><p style="white-space:pre-wrap">${esc(S.notes[id])}</p></div>`).join("") : "<p class='meta'>Nessuna nota.</p>";
}

/* ---------- avvio ---------- */
renderPipe(); renderTake(); renderChips(); renderCards(); renderShotForm(); renderPanels(); renderCmd(); renderAnim(); renderStats(); renderGloss(); nextR(); progress(); route();
