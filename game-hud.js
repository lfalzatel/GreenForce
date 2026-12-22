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
    + `<span class="gf-player-name">${esc(first)}</span><span class="gf-level">⭐ Nivel 1</span></span>`;
}
