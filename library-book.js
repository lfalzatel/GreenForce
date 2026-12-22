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
  const tabs = [["plantas", "🌱 Plantas"], ["abonos", "🧪 Abonos"], ["aliados", "🐞 Animales aliados"], ["remedios", "🛡️ Plagas y remedios"]];
  let body = "";
  if (bookTab === "plantas") {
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
  book.querySelectorAll(".gf-book-tab").forEach((b) => b.addEventListener("click", () => { bookTab = b.dataset.tab; bookPlant = null; renderBook(); }));
  book.querySelectorAll(".gf-book-plant-card").forEach((b) => b.addEventListener("click", () => { bookPlant = b.dataset.plant; renderBook(); book.querySelector(".gf-book-body").scrollTop = 0; }));
  const back = book.querySelector(".gf-book-back");
  if (back) back.addEventListener("click", () => { bookPlant = null; renderBook(); });
}

export function closeLibraryBook() {
  if (overlay) overlay.remove();
  overlay = null;
}

export async function openLibraryBook() {
  closeLibraryBook();
  overlay = document.createElement("div");
  overlay.className = "gf-book-overlay";
  overlay.innerHTML = `<div class="gf-book"><div class="gf-book-body"><p>📖 Abriendo el libro…</p></div></div>`;
  // Tocar fuera del libro lo cierra; dentro, el dedo hace scroll y no mueve el mapa
  overlay.addEventListener("click", (e) => { if (e.target === overlay) closeLibraryBook(); });
  overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
  document.body.appendChild(overlay);
  if (!libData) {
    try {
      libData = await import("./library-data.js?v=72");
    } catch (err) {
      if (overlay) overlay.querySelector(".gf-book").innerHTML = '<div class="gf-book-body"><p>📶 No se pudo abrir el libro. Revisa tu conexión.</p></div>';
      return;
    }
  }
  renderBook();
}
