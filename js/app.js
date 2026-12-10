/* Logica del sito di studio */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const byId = Object.fromEntries(SOURCES.map(s => [s.id, s]));
const STATUS = {full:"letta", partial:"parziale", abstract:"solo abstract", blocked:"non accessibile"};

/* ---------- stato salvato ---------- */
const KEY = "hook-studio-v1";
const S = Object.assign({done:{}, notes:{}, global:"", box:{}, theme:""}, JSON.parse(localStorage.getItem(KEY) || "{}"));
const save = () => { localStorage.setItem(KEY, JSON.stringify(S)); progress(); };
if (S.theme) document.documentElement.dataset.theme = S.theme;
$("#themeBtn").onclick = () => { S.theme = S.theme === "dark" ? "" : "dark"; document.documentElement.dataset.theme = S.theme; save(); };
$("#exportBtn").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], {type:"application/json"}));
  a.download = "progressi-hook-studio.json"; a.click();
};
$("#importIn").onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(t => { Object.assign(S, JSON.parse(t)); save(); location.reload(); });
};
function progress() {
  const usable = SOURCES.filter(s => s.status !== "blocked");
  const n = usable.filter(s => S.done[s.id]).length;
  $("#progTxt").textContent = `${n}/${usable.length} fonti studiate`;
  $("#progBar").style.width = (100 * n / usable.length) + "%";
}

/* ---------- navigazione ---------- */
function go(v) { location.hash = v; }
function route() {
  const h = location.hash.slice(1) || "home";
  const [view, arg] = h.split("/");
  $$("section.view").forEach(s => s.classList.toggle("active", s.id === "v-" + view));
  $$("#nav button").forEach(b => b.classList.toggle("active", b.dataset.v === view));
  $("aside").classList.remove("open");
  if (view === "fonti") arg ? showDetail(arg) : hideDetail();
  if (view === "note") renderNotes();
  window.scrollTo(0, 0);
}
$$("#nav button").forEach(b => b.onclick = () => go(b.dataset.v));
window.addEventListener("hashchange", route);

const badge = s => `<span class="badge b-${s.type}">${TYPES[s.type]}</span><span class="st ${s.status}">${STATUS[s.status]}</span>`;
const srcLink = id => byId[id] ? `<a href="#fonti/${id}">${esc(byId[id].authors.split(/[,(–]/)[0].trim())}${byId[id].year ? " " + byId[id].year : ""}</a>` : id;

/* ---------- panoramica ---------- */
const MAP = [
  ["curiosita", 300, 60], ["attenzione", 520, 120], ["viralita", 560, 240], ["abitudine", 460, 340],
  ["copy", 140, 340], ["creativita", 40, 240], ["segmentazione", 80, 120], ["interessi", 300, 380], ["metriche", 300, 0]
];
function renderMap() {
  let svg = `<svg viewBox="-20 -20 760 460" role="img" aria-label="Mappa dei temi">`;
  MAP.forEach(([c, x, y]) => svg += `<line x1="370" y1="210" x2="${x + 70}" y2="${y + 20}" stroke="var(--line)" stroke-width="2"/>`);
  svg += `<rect x="285" y="185" width="170" height="50" rx="25" fill="var(--accent)"/><text x="370" y="215" text-anchor="middle" fill="#fff" font-weight="700" font-size="15">Hook &amp; interessi</text>`;
  MAP.forEach(([c, x, y]) => {
    const n = SOURCES.filter(s => s.cats.includes(c)).length;
    svg += `<g class="node" data-c="${c}"><rect x="${x}" y="${y}" width="140" height="40" rx="10" fill="var(--panel)" stroke="var(--line)"/>
      <text x="${x + 70}" y="${y + 18}" text-anchor="middle" font-size="11" fill="var(--ink)" font-weight="600">${esc(CATS[c].split(" & ")[0])}</text>
      <text x="${x + 70}" y="${y + 32}" text-anchor="middle" font-size="10" fill="var(--muted)">${n} fonti</text></g>`;
  });
  $("#map").innerHTML = svg + "</svg>";
  $$("#map .node").forEach(g => g.onclick = () => { activeCat = g.dataset.c; renderChips(); renderCards(); go("fonti"); });
}
const TAKE = [
  ["Il gap deve essere piccolo e colmabile", "La curiosità nasce da un vuoto saliente tra ciò che si sa e ciò che si vuole sapere; un po' di contesto la aumenta, una promessa non mantenuta la trasforma in sfiducia.", ["loewenstein","theartneon"]],
  ["Si decide in 1–3 secondi", "Nel feed mobile un contenuto riceve in media 1,7 s; il 90% dell'impatto sul ricordo si gioca nei primi 6 s.", ["meta_feed","tt_codes","pojoga"]],
  ["Rompere lo schema, senza caos", "Movimento, sorpresa e devianza visiva fermano lo scroll e restano in memoria; troppi stimoli insieme bloccano la codifica.", ["pojoga","tt_codes","carapellese"]],
  ["L'arousal fa condividere", "Stupore, rabbia e ansia aumentano la condivisione; la tristezza la riduce.", ["berger_jmr","berger_gfk"]],
  ["Le parole contano, ma vanno testate", "Forward-reference, numeri e concretezza aumentano i clic; molte regole 'classiche' non reggono. Ripetere il titolo nella CTA aiuta.", ["banerjee","kutzner"]],
  ["Gli interessi si leggono dal comportamento", "Il comportamento recente predice l'immediato, lo storico il lungo periodo; combinare fonti è meglio. I feed usano segnali impliciti come il tempo di visione.", ["white","pojoga","klaviyo"]],
  ["L'abitudine chiude il ciclo", "Trigger → azione → ricompensa variabile → investimento: l'hook iniziale diventa ritorno spontaneo.", ["hooked"]],
];
function renderTake() {
  $("#takeaways").innerHTML = TAKE.map(([t, d, ids], i) => `<div class="card"><div class="meta">${i + 1}</div><h4>${esc(t)}</h4><p style="margin:6px 0">${esc(d)}</p><div class="meta">${ids.map(srcLink).join(" · ")}</div></div>`).join("");
}

/* ---------- fonti ---------- */
let activeCat = "";
Object.entries(TYPES).forEach(([k, v]) => $("#fType").insertAdjacentHTML("beforeend", `<option value="${k}">${v}</option>`));
function renderChips() {
  $("#catChips").innerHTML = `<button class="chip ${activeCat ? "" : "on"}" data-c="">Tutti</button>` +
    Object.entries(CATS).map(([k, v]) => `<button class="chip ${activeCat === k ? "on" : ""}" data-c="${k}">${esc(v)}</button>`).join("");
  $$("#catChips .chip").forEach(b => b.onclick = () => { activeCat = b.dataset.c; renderChips(); renderCards(); });
}
function haystack(s) { return [s.title, s.authors, s.thesis, ...s.concepts, ...s.findings, ...s.practice].join(" ").toLowerCase(); }
function renderCards() {
  const q = $("#q").value.trim().toLowerCase(), t = $("#fType").value, st = $("#fStatus").value;
  const list = SOURCES.filter(s => (!activeCat || s.cats.includes(activeCat)) && (!t || s.type === t) &&
    (!st || (st === "done" ? S.done[s.id] : !S.done[s.id])) && (!q || haystack(s).includes(q)));
  $("#cards").innerHTML = list.map(s => `<div class="card clickable ${S.done[s.id] ? "done" : ""}" data-id="${s.id}">
      <div>${badge(s)}${s.extra ? '<span class="tag">ricerca aggiuntiva</span>' : ""}</div>
      <h4>${esc(s.title)}</h4><div class="meta">${esc(s.authors)}${s.year ? " · " + s.year : ""}</div>
      <p style="font-size:.88rem;margin:8px 0 4px">${esc(s.thesis.slice(0, 150))}${s.thesis.length > 150 ? "…" : ""}</p>
      <div>${s.cats.map(c => `<span class="tag">${esc(CATS[c].split(" & ")[0])}</span>`).join("")}</div></div>`).join("") ||
    `<p class="meta">Nessuna fonte corrisponde ai filtri.</p>`;
  $$("#cards .card").forEach(c => c.onclick = () => go("fonti/" + c.dataset.id));
}
["#q", "#fType", "#fStatus"].forEach(x => $(x).addEventListener("input", renderCards));

const list = (arr, q) => arr.length ? `<ul>${arr.map(x => `<li>${hl(esc(x), q)}</li>`).join("")}</ul>` : "<p class='meta'>—</p>";
const hl = (h, q) => q ? h.replace(new RegExp("(" + q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>") : h;
function showDetail(id) {
  const s = byId[id]; if (!s) return hideDetail();
  const q = $("#q").value.trim();
  const i = SOURCES.indexOf(s), prev = SOURCES[i - 1], next = SOURCES[i + 1];
  $("#fontiList").hidden = true;
  const d = $("#fonteDetail"); d.hidden = false;
  d.innerHTML = `<button class="back" onclick="go('fonti')">← Tutte le fonti</button>
  <div class="detail">
    <div class="top"><div>${badge(s)}</div>
      ${s.status !== "blocked" ? `<label><input type="checkbox" id="doneCk" ${S.done[id] ? "checked" : ""}> Studiata</label>` : ""}</div>
    <h3>${esc(s.title)}</h3>
    <div class="meta">${esc(s.authors)}${s.year ? " · " + s.year : ""} · ${esc(s.venue)}</div>
    <p><a href="${esc(s.url)}" target="_blank" rel="noopener">Apri la fonte originale ↗</a>${s.alt ? ` · <a href="${esc(s.alt)}" target="_blank" rel="noopener">copia alternativa ↗</a>` : ""}</p>
    <div class="thesis"><b>Tesi centrale.</b> ${hl(esc(s.thesis), q)}</div>
    ${s.caution ? `<div class="caution">⚠️ ${esc(s.caution)}</div>` : ""}
    ${s.status === "blocked" ? "" : `
    <details open><summary>Concetti chiave</summary><div>${list(s.concepts, q)}</div></details>
    <details open><summary>Metodo e risultati</summary><div>${list(s.findings, q)}</div></details>
    <details open><summary>Implicazioni pratiche (hook e interessi)</summary><div>${list(s.practice, q)}</div></details>
    <details><summary>Domande di autoverifica (${s.quiz.length})</summary><div>${s.quiz.map(([qq, a]) => `<div class="qa"><b>${esc(qq)}</b><div class="a">${esc(a)}</div><button>Mostra risposta</button></div>`).join("")}</div></details>
    <details><summary>Le mie note su questa fonte</summary><div><textarea class="note" id="srcNote">${esc(S.notes[id] || "")}</textarea></div></details>`}
  </div>
  <p style="display:flex;justify-content:space-between">
    ${prev ? `<a href="#fonti/${prev.id}">← ${esc(prev.title.slice(0, 40))}…</a>` : "<span></span>"}
    ${next ? `<a href="#fonti/${next.id}">${esc(next.title.slice(0, 40))}… →</a>` : ""}</p>`;
  $$("#fonteDetail .qa button").forEach(b => b.onclick = () => { b.parentElement.classList.toggle("show"); b.textContent = b.parentElement.classList.contains("show") ? "Nascondi" : "Mostra risposta"; });
  const ck = $("#doneCk"); if (ck) ck.onchange = () => { S.done[id] = ck.checked; save(); };
  const nt = $("#srcNote"); if (nt) nt.oninput = () => { S.notes[id] = nt.value; save(); };
}
function hideDetail() { $("#fontiList").hidden = false; $("#fonteDetail").hidden = true; renderCards(); }

/* ---------- modelli ---------- */
const HOOK = [
  ["Trigger", "Esterni: pagati, guadagnati, relazionali, posseduti. Interni: emozioni come noia, solitudine, frustrazione, indecisione. L'obiettivo è che il prodotto diventi la risposta automatica a un'emozione.", "Nel contenuto: un'apertura che parla di un problema/emozione che il pubblico già prova."],
  ["Azione", "B = MAT: motivazione, abilità e trigger insieme. Semplificare (tempo, soldi, sforzo fisico e mentale, devianza sociale, non-routinarietà) conta più che motivare.", "Nel contenuto: una CTA a un solo passo; un'unica azione possibile sulla landing page."],
  ["Ricompensa variabile", "Tribù (approvazione sociale), caccia (risorse, informazioni), sé (padronanza, completamento). La variabilità mantiene l'interesse.", "Nel contenuto: feed infinito, serie, rivelazioni progressive."],
  ["Investimento", "L'utente mette dati, contenuti, tempo o reputazione: il prodotto migliora con l'uso e 'carica' il trigger successivo.", "Nel contenuto: follow, salvataggi, commenti, preferenze dichiarate (dati zero-party)."],
];
function renderHook(k = 0) {
  $("#hookloop").innerHTML = HOOK.map(([t], i) => `<div class="step ${i === k ? "on" : ""}" data-i="${i}"><small>${i + 1}</small><b>${t}</b></div>`).join("");
  $("#hookinfo").innerHTML = `<p><b>${HOOK[k][0]}.</b> ${HOOK[k][1]}</p><p class="meta">💡 ${HOOK[k][2]}</p><p class="meta">Fonte: ${srcLink("hooked")} → poi si torna al Trigger.</p>`;
  $$("#hookloop .step").forEach(s => s.onclick = () => renderHook(+s.dataset.i));
}
function renderGap() {
  const v = +$("#gapR").value;
  $("#gapK").style.width = v + "%"; $("#gapU").style.width = (100 - v) + "%";
  let t;
  if (v < 15) t = "Sai troppo poco: il pezzo mancante non è saliente, la curiosità è bassa. Serve prima un po' di contesto.";
  else if (v < 60) t = "La curiosità sale: conosci abbastanza per notare cosa manca. Domande, enigmi e indizi qui funzionano bene.";
  else if (v < 95) t = "Zona di massima spinta: sei vicino a 'chiudere' il set e il gap è chiaro (come la regola della lista più lunga, scelta da circa il 70%).";
  else t = "Sai già quasi tutto: se la risposta è prevedibile, la curiosità crolla. E se la rivelazione delude, cala la fiducia.";
  $("#gapTxt").innerHTML = `<b>Conoscenza ${v}%</b> — ${t} <span class="meta">(${srcLink("loewenstein")})</span>`;
}
const TL = [
  [0, 2, "#c2410c", "Stop", "0–2 s: il pollice si ferma o no. Hook visivo nel primo frame (movimento, volti, immagine inattesa), hook verbale entro il secondo 2. Su mobile un contenuto riceve in media 1,7 s; ne bastano 0,25 per un ricordo minimo.", ["meta_feed","jeevesh","ttmetrics"]],
  [2, 6, "#ea580c", "Hook", "2–6 s: suspense, sorpresa o emozione. Qui si concentra il 90% dell'impatto sul ricordo. Misura: 2s e 6s video views. Branding presente ma discreto.", ["tt_codes","google_abcd"]],
  [6, 22, "#0f766e", "Corpo", "6–22 s: stimolazione continua (cambi di scena, testo a comparsa, musica), persone e storia (problema → soluzione, momento 'a-ha'). Evitare il clutter che blocca la codifica.", ["tt_codes","pojoga","uou"]],
  [22, 30, "#1d4ed8", "CTA", "22–30 s: una sola azione chiara, rinforzata dalla voce; ripetere la parola chiave dell'hook aumenta i clic.", ["google_abcd","kutzner"]],
];
function renderTL() {
  $("#tl").innerHTML = TL.map(([a, b, c, n]) => `<div style="flex:${b - a};background:${c}">${n}</div>`).join("");
  const v = +$("#tlR").value, seg = TL.find(([a, b]) => v >= a && v < b) || TL[3];
  $("#tlTxt").innerHTML = `<b>Secondo ${v}</b> — ${seg[4]} <span class="meta">(${seg[5].map(srcLink).join(" · ")})</span>`;
}
const EMO = [["Rabbia",34,"alto arousal, negativa"],["Stupore (awe)",30,"alto arousal, positiva"],["Valore pratico",30,"utilità"],["Interesse",25,"controllo"],["Ansia",21,"alto arousal, negativa"],["Emotività",18,"quota di parole emotive"],["Sorpresa",14,"controllo"],["Positività",13,"valenza"],["Tristezza",-16,"basso arousal: disattiva"]];
function renderEmo() {
  const x0 = 220, sc = 9;
  let svg = `<line x1="${x0}" y1="5" x2="${x0}" y2="295" stroke="var(--muted)"/>`;
  EMO.forEach(([n, v, d], i) => {
    const y = 10 + i * 31, w = Math.abs(v) * sc, x = v >= 0 ? x0 : x0 - w;
    svg += `<g class="node" data-i="${i}" style="cursor:pointer"><text x="${x0 - (v < 0 ? w + 8 : 8)}" y="${y + 17}" text-anchor="end" font-size="13" fill="var(--ink)">${n}</text>
      <rect x="${x}" y="${y}" width="${w}" height="22" rx="4" fill="${v < 0 ? "var(--bad)" : "var(--accent)"}"/>
      <text x="${v >= 0 ? x + w + 6 : x0 + 6}" y="${y + 16}" font-size="12" fill="var(--muted)">${v > 0 ? "+" : ""}${v}%</text></g>`;
  });
  $("#emoChart").innerHTML = svg;
  $$("#emoChart .node").forEach(g => g.onclick = () => { const [n, v, d] = EMO[g.dataset.i]; $("#emoTxt").innerHTML = `<b>${n}: ${v > 0 ? "+" : ""}${v}%</b> — ${d}. ${srcLink("berger_jmr")}`; });
  $("#emoTxt").innerHTML = "Valenza e arousal sono cose diverse: rabbia e tristezza sono entrambe negative, ma solo la rabbia attiva e quindi fa condividere.";
}
/* solo i valori riportati negli appunti della fonte (precisione top-1 approssimata) */
const CTX = {"1 ora":{"Nessun contesto":.52,"Interaction (migliore singola)":.62,Collection:.11,"Combinazione di fonti":.72},
  "1 giorno":{"Task (migliore singola)":.44,Collection:.08,"Combinazione di fonti":.53},
  "1 settimana":{"Historic (migliore singola)":.40,Social:.31,Collection:.03,"Combinazione di fonti":.45}};
let hz = "1 ora";
function renderCtx() {
  $("#horizon").innerHTML = Object.keys(CTX).map(k => `<button class="chip ${k === hz ? "on" : ""}">${k}</button>`).join("");
  $$("#horizon .chip").forEach(b => b.onclick = () => { hz = b.textContent; renderCtx(); });
  const d = CTX[hz], keys = Object.keys(d), max = Math.max(...Object.values(d));
  $("#ctxChart").innerHTML = keys.map((k, i) => { const y = 8 + i * 35, w = d[k] * 420;
    return `<text x="200" y="${y + 18}" text-anchor="end" font-size="12" fill="var(--ink)">${k}</text>
      <rect x="210" y="${y}" width="${w * .8}" height="24" rx="4" fill="${d[k] === max ? "var(--ok)" : "var(--accent)"}" opacity="${k.startsWith("Nessun") ? .45 : 1}"/>
      <text x="${216 + w * .8}" y="${y + 17}" font-size="12" fill="var(--muted)">${d[k].toFixed(2)}</text>`; }).join("") +
    `<text x="10" y="250" font-size="11" fill="var(--muted)">Valori approssimati riportati da White et al. 2009 (SIGIR). Verde = migliore. Le altre fonti non sono mostrate.</text>`;
}
const SEG = {
  "Demografica": ["18–24, studente", "25–34, primo lavoro", "35–50, genitore", "50+"],
  "Psicografica": ["cerca risparmio", "ama le novità", "attento al benessere", "orientato allo status"],
  "Comportamentale": ["mai acquistato", "ha abbandonato il carrello", "cliente abituale", "a rischio churn"],
  "Contestuale": ["scroll serale su mobile", "ricerca attiva su desktop", "in pausa pranzo", "ascolto in cuffia"],
};
const HOOKS = {"cerca risparmio":"numero concreto + forward-reference: «Ecco quanto ho risparmiato in 30 giorni con questo trucco»",
  "ama le novità":"sorpresa/pattern interrupt nel primo frame, poi la rivelazione",
  "attento al benessere":"storia di una persona singola + emozione attivante (stupore), non tristezza",
  "orientato allo status":"social proof e stupore: «Perché 2.000 persone hanno già...»"};
const PHASE = {"mai acquistato":"top of funnel: video breve 9:16 con hook nei primi 2 s", "ha abbandonato il carrello":"retargeting: statica o promemoria con la stessa parola chiave del primo annuncio (fluency)",
  "cliente abituale":"chiedere un investimento (recensione, preferenze, UGC)", "a rischio churn":"ricompensa variabile o novità di prodotto; escludi dai messaggi per nuovi clienti (suppression)"};
function renderSeg() {
  $("#segForm").innerHTML = Object.entries(SEG).map(([k, opts]) => `<p style="margin:6px 0"><b>${k}</b><br><select data-k="${k}" class="segS" style="width:100%;padding:6px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink)">${opts.map(o => `<option>${o}</option>`).join("")}</select></p>`).join("");
  $$(".segS").forEach(s => s.onchange = outSeg); outSeg();
}
function outSeg() {
  const v = Object.fromEntries($$(".segS").map(s => [s.dataset.k, s.value]));
  $("#segOut").innerHTML = `<b>Persona di partenza</b><br>${v.Demografica}, ${v.Psicografica}, ${v.Comportamentale}, raggiunto durante: ${v.Contestuale}.
   <p><b>Hook suggerito:</b> ${HOOKS[v.Psicografica]}.</p><p><b>Mossa per la fase:</b> ${PHASE[v.Comportamentale]}.</p>
   <p class="meta">Chi (demografia) + perché (psicografia) + cosa fa (comportamento) + dove/quando (contesto). Da validare con A/B o lift test. Fonti: ${["spotify","uou","klaviyo","banerjee","kutzner"].map(srcLink).join(" · ")}</p>`;
}

/* ---------- numeri ---------- */
let numCat = "";
function renderStats() {
  $("#numChips").innerHTML = `<button class="chip ${numCat ? "" : "on"}" data-c="">Tutti</button>` + Object.entries(CATS).map(([k, v]) => `<button class="chip ${numCat === k ? "on" : ""}" data-c="${k}">${esc(v.split(" & ")[0])}</button>`).join("");
  $$("#numChips .chip").forEach(b => b.onclick = () => { numCat = b.dataset.c; renderStats(); });
  $("#stats").innerHTML = STATS.filter(([, , id]) => !numCat || byId[id].cats.includes(numCat)).map(([v, l, id]) =>
    `<div class="card stat clickable" onclick="go('fonti/${id}')"><div class="v">${esc(v)}</div><div class="l">${esc(l)}</div><div class="s">${esc(byId[id].authors.split(/[,(–]/)[0])} ${byId[id].year || ""} ${byId[id].type === "peer" ? "· peer-reviewed" : ""}</div></div>`).join("");
}

/* ---------- glossario ---------- */
function renderGloss() {
  const q = $("#gq").value.toLowerCase();
  $("#gloss").innerHTML = GLOSSARY.filter(([t, d]) => !q || (t + d).toLowerCase().includes(q)).sort((a, b) => a[0].localeCompare(b[0]))
    .map(([t, d, ids]) => `<div class="card"><h4>${esc(t)}</h4><p style="margin:4px 0">${esc(d)}</p><div class="meta">${ids.map(srcLink).join(" · ")}</div></div>`).join("");
}
$("#gq").oninput = renderGloss;

/* ---------- tabella ---------- */
let sortK = "n", sortD = 1;
function renderTable() {
  const cols = [["n","#"],["title","Fonte"],["year","Anno"],["type","Tipo"],["status","Stato"],["cats","Temi"],["key","Risultato chiave"]];
  const rows = SOURCES.map((s, i) => ({n:i + 1, id:s.id, title:s.title, year:s.year || "", type:TYPES[s.type], status:STATUS[s.status], cats:s.cats.map(c => CATS[c].split(" & ")[0]).join(", "), key:s.findings[0] || s.thesis}));
  rows.sort((a, b) => (a[sortK] > b[sortK] ? 1 : a[sortK] < b[sortK] ? -1 : 0) * sortD);
  $("#tbl").innerHTML = `<tr>${cols.map(([k, l]) => `<th data-k="${k}">${l}${sortK === k ? (sortD > 0 ? " ▲" : " ▼") : ""}</th>`).join("")}</tr>` +
    rows.map(r => `<tr><td>${r.n}</td><td><a href="#fonti/${r.id}">${esc(r.title)}</a></td><td>${r.year}</td><td>${r.type}</td><td>${r.status}</td><td>${esc(r.cats)}</td><td>${esc(r.key)}</td></tr>`).join("");
  $$("#tbl th").forEach(th => th.onclick = () => { sortD = sortK === th.dataset.k ? -sortD : 1; sortK = th.dataset.k; renderTable(); });
}

/* ---------- laboratorio hook ---------- */
const POS_EMO = /\b(felice|bello|fantastic|meraviglios|amore|adoro|gioia|perfett|splendid)/i;
const AROUSAL = /\b(incredibil|scioccant|assurd|furios|rabbia|pazzesc|stupefacent|wow|paura|allarm|sconvolgent|epico)/i;
const SAD = /\b(trist|piang|lutto|solitudin|depress|malinconi)/i;
function analyze() {
  const h = $("#hookIn").value.trim(), cta = $("#ctaIn").value.trim();
  if (!h) { $("#checks").innerHTML = "<li class='neu'>Scrivi un hook per vedere l'analisi.</li>"; return; }
  const w = h.split(/\s+/).filter(Boolean), out = [];
  const add = (ok, txt, src) => out.push(`<li><span class="${ok === 1 ? "pos" : ok === -1 ? "neg" : "neu"}">${ok === 1 ? "✓" : ok === -1 ? "✗" : "•"}</span>${txt} <span class="meta">${src.map(srcLink).join(" · ")}</span></li>`);
  /\b(ecco|questo|questa|questi|lui|lei|cosa|perché|ciò che)\b/i.test(h) ? add(1, "Forward-reference / gap informativo: rimanda a qualcosa non ancora detto.", ["banerjee","loewenstein"]) : add(0, "Nessun rimando 'in avanti': potresti aprire un gap (es. «ecco cosa…»).", ["banerjee"]);
  /\?/.test(h) ? add(1, "Contiene una domanda: innesco diretto di curiosità.", ["loewenstein"]) : add(0, "Nessuna domanda esplicita (non obbligatoria).", ["loewenstein"]);
  /\d/.test(h) ? add(1, "Contiene un numero: concretezza, associata a più clic.", ["banerjee"]) : add(0, "Nessun numero: aggiungerne uno rende più concreto.", ["banerjee"]);
  /\b(tu|ti|tuo|tua|tuoi|vuoi|sei|hai)\b/i.test(h) ? add(-1, "Si rivolge direttamente al lettore: nei test Upworthy era associato a meno clic (da testare).", ["banerjee"]) : add(1, "Non si rivolge direttamente al lettore.", ["banerjee"]);
  /\b(come fare|guida|tutorial|come\s+\w+re)\b/i.test(h) ? add(-1, "Taglio 'tutorial/come fare': nei test era associato a meno clic.", ["banerjee"]) : null;
  AROUSAL.test(h) ? add(1, "Emozione ad alto arousal: favorisce la condivisione.", ["berger_jmr"]) : add(0, "Nessuna emozione attivante evidente.", ["berger_jmr"]);
  SAD.test(h) && add(-1, "Tono triste: basso arousal, riduce la condivisione.", ["berger_jmr"]);
  POS_EMO.test(h) && add(0, "Emozione positiva generica: nei titoli Upworthy era associata a meno clic; meglio stupore o sorpresa.", ["banerjee","berger_jmr"]);
  w.length <= 12 ? add(1, `Breve (${w.length} parole): leggibile nei 2 secondi iniziali.`, ["jeevesh","meta_feed"]) : add(0, `${w.length} parole: lungo per un hook video; per un titolo la lunghezza non è per forza un male.`, ["banerjee","jeevesh"]);
  if (cta) {
    const kw = w.map(x => x.toLowerCase().replace(/[^\p{L}\d]/gu, "")).filter(x => x.length > 3);
    const rep = kw.filter(k => cta.toLowerCase().includes(k));
    rep.length ? add(1, `La CTA ripete "${rep.join(", ")}" dall'hook: fluency concettuale (verbatim 58% vs nuovo 44%).`, ["kutzner"]) : add(-1, "La CTA non riprende parole dell'hook: ripetere il messaggio aumenta i clic.", ["kutzner"]);
  }
  add(0, "Ricorda: mantieni la promessa subito dopo l'hook, altrimenti è clickbait e cala la fiducia.", ["theartneon","loewenstein"]);
  $("#checks").innerHTML = out.join("");
}
$("#hookIn").oninput = analyze; $("#ctaIn").oninput = analyze;

/* ---------- ripasso ---------- */
Object.entries(CATS).forEach(([k, v]) => $("#rCat").insertAdjacentHTML("beforeend", `<option value="${k}">${v}</option>`));
let mode = "flash";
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
    // Leitner: le carte con box basso escono più spesso
    const w = d.map(c => 1 / Math.pow(2, S.box[c.k] || 0)); let r = Math.random() * w.reduce((a, b) => a + b), c = d[0];
    for (let i = 0; i < d.length; i++) { r -= w[i]; if (r <= 0) { c = d[i]; break; } }
    const known = d.filter(x => (S.box[x.k] || 0) >= 2).length;
    box.innerHTML = `<p class="meta" style="text-align:center">${known}/${d.length} carte consolidate · clicca la carta per girarla</p>
      <div class="flash" id="fc"><div class="inner"><div class="face"><small>${esc(byId[c.id].title.slice(0, 70))}</small><h3 style="margin:0">${esc(c.q)}</h3></div>
      <div class="face back"><small>Risposta</small><p style="font-size:1.05rem">${esc(c.a)}</p><a href="#fonti/${c.id}">apri la fonte</a></div></div></div>
      <div class="fc-actions"><button class="btn ghost" id="again">🔁 Da ripassare</button><button class="btn" id="ok">✓ La sapevo</button></div>`;
    $("#fc").onclick = e => { if (e.target.tagName !== "A") $("#fc").classList.toggle("flip"); };
    $("#again").onclick = () => { S.box[c.k] = 0; save(); nextR(); };
    $("#ok").onclick = () => { S.box[c.k] = (S.box[c.k] || 0) + 1; save(); nextR(); };
  } else if (mode === "num") {
    const pool = STATS.filter(([, , id]) => inCat(id)); if (pool.length < 4) { box.innerHTML = "<p>Troppi pochi dati per questo tema.</p>"; return; }
    const [v, l, id] = pool[Math.floor(Math.random() * pool.length)];
    const opts = shuffle([v, ...shuffle(STATS.filter(x => x[0] !== v)).slice(0, 3).map(x => x[0])]);
    quiz(box, `Quale numero completa il dato? <br><i>«___ ${esc(l)}»</i>`, opts, v, id);
  } else {
    const pool = SOURCES.filter(s => s.findings.length && s.status !== "blocked" && inCat(s.id));
    const s = pool[Math.floor(Math.random() * pool.length)], f = s.findings[Math.floor(Math.random() * s.findings.length)];
    const opts = shuffle([s.title, ...shuffle(SOURCES.filter(x => x !== s && x.status !== "blocked")).slice(0, 3).map(x => x.title)]);
    quiz(box, `Da quale fonte viene questo risultato?<br><i>«${esc(f)}»</i>`, opts, s.title, s.id);
  }
}
let score = {ok:0, tot:0};
function quiz(box, q, opts, right, id) {
  box.innerHTML = `<div class="card" style="max-width:700px;margin:auto"><p class="meta">Punteggio sessione: ${score.ok}/${score.tot}</p><p>${q}</p>
    <div class="opts">${opts.map(o => `<button>${esc(o)}</button>`).join("")}</div><p id="fb"></p></div>`;
  $$(".opts button").forEach(b => b.onclick = () => {
    if ($(".opts .right")) return;
    score.tot++; const ok = b.textContent === right; if (ok) score.ok++;
    $$(".opts button").forEach(x => x.textContent === right && x.classList.add("right"));
    if (!ok) b.classList.add("wrong");
    $("#fb").innerHTML = `${ok ? "✓ Giusto!" : "✗ Era: " + esc(right)} · <a href="#fonti/${id}">apri la fonte</a> · <button class="btn" id="nx">Avanti →</button>`;
    $("#nx").onclick = nextR;
  });
}

/* ---------- note ---------- */
$("#globalNote").value = S.global;
$("#globalNote").oninput = e => { S.global = e.target.value; save(); };
function renderNotes() {
  const ids = Object.keys(S.notes).filter(k => S.notes[k]?.trim());
  $("#noteList").innerHTML = ids.length ? ids.map(id => `<div class="card" style="margin:8px 0"><a href="#fonti/${id}">${esc(byId[id]?.title || id)}</a><p style="white-space:pre-wrap">${esc(S.notes[id])}</p></div>`).join("") : "<p class='meta'>Nessuna nota sulle fonti. Aggiungile dalla scheda di ogni fonte.</p>";
}

/* ---------- avvio ---------- */
renderMap(); renderTake(); renderChips(); renderCards(); renderHook(); renderGap(); $("#gapR").oninput = renderGap;
renderTL(); $("#tlR").oninput = renderTL; renderEmo(); renderCtx(); renderSeg(); renderStats(); renderGloss(); renderTable(); analyze(); nextR(); progress(); route();
