// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Biblioteca verde para la Granja 2.5D
//  library-book.js — Libro con fichas de plantas, abonos, aliados y remedios.
//  Mismos datos que la biblioteca de la Huerta 3D (library-data.js) y el mismo
//  catálogo de plantas (window.getHuertaCatalog, armado en huerta.js).
// ══════════════════════════════════════════════════════════════════════════

let libData = null;
let bookTab = "plantas";
let bookPlant = null;
let overlay = null;

// Bitácora: todos los registros (riegos, abonos, cosechas, alertas) con fecha, hora y quién lo hizo
let logState = { loading: false, loaded: false, error: null, events: [], type: "riego", crop: "", person: "" };
const LOG_TYPES = [["riego", "💧 Riegos"], ["fertilizacion", "🍃 Abonos"], ["cosecha", "🧺 Cosechas"], ["incidencia", "⚠️ Alertas"], ["todo", "📋 Todo"]];

function eventIcon(ev) {
  if (ev.eventType === "riego") return ev.isRain ? "🌧️" : "💧";
  if (ev.eventType === "fertilizacion") return "🍃";
  if (ev.eventType === "cosecha") return "🧺";
  return ev.type === "plantas_muertas" ? "🥀" : "⚠️";
}

function eventTitle(ev) {
  if (ev.eventType === "riego") return ev.isRain ? "Lluvia" : "Riego";
  if (ev.eventType === "fertilizacion") return `Abono${ev.product ? `: ${ev.product}` : ""}`;
  if (ev.eventType === "cosecha") return `Cosecha${ev.quantity ? `: ${ev.quantity} ${ev.unit || ""}` : ""}`;
  if (ev.type === "plantas_muertas") return `Plantas muertas${ev.count ? `: ${ev.count}` : ""}`;
  return "Alerta";
}

function dayLabel(d) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const day = new Date(d); day.setHours(0, 0, 0, 0);
  const diff = Math.round((today - day) / 86400000);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Ayer";
  const txt = d.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: day.getFullYear() !== today.getFullYear() ? "numeric" : undefined });
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

async function loadLogEvents() {
  const garden = typeof window.getHuertaGardenCrops === "function" ? window.getHuertaGardenCrops() : { crops: [], user: null };
  if (!garden.user) { logState = { ...logState, loaded: true, error: "login" }; renderBook(); return; }
  logState.loading = true;
  renderBook();
  try {
    const { getCropEvents } = await import("./huerta-service.js?v=82");
    const lists = await Promise.all(garden.crops.map(async (crop) => {
      try {
        const evs = await getCropEvents(crop.id);
        return evs.map((ev) => ({ ...ev, cropId: crop.id, cropLabel: `${crop.cropTypeIcon || "🌱"} ${crop.cropTypeName || "Cultivo"}`, plotName: crop.plotName || "", scope: crop.ownerScope || "colegio" }));
      } catch (e) {
        return [];
      }
    }));
    const events = lists.flat().filter((ev) => ev.date && typeof ev.date.toMillis === "function");
    events.sort((a, b) => b.date.toMillis() - a.date.toMillis());
    const sown = (c) => (c.plantedDate && typeof c.plantedDate.toMillis === "function") ? ` · sembrada ${new Date(c.plantedDate.toMillis()).toLocaleDateString("es-CO", { day: "numeric", month: "short" })}` : "";
    const cropOptions = garden.crops.map((c) => [c.id, `${c.cropTypeIcon || "🌱"} ${c.cropTypeName || "Cultivo"}${c.plotName ? ` · ${c.plotName}` : ""}${sown(c)}${c.ownerScope === "individual" ? " (mi granja)" : ""}`]);
    logState = { ...logState, loading: false, loaded: true, error: null, events, cropOptions };
  } catch (err) {
    console.error("Bitácora:", err);
    logState = { ...logState, loading: false, loaded: true, error: "red" };
  }
  renderBook();
}

function logBody() {
  if (logState.error === "login") return `<p>🔒 Inicia sesión con tu cuenta de Green Force para ver la bitácora.</p>`;
  if (logState.loading || !logState.loaded) return `<p>📋 Buscando los registros de la huerta…</p>`;
  if (logState.error) return `<p>📶 No se pudo leer la bitácora. Revisa tu conexión.</p><button class="gf-book-back gf-log-retry" type="button">🔄 Intentar otra vez</button>`;

  const all = logState.events;
  const crops = logState.cropOptions || [];
  const people = [...new Set(all.map((e) => e.doneByName || "Sin nombre"))].sort((a, b) => a.localeCompare(b, "es"));
  const list = all.filter((e) => (logState.type === "todo" || e.eventType === logState.type)
    && (!logState.crop || e.cropId === logState.crop)
    && (!logState.person || (e.doneByName || "Sin nombre") === logState.person));

  // Resumen por estudiante: cuántas veces y la última vez
  const byPerson = new Map();
  list.forEach((e) => {
    const n = e.doneByName || "Sin nombre";
    const p = byPerson.get(n) || { n, count: 0, last: e.date.toMillis() };
    p.count += 1;
    byPerson.set(n, p);
  });
  const summary = [...byPerson.values()].sort((a, b) => b.count - a.count);
  const fmtShort = (ms) => new Date(ms).toLocaleDateString("es-CO", { day: "numeric", month: "short" });

  let html = `<p>Cada registro guarda la <b>fecha</b>, la <b>hora</b> y <b>quién</b> lo hizo, desde cualquier vista del juego.</p>
    <div class="gf-log-filters">${LOG_TYPES.map(([id, label]) => `<button class="gf-log-chip ${logState.type === id ? "active" : ""}" type="button" data-logtype="${id}">${label}</button>`).join("")}</div>
    <div class="gf-log-selects">
      <select class="gf-log-select" data-logfilter="crop" aria-label="Filtrar por cultivo"><option value="">🌱 Todos los cultivos</option>${crops.map(([id, label]) => `<option value="${escapeHtml(id)}" ${logState.crop === id ? "selected" : ""}>${escapeHtml(label)}</option>`).join("")}</select>
      <select class="gf-log-select" data-logfilter="person" aria-label="Filtrar por persona"><option value="">👩‍🌾 Todas las personas</option>${people.map((p) => `<option value="${escapeHtml(p)}" ${logState.person === p ? "selected" : ""}>${escapeHtml(p)}</option>`).join("")}</select>
    </div>`;

  if (!list.length) return html + `<div class="gf-book-note">Todavía no hay registros con estos filtros.</div>`;

  if (summary.length) {
    html += `<h4>👥 Quiénes (${list.length} ${list.length === 1 ? "registro" : "registros"})</h4>
      <div class="gf-log-summary">${summary.map((p) => `<button class="gf-log-person ${logState.person === p.n ? "active" : ""}" type="button" data-person="${escapeHtml(p.n)}"><b>${escapeHtml(p.n)}</b><span>${p.count} ${p.count === 1 ? "vez" : "veces"} · última ${fmtShort(p.last)}</span></button>`).join("")}</div>`;
  }

  let lastDay = "";
  html += `<div class="gf-log-list">`;
  list.slice(0, 300).forEach((ev) => {
    const d = new Date(ev.date.toMillis());
    const day = dayLabel(d);
    if (day !== lastDay) { html += `<div class="gf-log-day">${escapeHtml(day)}</div>`; lastDay = day; }
    const time = d.toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" });
    const note = ev.notes || ev.description || "";
    html += `<div class="gf-log-row">
        <span class="gf-log-icon">${eventIcon(ev)}</span>
        <div class="gf-log-main">
          <div><b>${escapeHtml(eventTitle(ev))}</b> · ${escapeHtml(ev.cropLabel)}${ev.plotName ? ` <small>(${escapeHtml(ev.plotName)})</small>` : ""}</div>
          <div class="gf-log-who">👤 ${escapeHtml(ev.doneByName || "Sin nombre")}</div>
          ${note ? `<div class="gf-log-note">${escapeHtml(note)}</div>` : ""}
        </div>
        <span class="gf-log-time">${escapeHtml(time)}</span>
      </div>`;
  });
  html += `</div>`;
  if (list.length > 300) html += `<p><small>Se muestran los 300 más recientes. Usa los filtros para ver otros.</small></p>`;
  return html;
}

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function getCatalog() {
  try {
    return typeof window.getHuertaCatalog === "function" ? (window.getHuertaCatalog() || []) : [];
  } catch (e) {
    return [];
  }
}

function seedName(id) {
  const s = getCatalog().find((c) => c.id === id);
  return s ? `${s.icon} ${s.name}` : id;
}

function neighborRow(n, bad) {
  const label = n.id ? seedName(n.id) : `${n.icon || "🌱"} ${n.nombre}`;
  return `<div class="gf-book-chip-row ${bad ? "bad" : ""}"><strong>${escapeHtml(label)}</strong>: ${escapeHtml(n.por)}</div>`;
}

function methodLabel(s) {
  if (s.method === "trasplante") return `Semillero de ${s.seedbedDays || "unos"} días y luego trasplante`;
  if (s.method === "directa") return "Siembra directa en la cama";
  return s.method ? escapeHtml(s.method) : "—";
}

function plantSheet(s) {
  const g = (libData.PLANT_GUIDE || {})[s.id];
  const range = (a) => Array.isArray(a) && a.length === 2 ? `${a[0]} a ${a[1]}` : null;
  const facts = [
    ["🌱 Cómo se siembra", methodLabel(s)],
    ["⏳ Germina en", range(s.germinationDays) ? `${range(s.germinationDays)} días` : "—"],
    ["🧺 Cosecha", `~${s.daysToHarvest} días${range(s.harvestRangeDays) ? ` (${range(s.harvestRangeDays)})` : ""}`],
    ["☀️ Luz", escapeHtml(s.sunlight || "—")],
    ["💧 Riego", `cada ${s.wateringIntervalDays} días`],
    ["🍃 Abono", `cada ${s.fertilizingIntervalDays} días`]
  ];
  let html = `<button class="gf-book-back" type="button">← Todas las plantas</button>
    <h4 class="gf-book-plant-title">${escapeHtml(s.icon)} ${escapeHtml(s.name)} <small>${escapeHtml(s.scientificName)}</small></h4>
    <h4>⏱️ Tiempos</h4>
    <div class="gf-book-facts">${facts.map(([k, v]) => `<div class="gf-book-fact"><b>${k}</b>${v}</div>`).join("")}</div>`;
  if (s.stages && s.stages.length) {
    html += `<h4>📈 Etapas</h4><div class="gf-book-stages">${s.stages.map((st) => `<span class="gf-book-stage">${escapeHtml(st.icon || "")} ${escapeHtml(st.name)} · hasta el día ${st.untilDay}</span>`).join("")}</div>`;
  }
  if (g) {
    html += `<h4>🧪 Mejor abono</h4><ul>${g.abono.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul>`;
    html += `<h4>🤝 Buenas vecinas (siémbralas juntas)</h4><div class="gf-book-chips">${g.buenas.map((n) => neighborRow(n, false)).join("")}</div>`;
    html += `<h4>🚫 Malas vecinas (sepáralas)</h4><div class="gf-book-chips">${g.malas.map((n) => neighborRow(n, true)).join("")}</div>`;
    html += `<h4>🐛 Plagas y cómo controlarlas</h4>${g.plagas.map((p) => `<div class="gf-book-card"><strong>${p.icon} ${escapeHtml(p.nombre)}</strong><br>${escapeHtml(p.control)}</div>`).join("")}`;
    if (g.dato) html += `<h4>💡 Dato</h4><div class="gf-book-note">${escapeHtml(g.dato)}</div>`;
  } else {
    html += `<h4>📖 Ficha</h4><p>Pronto agregaremos su abono, vecinas y plagas.</p>`;
  }
  if (s.notes) html += `<h4>📝 En nuestra huerta</h4><p>${escapeHtml(s.notes)}</p>`;
  return html;
}

function renderBook() {
  if (!overlay) return;
  const book = overlay.querySelector(".gf-book");
  const tabs = [["bitacora", "📋 Bitácora"], ["plantas", "🌱 Plantas"], ["abonos", "🧪 Abonos"], ["aliados", "🐞 Animales aliados"], ["remedios", "🛡️ Plagas y remedios"], ["quiz", "🧠 Pon a prueba"]];
  let body = "";
  if (bookTab === "bitacora") {
    body = logBody();
  } else if (bookTab === "plantas") {
    const list = getCatalog();
    const s = bookPlant && list.find((c) => c.id === bookPlant);
    if (s) body = plantSheet(s);
    else {
      body = `<p>Toca una planta para ver cuándo se cosecha, su mejor abono, con cuáles sembrarla y cómo cuidarla de las plagas.</p>
        <div class="gf-book-plant-grid">${list.map((c) => `<button class="gf-book-plant-card" type="button" data-plant="${escapeHtml(c.id)}"><span>${escapeHtml(c.icon)}</span>${escapeHtml(c.name)}</button>`).join("")}</div>`;
      if (!list.length) body += "<p>Cargando el catálogo de plantas…</p>";
    }
  } else if (bookTab === "abonos") {
    body = `<p>Abonos naturales que podemos hacer en el colegio. Una planta bien alimentada resiste mejor las plagas.</p>
      ${libData.FERTILIZERS.map((a) => `<div class="gf-book-card"><strong>${a.icon} ${escapeHtml(a.nombre)}</strong><br>${escapeHtml(a.que)}<br><b>Cuándo:</b> ${escapeHtml(a.cuando)}<br><b>Sirve para:</b> ${escapeHtml(a.sirve)}</div>`).join("")}`;
  } else if (bookTab === "aliados") {
    body = `<p>Estos animales controlan las plagas gratis: es el <b>control biológico</b>. Si usamos venenos, también los matamos a ellos.</p>
      ${libData.ALLIES.map((a) => `<div class="gf-book-card"><strong>${a.icon} ${escapeHtml(a.nombre)}</strong><br>${escapeHtml(a.come)}<br><b>Cómo atraerlo:</b> ${escapeHtml(a.atraer)}</div>`).join("")}`;
  } else {
    body = `<h4>⚠️ Reglas de oro</h4><ul>${libData.REMEDY_RULES.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>
      <h4>🧴 Remedios caseros y naturales</h4>
      ${libData.REMEDIES.map((a) => `<div class="gf-book-card"><strong>${a.icon} ${escapeHtml(a.nombre)}</strong><br><b>Contra:</b> ${escapeHtml(a.contra)}<br>${escapeHtml(a.como)}</div>`).join("")}`;
  }
  book.innerHTML = `
    <div class="gf-book-head"><strong>📚 Biblioteca verde</strong><button class="gf-book-close" type="button" aria-label="Cerrar el libro">✕</button></div>
    <div class="gf-book-tabs">${tabs.map(([id, label]) => `<button class="gf-book-tab ${bookTab === id ? "active" : ""}" type="button" data-tab="${id}">${label}</button>`).join("")}</div>
    <div class="gf-book-body">${body}</div>`;
  book.querySelector(".gf-book-close").addEventListener("click", closeLibraryBook);
  book.querySelectorAll(".gf-book-tab").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.tab === "quiz") { closeLibraryBook(); if (window.openGreenQuiz) window.openGreenQuiz(); return; }
    bookTab = b.dataset.tab; bookPlant = null;
    if (bookTab === "bitacora" && !logState.loaded && !logState.loading) loadLogEvents(); else renderBook();
  }));
  book.querySelectorAll("[data-logtype]").forEach((b) => b.addEventListener("click", () => { logState.type = b.dataset.logtype; renderBook(); }));
  book.querySelectorAll("[data-logfilter]").forEach((s) => s.addEventListener("change", () => { logState[s.dataset.logfilter] = s.value; renderBook(); }));
  book.querySelectorAll("[data-person]").forEach((b) => b.addEventListener("click", () => { logState.person = logState.person === b.dataset.person ? "" : b.dataset.person; renderBook(); }));
  const retry = book.querySelector(".gf-log-retry");
  if (retry) retry.addEventListener("click", () => { logState.loaded = false; loadLogEvents(); });
  book.querySelectorAll(".gf-book-plant-card").forEach((b) => b.addEventListener("click", () => { bookPlant = b.dataset.plant; renderBook(); book.querySelector(".gf-book-body").scrollTop = 0; }));
  const back = book.querySelector(".gf-book-back");
  if (back) back.addEventListener("click", () => { bookPlant = null; renderBook(); });
}

export function closeLibraryBook() {
  if (overlay) overlay.remove();
  overlay = null;
}

export async function openLibraryBook(tab, opts = {}) {
  closeLibraryBook();
  if (tab) { bookTab = tab; bookPlant = null; }
  // Cada vez que se abre, la bitácora se vuelve a leer para traer los riegos nuevos
  logState = { ...logState, loading: false, loaded: false, error: null, events: [] };
  if (opts.cropId !== undefined) logState = { ...logState, crop: opts.cropId || "", person: "", type: "todo" };
  overlay = document.createElement("div");
  overlay.className = "gf-book-overlay";
  overlay.innerHTML = `<div class="gf-book"><div class="gf-book-body"><p>📖 Abriendo el libro…</p></div></div>`;
  // Tocar fuera del libro lo cierra; dentro, el dedo hace scroll y no mueve el mapa
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeLibraryBook(); });
  overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
  document.body.appendChild(overlay);
  if (!libData) {
    try {
      libData = await import("./library-data.js?v=82");
    } catch (err) {
      if (overlay) overlay.querySelector(".gf-book").innerHTML = '<div class="gf-book-body"><p>📶 No se pudo abrir el libro. Revisa tu conexión.</p></div>';
      return;
    }
  }
  if (bookTab === "bitacora") loadLogEvents(); else renderBook();
}
