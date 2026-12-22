// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Huerta 3D (Beta)
//  farm-3d.js — Solo dibuja: recibe el mismo estado de la huerta que el
//  juego 2.5D (calculado en huerta.js con huerta-service.js) y lo muestra en
//  3D con Three.js. Este módulo se carga únicamente al abrir la pestaña 3D.
//
//  Las animaciones corren por código (no por CSS), así que siguen activas
//  aunque el equipo pida "menos movimiento".
// ══════════════════════════════════════════════════════════════════════════

import * as THREE from "./vendor/three/three-huerta.min.js?v=65";

const MODEL_BASE = "./assets/models/huerta3d/";
const MODEL_FILES = ["dirt", "fence", "smallplant", "lettuce", "carrot", "tomato", "berries", "radish"];

// Disposición de las 6 eras: 3 columnas × 2 filas
const BED_W = 2.0;
const BED_D = 1.3;
const GAP_X = 0.6;
const GAP_Z = 0.9;
const COLS = 3;

const COLORS = {
  sky: 0xbfe6ff,
  grass: 0x7cc35a,
  path: 0xd9c49a,
  lockedSoil: 0x9e9e9e,
  leaf: 0x4caf50,
  flower: 0xffe066,
  tomatoUnripe: 0xffa040,
  tomatoRipe: 0xe53935,
  readyRing: 0xffd54f
};

let stylesInjected = false;

function injectStyles() {
  if (stylesInjected) return;
  stylesInjected = true;
  const style = document.createElement("style");
  style.textContent = `
    .h3d-root { position: relative; width: 100%; height: 100%; min-height: 420px; overflow: hidden;
      background: linear-gradient(#bfe6ff, #e8f7ff); touch-action: none; user-select: none; -webkit-user-select: none; }
    .h3d-root canvas { display: block; width: 100%; height: 100%; outline: none; }
    .h3d-hud { position: absolute; left: 10px; right: 10px; top: var(--game-top-safe, 10px); display: flex;
      gap: 8px; align-items: center; justify-content: space-between; flex-wrap: wrap; pointer-events: none; z-index: 2; }
    .h3d-hud > * { pointer-events: auto; }
    .h3d-chip { background: rgba(20, 40, 20, 0.72); color: #fff; border-radius: 999px; padding: 6px 12px;
      font: 600 0.8rem Poppins, system-ui, sans-serif; display: inline-flex; gap: 6px; align-items: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.25); }
    .h3d-beta { background: #ff9800; color: #1b1b1b; border-radius: 999px; padding: 1px 7px; font-size: 0.68rem; font-weight: 800; }
    .h3d-btn-group { display: inline-flex; gap: 4px; background: rgba(20, 40, 20, 0.72); border-radius: 999px; padding: 4px; }
    .h3d-btn { border: none; border-radius: 999px; background: transparent; color: #fff; padding: 6px 10px;
      font: 700 0.8rem Poppins, system-ui, sans-serif; cursor: pointer; min-width: 36px; }
    .h3d-btn.active { background: #4caf50; }
    .h3d-hint { position: absolute; left: 50%; bottom: calc(var(--game-bottom-safe, 16px) + 6px); transform: translateX(-50%);
      background: rgba(20, 40, 20, 0.72); color: #fff; border-radius: 999px; padding: 6px 14px; z-index: 2;
      font: 500 0.78rem Poppins, system-ui, sans-serif; white-space: nowrap; transition: opacity 0.6s; pointer-events: none; }
    .h3d-overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      z-index: 3; padding: 20px; background: rgba(191, 230, 255, 0.55); }
    .h3d-card { background: #fff; color: #263238; border-radius: 18px; padding: 20px 22px; max-width: 340px; text-align: center;
      box-shadow: 0 10px 30px rgba(0,0,0,0.25); font: 400 0.92rem Poppins, system-ui, sans-serif; }
    .h3d-card h3 { margin: 6px 0 8px; font-size: 1.05rem; color: #2e7d32; }
    .h3d-card p { margin: 0 0 14px; line-height: 1.4; }
    .h3d-card .h3d-emoji { font-size: 2.2rem; }
    .h3d-card-actions { display: flex; flex-direction: column; gap: 8px; }
    .h3d-card button { border: none; border-radius: 12px; padding: 10px 14px; font: 700 0.9rem Poppins, system-ui, sans-serif; cursor: pointer; }
    .h3d-primary { background: #2e7d32; color: #fff; }
    .h3d-secondary { background: #eceff1; color: #37474f; }
    .h3d-progress { height: 8px; background: #e0e0e0; border-radius: 99px; overflow: hidden; margin-top: 10px; }
    .h3d-progress > span { display: block; height: 100%; width: 0%; background: #4caf50; transition: width 0.25s; }
  `;
  document.head.appendChild(style);
}

// ──────────────────────────────────────────────────────────────
//  Utilidades de modelos
// ──────────────────────────────────────────────────────────────

// Convierte los materiales a Lambert (más livianos en celulares sencillos), conservando color y nombre
function toLambert(root) {
  const cache = new Map();
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const convert = (mat) => {
      if (!mat) return mat;
      if (cache.has(mat)) return cache.get(mat);
      const lambert = new THREE.MeshLambertMaterial({
        color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
        map: mat.map || null,
        vertexColors: !!mat.vertexColors,
        side: mat.side
      });
      lambert.name = mat.name;
      cache.set(mat, lambert);
      mat.dispose();
      return lambert;
    };
    obj.material = Array.isArray(obj.material) ? obj.material.map(convert) : convert(obj.material);
  });
}

// Prototipo normalizado: apoyado en y=0, centrado en x/z y con 1 unidad en su lado más grande
// (así una planta ancha y baja no sale gigante). aspect = tamaño de cada eje relativo a ese lado
function makePrototype(scene, { uprightLongest = false } = {}) {
  const inner = scene;
  const holder = new THREE.Group();
  holder.add(inner);
  if (uprightLongest) {
    // Algunos modelos vienen "acostados": girar para que su eje más largo quede vertical
    holder.updateMatrixWorld(true);
    const s = new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3());
    if (s.z >= s.x && s.z >= s.y) inner.rotation.x -= Math.PI / 2;
    else if (s.x >= s.y && s.x >= s.z) inner.rotation.z += Math.PI / 2;
  }
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const proto = new THREE.Group();
  const offset = new THREE.Group();
  offset.add(holder);
  holder.position.set(-center.x, -box.min.y, -center.z);
  proto.add(offset);
  const m = Math.max(size.x, size.y, size.z) || 1;
  offset.scale.setScalar(1 / m);
  proto.userData.aspect = { x: size.x / m, y: size.y / m, z: size.z / m };
  return proto;
}

function instance(proto, size) {
  const obj = proto.clone(true);
  obj.scale.setScalar(size);
  return obj;
}

function setMaterialColor(root, matName, colorHex) {
  const replaced = new Map();
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    const swap = (m) => {
      if (!m || m.name !== matName) return m;
      if (!replaced.has(m)) {
        const c = m.clone();
        c.color.setHex(colorHex);
        replaced.set(m, c);
      }
      return replaced.get(m);
    };
    obj.material = Array.isArray(obj.material) ? obj.material.map(swap) : swap(obj.material);
  });
}

// ──────────────────────────────────────────────────────────────
//  Etiquetas (sprites con texto y emoji)
// ──────────────────────────────────────────────────────────────

function makeLabel(line1, line2, { accent = "#2e7d32" } = {}) {
  const canvas = document.createElement("canvas");
  const W = 512, H = 150;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  const emojiFont = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"';
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  const r = 34;
  ctx.beginPath();
  ctx.moveTo(r, 8); ctx.lineTo(W - r, 8); ctx.quadraticCurveTo(W - 8, 8, W - 8, r + 8);
  ctx.lineTo(W - 8, H - r - 8); ctx.quadraticCurveTo(W - 8, H - 8, W - r, H - 8);
  ctx.lineTo(r, H - 8); ctx.quadraticCurveTo(8, H - 8, 8, H - r - 8);
  ctx.lineTo(8, r + 8); ctx.quadraticCurveTo(8, 8, r, 8); ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = accent; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#1b3a1b";
  ctx.font = `700 46px Poppins, system-ui, sans-serif, ${emojiFont}`;
  ctx.fillText(line1, W / 2, line2 ? 66 : 90, W - 40);
  if (line2) {
    ctx.fillStyle = "#455a64";
    ctx.font = `500 32px Poppins, system-ui, sans-serif, ${emojiFont}`;
    ctx.fillText(line2, W / 2, 116, W - 40);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  const mat = new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.6, 1.6 * H / W, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function makeBubble(emoji) {
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
  ctx.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji", sans-serif';
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(emoji, 64, 70);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sprite.scale.set(0.5, 0.5, 1);
  sprite.renderOrder = 11;
  return sprite;
}

// ──────────────────────────────────────────────────────────────
//  Escena
// ──────────────────────────────────────────────────────────────

function detectLowEnd() {
  const cores = navigator.hardwareConcurrency || 4;
  const mem = navigator.deviceMemory || 4;
  return cores <= 4 || mem <= 2;
}

/**
 * Monta la huerta 3D dentro de `container`.
 * state: { scopeLabel, scope, beds: [{ index, isLocked, crop: null | { cropTypeId, name, icon,
 *          stageName, stageIndex, stageCount, isReady, progress, dayNumber, totalDays, quantity,
 *          needsWater, needsFert } }] }
 * opts:  { onFallback(), onSwitchView(view), onSwitchScope(scope) }
 */
export async function mountHuerta3D(container, state, opts = {}) {
  injectStyles();
  container.innerHTML = "";
  const root = document.createElement("div");
  root.className = "h3d-root";
  container.appendChild(root);

  let disposed = false;
  let active = true;
  const lowEnd = detectLowEnd();

  // ── HUD ──
  const hud = document.createElement("div");
  hud.className = "h3d-hud";
  hud.innerHTML = `
    <span class="h3d-chip"><span>🌾</span><span class="h3d-scope-label"></span><span class="h3d-beta">BETA</span></span>
    <span class="h3d-btn-group" role="group" aria-label="Cambiar vista">
      <button class="h3d-btn" data-view="juego" title="Granja 2.5D">🌻</button>
      <button class="h3d-btn" data-view="clasica" title="Vista clásica">📋</button>
      <button class="h3d-btn active" data-view="3d" title="Huerta 3D (Beta)">3D</button>
    </span>
    <span class="h3d-btn-group" role="group" aria-label="Cambiar huerta">
      <button class="h3d-btn" data-scope="colegio" title="Huerta del colegio">🏫</button>
      <button class="h3d-btn" data-scope="individual" title="Mi huerta">🙋</button>
    </span>
  `;
  root.appendChild(hud);
  hud.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.view !== "3d" && opts.onSwitchView) opts.onSwitchView(b.dataset.view);
  }));
  hud.querySelectorAll("[data-scope]").forEach((b) => b.addEventListener("click", () => {
    if (opts.onSwitchScope) opts.onSwitchScope(b.dataset.scope);
  }));

  const hint = document.createElement("div");
  hint.className = "h3d-hint";
  hint.textContent = "👆 Desliza para girar · pellizca para acercar";
  root.appendChild(hint);

  const overlay = document.createElement("div");
  overlay.className = "h3d-overlay";
  overlay.innerHTML = `<div class="h3d-card"><div class="h3d-emoji">🌱</div><h3>Preparando la huerta 3D…</h3>
    <p>Cargando los modelos.</p><div class="h3d-progress"><span></span></div></div>`;
  root.appendChild(overlay);
  const progressBar = overlay.querySelector(".h3d-progress > span");

  function showNotice({ emoji, title, text, primary, secondary }) {
    overlay.style.display = "flex";
    overlay.innerHTML = `<div class="h3d-card"><div class="h3d-emoji">${emoji}</div><h3>${title}</h3><p>${text}</p>
      <div class="h3d-card-actions">
        ${primary ? `<button class="h3d-primary">${primary.label}</button>` : ""}
        ${secondary ? `<button class="h3d-secondary">${secondary.label}</button>` : ""}
      </div></div>`;
    if (primary) overlay.querySelector(".h3d-primary").addEventListener("click", primary.action);
    if (secondary) overlay.querySelector(".h3d-secondary").addEventListener("click", secondary.action);
  }
  const fallbackAction = () => { if (opts.onFallback) opts.onFallback(); };

  // ── Renderizador ──
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !lowEnd && (window.devicePixelRatio || 1) < 2, powerPreference: "low-power" });
  } catch (err) {
    console.warn("[Huerta 3D] WebGL no disponible:", err);
    showNotice({
      emoji: "📵", title: "Este equipo no puede mostrar 3D",
      text: "Tu navegador no tiene WebGL activo. Puedes seguir usando la Granja 2.5D, que muestra la misma huerta.",
      primary: { label: "Volver a la Granja 2.5D", action: fallbackAction }
    });
    return { update() {}, setActive() {}, dispose() { container.innerHTML = ""; } };
  }
  let pixelRatio = Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !lowEnd;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  root.insertBefore(renderer.domElement, hud);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 22, 48);

  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 6.4, 8.8);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.2, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 5;
  controls.maxDistance = 20;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = Math.PI / 2.25;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.6;
  let userMovedCamera = false;
  controls.addEventListener("start", () => {
    userMovedCamera = true;
    controls.autoRotate = false;
    hint.style.opacity = "0";
  });

  // ── Luces ──
  scene.add(new THREE.HemisphereLight(0xffffff, 0x5d7a3a, 1.6));
  const sun = new THREE.DirectionalLight(0xfff3d6, 2.2);
  sun.position.set(6, 10, 5);
  sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  sun.shadow.bias = -0.0015;
  scene.add(sun);

  // ── Terreno ──
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshLambertMaterial({ color: COLORS.grass }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const totalW = COLS * BED_W + (COLS - 1) * GAP_X;
  const totalD = 2 * BED_D + GAP_Z;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(totalW + 1.4, totalD + 1.4), new THREE.MeshLambertMaterial({ color: COLORS.path }));
  path.rotation.x = -Math.PI / 2;
  path.position.y = 0.01;
  path.receiveShadow = true;
  scene.add(path);

  // Nubes que pasan (animación de ambiente)
  const clouds = new THREE.Group();
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const puff = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(puff, cloudMat);
      m.position.set(j * 1.1 - 1.1, Math.sin(j) * 0.2, 0);
      m.scale.setScalar(j === 1 ? 1.1 : 0.8);
      c.add(m);
    }
    c.position.set(-20 + i * 11, 9 + (i % 2) * 1.5, -12 + (i % 3) * 5);
    c.userData.speed = 0.25 + i * 0.07;
    clouds.add(c);
  }
  scene.add(clouds);

  // ── Carga de modelos ──
  const loader = new THREE.GLTFLoader();
  loader.setMeshoptDecoder(THREE.MeshoptDecoder);
  let loaded = 0;
  const protos = {};
  try {
    await Promise.all(MODEL_FILES.map(async (name) => {
      const gltf = await loader.loadAsync(`${MODEL_BASE}${name}.glb?v=65`);
      toLambert(gltf.scene);
      protos[name] = makePrototype(gltf.scene, { uprightLongest: name === "carrot" });
      loaded++;
      if (progressBar) progressBar.style.width = `${Math.round(loaded / MODEL_FILES.length * 100)}%`;
    }));
  } catch (err) {
    console.error("[Huerta 3D] Error cargando modelos:", err);
    if (!disposed) {
      showNotice({
        emoji: "📶", title: "No se pudo cargar la huerta 3D",
        text: "Revisa tu conexión e inténtalo de nuevo, o sigue en la Granja 2.5D.",
        primary: { label: "Volver a la Granja 2.5D", action: fallbackAction }
      });
    }
    return { update() {}, setActive() {}, dispose() { renderer.dispose(); container.innerHTML = ""; } };
  }
  // Si el usuario salió de la pestaña mientras cargaba, no seguir
  if (opts.signal && opts.signal.aborted) {
    Object.values(protos).forEach((p) => p.traverse((o) => { o.geometry?.dispose(); }));
    renderer.dispose();
    renderer.forceContextLoss?.();
    container.innerHTML = "";
    return null;
  }

  // Cerca alrededor de la parcela
  const fenceGroup = new THREE.Group();
  const fx = totalW / 2 + 1.1, fz = totalD / 2 + 1.1;
  const fa = protos.fence.userData.aspect; // el largo es el eje x
  const fenceH = 0.55;
  const segLen = fenceH * fa.x / fa.y;
  const addFenceLine = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / segLen));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const f = protos.fence.clone(true);
      f.scale.set((len / n) / fa.x, fenceH / fa.y, fenceH / fa.y);
      f.position.set(x1 + (x2 - x1) * t, 0, z1 + (z2 - z1) * t);
      f.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      fenceGroup.add(f);
    }
  };
  addFenceLine(-fx, -fz, fx, -fz);
  addFenceLine(-fx, fz, -0.9, fz);   // entrada en el frente
  addFenceLine(0.9, fz, fx, fz);
  addFenceLine(-fx, -fz, -fx, fz);
  addFenceLine(fx, -fz, fx, fz);
  scene.add(fenceGroup);

  // Eras: tierra + plantas + etiqueta, reconstruidas en cada update()
  const bedsGroup = new THREE.Group();
  scene.add(bedsGroup);
  const animated = []; // { obj, kind, phase, baseY }

  function bedCenter(index) {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    const x = -totalW / 2 + BED_W / 2 + col * (BED_W + GAP_X);
    const z = -totalD / 2 + BED_D / 2 + row * (BED_D + GAP_Z);
    return new THREE.Vector3(x, 0, z);
  }

  function disposeGroup(group) {
    group.traverse((obj) => {
      if (obj.isSprite) { obj.material.map?.dispose(); obj.material.dispose(); }
      if (obj.isMesh && obj.userData.ownGeometry) obj.geometry.dispose();
    });
    group.clear();
  }

  // Elige cómo se ve una planta según el cultivo y su etapa real
  function buildPlant(crop) {
    const n = crop.stageCount || 3;
    const tier = crop.isReady ? "ready" : (crop.stageIndex <= 0 ? "sprout" : (crop.stageIndex >= n - 1 ? "mature" : "growing"));
    const g = Math.max(0.05, Math.min(1, crop.progress || 0));
    const grow = (a, b) => a + (b - a) * g; // tamaño continuo dentro del ciclo
    const plant = new THREE.Group();
    // Tamaños = lado más grande del modelo, en metros de la escena (una era mide 2 × 1.3)
    const sprout = () => instance(protos.smallplant, grow(0.16, 0.26));
    const id = crop.cropTypeId;

    if (tier === "sprout") {
      plant.add(sprout());
    } else if (id === "lechuga") {
      plant.add(instance(protos.lettuce, tier === "growing" ? grow(0.24, 0.42) : (tier === "ready" ? 0.52 : 0.48)));
    } else if (id === "rabano") {
      if (tier === "growing") plant.add(instance(protos.smallplant, grow(0.26, 0.4)));
      else {
        const r = instance(protos.radish, tier === "ready" ? 0.5 : 0.42);
        r.position.y = -0.12; // raíz medio enterrada
        plant.add(r);
      }
    } else if (id === "zanahoria") {
      plant.add(instance(protos.smallplant, tier === "growing" ? grow(0.28, 0.42) : 0.44));
      if (tier !== "growing") {
        const c = instance(protos.carrot, tier === "ready" ? 0.8 : 0.7);
        c.position.y = -c.scale.y * 0.5; // solo asoma el hombro naranja con sus hojas
        plant.add(c);
      }
    } else if (id === "tomate") {
      const bush = instance(protos.berries, tier === "growing" ? grow(0.42, 0.68) : (tier === "ready" ? 0.85 : 0.78));
      const flowering = (crop.stageName || "").toLowerCase().includes("flor");
      const berryColor = tier === "ready" ? COLORS.tomatoRipe
        : tier === "mature" ? COLORS.tomatoUnripe
        : flowering ? COLORS.flower : COLORS.leaf;
      setMaterialColor(bush, "Berry", berryColor);
      plant.add(bush);
      if (tier === "ready") {
        const t = instance(protos.tomato, 0.16);
        t.position.set(0.18, 0, 0.12);
        plant.add(t);
      }
    } else {
      // Resto del catálogo: planta genérica que crece con la etapa
      plant.add(instance(protos.smallplant, tier === "growing" ? grow(0.28, 0.42) : (tier === "ready" ? 0.54 : 0.5)));
    }
    plant.rotation.y = Math.random() * Math.PI * 2;
    return plant;
  }

  function plantSlots(count) {
    if (count <= 1) return [[0, 0]];
    if (count === 2) return [[-0.45, 0], [0.45, 0]];
    if (count <= 4) return [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]].slice(0, count);
    return [[-0.6, -0.25], [0, -0.25], [0.6, -0.25], [-0.6, 0.25], [0, 0.25], [0.6, 0.25]].slice(0, count);
  }

  function buildBeds(beds) {
    disposeGroup(bedsGroup);
    animated.length = 0;
    (beds || []).forEach((bed) => {
      const c = bedCenter(bed.index);
      const bedGroup = new THREE.Group();
      bedGroup.position.copy(c);

      const soil = protos.dirt.clone(true);
      const a = protos.dirt.userData.aspect;
      soil.scale.set(BED_W / a.x, 0.14 / a.y, BED_D / a.z);
      if (bed.isLocked) setMaterialColor(soil, "Dirt", COLORS.lockedSoil);
      bedGroup.add(soil);

      const crop = bed.crop;
      if (crop) {
        const isTomato = crop.cropTypeId === "tomate";
        const qty = parseInt(crop.quantity, 10);
        const count = Math.max(1, Math.min(isTomato ? 2 : 6, Number.isFinite(qty) && qty > 0 ? qty : 4));
        plantSlots(count).forEach(([px, pz], i) => {
          const p = buildPlant(crop);
          p.position.set(px, 0.11, pz);
          bedGroup.add(p);
          animated.push({ obj: p, kind: crop.isReady ? "ready" : "sway", phase: bed.index * 1.7 + i, baseY: p.position.y });
        });

        if (crop.isReady) {
          const ringGeo = new THREE.RingGeometry(Math.max(BED_W, BED_D) * 0.55, Math.max(BED_W, BED_D) * 0.62, 40);
          const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: COLORS.readyRing, transparent: true, opacity: 0.7, depthWrite: false }));
          ring.userData.ownGeometry = true;
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.03;
          ring.scale.z = BED_D / BED_W;
          bedGroup.add(ring);
          animated.push({ obj: ring, kind: "pulse", phase: bed.index });
        }

        const bubbleEmoji = crop.isReady ? "🧺" : crop.needsWater ? "💧" : crop.needsFert ? "🍃" : null;
        if (bubbleEmoji) {
          const b = makeBubble(bubbleEmoji);
          b.position.set(BED_W / 2 - 0.1, 0.7, 0);
          bedGroup.add(b);
          animated.push({ obj: b, kind: "bob", phase: bed.index, baseY: b.position.y });
        }

        const label = makeLabel(`${crop.icon || "🌱"} ${crop.name}`, `${crop.isReady ? "¡Lista para cosechar!" : crop.stageName} · día ${crop.dayNumber}/${crop.totalDays}`,
          { accent: crop.isReady ? "#f9a825" : "#2e7d32" });
        label.position.set(0, 0.42, BED_D / 2 + 0.22); // al frente de su era, para no tapar la de atrás
        bedGroup.add(label);
      } else {
        const label = bed.isLocked ? makeLabel("🔒 Era bloqueada", null, { accent: "#78909c" }) : makeLabel(`Era ${bed.index + 1} libre`, "Siembra desde la Granja 2.5D", { accent: "#8d6e63" });
        label.position.set(0, 0.42, BED_D / 2 + 0.22);
        label.scale.multiplyScalar(0.85);
        bedGroup.add(label);
      }
      bedsGroup.add(bedGroup);
    });
  }

  function applyState(s) {
    const scopeLabel = root.querySelector(".h3d-scope-label");
    if (scopeLabel) scopeLabel.textContent = s.scopeLabel || "Huerta";
    hud.querySelectorAll("[data-scope]").forEach((b) => b.classList.toggle("active", b.dataset.scope === s.scope));
    buildBeds(s.beds);
  }
  applyState(state);
  overlay.style.display = "none";

  // ── Tamaño ──
  function resize() {
    const w = root.clientWidth || 1, h = root.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 55 : 45;
    camera.updateProjectionMatrix();
    // Alejar la cámara lo justo para que la parcela con su cerca quepa de lado a lado
    // (en celulares verticales el ancho es lo que manda). Solo mientras el usuario no la haya movido.
    // En vertical se mira la parcela desde un costado: así su lado largo queda a lo alto de la pantalla.
    const portrait = w < h;
    const halfW = (portrait ? fz : fx) + 0.6;
    const hFov = 2 * Math.atan(Math.tan((camera.fov * Math.PI / 180) / 2) * camera.aspect);
    const fitDist = Math.max(7, (halfW / Math.tan(hFov / 2)) * 0.95);
    controls.maxDistance = Math.max(20, fitDist * 1.4);
    if (!userMovedCamera) {
      const elev = 50 * Math.PI / 180;
      const az = portrait ? Math.PI / 2 : 0;
      const dir = new THREE.Vector3(Math.sin(az) * Math.cos(elev), Math.sin(elev), Math.cos(az) * Math.cos(elev));
      camera.position.copy(controls.target).addScaledVector(dir, fitDist);
    }
    // Giro automático suave solo en horizontal: en vertical sacaría la parcela de la pantalla
    controls.autoRotate = !portrait && !userMovedCamera;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  resize();

  // ── Rendimiento: medir y, si va lento, bajar calidad y luego avisar ──
  // Solo cuentan cuadros "normales": si el navegador frena la página (pestaña de fondo,
  // ventana tapada) los cuadros llegan con pausas largas y no se toman como lentitud
  const perf = { frames: 0, busyMs: 0, last: 0, phase: "warmup", phaseStart: performance.now(), degraded: false, warned: false };
  function degradeQuality() {
    perf.degraded = true;
    pixelRatio = 1;
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = false;
    sun.castShadow = false;
    scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); });
    resize();
  }
  function checkPerf(now) {
    if (perf.warned || document.visibilityState !== "visible") return;
    if (perf.phase === "warmup") {
      if (now - perf.phaseStart > 1200) { perf.phase = "measure"; perf.frames = 0; perf.busyMs = 0; perf.last = now; }
      return;
    }
    const gap = now - perf.last;
    perf.last = now;
    if (gap > 400) return; // pausa del navegador, no lentitud del equipo
    perf.frames++;
    perf.busyMs += gap;
    if (perf.busyMs < 3000 || perf.frames < 30) return;
    const fps = perf.frames * 1000 / perf.busyMs;
    if (fps >= 24) { perf.phase = "done"; perf.warned = true; return; }
    if (!perf.degraded) {
      degradeQuality();
      perf.phase = "warmup"; perf.phaseStart = now;
      return;
    }
    perf.warned = true;
    showNotice({
      emoji: "🐢", title: "La vista 3D va lenta en este equipo",
      text: `Se está moviendo a unos ${Math.round(fps)} cuadros por segundo. La Granja 2.5D muestra la misma huerta y va más fluida.`,
      primary: { label: "Volver a la Granja 2.5D", action: fallbackAction },
      secondary: { label: "Seguir en 3D", action: () => { overlay.style.display = "none"; } }
    });
  }

  // ── Bucle de animación ──
  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.1);
    const t = clock.elapsedTime;
    controls.update(dt);
    for (const a of animated) {
      if (a.kind === "sway") a.obj.rotation.z = Math.sin(t * 1.6 + a.phase) * 0.05;
      else if (a.kind === "ready") {
        a.obj.rotation.z = Math.sin(t * 2 + a.phase) * 0.06;
        a.obj.position.y = a.baseY + Math.abs(Math.sin(t * 2.4 + a.phase)) * 0.04;
      } else if (a.kind === "bob") a.obj.position.y = a.baseY + Math.sin(t * 2.2 + a.phase) * 0.08;
      else if (a.kind === "pulse") a.obj.material.opacity = 0.45 + Math.sin(t * 3 + a.phase) * 0.3;
    }
    clouds.children.forEach((c) => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 24) c.position.x = -24;
    });
    renderer.render(scene, camera);
    checkPerf(performance.now());
  }

  // Solo dibuja mientras la pestaña 3D está abierta y la página visible
  function runLoop() {
    const go = active && !disposed && document.visibilityState === "visible";
    if (go) clock.getDelta();
    renderer.setAnimationLoop(go ? frame : null);
  }
  function setActive(on) { active = !!on; runLoop(); }
  const onVisibility = () => runLoop();
  document.addEventListener("visibilitychange", onVisibility);
  setActive(true);
  setTimeout(() => { hint.style.opacity = "0"; }, 6000);

  return {
    update(s) { if (!disposed) applyState(s); },
    setActive,
    dispose() {
      disposed = true;
      renderer.setAnimationLoop(null);
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
      controls.dispose();
      disposeGroup(bedsGroup);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose(); m.dispose(); });
      });
      renderer.dispose();
      renderer.forceContextLoss?.();
      container.innerHTML = "";
    }
  };
}
