// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Niveles de la huerta
//  levels.js — Tabla de niveles por XP y la celebración al subir de nivel
//  (medalla que nace, rebota y gira con rayos de luz, confeti de oro y hojas,
//  fanfarria y voz). La subida se detecta en huerta.js (refreshUserStats) y se
//  guarda en users/{uid}.farmLevelSeen para celebrar una sola vez.
//  El nivel 10 se alcanza en unos 2 meses jugando a diario (~50 XP al día).
// ══════════════════════════════════════════════════════════════════════════

export const LEVELS = [
  { level: 1, min: 0, name: "Semilla", icon: "🌰" },
  { level: 2, min: 70, name: "Brote", icon: "🌱" },
  { level: 3, min: 200, name: "Plántula", icon: "🌿" },
  { level: 4, min: 400, name: "Jardinero", icon: "🪴" },
  { level: 5, min: 650, name: "Compostero", icon: "🍂", unlock: "🍂 Se abrió la Compostera" },
  { level: 6, min: 1000, name: "Cultivador", icon: "🌻" },
  { level: 7, min: 1400, name: "Hortelano", icon: "🍅" },
  { level: 8, min: 1850, name: "Agricultor", icon: "🌳" },
  { level: 9, min: 2400, name: "Polinizador", icon: "🐝" },
  { level: 10, min: 3000, name: "Guardián verde", icon: "🏆", unlock: "🧺 Se abrió el Mercado verde" }
];
export const COMPOST_LEVEL = 5;
export const MARKET_LEVEL = 10;

export function levelInfo(xp = 0) {
  const x = Math.max(0, Number(xp) || 0);
  let cur = LEVELS[0];
  for (const l of LEVELS) if (x >= l.min) cur = l;
  const next = LEVELS.find((l) => l.level === cur.level + 1) || null;
  const progress = next ? (x - cur.min) / (next.min - cur.min) : 1;
  return { ...cur, xp: x, next, progress: Math.max(0, Math.min(1, progress)), toNext: next ? next.min - x : 0 };
}

export const fmt = (n) => Number(n || 0).toLocaleString("es-CO");

// ── Celebración ──
let overlay = null;

function injectStyles() {
  if (document.getElementById("gflv-styles")) return;
  const st = document.createElement("style");
  st.id = "gflv-styles";
  st.textContent = `
    .gflv-overlay { position: fixed; inset: 0; z-index: 20500; display: flex; align-items: center; justify-content: center;
      padding: 24px; font-family: Poppins, system-ui, sans-serif; }
    .gflv-bg { position: absolute; inset: 0; background: rgba(6, 20, 10, 0.82); backdrop-filter: blur(6px); animation: gflvFade .35s ease-out both; }
    .gflv-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .gflv-card { position: relative; width: 100%; max-width: 360px; display: flex; flex-direction: column; align-items: center; text-align: center; color: #fff; }
    .gflv-medal-wrap { position: relative; width: 190px; height: 190px; display: flex; align-items: center; justify-content: center; }
    .gflv-rays { position: absolute; inset: 0; border-radius: 50%; opacity: .75;
      background: repeating-conic-gradient(from 0deg, rgba(255, 213, 79, .5) 0deg 8deg, transparent 8deg 24deg);
      -webkit-mask-image: radial-gradient(circle, #000 30%, transparent 70%); mask-image: radial-gradient(circle, #000 30%, transparent 70%);
      animation: gflvSpin 9s linear infinite; }
    .gflv-halo { position: absolute; width: 120px; height: 120px; border-radius: 50%; background: rgba(129, 199, 132, .45); filter: blur(22px);
      animation: gflvBreathe 2.2s ease-in-out infinite; }
    .gflv-pop { animation: gflvPop .9s cubic-bezier(.2,.9,.3,1.2) both; }
    .gflv-jump { animation: gflvJump 1s ease-out .75s both; perspective: 600px; }
    .gflv-medal { position: relative; width: 118px; height: 118px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: linear-gradient(180deg, #fce38a 0%, #f5c842 45%, #d99a1e 100%); color: #3e2a00;
      border: 6px solid #81c784; box-shadow: inset 0 0 0 6px rgba(255,255,255,.35), 0 0 40px rgba(255, 213, 79, .6), 0 12px 28px rgba(0,0,0,.4);
      animation: gflvSpinY .9s ease-in-out .75s both; overflow: hidden; }
    .gflv-medal small { font-size: .62rem; font-weight: 800; letter-spacing: .18em; }
    .gflv-medal b { font-size: 3.1rem; line-height: 1; font-weight: 900; }
    .gflv-shine { position: absolute; top: -20%; bottom: -20%; left: -60%; width: 35%; background: rgba(255,255,255,.55); filter: blur(6px);
      transform: rotate(20deg); animation: gflvShine 2.4s ease-in-out 1.6s infinite; }
    .gflv-ribbon { display: flex; gap: 0; margin-bottom: -14px; z-index: 1; }
    .gflv-ribbon span { width: 34px; height: 42px; background: #2e7d32; border: 3px solid #a5d6a7; }
    .gflv-ribbon span:first-child { transform: skewX(18deg); } .gflv-ribbon span:last-child { transform: skewX(-18deg); }
    .gflv-tag { margin-top: 4px; padding: 2px 10px; border-radius: 999px; background: rgba(255,255,255,.15); font-size: .68rem; font-weight: 800; letter-spacing: .15em; text-transform: uppercase; }
    .gflv-title { margin: 6px 0 0; font-size: 1.9rem; font-weight: 900; line-height: 1.1;
      background: linear-gradient(90deg, #fff59d, #ffd54f, #a5d6a7, #ffd54f, #fff59d); background-size: 200% auto;
      -webkit-background-clip: text; background-clip: text; color: transparent;
      animation: gflvUp .5s ease-out .35s both, gflvText 3s linear infinite; }
    .gflv-name { margin-top: 8px; padding: 4px 14px; border-radius: 999px; font-weight: 800; color: #1b5e20;
      background: linear-gradient(90deg, #c5e1a5, #fff59d); animation: gflvUp .5s ease-out .5s both; }
    .gflv-sub { margin: 8px 0 0; font-size: .9rem; color: rgba(255,255,255,.85); animation: gflvUp .5s ease-out .6s both; }
    .gflv-list { list-style: none; padding: 0; margin: 14px 0 0; width: 100%; display: flex; flex-direction: column; gap: 8px; }
    .gflv-list li { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 16px; text-align: left;
      background: rgba(255,255,255,.07); border: 1px solid rgba(255, 213, 79, .35); font-size: .92rem; }
    .gflv-list li b { flex: 1; font-weight: 700; }
    .gflv-list li i { color: #69f0ae; font-style: normal; font-weight: 900; }
    .gflv-bar { width: 100%; height: 9px; border-radius: 99px; background: rgba(255,255,255,.15); overflow: hidden; margin-top: 6px; }
    .gflv-bar span { display: block; height: 100%; border-radius: 99px; background: linear-gradient(90deg, #66bb6a, #ffd54f); }
    .gflv-next { width: 100%; margin-top: 14px; font-size: .8rem; color: rgba(255,255,255,.75); }
    .gflv-btn { margin-top: 18px; width: 100%; padding: 14px; border: none; border-radius: 14px; cursor: pointer;
      font: 800 1rem Poppins, system-ui, sans-serif; color: #1b5e20; background: linear-gradient(90deg, #ffd54f, #aed581);
      box-shadow: 0 8px 22px rgba(255, 213, 79, .3); }
    .gflv-btn:active { transform: scale(.98); }
    .gflv-up { animation: gflvUp .45s ease-out both; }
    @keyframes gflvFade { from { opacity: 0 } to { opacity: 1 } }
    @keyframes gflvSpin { to { transform: rotate(360deg) } }
    @keyframes gflvBreathe { 0%,100% { transform: scale(.9); opacity: .6 } 50% { transform: scale(1.2); opacity: 1 } }
    @keyframes gflvPop { 0% { transform: scale(0) rotate(-12deg); opacity: 0 } 45% { transform: scale(1.15) rotate(3deg); opacity: 1 }
      62% { transform: scale(.92) rotate(-1deg) } 78% { transform: scale(1.05) } 90% { transform: scale(.98) } 100% { transform: scale(1) } }
    @keyframes gflvJump { 0%,100% { transform: translateY(0) } 30% { transform: translateY(-30px) scale(1.06) } 50% { transform: translateY(0) scale(.97,1.03) }
      65% { transform: translateY(-10px) } 80% { transform: translateY(0) scale(1.02,.98) } }
    @keyframes gflvSpinY { from { transform: rotateY(0) } to { transform: rotateY(360deg) } }
    @keyframes gflvShine { 0% { left: -60% } 60%, 100% { left: 130% } }
    @keyframes gflvUp { from { opacity: 0; transform: translateY(14px) } to { opacity: 1; transform: none } }
    @keyframes gflvText { to { background-position: 200% center } }
  `;
  document.head.appendChild(st);
}

function soundOn() { return localStorage.getItem("hh_sound_enabled") !== "false" && localStorage.getItem("gf_sound_enabled") !== "false"; }

function fanfare() {
  if (!soundOn()) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    // Arpegio que sube y un acorde final, como cuando sale una estrella
    [[523.25, 0], [659.25, 0.12], [783.99, 0.24], [1046.5, 0.36], [1318.5, 0.6], [1568, 0.6], [2093, 0.6]].forEach(([f, d]) => {
      const t = ctx.currentTime + d;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = d >= 0.6 ? "triangle" : "square";
      o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(d >= 0.6 ? 0.12 : 0.06, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (d >= 0.6 ? 1.4 : 0.16));
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.5);
    });
    setTimeout(() => ctx.close().catch(() => {}), 2500);
  } catch (e) { /* sin audio */ }
}

function speak(text, force) {
  if (!("speechSynthesis" in window) || !soundOn()) return;
  if (!force && localStorage.getItem("hh_voice_enabled") !== "true") return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "es-CO";
    u.rate = 1.02;
    u.pitch = 1.1;
    window.speechSynthesis.speak(u);
  } catch (e) { /* sin voz */ }
}

// Confeti de oro y verde con hojas, que sale desde los lados y cae desde arriba
function confetti(canvas) {
  if (localStorage.getItem("hh_anim_enabled") === "false") return () => {};
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.scale(dpr, dpr);
  const colors = ["#ffd54f", "#ffca28", "#fff59d", "#ffffff", "#66bb6a", "#a5d6a7", "#ffb300"];
  const parts = [];
  const shot = (x, y, angle, spread, n, speed) => {
    for (let i = 0; i < n; i++) {
      const a = (angle + (Math.random() - 0.5) * spread) * Math.PI / 180;
      const v = speed * (0.55 + Math.random() * 0.6);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        w: 6 + Math.random() * 6, h: 9 + Math.random() * 9, c: colors[Math.floor(Math.random() * colors.length)],
        leaf: Math.random() < 0.18, life: 0 });
    }
  };
  shot(W / 2, H * 0.4, 90, 110, 120, 15);
  setTimeout(() => { shot(0, H * 0.7, 60, 60, 60, 16); shot(W, H * 0.7, 120, 60, 60, 16); }, 350);
  setTimeout(() => shot(W / 2, -10, 270, 160, 80, 6), 1100);
  let raf = 0, last = performance.now();
  const step = (now) => {
    const dt = Math.min(2, (now - last) / 16.7); last = now;
    ctx.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += 0.32 * dt; p.vx *= 0.99; p.vy *= 0.99;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life += dt;
      if (p.y > H + 30 || p.life > 400) { parts.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.leaf) { ctx.font = "18px serif"; ctx.fillText("🍃", -9, 6); }
      else { ctx.fillStyle = p.c; ctx.scale(1, Math.cos(p.life * 0.15)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      ctx.restore();
    }
    if (parts.length) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

export function closeLevelUp() {
  if (!overlay) return;
  try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* nada */ }
  overlay._stop && overlay._stop();
  overlay.remove();
  overlay = null;
}

/**
 * Muestra la celebración de subir de nivel.
 * @param {{ level: number, fromLevel?: number, xp?: number, playerName?: string, preview?: boolean }} o
 */
export function showLevelUp({ level, fromLevel, xp, playerName = "", preview = false }) {
  const cur = LEVELS.find((l) => l.level === level) || LEVELS[0];
  const from = Math.max(1, Math.min(fromLevel || level - 1, level - 1));
  const unlocks = LEVELS.filter((l) => l.level > from && l.level <= level && l.unlock).map((l) => l.unlock);
  const info = levelInfo(xp != null ? xp : cur.min);
  closeLevelUp();
  injectStyles();
  overlay = document.createElement("div");
  overlay.className = "gflv-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", `Subiste al nivel ${cur.level}`);
  const first = String(playerName || "").trim().split(/\s+/)[0];
  const nextLine = info.next
    ? `Próximo: <b>Nivel ${info.next.level} · ${info.next.icon} ${info.next.name}</b> a los ${fmt(info.next.min)} XP
       <div class="gflv-bar"><span style="width:${Math.round(info.progress * 100)}%"></span></div>`
    : "¡Llegaste al nivel más alto de la huerta! 🌎";
  overlay.innerHTML = `
    <div class="gflv-bg"></div>
    <canvas class="gflv-canvas"></canvas>
    <div class="gflv-card">
      <div class="gflv-medal-wrap gflv-pop">
        <div class="gflv-rays"></div>
        <div class="gflv-halo"></div>
        <div class="gflv-jump" style="display:flex;flex-direction:column;align-items:center">
          <div class="gflv-ribbon" aria-hidden="true"><span></span><span></span></div>
          <div class="gflv-medal"><small>NIVEL</small><b>${cur.level}</b><span class="gflv-shine"></span></div>
        </div>
      </div>
      ${preview ? '<span class="gflv-tag">Vista de prueba</span>' : ""}
      <h2 class="gflv-title">¡Subiste de nivel${first ? `, ${first}` : ""}!</h2>
      <div class="gflv-name">${cur.icon} Ahora eres ${cur.name}</div>
      <p class="gflv-sub">Cada riego, siembra, cosecha y acierto en el quiz te hace crecer.</p>
      ${unlocks.length ? `<ul class="gflv-list">${unlocks.map((u, i) => `<li class="gflv-up" style="animation-delay:${0.8 + i * 0.15}s"><b>${u}</b><i>✓</i></li>`).join("")}</ul>` : ""}
      <div class="gflv-next gflv-up" style="animation-delay:${0.9 + unlocks.length * 0.15}s">${nextLine}</div>
      <button type="button" class="gflv-btn gflv-up" style="animation-delay:${1 + unlocks.length * 0.15}s">¡A seguir sembrando! 🌱</button>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector(".gflv-btn").addEventListener("click", closeLevelUp);
  overlay.querySelector(".gflv-bg").addEventListener("click", closeLevelUp);
  fanfare();
  const canvas = overlay.querySelector(".gflv-canvas");
  let stop = () => {};
  const t = setTimeout(() => {
    stop = confetti(canvas);
    try { navigator.vibrate && navigator.vibrate([40, 80, 40, 80, 60]); } catch (e) { /* sin vibración */ }
  }, 450);
  overlay._stop = () => { clearTimeout(t); stop(); };
  const unlockVoice = unlocks.length ? ` ${unlocks.map((u) => u.replace(/^\S+\s/, "")).join(". ")}.` : "";
  setTimeout(() => speak(`¡Subiste al nivel ${cur.level}${first ? `, ${first}` : ""}! Ahora eres ${cur.name}.${unlockVoice}`, preview), 1300);
}
