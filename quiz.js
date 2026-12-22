// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Pon a prueba tus conocimientos
//  quiz.js — Ronda de preguntas de la huerta. Se elige cuántas responder y el
//  tema; las que ya acertaste no vuelven a salir y las que fallas siguen
//  pendientes. Con sesión, el avance se guarda en la cuenta (sirve en
//  cualquier dispositivo) y cada pregunta nueva acertada da XP una sola vez;
//  una ronda perfecta de 5 o más da monedas. Sin sesión se guarda solo en
//  este dispositivo y no da puntos.
//  Se abre desde el botón 🧠 de la Huerta (2.5D, 3D, clásica) y desde la
//  Biblioteca verde.
// ══════════════════════════════════════════════════════════════════════════

let data = null;
let overlay = null;
let round = null;      // { list, i, picked, hits, misses }
let catFilter = "todas";

const COUNTS = [5, 10, 20, 50];
const XP_PER_ANSWER = 5;
const PERFECT_COINS = 10;
const PERFECT_MIN = 5;

let account = null;          // { uid, done, rewarded } con sesión; null sin sesión
let doneSet = new Set();     // las que ya no vuelven a salir
let rewardedSet = new Set(); // las que ya dieron XP (nunca se reinicia)
let earned = { xp: 0, coins: 0 };

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function userKey() {
  let uid = "invitado";
  try {
    const g = typeof window.getHuertaGardenCrops === "function" ? window.getHuertaGardenCrops() : null;
    if (g && g.user && g.user.uid) uid = g.user.uid;
  } catch (e) { /* sin sesión */ }
  return `gf_quiz_aciertos_v1_${uid}`;
}

function loadLocal() {
  try { return new Set(JSON.parse(localStorage.getItem(userKey()) || "[]")); } catch (e) { return new Set(); }
}

function saveLocal(set) {
  try { localStorage.setItem(userKey(), JSON.stringify([...set])); } catch (e) { /* almacenamiento lleno o bloqueado */ }
}

const bridge = () => (typeof window.greenQuizAccount === "object" ? window.greenQuizAccount : null);

// Trae de la cuenta lo ya acertado y lo junta con lo que había en este dispositivo
async function loadProgress() {
  const local = loadLocal();
  account = null;
  try { account = bridge() ? await bridge().load() : null; } catch (e) { console.warn("Quiz: sin acceso a la cuenta", e); }
  if (!account) { doneSet = local; rewardedSet = new Set(); return; }
  doneSet = new Set([...account.done, ...local]);
  rewardedSet = new Set(account.rewarded);
  saveLocal(doneSet);
  // Lo acertado antes en este dispositivo pasa a la cuenta (sin dar puntos por eso)
  if (doneSet.size > account.done.length) bridge().setDone([...doneSet]).catch((e) => console.warn("Quiz:", e));
}

function loadLearned() { return doneSet; }

function saveLearned(set) {
  doneSet = set;
  saveLocal(set);
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function injectStyles() {
  if (document.getElementById("gfq-styles")) return;
  const st = document.createElement("style");
  st.id = "gfq-styles";
  st.textContent = `
    .gfq-overlay { position: fixed; inset: 0; z-index: 3100; background: rgba(10, 30, 15, 0.6); display: flex; align-items: center; justify-content: center;
      padding: 64px 10px 92px; font-family: Poppins, system-ui, sans-serif; }
    .gfq-card { width: 100%; max-width: 560px; max-height: 100%; display: flex; flex-direction: column; background: #fbfaf3; border-radius: 22px;
      box-shadow: 0 18px 50px rgba(0,0,0,0.35); overflow: hidden; color: #263238; }
    .gfq-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 14px; background: linear-gradient(135deg, #2e7d32, #43a047); color: #fff; }
    .gfq-head strong { font-size: 1.02rem; }
    .gfq-close { border: none; background: rgba(255,255,255,0.2); color: #fff; width: 34px; height: 34px; border-radius: 50%; font-size: 1rem; cursor: pointer; flex: none; }
    .gfq-body { flex: 1; overflow-y: auto; padding: 14px 16px 18px; -webkit-overflow-scrolling: touch; }
    .gfq-body p { margin: 0 0 10px; line-height: 1.45; }
    .gfq-progress { background: #e8f5e9; border-radius: 14px; padding: 12px; margin-bottom: 14px; }
    .gfq-progress b { color: #1b5e20; }
    .gfq-bar { height: 10px; border-radius: 99px; background: #c8e6c9; overflow: hidden; margin-top: 8px; }
    .gfq-bar > span { display: block; height: 100%; background: linear-gradient(90deg, #66bb6a, #2e7d32); border-radius: 99px; transition: width .4s; }
    .gfq-label { font-weight: 700; font-size: 0.85rem; color: #33691e; margin: 12px 0 6px; }
    .gfq-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .gfq-chip { border: 2px solid #c8e6c9; background: #fff; color: #33691e; border-radius: 999px; padding: 7px 12px; font: 600 0.82rem Poppins, system-ui, sans-serif; cursor: pointer; }
    .gfq-chip.active { background: #2e7d32; border-color: #2e7d32; color: #fff; }
    .gfq-chip:disabled { opacity: 0.4; cursor: default; }
    .gfq-chip small { opacity: 0.75; font-weight: 500; }
    .gfq-main { display: block; width: 100%; margin-top: 16px; border: none; border-radius: 14px; padding: 13px; background: #2e7d32; color: #fff;
      font: 700 1rem Poppins, system-ui, sans-serif; cursor: pointer; box-shadow: 0 4px 0 #1b5e20; }
    .gfq-main:disabled { background: #a5d6a7; box-shadow: none; cursor: default; }
    .gfq-ghost { display: block; width: 100%; margin-top: 10px; border: 2px solid #c8e6c9; border-radius: 14px; padding: 10px; background: #fff; color: #2e7d32;
      font: 600 0.9rem Poppins, system-ui, sans-serif; cursor: pointer; }
    .gfq-count { font-size: 0.8rem; color: #558b2f; font-weight: 600; display: flex; justify-content: space-between; margin-bottom: 6px; }
    .gfq-cat { display: inline-block; font-size: 0.75rem; background: #fff3e0; color: #e65100; border-radius: 99px; padding: 2px 10px; margin-bottom: 8px; font-weight: 600; }
    .gfq-q { font-size: 1.08rem; font-weight: 700; line-height: 1.35; margin: 0 0 14px; color: #1b5e20; }
    .gfq-opt { display: block; width: 100%; text-align: left; margin-bottom: 8px; border: 2px solid #dcedc8; background: #fff; border-radius: 14px; padding: 11px 14px;
      font: 500 0.95rem Poppins, system-ui, sans-serif; color: #263238; cursor: pointer; transition: transform .1s; }
    .gfq-opt:active { transform: scale(0.98); }
    .gfq-opt.ok { border-color: #43a047; background: #e8f5e9; font-weight: 700; }
    .gfq-opt.bad { border-color: #e53935; background: #ffebee; }
    .gfq-opt:disabled { cursor: default; }
    .gfq-why { border-radius: 14px; padding: 10px 12px; margin-top: 6px; line-height: 1.4; font-size: 0.9rem; }
    .gfq-why.ok { background: #e8f5e9; border-left: 5px solid #43a047; }
    .gfq-why.bad { background: #fff8e1; border-left: 5px solid #ffb300; }
    .gfq-big { text-align: center; font-size: 3rem; margin: 4px 0; }
    .gfq-score { text-align: center; font-size: 1.3rem; font-weight: 800; color: #1b5e20; margin-bottom: 6px; }
    .gfq-miss { background: #fff; border: 1px solid #ffe0b2; border-radius: 12px; padding: 8px 10px; margin-bottom: 6px; font-size: 0.86rem; line-height: 1.35; }
    .gfq-points { background: #fff8e1; border-radius: 12px; padding: 8px 10px; font-size: 0.86rem; }
    .gfq-xp { display: inline-block; margin-left: 6px; background: #fff3c4; color: #8d6e00; border-radius: 99px; padding: 1px 8px; font-weight: 800; }
    .gfq-pop { animation: gfqPop .35s ease; }
    @keyframes gfqPop { 0% { transform: scale(0.9); opacity: 0.4; } 100% { transform: scale(1); opacity: 1; } }
  `;
  document.head.appendChild(st);
}

function render(html, title = "🧠 Pon a prueba tus conocimientos") {
  if (!overlay) return;
  overlay.querySelector(".gfq-card").innerHTML = `
    <div class="gfq-head"><strong>${title}</strong><button class="gfq-close" type="button" aria-label="Cerrar">✕</button></div>
    <div class="gfq-body gfq-pop">${html}</div>`;
  overlay.querySelector(".gfq-close").addEventListener("click", closeQuiz);
}

function pendingList(learned) {
  return data.QUIZ_QUESTIONS.filter((q) => !learned.has(q.id) && (catFilter === "todas" || q.cat === catFilter));
}

function renderStart() {
  const learned = loadLearned();
  const total = data.QUIZ_QUESTIONS.length;
  const done = data.QUIZ_QUESTIONS.filter((q) => learned.has(q.id)).length;
  if (catFilter !== "todas" && !pendingList(learned).length) catFilter = "todas";
  const pending = pendingList(learned);

  if (done >= total) {
    render(`<div class="gfq-big">🏆</div>
      <div class="gfq-score">¡Acertaste las ${total} preguntas!</div>
      <p style="text-align:center">Eres un experto de la huerta. Puedes empezar de nuevo para repasar.</p>
      <button class="gfq-main" type="button" data-act="reset">🔄 Empezar de nuevo</button>
      <button class="gfq-ghost" type="button" data-act="close">Cerrar</button>`);
    bindCommon();
    return;
  }

  const cats = [["todas", "🌍", "Todas"], ...Object.entries(data.QUIZ_CATEGORIES).map(([id, c]) => [id, c.icon, c.label])];
  const catPending = (id) => data.QUIZ_QUESTIONS.filter((q) => !learned.has(q.id) && (id === "todas" || q.cat === id)).length;
  const n = pending.length;
  render(`
    <div class="gfq-progress">
      Has acertado <b>${done} de ${total}</b> preguntas. Te faltan <b>${total - done}</b>.
      <div class="gfq-bar"><span style="width:${(done / total) * 100}%"></span></div>
    </div>
    <p>Las que aciertes ya no te vuelven a salir. Las que falles, sí, para que las repases.</p>
    ${account
      ? `<p class="gfq-points">⭐ <b>+${XP_PER_ANSWER} XP</b> por cada pregunta nueva que aciertes · 🪙 <b>+${PERFECT_COINS} monedas</b> por una ronda perfecta de ${PERFECT_MIN} o más</p>`
      : `<p class="gfq-points">🔒 <b>Inicia sesión</b> para ganar ⭐ XP y 🪙 monedas, y guardar tu avance en tu cuenta.</p>`}
    <div class="gfq-label">📚 Tema</div>
    <div class="gfq-chips">${cats.map(([id, icon, label]) => {
      const left = catPending(id);
      return `<button class="gfq-chip ${catFilter === id ? "active" : ""}" type="button" data-cat="${id}" ${left ? "" : "disabled"}>${icon} ${escapeHtml(label)} <small>(${left})</small></button>`;
    }).join("")}</div>
    <div class="gfq-label">🔢 ¿Cuántas quieres responder?</div>
    <div class="gfq-chips">
      ${COUNTS.filter((c) => c < n).map((c) => `<button class="gfq-chip" type="button" data-count="${c}">${c}</button>`).join("")}
      <button class="gfq-chip" type="button" data-count="${n}">Todas las que faltan (${n})</button>
    </div>
  `);
  bindCommon();
  overlay.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => { catFilter = b.dataset.cat; renderStart(); }));
  overlay.querySelectorAll("[data-count]").forEach((b) => b.addEventListener("click", () => startRound(Number(b.dataset.count))));
}

function bindCommon() {
  overlay.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
    const act = b.dataset.act;
    if (act === "close") closeQuiz();
    else if (act === "reset") {
      saveLearned(new Set());
      if (account) bridge().setDone([]).catch((e) => console.warn("Quiz:", e));
      catFilter = "todas";
      renderStart();
    }
    else if (act === "again") renderStart();
  }));
}

function startRound(count) {
  const list = shuffle(pendingList(loadLearned())).slice(0, count)
    .map((q) => ({ ...q, order: shuffle(q.options.map((_, i) => i)) }));
  if (!list.length) { renderStart(); return; }
  round = { list, i: 0, hits: 0, misses: [], xp: 0 };
  renderQuestion();
}

function renderQuestion() {
  const q = round.list[round.i];
  const cat = data.QUIZ_CATEGORIES[q.cat] || { icon: "🌱", label: "" };
  render(`
    <div class="gfq-count"><span>Pregunta ${round.i + 1} de ${round.list.length}</span><span>✅ ${round.hits}</span></div>
    <div class="gfq-bar" style="margin:0 0 12px"><span style="width:${(round.i / round.list.length) * 100}%"></span></div>
    <span class="gfq-cat">${cat.icon} ${escapeHtml(cat.label)}</span>
    <p class="gfq-q">${escapeHtml(q.q)}</p>
    ${q.order.map((oi) => `<button class="gfq-opt" type="button" data-opt="${oi}">${escapeHtml(q.options[oi])}</button>`).join("")}
    <div class="gfq-feedback"></div>
  `);
  overlay.querySelectorAll("[data-opt]").forEach((b) => b.addEventListener("click", () => answer(Number(b.dataset.opt))));
}

function answer(opt) {
  const q = round.list[round.i];
  const ok = opt === q.answer;
  overlay.querySelectorAll("[data-opt]").forEach((b) => {
    const oi = Number(b.dataset.opt);
    b.disabled = true;
    if (oi === q.answer) b.classList.add("ok");
    else if (oi === opt) b.classList.add("bad");
  });
  let gained = 0;
  if (ok) {
    round.hits += 1;
    const learned = loadLearned();
    learned.add(q.id);
    saveLearned(learned);
    if (account) {
      gained = rewardedSet.has(q.id) ? 0 : XP_PER_ANSWER;
      if (gained) { rewardedSet.add(q.id); round.xp += gained; earned.xp += gained; }
      bridge().correct(q.id, gained).catch((e) => console.warn("Quiz: no se guardó en la cuenta", e));
    }
  } else {
    round.misses.push(q);
  }
  const last = round.i >= round.list.length - 1;
  overlay.querySelector(".gfq-feedback").innerHTML = `
    <div class="gfq-why ${ok ? "ok" : "bad"}"><b>${ok ? `✅ ¡Correcto!${gained ? `<span class="gfq-xp">+${gained} XP</span>` : ""}` :`❌ Era: ${escapeHtml(q.options[q.answer])}`}</b><br>${escapeHtml(q.why)}</div>
    <button class="gfq-main" type="button">${last ? "Ver resultado" : "Siguiente ➜"}</button>`;
  const next = overlay.querySelector(".gfq-feedback .gfq-main");
  next.addEventListener("click", () => {
    if (last) renderEnd();
    else { round.i += 1; renderQuestion(); }
  });
  next.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function renderEnd() {
  const total = round.list.length;
  const pct = round.hits / total;
  const face = pct === 1 ? "🏆" : pct >= 0.7 ? "🌟" : pct >= 0.4 ? "🌱" : "📚";
  const msg = pct === 1 ? "¡Perfecto! Todas correctas." : pct >= 0.7 ? "¡Muy bien! Ya sabes mucho de la huerta." : pct >= 0.4 ? "¡Vas creciendo! Repasa en la Biblioteca verde." : "La Biblioteca verde tiene todas las respuestas. ¡Inténtalo otra vez!";
  const learned = loadLearned();
  const done = data.QUIZ_QUESTIONS.filter((q) => learned.has(q.id)).length;
  let coins = 0;
  if (account && pct === 1 && total >= PERFECT_MIN) {
    coins = PERFECT_COINS;
    earned.coins += coins;
    bridge().bonus(coins).catch((e) => console.warn("Quiz: no se guardaron las monedas", e));
  }
  const prizeParts = [round.xp ? `⭐ <b>${round.xp} XP</b>` : "", coins ? `🪙 <b>${coins} monedas</b>` : ""].filter(Boolean);
  const prize = prizeParts.length
    ? `<p class="gfq-points" style="text-align:center">Ganaste ${prizeParts.join(" y ")}</p>`
    : (account ? "" : `<p class="gfq-points" style="text-align:center">🔒 Inicia sesión para ganar puntos con tus aciertos.</p>`);
  render(`
    <div class="gfq-big">${face}</div>
    <div class="gfq-score">${round.hits} de ${total} correctas</div>
    <p style="text-align:center">${msg}</p>
    ${prize}
    <div class="gfq-progress">En total llevas <b>${done} de ${data.QUIZ_QUESTIONS.length}</b> aprendidas.
      <div class="gfq-bar"><span style="width:${(done / data.QUIZ_QUESTIONS.length) * 100}%"></span></div></div>
    ${round.misses.length ? `<div class="gfq-label">🔁 Para repasar (te volverán a salir)</div>
      ${round.misses.map((q) => `<div class="gfq-miss"><b>${escapeHtml(q.q)}</b><br>✅ ${escapeHtml(q.options[q.answer])}</div>`).join("")}` : ""}
    <button class="gfq-main" type="button" data-act="again">🔄 Otra ronda</button>
    <button class="gfq-ghost" type="button" data-act="close">Cerrar</button>
  `, "🧠 Resultado");
  round = null;
  bindCommon();
}

function onKey(e) {
  if (e.key === "Escape") closeQuiz();
}

export function closeQuiz() {
  // Si ganó puntos, la huerta se recarga para mostrar el XP y las monedas nuevas
  if (overlay && (earned.xp || earned.coins) && bridge() && typeof bridge().refresh === "function") bridge().refresh();
  earned = { xp: 0, coins: 0 };
  if (overlay) overlay.remove();
  overlay = null;
  round = null;
  document.removeEventListener("keydown", onKey);
}

export async function openQuiz() {
  closeQuiz();
  injectStyles();
  overlay = document.createElement("div");
  overlay.className = "gfq-overlay";
  overlay.innerHTML = `<div class="gfq-card"><div class="gfq-body"><p>🧠 Preparando las preguntas…</p></div></div>`;
  // El dedo dentro del quiz no mueve el mapa ni la cámara de atrás
  overlay.addEventListener("pointerdown", (e) => e.stopPropagation());
  overlay.addEventListener("wheel", (e) => e.stopPropagation());
  document.body.appendChild(overlay);
  document.addEventListener("keydown", onKey);
  if (!data) {
    try {
      data = await import("./quiz-data.js?v=75");
    } catch (err) {
      if (overlay) overlay.querySelector(".gfq-card").innerHTML = '<div class="gfq-body"><p>📶 No se pudieron cargar las preguntas. Revisa tu conexión.</p></div>';
      return;
    }
  }
  await loadProgress();
  if (overlay) renderStart();
}
