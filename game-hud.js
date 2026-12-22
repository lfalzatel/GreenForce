// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Encabezado compacto de la Granja 2D y la Huerta 3D
//  La ficha del jugador: foto redonda de la cuenta de Google, primer nombre y nivel.
//  Los estilos (.gf-hud, .gf-chip…) están en styles.css.
// ══════════════════════════════════════════════════════════════════════════

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
));

// user: { displayName, photoURL } o null si no hay sesión
export function gameHudPlayerChip(user) {
  const first = user ? ((user.displayName || "").trim().split(/\s+/)[0] || "Estudiante") : "Invitado";
  const photo = user && user.photoURL;
  // Si la foto no carga, queda el granjero
  const avatar = photo
    ? `<img class="gf-avatar" src="${esc(photo)}" alt="" referrerpolicy="no-referrer" onerror="this.outerHTML='<span class=&quot;gf-avatar&quot;>🧑‍🌾</span>'">`
    : `<span class="gf-avatar">🧑‍🌾</span>`;
  return `<span class="gf-chip gf-player" title="${esc(user ? (user.displayName || first) : first)}">${avatar}`
    + `<span class="gf-player-name">${esc(first)}</span>${gameHudLevel(user ? window.currentUserGlobal && window.currentUserGlobal.levelInfo : null)}</span>`;
}

// Nivel del jugador con barra de avance (levels.js; huerta.js lo deja en currentUserGlobal.levelInfo)
export function gameHudLevel(info) {
  if (!info) return `<span class="gf-level">⭐ Nivel 1</span>`;
  const title = info.next ? `${info.icon} ${info.name} · ${info.xp} / ${info.next.min} XP` : `${info.icon} ${info.name} · nivel máximo`;
  return `<span class="gf-level" title="${esc(title)}">⭐ Nivel ${info.level}`
    + `<span style="display:block;height:4px;margin-top:2px;border-radius:9px;background:rgba(255,255,255,.25);overflow:hidden">`
    + `<span style="display:block;height:100%;width:${Math.round((info.progress || 0) * 100)}%;background:linear-gradient(90deg,#66bb6a,#ffd54f)"></span></span></span>`;
}

// Selector de versión y opciones. items: [{ icon, label, desc, active, attrs }] o { sep: true }.
// En el celular se ve contraído (solo la versión activa) y se despliega con el texto de cada opción.
export function gameHudSwitch(items) {
  const active = items.find((it) => it.active) || items[0];
  const rows = items.map((it) => it.sep
    ? `<div class="gf-switch-sep" role="separator"></div>`
    : `<button class="gf-view-btn${it.active ? " active" : ""}" ${it.attrs || ""} title="${esc(it.label)}">`
      + `<span class="gf-ico">${it.icon}</span><span class="gf-txt"><b>${esc(it.label)}</b><small>${esc(it.desc)}</small></span></button>`
  ).join("");
  return `<div class="gf-view-switch" role="group" aria-label="Versión y opciones">`
    + `<button class="gf-switch-toggle" aria-expanded="false" title="Versión y opciones">`
    + `<span class="gf-ico">${active.icon}</span><span class="gf-caret">▾</span></button>`
    + `<div class="gf-switch-menu">${rows}</div></div>`;
}

// Abre y cierra el selector: tocar la flecha, elegir una opción, tocar fuera o Escape
export function bindGameHudSwitch(root) {
  const sw = root && root.querySelector(".gf-view-switch");
  if (!sw || sw.dataset.bound) return;
  sw.dataset.bound = "1";
  const toggle = sw.querySelector(".gf-switch-toggle");
  const setOpen = (open) => {
    sw.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  };
  toggle.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!sw.classList.contains("open")); });
  sw.querySelector(".gf-switch-menu").addEventListener("click", (e) => { if (e.target.closest(".gf-view-btn")) setOpen(false); });
  const outside = (e) => {
    if (!sw.isConnected) { document.removeEventListener("pointerdown", outside, true); document.removeEventListener("keydown", onKey); return; }
    if (!sw.contains(e.target)) setOpen(false);
  };
  const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
  document.addEventListener("pointerdown", outside, true);
  document.addEventListener("keydown", onKey);
}