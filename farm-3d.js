// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Huerta 3D (Beta)
//  farm-3d.js — Un mundo para caminar: afuera están el vivero del colegio,
//  tu vivero, la compostera y el mercado; al entrar a un vivero se ven sus
//  6 camas con los cultivos en su etapa real.
//
//  Solo dibuja: recibe el mismo estado de la huerta que el juego 2.5D
//  (calculado en huerta.js con huerta-service.js). Este módulo y Three.js se
//  cargan únicamente al abrir la pestaña 3D.
//
//  Las animaciones corren por código (no por CSS), así que siguen activas
//  aunque el equipo pida "menos movimiento".
// ══════════════════════════════════════════════════════════════════════════

import * as THREE from "./vendor/three/three-huerta.min.js?v=83";
import { gameHudPlayerChip, gameHudSwitch, bindGameHudSwitch } from "./game-hud.js?v=83";

const MODEL_BASE = "./assets/models/huerta3d/";
// Animales: animal_cow, animal_hen, animal_chick, animal_cat, animal_pigeon (se cargan aparte, sin bloquear)
const MODEL_FILES = ["dirt", "fence", "smallplant", "lettuce", "carrot", "tomato", "berries", "radish"];

// Disposición de las 6 camas dentro de un vivero: 3 columnas × 2 filas
const BED_W = 2.0;
const BED_D = 1.3;
const GAP_X = 0.6;
const GAP_Z = 0.9;
const COLS = 3;

// Mundo exterior (metros). La granja es un cuadrado cercado con entrada al sur (+z)
const FARM_HALF = 16;
const SPAWN = new THREE.Vector3(0, 0, 13);
const WALK_SPEED = 3.6;
const PLAYER_RADIUS = 0.35;
const DOOR_REACH = 1.6;

// Los interiores se construyen lejos del mundo, para que nunca se vean desde afuera
const INTERIOR_ORIGIN = new THREE.Vector3(400, 0, 0);
const INTERIOR = { w: 10, d: 8, h: 3.4 };
const LIBRARY_ORIGIN = new THREE.Vector3(400, 0, 100);
const LIBRARY_ROOM = { w: 9, d: 7, h: 3.4 };

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const COLORS = {
  sky: 0xbfe6ff,
  grass: 0x7cc35a,
  grassDark: 0x5ea644,
  path: 0xd9c49a,
  lockedSoil: 0x9e9e9e,
  leaf: 0x4caf50,
  flower: 0xffe066,
  tomatoUnripe: 0xffa040,
  tomatoRipe: 0xe53935,
  readyRing: 0xffd54f,
  wood: 0x8d6e63,
  woodDark: 0x5d4037,
  glass: 0xd9f3ff,
  frame: 0xf5f5f5,
  floor: 0xbca88a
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
    .h3d-hud { position: absolute; left: 10px; right: 10px; top: var(--game-top-safe, 10px); z-index: 2; }
    .h3d-hint { position: absolute; left: 50%; bottom: calc(var(--game-bottom-safe, 16px) + 6px); transform: translateX(-50%);
      background: rgba(20, 40, 20, 0.72); color: #fff; border-radius: 999px; padding: 6px 14px; z-index: 2;
      font: 500 0.78rem Poppins, system-ui, sans-serif; white-space: nowrap; transition: opacity 0.6s; pointer-events: none; }
    .h3d-action { position: absolute; left: 50%; bottom: calc(var(--game-bottom-safe, 16px) + 48px); transform: translateX(-50%);
      z-index: 2; display: none; border: none; border-radius: 16px; padding: 12px 20px; cursor: pointer;
      font: 800 0.95rem Poppins, system-ui, sans-serif; color: #fff; background: #2e7d32; white-space: nowrap;
      box-shadow: 0 6px 18px rgba(0,0,0,0.35), 0 0 0 3px rgba(255,255,255,0.6); animation: h3dPop 0.25s ease-out; }
    .h3d-action.locked { background: #546e7a; cursor: default; }
    .h3d-action.exit { background: #6d4c41; }
    @keyframes h3dPop { from { transform: translateX(-50%) scale(0.8); opacity: 0; } to { transform: translateX(-50%) scale(1); opacity: 1; } }
    .h3d-panel { position: absolute; left: 50%; transform: translateX(-50%); bottom: auto; top: calc(var(--game-top-safe, 10px) + 90px);
      z-index: 3; width: min(320px, calc(100% - 24px)); background: rgba(255,255,255,0.97); color: #263238; border-radius: 18px;
      padding: 12px 14px 14px; box-shadow: 0 10px 28px rgba(0,0,0,0.3); font: 400 0.85rem Poppins, system-ui, sans-serif;
      display: none; animation: h3dPanelIn 0.2s ease-out; }
    @keyframes h3dPanelIn { from { opacity: 0; transform: translate(-50%, -12px); } to { opacity: 1; transform: translate(-50%, 0); } }
    .h3d-panel-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .h3d-panel-title { font-weight: 800; font-size: 1rem; color: #1b5e20; }
    .h3d-panel-close { border: none; background: #eceff1; border-radius: 999px; width: 30px; height: 30px; font-size: 1rem; cursor: pointer; }
    .h3d-panel-sub { color: #546e7a; margin: 2px 0 10px; }
    .h3d-panel-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .h3d-act { border: 2px solid #cfd8dc; background: #f5f7f8; border-radius: 14px; padding: 8px 4px; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; gap: 2px; font: 700 0.75rem Poppins, system-ui, sans-serif; color: #607d8b; }
    .h3d-act .h3d-act-emoji { font-size: 1.6rem; line-height: 1; }
    .h3d-act.due { border-color: #43a047; background: #e8f5e9; color: #1b5e20; animation: h3dDue 1.4s ease-in-out infinite; }
    .h3d-act.wait { opacity: 0.75; }
    @keyframes h3dDue { 50% { box-shadow: 0 0 0 4px rgba(67,160,71,0.25); } }
    .h3d-stepper { display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; }
    .h3d-stepper-label { width: 100%; text-align: center; font-weight: 600; margin-bottom: 4px; }
    .h3d-step { border: none; width: 40px; height: 40px; border-radius: 12px; background: #eceff1; font: 800 1.2rem Poppins, system-ui, sans-serif; cursor: pointer; }
    .h3d-qty { min-width: 32px; text-align: center; font-size: 1.3rem; }
    .h3d-harvest-go { border: none; border-radius: 12px; padding: 10px 14px; background: #f9a825; color: #3e2723; font: 800 0.9rem Poppins, system-ui, sans-serif; cursor: pointer; }
    .h3d-toast { position: absolute; left: 50%; top: auto; bottom: calc(var(--game-bottom-safe, 16px) + 104px); transform: translateX(-50%); z-index: 4;
      background: rgba(20, 40, 20, 0.85); color: #fff; border-radius: 14px; padding: 8px 14px; font: 600 0.85rem Poppins, system-ui, sans-serif;
      white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity 0.3s; }
    .h3d-seeds { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 6px; max-height: 38vh; overflow-y: auto; }
    .h3d-seed { border: 2px solid #c8e6c9; background: #f1f8e9; border-radius: 12px; padding: 6px 4px; cursor: pointer;
      display: flex; flex-direction: column; align-items: center; gap: 1px; font: 700 0.72rem Poppins, system-ui, sans-serif; color: #33691e; }
    .h3d-seed .h3d-seed-icon { font-size: 1.5rem; line-height: 1.1; }
    .h3d-seed small { font-weight: 500; color: #689f38; }
    .h3d-seed.chosen { border-color: #2e7d32; background: #dcedc8; }
    .h3d-book { position: absolute; z-index: 3; left: 10px; right: 10px; margin: 0 auto; max-width: 640px;
      top: calc(var(--game-top-safe, 10px) + 90px); bottom: calc(var(--game-bottom-safe, 16px) + 100px);
      background: #fffaf0; color: #3e2723; border-radius: 18px; box-shadow: 0 12px 34px rgba(0,0,0,0.35);
      display: none; flex-direction: column; overflow: hidden; font: 400 0.88rem Poppins, system-ui, sans-serif;
      border: 3px solid #8d6e63; animation: h3dPanelIn 0.2s ease-out; }
    .h3d-book-head { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px 6px; background: #efe3cf; }
    .h3d-book-head strong { font-size: 1.02rem; color: #4e342e; }
    .h3d-book-tabs { display: flex; gap: 4px; padding: 6px 8px; background: #efe3cf; overflow-x: auto; }
    .h3d-book-tab { border: none; border-radius: 999px; padding: 6px 10px; background: #fff; color: #5d4037; cursor: pointer;
      font: 700 0.78rem Poppins, system-ui, sans-serif; white-space: nowrap; }
    .h3d-book-tab.active { background: #6d4c41; color: #fff; }
    .h3d-book-body { flex: 1; overflow-y: auto; padding: 12px 14px 18px; -webkit-overflow-scrolling: touch; touch-action: pan-y; }
    .h3d-book-body h4 { margin: 14px 0 6px; color: #2e7d32; font-size: 0.95rem; }
    .h3d-book-body h4:first-child { margin-top: 0; }
    .h3d-book-body p { margin: 0 0 8px; line-height: 1.45; }
    .h3d-book-body ul { margin: 0 0 6px; padding-left: 18px; line-height: 1.45; }
    .h3d-plant-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
    .h3d-plant-card { border: 2px solid #d7ccc8; background: #fff; border-radius: 14px; padding: 10px 6px; cursor: pointer; text-align: center;
      font: 700 0.82rem Poppins, system-ui, sans-serif; color: #4e342e; }
    .h3d-plant-card span { display: block; font-size: 1.9rem; }
    .h3d-facts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-bottom: 4px; }
    .h3d-fact { background: #fff; border-radius: 12px; padding: 6px 8px; border: 1px solid #e0d6c8; line-height: 1.3; }
    .h3d-fact b { display: block; font-size: 0.72rem; color: #8d6e63; font-weight: 600; }
    .h3d-chips { display: flex; flex-direction: column; gap: 6px; }
    .h3d-chip-row { background: #fff; border-radius: 12px; padding: 6px 10px; border-left: 4px solid #66bb6a; line-height: 1.35; }
    .h3d-chip-row.bad { border-left-color: #e57373; }
    .h3d-card-row { background: #fff; border-radius: 12px; padding: 8px 10px; margin-bottom: 6px; border: 1px solid #e0d6c8; line-height: 1.4; }
    .h3d-card-row strong { color: #4e342e; }
    .h3d-back { border: none; background: #efe3cf; border-radius: 999px; padding: 6px 12px; cursor: pointer; font: 700 0.8rem Poppins, system-ui, sans-serif; color: #5d4037; margin-bottom: 8px; }
    .h3d-stages { display: flex; flex-wrap: wrap; gap: 4px; }
    .h3d-stage { background: #e8f5e9; border-radius: 999px; padding: 3px 9px; font-size: 0.76rem; }
    .h3d-note { background: #fff8e1; border-radius: 12px; padding: 8px 10px; border: 1px dashed #ffb300; line-height: 1.4; }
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
//  Utilidades de modelos y materiales
// ──────────────────────────────────────────────────────────────

const matCache = new Map();
function lambert(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return matCache.get(key);
}

function box(w, h, d, color, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color, extra));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Convierte los materiales de los .glb a Lambert (más livianos en celulares sencillos), conservando color y nombre
function toLambert(root) {
  const cache = new Map();
  root.traverse((obj) => {
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const convert = (mat) => {
      if (!mat) return mat;
      if (cache.has(mat)) return cache.get(mat);
      const l = new THREE.MeshLambertMaterial({
        color: mat.color ? mat.color.clone() : new THREE.Color(0xffffff),
        map: mat.map || null,
        vertexColors: !!mat.vertexColors,
        side: mat.side
      });
      l.name = mat.name;
      cache.set(mat, l);
      mat.dispose();
      return l;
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
    holder.updateMatrixWorld(true);
    const s = new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3());
    if (s.z >= s.x && s.z >= s.y) inner.rotation.x -= Math.PI / 2;
    else if (s.x >= s.y && s.x >= s.z) inner.rotation.z += Math.PI / 2;
  }
  holder.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(inner);
  const size = bbox.getSize(new THREE.Vector3());
  const center = bbox.getCenter(new THREE.Vector3());
  const proto = new THREE.Group();
  const offset = new THREE.Group();
  offset.add(holder);
  holder.position.set(-center.x, -bbox.min.y, -center.z);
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
//  Animales de la granja (hechos con figuras simples, mirando hacia +z)
// ──────────────────────────────────────────────────────────────

// Pata con el pivote en la cadera, para que se balancee al caminar
function makeLeg(w, h, color, x, y, z) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);
  const leg = box(w, h, w, color);
  leg.position.y = -h / 2;
  pivot.add(leg);
  return pivot;
}

function makeCow() {
  const g = new THREE.Group();
  const white = 0xfafafa, black = 0x263238, pink = 0xf8bbd0;
  const body = box(0.8, 0.72, 1.5, white);
  body.position.y = 1.02;
  g.add(body);
  // Manchas negras
  [[0.41, 1.1, 0.2, 0.02, 0.4, 0.5], [-0.41, 0.95, -0.3, 0.02, 0.35, 0.45], [0.1, 1.39, -0.2, 0.45, 0.02, 0.5]].forEach(([x, y, z, w, h, d]) => {
    const s = box(w || 0.02, h || 0.02, d, black);
    s.position.set(x, y, z);
    g.add(s);
  });
  const head = new THREE.Group();
  head.position.set(0, 1.2, 0.82);
  const skull = box(0.5, 0.5, 0.52, white);
  head.add(skull);
  const snout = box(0.44, 0.26, 0.16, pink);
  snout.position.set(0, -0.12, 0.32);
  head.add(snout);
  for (const sx of [-1, 1]) {
    const eye = box(0.07, 0.07, 0.02, black);
    eye.position.set(sx * 0.14, 0.08, 0.27);
    head.add(eye);
    const horn = box(0.06, 0.16, 0.06, 0xfff8e1);
    horn.position.set(sx * 0.18, 0.32, -0.05);
    head.add(horn);
    const ear = box(0.18, 0.08, 0.1, black);
    ear.position.set(sx * 0.32, 0.14, -0.05);
    head.add(ear);
  }
  g.add(head);
  const udder = box(0.3, 0.14, 0.3, pink);
  udder.position.set(0, 0.62, -0.35);
  g.add(udder);
  const tail = box(0.05, 0.5, 0.05, black);
  tail.position.set(0, 1.05, -0.77);
  tail.rotation.x = 0.25;
  g.add(tail);
  const legs = [[-0.27, 0.5], [0.27, 0.5], [-0.27, -0.5], [0.27, -0.5]].map(([x, z]) => {
    const l = makeLeg(0.18, 0.68, white, x, 0.68, z);
    const hoof = box(0.19, 0.1, 0.19, black);
    hoof.position.y = -0.63;
    l.add(hoof);
    g.add(l);
    return l;
  });
  g.userData = { legs, head, tail, headBaseY: 1.2, kind: "cow" };
  return g;
}

function makeChicken(rooster = false) {
  const g = new THREE.Group();
  const color = rooster ? 0xbf6a2b : 0xfafafa;
  const body = box(0.3, 0.28, 0.38, color);
  body.position.y = 0.34;
  g.add(body);
  const tailF = box(0.22, 0.26, 0.1, rooster ? 0x1b5e20 : color);
  tailF.position.set(0, 0.48, -0.2);
  tailF.rotation.x = -0.4;
  g.add(tailF);
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.16);
  const skull = box(0.18, 0.2, 0.18, color);
  head.add(skull);
  const beak = box(0.07, 0.05, 0.1, 0xffb300);
  beak.position.set(0, -0.01, 0.13);
  head.add(beak);
  const comb = box(0.04, rooster ? 0.14 : 0.08, 0.14, 0xe53935);
  comb.position.set(0, 0.14, 0);
  head.add(comb);
  const wattle = box(0.04, 0.07, 0.04, 0xe53935);
  wattle.position.set(0, -0.1, 0.1);
  head.add(wattle);
  for (const sx of [-1, 1]) {
    const eye = box(0.03, 0.04, 0.02, 0x212121);
    eye.position.set(sx * 0.09, 0.04, 0.05);
    head.add(eye);
  }
  g.add(head);
  const legs = [-0.07, 0.07].map((x) => { const l = makeLeg(0.04, 0.22, 0xffb300, x, 0.22, 0.02); g.add(l); return l; });
  const s = rooster ? 1.15 : 1;
  g.scale.setScalar(s);
  g.userData = { legs, head, headBaseY: 0.56, kind: "chicken" };
  return g;
}

function makeCat(color = 0xff9800) {
  const g = new THREE.Group();
  const body = box(0.26, 0.24, 0.55, color);
  body.position.y = 0.34;
  g.add(body);
  const stripe = box(0.27, 0.05, 0.4, 0xe65100);
  stripe.position.set(0, 0.45, 0);
  if (color === 0xff9800) g.add(stripe);
  const head = new THREE.Group();
  head.position.set(0, 0.5, 0.3);
  const skull = box(0.28, 0.24, 0.24, color);
  head.add(skull);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), lambert(color));
    ear.position.set(sx * 0.09, 0.16, 0);
    head.add(ear);
    const eye = box(0.05, 0.05, 0.02, 0x2e7d32);
    eye.position.set(sx * 0.07, 0.03, 0.125);
    head.add(eye);
  }
  const nose = box(0.04, 0.03, 0.02, 0xf48fb1);
  nose.position.set(0, -0.04, 0.125);
  head.add(nose);
  g.add(head);
  const tail = box(0.05, 0.42, 0.05, color);
  tail.position.set(0, 0.55, -0.3);
  tail.rotation.x = -0.35;
  g.add(tail);
  const legs = [[-0.08, 0.18], [0.08, 0.18], [-0.08, -0.18], [0.08, -0.18]].map(([x, z]) => { const l = makeLeg(0.07, 0.24, color, x, 0.24, z); g.add(l); return l; });
  g.userData = { legs, head, tail, headBaseY: 0.5, kind: "cat" };
  return g;
}

function makeBird(color = 0x37474f) {
  const g = new THREE.Group();
  const body = box(0.16, 0.14, 0.42, color);
  g.add(body);
  const head = box(0.14, 0.14, 0.14, color);
  head.position.set(0, 0.06, 0.25);
  g.add(head);
  const beak = box(0.04, 0.04, 0.08, 0xffb300);
  beak.position.set(0, 0.05, 0.35);
  g.add(beak);
  const wings = [-1, 1].map((sx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.08, 0.03, 0);
    const w = box(0.5, 0.03, 0.22, color);
    w.position.x = sx * 0.25;
    pivot.add(w);
    g.add(pivot);
    return pivot;
  });
  g.userData = { wings };
  return g;
}

function makeFly() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), lambert(0x212121));
  body.scale.set(1, 0.9, 1.4);
  g.add(body);
  const eyes = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), lambert(0xb71c1c));
  eyes.position.set(0, 0.02, 0.07);
  g.add(eyes);
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xe3f2fd, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
  const wings = [-1, 1].map((sx) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.03, 0.05, -0.01);
    const w = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), wingMat);
    w.userData.ownGeometry = true;
    w.rotation.x = -Math.PI / 2;
    w.scale.set(0.7, 1.2, 1);
    w.position.x = sx * 0.06;
    pivot.add(w);
    g.add(pivot);
    return pivot;
  });
  g.userData = { wings };
  return g;
}

// ──────────────────────────────────────────────────────────────
//  Etiquetas (sprites con texto y emoji)
// ──────────────────────────────────────────────────────────────

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"';

function makeLabel(line1, line2, { accent = "#2e7d32", width = 1.6 } = {}) {
  const canvas = document.createElement("canvas");
  const W = 512, H = 150;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(255,255,255,0.93)";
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
  ctx.font = `700 46px Poppins, system-ui, sans-serif, ${EMOJI_FONT}`;
  ctx.fillText(line1, W / 2, line2 ? 66 : 90, W - 40);
  if (line2) {
    ctx.fillStyle = "#455a64";
    ctx.font = `500 32px Poppins, system-ui, sans-serif, ${EMOJI_FONT}`;
    ctx.fillText(line2, W / 2, 116, W - 40);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sprite.scale.set(width, width * H / W, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function makeBubble(emoji) {
  const canvas = document.createElement("canvas");
  canvas.width = 128; canvas.height = 128;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
  ctx.font = `72px ${EMOJI_FONT}, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(emoji, 64, 70);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sprite.scale.set(0.5, 0.5, 1);
  sprite.renderOrder = 11;
  return sprite;
}

function disposeSprites(group) {
  group.traverse((obj) => {
    if (obj.isSprite) { obj.material.map?.dispose(); obj.material.dispose(); }
    if (obj.isMesh && obj.userData.ownGeometry) obj.geometry.dispose();
  });
}

// ──────────────────────────────────────────────────────────────
//  Piezas del mundo (hechas con formas simples: pesan casi nada)
// ──────────────────────────────────────────────────────────────

// Vivero / invernadero de vidrio con techo a dos aguas y puerta al frente (+z)
function makeGreenhouse(w, d, h, { accent = 0x2e7d32 } = {}) {
  const g = new THREE.Group();
  const glass = lambert(COLORS.glass, { transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
  // Zócalo de madera
  const base = box(w, 0.35, d, COLORS.woodDark);
  base.position.y = 0.175;
  g.add(base);
  // Paredes de vidrio
  const wallH = h * 0.62;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, wallH, d - 0.06), glass);
  walls.position.y = 0.35 + wallH / 2;
  walls.renderOrder = 2;
  g.add(walls);
  // Postes y vigas blancos
  const postH = wallH + 0.35;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = box(0.14, postH, 0.14, COLORS.frame);
    p.position.set(sx * (w / 2 - 0.07), postH / 2, sz * (d / 2 - 0.07));
    g.add(p);
  }
  for (let i = 1; i < 4; i++) {
    const x = -w / 2 + (w * i) / 4;
    for (const sz of [-1, 1]) {
      const p = box(0.08, wallH, 0.08, COLORS.frame);
      p.position.set(x, 0.35 + wallH / 2, sz * (d / 2 - 0.04));
      g.add(p);
    }
  }
  // Techo a dos aguas (vidrio + cumbrera)
  const roofRise = h - postH;
  const slope = Math.hypot(d / 2, roofRise);
  const angle = Math.atan2(roofRise, d / 2);
  for (const sz of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.06, slope + 0.1), glass);
    roof.position.set(0, postH + roofRise / 2, sz * d / 4);
    roof.rotation.x = sz * angle;
    roof.renderOrder = 2;
    g.add(roof);
  }
  const ridge = box(w + 0.3, 0.14, 0.16, COLORS.frame);
  ridge.position.y = h;
  g.add(ridge);
  // Puerta de madera al frente
  const door = box(1.3, 2.1, 0.12, accent === 0x2e7d32 ? COLORS.wood : accent);
  door.position.set(0, 0.35 + 1.05, d / 2 + 0.02);
  g.add(door);
  const knob = box(0.1, 0.1, 0.1, 0xffd54f);
  knob.position.set(0.45, 1.4, d / 2 + 0.1);
  g.add(knob);
  // Hileras verdes que se ven a través del vidrio
  for (let i = 0; i < 3; i++) {
    const row = box(w * 0.7, 0.3, 0.5, COLORS.leaf);
    row.position.set(0, 0.5, -d / 2 + 1 + i * (d - 2) / 2);
    g.add(row);
  }
  return g;
}

function makeCompost() {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const bin = new THREE.Group();
    const back = box(1.1, 1.0, 0.1, COLORS.wood);
    back.position.set(0, 0.5, -0.5);
    bin.add(back);
    for (const sx of [-1, 1]) {
      const side = box(0.1, 1.0, 1.1, COLORS.wood);
      side.position.set(sx * 0.55, 0.5, 0);
      bin.add(side);
    }
    const front = box(1.1, 0.45, 0.1, COLORS.wood);
    front.position.set(0, 0.22, 0.5);
    bin.add(front);
    const pile = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), lambert(0x4e342e));
    pile.scale.y = 0.8;
    pile.position.y = 0.05;
    bin.add(pile);
    bin.position.x = (i - 1) * 1.25;
    g.add(bin);
  }
  return g;
}

function makeMarket() {
  const g = new THREE.Group();
  const counter = box(3.2, 1.0, 1.0, COLORS.wood);
  counter.position.set(0, 0.5, 0.3);
  g.add(counter);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = box(0.12, 2.4, 0.12, COLORS.woodDark);
    p.position.set(sx * 1.5, 1.2, sz * 0.7 - 0.1);
    g.add(p);
  }
  // Toldo a rayas
  for (let i = 0; i < 6; i++) {
    const s = box(0.56, 0.08, 1.9, i % 2 ? 0xffffff : 0xe53935);
    s.position.set(-1.4 + i * 0.56, 2.45, -0.1);
    s.rotation.x = 0.18;
    g.add(s);
  }
  // Frutas en el mostrador
  const fruitColors = [0xe53935, 0xffa000, 0x7cb342, 0xfdd835];
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), lambert(fruitColors[i % 4]));
    f.position.set(-1.2 + (i % 4) * 0.8 + (i > 3 ? 0.4 : 0), 1.1, 0.15 + (i > 3 ? 0.3 : 0));
    g.add(f);
  }
  return g;
}

// Biblioteca: casita de ladrillo con techo rojo, ventanas y un libro gigante en el frente
function makeLibrary(w, d, h) {
  const g = new THREE.Group();
  const wallH = h * 0.6;
  const walls = box(w, wallH, d, 0xc77b5a);
  walls.position.y = wallH / 2;
  g.add(walls);
  const base = box(w + 0.2, 0.25, d + 0.2, 0x8d6e63);
  base.position.y = 0.12;
  g.add(base);
  const roofRise = h - wallH;
  const slope = Math.hypot(d / 2 + 0.3, roofRise);
  const angle = Math.atan2(roofRise, d / 2 + 0.3);
  for (const sz of [-1, 1]) {
    const roof = box(w + 0.5, 0.14, slope + 0.1, 0x9c3d2e);
    roof.position.set(0, wallH + roofRise / 2, sz * (d / 4 + 0.08));
    roof.rotation.x = sz * angle;
    g.add(roof);
  }
  const door = box(1.1, 1.8, 0.12, COLORS.woodDark);
  door.position.set(0, 0.9 + 0.1, d / 2 + 0.03);
  g.add(door);
  for (const sx of [-1, 1]) {
    const win = box(0.9, 0.8, 0.08, 0xbfe6ff);
    win.position.set(sx * w * 0.3, wallH * 0.6, d / 2 + 0.03);
    g.add(win);
    const frame = box(1.02, 0.1, 0.12, 0xffffff);
    frame.position.set(sx * w * 0.3, wallH * 0.6 - 0.45, d / 2 + 0.05);
    g.add(frame);
  }
  // Libro abierto gigante sobre la puerta
  const bookL = box(0.7, 0.08, 0.5, 0xfffde7);
  bookL.position.set(-0.36, wallH + 0.15, d / 2 + 0.2);
  bookL.rotation.z = 0.25;
  g.add(bookL);
  const bookR = bookL.clone();
  bookR.position.x = 0.36;
  bookR.rotation.z = -0.25;
  g.add(bookR);
  const spine = box(0.08, 0.1, 0.52, 0x2e7d32);
  spine.position.set(0, wallH + 0.08, d / 2 + 0.2);
  g.add(spine);
  return g;
}

function makeBookshelf(width = 2.2, height = 2.4) {
  const g = new THREE.Group();
  const frame = box(width, height, 0.45, COLORS.woodDark);
  frame.position.y = height / 2;
  g.add(frame);
  const back = box(width - 0.12, height - 0.12, 0.05, 0xa1887f);
  back.position.set(0, height / 2, 0.2);
  g.add(back);
  const colors = [0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0xfb8c00, 0x00897b, 0x6d4c41];
  const shelves = 4;
  for (let s = 0; s < shelves; s++) {
    const y = 0.12 + s * (height - 0.2) / shelves;
    const plank = box(width - 0.1, 0.05, 0.42, COLORS.wood);
    plank.position.set(0, y, 0.25);
    g.add(plank);
    let x = -width / 2 + 0.12;
    let i = s * 3;
    while (x < width / 2 - 0.2) {
      const bw = 0.07 + ((i * 7) % 5) * 0.015;
      const bh = 0.32 + ((i * 3) % 4) * 0.04;
      const b = box(bw, bh, 0.3, colors[i % colors.length]);
      b.castShadow = false;
      b.position.set(x + bw / 2, y + bh / 2 + 0.03, 0.27);
      if (i % 11 === 5) b.rotation.z = 0.25;
      g.add(b);
      x += bw + 0.012;
      i++;
    }
  }
  return g;
}

function makeTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6), lambert(COLORS.woodDark));
  trunk.position.y = 0.6;
  trunk.castShadow = true;
  g.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), lambert(0x388e3c, { flatShading: true }));
  crown.position.y = 1.7;
  crown.castShadow = true;
  g.add(crown);
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), lambert(0x43a047, { flatShading: true }));
  top.position.set(0.2, 2.3, 0.1);
  top.castShadow = true;
  g.add(top);
  g.scale.setScalar(scale);
  return g;
}

// Mariposa: cuerpo y dos alas planas con dibujo (hecha con código, sin modelo)
const wingTexCache = new Map();
function butterflyWingTexture(color, spot) {
  if (wingTexCache.has(color)) return wingTexCache.get(color);
  const c = document.createElement("canvas");
  c.width = 128; c.height = 128;
  const x = c.getContext("2d");
  const lobe = (cx, cy, rx, ry, rot) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); };
  x.lineWidth = 7;
  x.strokeStyle = "#1b1b1b";
  x.fillStyle = color;
  lobe(46, 40, 52, 34, -0.45); x.fill(); x.stroke();   // ala de adelante
  lobe(40, 94, 36, 28, 0.35); x.fill(); x.stroke();    // ala de atrás
  x.fillStyle = spot;
  [[78, 22, 6], [92, 38, 5], [62, 106, 5], [24, 30, 4]].forEach(([sx, sy, sr]) => { x.beginPath(); x.arc(sx, sy, sr, 0, Math.PI * 2); x.fill(); });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  wingTexCache.set(color, tex);
  return tex;
}
function makeButterfly(color, spot) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.16, 5), lambert(0x212121));
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const mat = new THREE.MeshLambertMaterial({ map: butterflyWingTexture(color, spot), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
  const wings = [];
  for (const sx of [1, -1]) {
    const pivot = new THREE.Group();
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.24), mat);
    w.rotation.x = -Math.PI / 2;
    w.position.x = sx * 0.1;
    if (sx < 0) w.scale.x = -1;
    pivot.add(w);
    pivot.userData.side = sx;
    g.add(pivot);
    wings.push(pivot);
  }
  g.userData.wings = wings;
  return g;
}

// Personaje sencillo: sombrero de paja, camiseta verde, piernas que se mueven al caminar
function makeFarmer() {
  const g = new THREE.Group();
  const legs = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.12, 0.62, 0);
    const leg = box(0.16, 0.6, 0.18, 0x1565c0);
    leg.position.y = -0.3;
    pivot.add(leg);
    g.add(pivot);
    legs.push(pivot);
  }
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.62, 10), lambert(0x43a047));
  body.position.y = 0.93;
  body.castShadow = true;
  g.add(body);
  const arms = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.32, 1.16, 0);
    const arm = box(0.12, 0.5, 0.14, 0xffcc80);
    arm.position.y = -0.25;
    pivot.add(arm);
    g.add(pivot);
    arms.push(pivot);
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), lambert(0xffcc80));
  head.position.y = 1.43;
  head.castShadow = true;
  g.add(head);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 16), lambert(0xf9d976));
  brim.position.y = 1.58;
  brim.castShadow = true;
  g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 12), lambert(0xf9d976));
  crown.position.y = 1.69;
  g.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.05, 12), lambert(0xc62828));
  band.position.y = 1.62;
  g.add(band);
  g.userData.legs = legs;
  g.userData.arms = arms;
  return g;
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
 * Monta el mundo 3D dentro de `container`.
 * state: {
 *   school:   { label, beds },
 *   personal: { label, beds, available, lockedText },
 *   playerName
 * }
 * beds: [{ index, isLocked, crop: null | { cropTypeId, name, icon, stageName, stageIndex, stageCount,
 *          isReady, progress, dayNumber, totalDays, quantity, needsWater, needsFert } }]
 * opts: { onFallback(), onSwitchView(view), signal }
 */
export async function mountHuerta3D(container, state, opts = {}) {
  injectStyles();
  container.innerHTML = "";
  const root = document.createElement("div");
  root.className = "h3d-root";
  container.appendChild(root);

  let disposed = false;
  let active = true;
  let currentState = state;
  const lowEnd = detectLowEnd();

  // ── HUD ──
  const hud = document.createElement("div");
  // Mismo encabezado compacto que la Granja 2D (estilos .gf-hud en styles.css)
  hud.className = "h3d-hud gf-hud";
  hud.innerHTML = `
    <div class="gf-hud-main">
      <div class="gf-hud-row">
        ${gameHudPlayerChip(state.hudUser || null)}
        <span class="gf-chip gf-stats" hidden><span title="Experiencia">⭐ <b data-xp>0</b> XP</span><span title="Monedas verdes">🪙 <b data-coins>0</b></span></span>
      </div>
      <div class="gf-hud-row">
        <span class="gf-chip gf-place" hidden><span class="h3d-place-icon">🌍</span><span class="h3d-place-label">La granja</span></span>
      </div>
    </div>
    ${gameHudSwitch([
      { icon: "2D", label: "Granja 2D", desc: "El mapa de la granja", attrs: `data-view="juego"` },
      { icon: "3D", label: "Huerta 3D", desc: "Camina por la granja", active: true, attrs: `data-view="3d"` },
      { sep: true },
      { icon: "🧠", label: "Quiz", desc: "Pon a prueba lo que sabes", attrs: `data-quiz="1"` },
      { icon: "📋", label: "Vista clásica", desc: "Lista de cultivos y registros", attrs: `data-view="clasica"` }
    ])}
  `;
  root.appendChild(hud);
  bindGameHudSwitch(hud);
  // XP y monedas del usuario (sin sesión no se muestran)
  function setStats(st) {
    const chip = hud.querySelector(".gf-stats");
    chip.hidden = !st;
    if (!st) return;
    chip.querySelector("[data-xp]").textContent = st.xp;
    chip.querySelector("[data-coins]").textContent = st.coins;
  }
  setStats(state.stats);
  hud.querySelector("[data-quiz]").addEventListener("click", () => openQuizFromLibrary());
  hud.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.view !== "3d" && opts.onSwitchView) opts.onSwitchView(b.dataset.view);
  }));
  const placeIcon = hud.querySelector(".h3d-place-icon");
  const placeLabel = hud.querySelector(".h3d-place-label");

  const hint = document.createElement("div");
  hint.className = "h3d-hint";
  hint.textContent = "👆 Toca el suelo para caminar · arrastra para mirar";
  root.appendChild(hint);
  let hintTimer = setTimeout(() => { hint.style.opacity = "0"; }, 7000);
  const showHint = (text, ms = 5000) => {
    hint.textContent = text;
    hint.style.opacity = "1";
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => { hint.style.opacity = "0"; }, ms);
  };

  const actionBtn = document.createElement("button");
  actionBtn.className = "h3d-action";
  root.appendChild(actionBtn);

  const bedPanel = document.createElement("div");
  bedPanel.className = "h3d-panel";
  root.appendChild(bedPanel);
  const toast = document.createElement("div");
  toast.className = "h3d-toast";
  root.appendChild(toast);
  let toastTimer = null;
  const showToast = (text, ms = 2600) => {
    toast.textContent = text;
    toast.style.opacity = "1";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.opacity = "0"; }, ms);
  };

  const overlay = document.createElement("div");
  overlay.className = "h3d-overlay";
  overlay.innerHTML = `<div class="h3d-card"><div class="h3d-emoji">🌱</div><h3>Preparando la granja 3D…</h3>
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !lowEnd;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  root.insertBefore(renderer.domElement, hud);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.sky);
  scene.fog = new THREE.Fog(COLORS.sky, 30, 70);

  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 150);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.1;
  controls.enablePan = false;
  controls.minPolarAngle = 0.3;
  controls.maxPolarAngle = Math.PI / 2.3;

  // ── Luces (el sol sigue al personaje para que las sombras alcancen) ──
  scene.add(new THREE.HemisphereLight(0xffffff, 0x5d7a3a, 1.6));
  const sun = new THREE.DirectionalLight(0xfff3d6, 2.2);
  sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 40 });
  sun.shadow.bias = -0.0015;
  scene.add(sun);
  scene.add(sun.target);
  const SUN_OFFSET = new THREE.Vector3(8, 14, 6);

  // ── Carga de modelos ──
  const loader = new THREE.GLTFLoader();
  loader.setMeshoptDecoder(THREE.MeshoptDecoder);
  let loaded = 0;
  const protos = {};
  try {
    await Promise.all(MODEL_FILES.map(async (name) => {
      const gltf = await loader.loadAsync(`${MODEL_BASE}${name}.glb?v=83`);
      toLambert(gltf.scene);
      protos[name] = makePrototype(gltf.scene, { uprightLongest: name === "carrot" });
      loaded++;
      if (progressBar) progressBar.style.width = `${Math.round(loaded / MODEL_FILES.length * 100)}%`;
    }));
  } catch (err) {
    console.error("[Huerta 3D] Error cargando modelos:", err);
    if (!(opts.signal && opts.signal.aborted)) {
      showNotice({
        emoji: "📶", title: "No se pudo cargar la granja 3D",
        text: "Revisa tu conexión e inténtalo de nuevo, o sigue en la Granja 2.5D.",
        primary: { label: "Volver a la Granja 2.5D", action: fallbackAction }
      });
    }
    return { update() {}, setActive() {}, dispose() { renderer.dispose(); container.innerHTML = ""; } };
  }

  // Si el usuario salió de la pestaña mientras cargaba, no seguir
  if (opts.signal && opts.signal.aborted) {
    renderer.dispose();
    renderer.forceContextLoss?.();
    container.innerHTML = "";
    return null;
  }

  const animated = []; // { obj, kind, phase, baseY }

  // ══════════════════ MUNDO EXTERIOR ══════════════════
  const world = new THREE.Group();
  scene.add(world);

  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48), lambert(COLORS.grass));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  world.add(ground);
  const farmGrass = new THREE.Mesh(new THREE.PlaneGeometry(FARM_HALF * 2, FARM_HALF * 2), lambert(COLORS.grassDark));
  farmGrass.rotation.x = -Math.PI / 2;
  farmGrass.position.y = 0.005;
  farmGrass.receiveShadow = true;
  world.add(farmGrass);

  // Edificios: posición, tamaño (para chocar), puerta y a qué lleva
  const BUILDINGS = [
    { id: "colegio", kind: "vivero", icon: "🏫", name: "Vivero del colegio", x: -7, z: -6, w: 9, d: 7, h: 3.6 },
    { id: "individual", kind: "vivero", icon: "🙋", name: "Mi vivero", x: 7, z: -6, w: 7, d: 6, h: 3.2 },
    { id: "compost", kind: "locked", icon: "🍂", name: "Compostera", x: -10, z: 6, w: 4, d: 1.6, h: 1.2, lockedText: "🔒 Se abre en el nivel 5", needLevel: 5, openText: "🍂 ¡Compostera abierta! Muy pronto aquí prepararás abono" },
    { id: "market", kind: "locked", icon: "🧺", name: "Mercado verde", x: 10, z: 6, w: 3.4, d: 1.8, h: 2.6, lockedText: "🔒 Se abre en el nivel 10", needLevel: 10, openText: "🧺 ¡Mercado abierto! Muy pronto aquí cambiarás semillas y cosechas" },
    { id: "biblioteca", kind: "biblioteca", icon: "📚", name: "Biblioteca verde", x: 0, z: -12.3, w: 5.4, d: 3.6, h: 3.6 }
  ];
  const tapTargets = []; // mallas invisibles para saber qué edificio se tocó

  BUILDINGS.forEach((b) => {
    let mesh;
    if (b.kind === "vivero") mesh = makeGreenhouse(b.w, b.d, b.h, { accent: b.id === "individual" ? 0x1e88e5 : 0x2e7d32 });
    else if (b.kind === "biblioteca") mesh = makeLibrary(b.w, b.d, b.h);
    else if (b.id === "compost") mesh = makeCompost();
    else mesh = makeMarket();
    mesh.position.set(b.x, 0, b.z);
    world.add(mesh);
    b.door = new THREE.Vector3(b.x, 0, b.z + b.d / 2 + 0.9);
    b.box = { x1: b.x - b.w / 2 - PLAYER_RADIUS, x2: b.x + b.w / 2 + PLAYER_RADIUS, z1: b.z - b.d / 2 - PLAYER_RADIUS, z2: b.z + b.d / 2 + PLAYER_RADIUS };

    const sign = makeLabel(`${b.icon} ${b.name}`, b.kind === "locked" ? b.lockedText : null, { accent: b.kind === "locked" ? "#78909c" : "#2e7d32", width: 2.6 });
    sign.position.set(b.x, b.h + 0.9, b.z + b.d / 2);
    world.add(sign);
    b.sign = sign;

    const hit = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h + 0.5, b.d), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.ownGeometry = true;
    hit.position.set(b.x, (b.h + 0.5) / 2, b.z);
    hit.userData.building = b;
    world.add(hit);
    tapTargets.push(hit);
  });

  // Caminos de tierra: entrada → plaza → cada puerta
  const pathMat = lambert(COLORS.path);
  function addPath(ax, az, bx, bz, width = 1.6) {
    const len = Math.hypot(bx - ax, bz - az);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(width, len + width * 0.6), pathMat);
    p.userData.ownGeometry = true;
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = -Math.atan2(bx - ax, bz - az);
    p.position.set((ax + bx) / 2, 0.02, (az + bz) / 2);
    p.receiveShadow = true;
    world.add(p);
  }
  // Trazado en cuadrícula: una avenida de la entrada a la biblioteca y dos calles
  // que la cruzan; de cada calle sale un ramal corto hasta la puerta de cada edificio.
  const byId = Object.fromEntries(BUILDINGS.map((b) => [b.id, b]));
  const front = (b) => b.z + b.d / 2;           // fachada donde está la puerta
  const VIVERO_ST = -0.9;                        // calle de los viveros
  const SERVICE_ST = 8.2;                        // calle de la compostera y el mercado
  const lib = byId.biblioteca;
  addPath(0, FARM_HALF + 2, 0, front(lib), 2);   // avenida principal
  addPath(byId.colegio.x, VIVERO_ST, byId.individual.x, VIVERO_ST, 1.8);
  addPath(byId.compost.x, SERVICE_ST, byId.market.x, SERVICE_ST, 1.6);
  [byId.colegio, byId.individual].forEach((b) => addPath(b.x, VIVERO_ST, b.x, front(b), 1.5));
  [byId.compost, byId.market].forEach((b) => addPath(b.x, SERVICE_ST, b.x, front(b), 1.3));
  // Plazoleta donde se cruzan la avenida y la calle de los viveros
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(2, 28), pathMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(0, 0.025, VIVERO_ST);
  world.add(plaza);

  // Cerca alrededor de la granja, con entrada al sur
  const fenceGroup = new THREE.Group();
  const fa = protos.fence.userData.aspect;
  const fenceH = 0.7;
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
  const F = FARM_HALF;
  addFenceLine(-F, -F, F, -F);
  addFenceLine(-F, F, -1.6, F);
  addFenceLine(1.6, F, F, F);
  addFenceLine(-F, -F, -F, F);
  // La compostera y el mercado se abren al llegar a su nivel (el letrero cambia)
  function applyLevel(level) {
    BUILDINGS.forEach((b) => {
      if (!b.needLevel || b.open || (level || 1) < b.needLevel) return;
      b.open = true;
      world.remove(b.sign);
      disposeSprites(b.sign);
      b.sign = makeLabel(`${b.icon} ${b.name}`, "✅ Abierta · muy pronto", { accent: "#2e7d32", width: 2.6 });
      b.sign.position.set(b.x, b.h + 0.9, b.z + b.d / 2);
      world.add(b.sign);
    });
  }
  applyLevel(state.level);

  addFenceLine(F, -F, F, F);
  world.add(fenceGroup);

  // Árboles dentro y fuera de la cerca (lejos de edificios y caminos)
  const treeSpots = [
    [-13, -13, 1.1], [-5, -13.8, 0.9], [13, -12, 1.2], [-13.5, 1, 1], [13.5, 0, 0.95],
    [-4.5, 11.3, 0.8], [5, 11.8, 0.9], [-13, 13, 1], [13, 13.5, 1.1],
    [-22, -8, 1.6], [21, -14, 1.8], [-20, 12, 1.5], [24, 6, 1.7], [-6, -22, 1.6], [8, -21, 1.9], [-15, 22, 1.4], [16, 21, 1.5]
  ];
  const treeBoxes = [];
  const innerTrees = []; // los de adentro de la cerca se vuelven frutales al cargar el modelo
  treeSpots.forEach(([x, z, s], i) => {
    const t = makeTree(s);
    t.position.set(x, 0, z);
    t.rotation.y = i * 1.3;
    world.add(t);
    const anim = { obj: t, kind: "tree", phase: i };
    animated.push(anim);
    if (Math.abs(x) < F && Math.abs(z) < F) innerTrees.push({ x, z, s, anim });
    const r = 0.35 * s + PLAYER_RADIUS;
    treeBoxes.push({ x1: x - r, x2: x + r, z1: z - r, z2: z + r });
  });

  // ── Animales que andan por la granja ──
  // Caminan a un punto al azar dentro de la cerca, sin meterse a los edificios ni a los árboles,
  // y a ratos se quedan quietos (las vacas pastan, las gallinas picotean, los gatos se sientan).
  const critters = [];
  const blockedBoxes = BUILDINGS.map((b) => ({ x1: b.x - b.w / 2 - 0.7, x2: b.x + b.w / 2 + 0.7, z1: b.z - b.d / 2 - 0.7, z2: b.z + b.d / 2 + 0.7 }))
    .concat(treeBoxes.map((tb) => ({ x1: tb.x1 - 0.3, x2: tb.x2 + 0.3, z1: tb.z1 - 0.3, z2: tb.z2 + 0.3 })));
  const freeSpot = (x, z) => Math.abs(x) < F - 1.3 && Math.abs(z) < F - 1.3 && !blockedBoxes.some((bx) => x > bx.x1 && x < bx.x2 && z > bx.z1 && z < bx.z2);
  function randomSpot(cx, cz, radius) {
    for (let i = 0; i < 30; i++) {
      const x = cx + (Math.random() * 2 - 1) * radius;
      const z = cz + (Math.random() * 2 - 1) * radius;
      if (freeSpot(x, z)) return new THREE.Vector3(x, 0, z);
    }
    return null;
  }
  const species = {
    cow: { make: () => makeCow(), speed: 0.55, step: 4, home: [-8, 11, 6], pause: [3, 8] },
    chicken: { make: (i) => makeChicken(i === 0), speed: 0.9, step: 11, home: [-8, 4, 5], pause: [1, 3] },
    cat: { make: (i) => makeCat(i === 0 ? 0xff9800 : 0x616161), speed: 0.8, step: 7, home: [3, 3, 11], pause: [2, 7] },
    chick: { speed: 0.7, step: 3, home: [-8, 4, 5], pause: [1, 3] },
    pigeon: { speed: 0.5, step: 4, home: [0, 1.5, 4], pause: [1, 4] }
  };
  const herd = lowEnd ? { cow: 2, chicken: 4, cat: 1 } : { cow: 3, chicken: 6, cat: 2 };
  Object.entries(herd).forEach(([kind, n]) => {
    const sp = species[kind];
    for (let i = 0; i < n; i++) {
      const home = kind === "cow" && i === 2 ? [9, 11, 4] : sp.home; // una vaca pasta al otro lado
      const start = randomSpot(home[0], home[1], home[2]) || new THREE.Vector3(home[0], 0, home[1]);
      const a = sp.make(i);
      a.position.copy(start);
      a.rotation.y = Math.random() * Math.PI * 2;
      world.add(a);
      critters.push({ obj: a, kind, sp, home, target: null, wait: Math.random() * 3, phase: Math.random() * 10 });
    }
  });

  // Aves que vuelan en círculos sobre la granja
  const birds = [];
  const birdColors = [0x37474f, 0x5d4037, 0x1565c0, 0x455a64];
  for (let i = 0; i < (lowEnd ? 2 : 4); i++) {
    const b = makeBird(birdColors[i % birdColors.length]);
    world.add(b);
    birds.push({ obj: b, r: 7 + i * 2.5, h: 6.5 + (i % 2) * 1.5, speed: (0.25 + i * 0.05) * (i % 2 ? -1 : 1), ang: i * 1.7, cx: (i % 2 ? 3 : -3), cz: -2 + i });
  }

  // Moscas zumbando sobre la compostera y el mercado
  const flies = [];
  [["compost", lowEnd ? 3 : 5], ["market", lowEnd ? 2 : 4]].forEach(([id, n]) => {
    const b = BUILDINGS.find((x) => x.id === id);
    for (let i = 0; i < n; i++) {
      const fl = makeFly();
      fl.scale.setScalar(1.5);
      world.add(fl);
      flies.push({ obj: fl, cx: b.x, cz: b.z, y: (id === "compost" ? 1.2 : 2.2) + Math.random() * 0.6, r: 0.6 + Math.random() * 0.9, seed: Math.random() * 100, speed: 1.6 + Math.random() * 1.4 });
    }
  });

  // ── Frutales, flores, mariposas y abejas ──
  // Árbol, flor y abeja: modelos de Quaternius (CC0; ver CREDITOS.txt). Las frutas y las
  // mariposas se hacen con código. Los árboles de adentro de la cerca pasan a ser frutales
  // cuando llega el modelo; si no carga, se quedan los de siempre.
  const FRUITS = [
    { name: "Manzano", color: 0xe53935, r: 0.12, squash: 0.9 },
    { name: "Naranjo", color: 0xfb8c00, r: 0.13, squash: 1 },
    { name: "Limonero", color: 0xfdd835, r: 0.1, squash: 1.25 },
    { name: "Mango", color: 0xffa000, r: 0.13, squash: 1.3 },
    { name: "Mandarino", color: 0xff6d00, r: 0.1, squash: 0.85 },
    { name: "Guayabo", color: 0xc0ca33, r: 0.11, squash: 1.1 }
  ];
  const PETALS = [0xf06292, 0xab47bc, 0xe53935, 0xffeb3b, 0xfafafa, 0xff7043, 0x42a5f5, 0xec407a];
  const BUTTERFLIES = [["#ff9800", "#fff3e0"], ["#29b6f6", "#e1f5fe"], ["#ffee58", "#212121"], ["#fafafa", "#212121"], ["#ab47bc", "#f3e5f5"], ["#ef5350", "#ffebee"]];
  // Jardines de flores a los lados de la avenida, frente a la biblioteca y junto a los frutales
  const flowerPatches = [[-2.7, 12.6], [2.7, 12.6], [-2.7, 5], [2.7, 5.2], [-4.2, -11.2], [4.2, -11.2], [-12.8, -3.4], [12.8, 3.4]]
    .map(([cx, cz], i) => {
      const n = lowEnd ? 6 : 10;
      const spots = [];
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.85;
        spots.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, s: 0.8 + Math.random() * 0.45, c: PETALS[(i * 3 + (k % 2) * 5) % PETALS.length] });
      }
      return { cx, cz, spots };
    });

  // Mariposas: revolotean sobre su jardín y a ratos se posan en una flor
  const butterflies = [];
  flowerPatches.forEach((p, i) => {
    const n = lowEnd ? 1 : 2;
    for (let k = 0; k < n; k++) {
      const [col, spot] = BUTTERFLIES[(i * 2 + k) % BUTTERFLIES.length];
      const b = makeButterfly(col, spot);
      b.position.set(p.cx, 0.9, p.cz);
      world.add(b);
      butterflies.push({ obj: b, patch: p, target: new THREE.Vector3(p.cx, 1, p.cz), rest: 0, seed: Math.random() * 100 });
    }
  });
  const bees = [];
  const natureTmp = new THREE.Vector3();
  function pickButterflyTarget(bf) {
    const p = bf.patch;
    if (Math.random() < 0.35) {
      const f = p.spots[Math.floor(Math.random() * p.spots.length)];
      bf.target.set(f.x, 0.42 * f.s + 0.03, f.z);
      bf.landing = true;
    } else {
      const a = Math.random() * Math.PI * 2, d = 0.4 + Math.random() * 1.4;
      bf.target.set(p.cx + Math.cos(a) * d, 0.5 + Math.random() * 1.1, p.cz + Math.sin(a) * d);
      bf.landing = false;
    }
  }
  butterflies.forEach(pickButterflyTarget);

  function updateNature(dt, t) {
    for (const bf of butterflies) {
      const o = bf.obj;
      let f;
      if (bf.rest > 0) {
        bf.rest -= dt;
        f = 0.55 + Math.sin(t * 3 + bf.seed) * 0.45; // abre y cierra despacio
        if (bf.rest <= 0) pickButterflyTarget(bf);
      } else {
        natureTmp.subVectors(bf.target, o.position);
        const dist = natureTmp.length();
        if (dist < 0.06) {
          if (bf.landing) bf.rest = 1.5 + Math.random() * 3;
          else pickButterflyTarget(bf);
        } else {
          const step = Math.min(dist, 0.8 * dt);
          natureTmp.multiplyScalar(step / dist);
          o.position.add(natureTmp);
          o.position.y += Math.sin(t * 7 + bf.seed) * 0.006; // vuelo a saltitos
          o.rotation.y = Math.atan2(natureTmp.x, natureTmp.z);
        }
        f = 0.35 + Math.sin(t * 24 + bf.seed) * 0.85;
      }
      for (const w of o.userData.wings) w.rotation.z = w.userData.side * f;
    }
    for (const b of bees) {
      const k = t * b.speed + b.seed;
      const x = b.cx + Math.sin(k) * 0.8 + Math.sin(k * 3.3) * 0.15;
      const z = b.cz + Math.cos(k * 1.4) * 0.7;
      const y = 0.7 + Math.sin(k * 2.2) * 0.2 + Math.sin(t * 40 + b.seed) * 0.01;
      b.obj.rotation.y = Math.atan2(x - b.obj.position.x, z - b.obj.position.z) + b.yaw;
      b.obj.position.set(x, y, z);
    }
  }

  (async () => {
    const load = async (name, height) => {
      const gltf = await loader.loadAsync(`${MODEL_BASE}${name}.glb?v=83`);
      gltf.scene.traverse((o) => { if (o.isMesh && o.material) o.userData.matName = o.material.name; });
      toLambert(gltf.scene);
      gltf.scene.updateMatrixWorld(true);
      const bb = new THREE.Box3().setFromObject(gltf.scene);
      return { scene: gltf.scene, scale: height / ((bb.max.y - bb.min.y) || 1), minY: bb.min.y };
    };
    let tree, flower, bee;
    try {
      [tree, flower, bee] = await Promise.all([load("fruit_tree", 3), load("flower", 0.42), load("bee", 0.2)]);
    } catch (err) {
      console.warn("[Huerta 3D] Sin frutales ni flores:", err);
      return;
    }
    if (disposed) return;

    // Puntos sobre la copa del árbol (se buscan una sola vez con rayos hacia el centro)
    const crown = [];
    tree.scene.traverse((o) => { if (o.isMesh && /green/i.test(o.userData.matName || "")) crown.push(o); });
    const cb = new THREE.Box3();
    crown.forEach((m) => cb.expandByObject(m));
    const center = cb.getCenter(new THREE.Vector3());
    const size = cb.getSize(new THREE.Vector3());
    const ray = new THREE.Raycaster();
    const fruitPoints = [];
    for (let i = 0; i < 40 && fruitPoints.length < 16; i++) {
      const th = Math.random() * Math.PI * 2, ph = 0.35 * Math.PI + Math.random() * 0.45 * Math.PI;
      const dir = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      const origin = center.clone().addScaledVector(dir, Math.max(size.x, size.y, size.z) * 1.5);
      ray.set(origin, dir.clone().negate());
      const hit = ray.intersectObjects(crown, false)[0];
      if (hit) fruitPoints.push(hit.point.clone().addScaledVector(dir, size.y * 0.02));
    }
    const fruitGeo = new THREE.SphereGeometry(1, 8, 6);
    innerTrees.forEach((it, i) => {
      const fruit = FRUITS[i % FRUITS.length];
      const sc = tree.scale * it.s;
      const g = new THREE.Group();
      const inner = tree.scene.clone(true);
      inner.scale.setScalar(sc);
      inner.position.y = -tree.minY * sc;
      g.add(inner);
      const mat = lambert(fruit.color);
      fruitPoints.forEach((p, k) => {
        if (lowEnd && k % 2) return;
        const m = new THREE.Mesh(fruitGeo, mat);
        m.scale.set(fruit.r, fruit.r * fruit.squash, fruit.r);
        m.position.set(p.x * sc, (p.y - tree.minY) * sc, p.z * sc);
        m.castShadow = true;
        g.add(m);
      });
      g.position.set(it.x, 0, it.z);
      g.rotation.y = i * 1.3;
      world.remove(it.anim.obj);
      it.anim.obj = g;
      world.add(g);
    });

    // Flores de colores (el modelo trae pétalos "Cyan": se pintan de otro color)
    const petalMats = new Map();
    flowerPatches.forEach((p) => p.spots.forEach((sp) => {
      const fl = flower.scene.clone(true);
      fl.traverse((o) => {
        if (o.isMesh && o.userData.matName === "Cyan") {
          if (!petalMats.has(sp.c)) petalMats.set(sp.c, lambert(sp.c));
          o.material = petalMats.get(sp.c);
        }
        if (o.isMesh) o.castShadow = false;
      });
      fl.scale.setScalar(flower.scale * sp.s);
      fl.position.set(sp.x, -flower.minY * flower.scale * sp.s, sp.z);
      fl.rotation.y = Math.random() * Math.PI * 2;
      world.add(fl);
    }));

    // Abejas visitando los jardines
    flowerPatches.forEach((p, i) => {
      if (lowEnd && i % 2) return;
      const b = bee.scene.clone(true);
      b.scale.setScalar(bee.scale);
      const holder = new THREE.Group();
      b.position.y = -bee.minY * bee.scale - 0.1;
      holder.add(b);
      world.add(holder);
      bees.push({ obj: holder, cx: p.cx, cz: p.cz, speed: 0.9 + Math.random() * 0.6, seed: Math.random() * 100, yaw: 0 });
    });
  })();

  // ── Animales con modelo animado (Quaternius, CC0; ver CREDITOS.txt) ──
  // Se cargan después de abrir la granja: mientras llegan se ven los de figuras simples,
  // y si no cargan (sin conexión) esos se quedan.
  const ANIMAL_MODELS = {
    cow: { file: "animal_cow", height: 1.6, walk: "Walk", idle: ["Idle", "Eating", "Eating"] },
    chicken: { file: "animal_hen", height: 0.62, walk: "Run", idle: ["Idle", "Idle_Peck", "Idle_Peck"] },
    chick: { file: "animal_chick", height: 0.32, walk: "Run", idle: ["Idle", "Idle_Peck"] },
    cat: { file: "animal_cat", height: 0.55, walk: "Walk", idle: ["Idle", "Idle_Eating"] },
    pigeon: { file: "animal_pigeon", height: 0.38, walk: "Walk", idle: ["Idle", "Idle", "Jump"] }
  };
  const animalProtos = {};
  function modelAnimal(kind) {
    const p = animalProtos[kind];
    const inner = THREE.cloneSkinned(p.scene);
    inner.scale.setScalar(p.scale);
    inner.position.y = -p.minY * p.scale;
    const g = new THREE.Group();
    g.add(inner);
    const mixer = new THREE.AnimationMixer(inner);
    const actions = {};
    p.clips.forEach((clip) => { actions[clip.name] = mixer.clipAction(clip); });
    g.userData = { model: true, mixer, actions, current: null };
    return g;
  }
  function playAction(obj, name) {
    const ud = obj.userData;
    if (ud.current === name || !ud.actions[name]) return;
    const next = ud.actions[name];
    next.reset();
    next.time = Math.random() * next.getClip().duration; // que no se muevan todos iguales
    next.fadeIn(0.25).play();
    if (ud.current && ud.actions[ud.current]) ud.actions[ud.current].fadeOut(0.25);
    ud.current = name;
  }
  (async () => {
    try {
      await Promise.all(Object.entries(ANIMAL_MODELS).map(async ([kind, m]) => {
        const gltf = await loader.loadAsync(`${MODEL_BASE}${m.file}.glb?v=83`);
        toLambert(gltf.scene);
        const bb = new THREE.Box3().setFromObject(gltf.scene);
        const h = bb.max.y - bb.min.y;
        animalProtos[kind] = { scene: gltf.scene, clips: gltf.animations, scale: m.height / (h || 1), minY: bb.min.y };
      }));
    } catch (err) {
      console.warn("[Huerta 3D] Los animales se quedan con figuras simples:", err);
      return;
    }
    if (disposed) return;
    // Cambiar los de figuras simples por los modelos
    critters.forEach((c) => {
      const g = modelAnimal(c.kind);
      g.position.copy(c.obj.position);
      g.rotation.y = c.obj.rotation.y;
      world.remove(c.obj);
      c.obj.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
      world.add(g);
      c.obj = g;
    });
    // Pollitos junto a las gallinas y palomas cerca de la plazoleta
    const extra = lowEnd ? { chick: 2, pigeon: 2 } : { chick: 4, pigeon: 4 };
    Object.entries(extra).forEach(([kind, n]) => {
      const sp = species[kind];
      for (let i = 0; i < n; i++) {
        const start = randomSpot(sp.home[0], sp.home[1], sp.home[2]) || new THREE.Vector3(sp.home[0], 0, sp.home[1]);
        const g = modelAnimal(kind);
        g.position.copy(start);
        g.rotation.y = Math.random() * Math.PI * 2;
        world.add(g);
        critters.push({ obj: g, kind, sp, home: sp.home, target: null, wait: Math.random() * 3, phase: Math.random() * 10 });
      }
    });
  })();

  const tmpV = new THREE.Vector3();
  function updateAnimals(dt, t) {
    updateNature(dt, t);
    for (const c of critters) {
      const { obj, sp, kind } = c;
      const ud = obj.userData;
      let moving = false;
      if (c.wait > 0) {
        c.wait -= dt;
      } else {
        if (!c.target) {
          c.target = randomSpot(obj.position.x, obj.position.z, sp.step)
            || randomSpot(c.home[0], c.home[1], c.home[2]);
          if (!c.target) c.wait = 1;
        }
        if (c.target) {
          tmpV.subVectors(c.target, obj.position);
          tmpV.y = 0;
          const dist = tmpV.length();
          if (dist < 0.15) {
            c.target = null;
            c.wait = sp.pause[0] + Math.random() * (sp.pause[1] - sp.pause[0]);
          } else {
            const step = Math.min(dist, sp.speed * dt);
            tmpV.normalize();
            const nx = obj.position.x + tmpV.x * step;
            const nz = obj.position.z + tmpV.z * step;
            if (freeSpot(nx, nz)) {
              obj.position.x = nx;
              obj.position.z = nz;
              moving = true;
              // Girar suave hacia donde va
              const want = Math.atan2(tmpV.x, tmpV.z);
              let diff = want - obj.rotation.y;
              diff = Math.atan2(Math.sin(diff), Math.cos(diff));
              obj.rotation.y += diff * Math.min(1, dt * 4);
            } else {
              c.target = null;
              c.wait = 0.5;
            }
          }
        }
      }
      if (ud.model) {
        const m = ANIMAL_MODELS[kind];
        if (moving) { playAction(obj, m.walk); c.idleAnim = null; }
        else {
          if (!c.idleAnim) c.idleAnim = m.idle[Math.floor(Math.random() * m.idle.length)];
          playAction(obj, c.idleAnim);
        }
        ud.mixer.update(dt);
        continue;
      }
      c.phase += dt * (moving ? sp.speed * 9 : 0);
      const swing = moving ? Math.sin(c.phase) * (kind === "cow" ? 0.35 : 0.6) : 0;
      ud.legs.forEach((l, i) => { l.rotation.x = (i % 2 === 0 ? swing : -swing) * (i >= 2 ? -1 : 1); });
      // Quietos: la vaca pasta, la gallina picotea, el gato menea la cola
      if (kind === "cow") {
        ud.head.position.y = ud.headBaseY - (moving ? 0 : 0.35);
        ud.head.rotation.x = moving ? 0 : 0.6;
        ud.tail.rotation.z = Math.sin(t * 2 + c.phase) * 0.3;
      } else if (kind === "chicken") {
        const peck = !moving && Math.sin(t * 7 + c.phase * 3) > 0.6;
        ud.head.rotation.x = peck ? 0.9 : 0;
        ud.head.position.y = ud.headBaseY - (peck ? 0.08 : 0);
        obj.position.y = moving ? Math.abs(Math.sin(c.phase * 2)) * 0.03 : 0;
      } else if (kind === "cat") {
        ud.tail.rotation.z = Math.sin(t * 3 + c.phase) * 0.4;
        ud.head.rotation.y = moving ? 0 : Math.sin(t * 0.7 + c.phase) * 0.5;
      }
    }
    for (const b of birds) {
      b.ang += b.speed * dt;
      const x = b.cx + Math.cos(b.ang) * b.r;
      const z = b.cz + Math.sin(b.ang) * b.r;
      b.obj.position.set(x, b.h + Math.sin(t * 1.3 + b.r) * 0.4, z);
      // Mira hacia donde vuela (tangente del círculo)
      b.obj.rotation.y = Math.atan2(-Math.sin(b.ang) * Math.sign(b.speed), Math.cos(b.ang) * Math.sign(b.speed));
      const flap = Math.sin(t * 9 + b.r) * 0.7;
      b.obj.userData.wings[0].rotation.z = flap;
      b.obj.userData.wings[1].rotation.z = -flap;
    }
    for (const fl of flies) {
      const k = t * fl.speed + fl.seed;
      const x = fl.cx + Math.sin(k) * fl.r + Math.sin(k * 2.7) * 0.25;
      const z = fl.cz + Math.cos(k * 1.3) * fl.r * 0.7 + Math.cos(k * 3.1) * 0.2;
      const y = fl.y + Math.sin(k * 2.1) * 0.3;
      fl.obj.rotation.y = Math.atan2(x - fl.obj.position.x, z - fl.obj.position.z);
      fl.obj.position.set(x, y, z);
      const buzz = Math.sin(t * 60 + fl.seed) * 0.9;
      fl.obj.userData.wings[0].rotation.z = buzz;
      fl.obj.userData.wings[1].rotation.z = -buzz;
    }
  }

  // Nubes que pasan
  const clouds = new THREE.Group();
  const cloudMat = lambert(0xffffff);
  const puff = new THREE.SphereGeometry(1, 10, 8);
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const m = new THREE.Mesh(puff, cloudMat);
      m.position.set(j * 1.3 - 1.3, Math.sin(j) * 0.25, 0);
      m.scale.setScalar(j === 1 ? 1.3 : 0.95);
      c.add(m);
    }
    c.position.set(-40 + i * 15, 13 + (i % 2) * 2, -25 + (i % 3) * 14);
    c.userData.speed = 0.4 + (i % 3) * 0.15;
    clouds.add(c);
  }
  scene.add(clouds);

  // Marcador del destino al tocar el suelo
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.4, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  scene.add(marker);

  // ── Personaje ──
  const player = makeFarmer();
  player.position.copy(SPAWN);
  player.rotation.y = Math.PI;
  scene.add(player);
  let nameTag = null;
  let shownName = null;
  // El nombre puede llegar después (cuando carga la sesión): se rehace el letrero
  function setNameTag(name) {
    if (name === shownName) return;
    shownName = name;
    if (nameTag) { player.remove(nameTag); nameTag.material.map?.dispose(); nameTag.material.dispose(); }
    nameTag = makeLabel(`👩‍🌾 ${name}`, null, { width: 1.5 });
    nameTag.position.set(0, 2.2, 0);
    nameTag.scale.multiplyScalar(0.8);
    player.add(nameTag);
  }
  setNameTag(currentState.playerName || "Tú");

  let walkTarget = null;     // Vector3 a donde camina
  let walkGoal = null;       // edificio al que va (para ofrecer "Entrar" al llegar)
  let walkPhase = 0;

  // ══════════════════ INTERIOR DE LOS VIVEROS ══════════════════
  const interior = new THREE.Group();
  interior.position.copy(INTERIOR_ORIGIN);
  interior.visible = false;
  scene.add(interior);

  const inFloor = new THREE.Mesh(new THREE.PlaneGeometry(INTERIOR.w, INTERIOR.d), lambert(COLORS.floor));
  inFloor.rotation.x = -Math.PI / 2;
  inFloor.receiveShadow = true;
  interior.add(inFloor);
  // Paredes y techo de vidrio vistos desde adentro (con armazón)
  const inGlass = lambert(COLORS.glass, { transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(INTERIOR.w, INTERIOR.h, INTERIOR.d), inGlass);
  shell.position.y = INTERIOR.h / 2;
  interior.add(shell);
  // Armazón solo en el fondo y los lados: la pared de adelante y el techo quedan
  // limpios para que la cámara mire las camas sin vigas atravesadas
  for (let i = 0; i <= 4; i++) {
    const p = box(0.1, INTERIOR.h, 0.1, COLORS.frame);
    p.position.set(-INTERIOR.w / 2 + (INTERIOR.w * i) / 4, INTERIOR.h / 2, -INTERIOR.d / 2);
    interior.add(p);
  }
  for (const sx of [-1, 1]) for (let i = 1; i < 4; i++) {
    const p = box(0.1, INTERIOR.h, 0.1, COLORS.frame);
    p.position.set(sx * INTERIOR.w / 2, INTERIOR.h / 2, -INTERIOR.d / 2 + (INTERIOR.d * i) / 4);
    interior.add(p);
  }
  const topBeam = box(INTERIOR.w, 0.1, 0.1, COLORS.frame);
  topBeam.position.set(0, INTERIOR.h, -INTERIOR.d / 2);
  interior.add(topBeam);
  // Mesa con macetas y regadera junto a la pared del fondo
  const table = box(2.4, 0.08, 0.7, COLORS.wood);
  table.position.set(-INTERIOR.w / 2 + 1.6, 0.85, -INTERIOR.d / 2 + 0.6);
  interior.add(table);
  for (const sx of [-1, 1]) {
    const leg = box(0.08, 0.85, 0.6, COLORS.woodDark);
    leg.position.set(table.position.x + sx * 1.1, 0.42, table.position.z);
    interior.add(leg);
  }
  for (let i = 0; i < 4; i++) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.2, 10), lambert(0xd84315));
    pot.position.set(table.position.x - 0.9 + i * 0.6, 0.99, table.position.z);
    interior.add(pot);
    const sp = instance(protos.smallplant, 0.25);
    sp.position.set(pot.position.x, 1.08, pot.position.z);
    interior.add(sp);
  }
  // Puerta (por donde se sale)
  const inDoor = box(1.3, 2.1, 0.12, COLORS.wood);
  inDoor.position.set(-INTERIOR.w / 2 + 1.1, 1.05, INTERIOR.d / 2);
  interior.add(inDoor);

  const libraryRoom = new THREE.Group();
  libraryRoom.position.copy(LIBRARY_ORIGIN);
  libraryRoom.visible = false;
  scene.add(libraryRoom);
  const libTargets = [];
  {
    const L = LIBRARY_ROOM;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(L.w, L.d), lambert(0xa1765a));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    libraryRoom.add(floor);
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28), lambert(0x2e7d32));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.01, 0.6);
    libraryRoom.add(rug);
    const backWall = box(L.w, L.h, 0.15, 0xf3e5c5);
    backWall.position.set(0, L.h / 2, -L.d / 2);
    libraryRoom.add(backWall);
    for (const sx of [-1, 1]) {
      const side = box(0.15, L.h, L.d, 0xead7b0);
      side.position.set(sx * L.w / 2, L.h / 2, 0);
      libraryRoom.add(side);
    }
    // Estantes llenos de libros: cada uno es una sección del libro y tiene su letrero
    [[-2.7, -L.d / 2 + 0.3, 0, "bitacora", "📋 Bitácora"], [0, -L.d / 2 + 0.3, 0, "plantas", "🌱 Plantas"], [2.7, -L.d / 2 + 0.3, 0, "abonos", "🧪 Abonos"],
      [-L.w / 2 + 0.3, -0.6, Math.PI / 2, "aliados", "🐞 Animales aliados"], [L.w / 2 - 0.3, -0.6, -Math.PI / 2, "remedios", "🛡️ Plagas y remedios"]]
      .forEach(([x, z, ry, tab, title]) => {
        const sh = makeBookshelf(2.3, 2.5);
        sh.position.set(x, 0, z);
        sh.rotation.y = ry;
        libraryRoom.add(sh);
        const hit = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.5, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
        hit.userData.ownGeometry = true;
        hit.position.set(x, 1.25, z);
        hit.rotation.y = ry;
        hit.userData.bookTab = tab;
        libraryRoom.add(hit);
        libTargets.push(hit);
        const sign = makeLabel(title, null, { accent: "#6d4c41", width: ry ? 1.7 : 2.1 });
        sign.position.set(x + Math.sin(ry) * (ry ? 1 : 0.55), 2.75, z + Math.cos(ry) * 0.55);
        libraryRoom.add(sign);
      });
    // Mesa de lectura con el libro abierto, una lámpara y un globo terráqueo
    const table = box(2, 0.1, 1, COLORS.wood);
    table.position.set(0, 0.78, 0.6);
    libraryRoom.add(table);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = box(0.08, 0.78, 0.08, COLORS.woodDark);
      leg.position.set(sx * 0.9, 0.39, 0.6 + sz * 0.42);
      libraryRoom.add(leg);
    }
    const pageL = box(0.5, 0.04, 0.36, 0xfffde7);
    pageL.position.set(-0.26, 0.86, 0.6);
    pageL.rotation.z = 0.12;
    libraryRoom.add(pageL);
    const pageR = pageL.clone();
    pageR.position.x = 0.26;
    pageR.rotation.z = -0.12;
    libraryRoom.add(pageR);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), lambert(0x42a5f5));
    globe.position.set(0.75, 1.1, 0.5);
    libraryRoom.add(globe);
    const globeLand = new THREE.Mesh(new THREE.SphereGeometry(0.205, 8, 6), lambert(0x66bb6a, { wireframe: true }));
    globeLand.position.copy(globe.position);
    libraryRoom.add(globeLand);
    animated.push({ obj: globeLand, kind: "spin" });
    const stand = box(0.06, 0.22, 0.06, COLORS.woodDark);
    stand.position.set(0.75, 0.95, 0.5);
    libraryRoom.add(stand);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.35, 12), lambert(0xd84315));
    pot.position.set(-L.w / 2 + 0.6, 0.17, L.d / 2 - 1.2);
    libraryRoom.add(pot);
    const ficus = instance(protos.smallplant, 0.7);
    ficus.position.set(pot.position.x, 0.33, pot.position.z);
    libraryRoom.add(ficus);
    const tableHit = new THREE.Mesh(new THREE.BoxGeometry(2, 0.9, 1), new THREE.MeshBasicMaterial({ visible: false }));
    tableHit.userData.ownGeometry = true;
    tableHit.position.set(0, 0.45, 0.6);
    tableHit.userData.quiz = true;
    libraryRoom.add(tableHit);
    libTargets.push(tableHit);
    const quizSign = makeLabel("🧠 Pon a prueba", "tus conocimientos", { accent: "#2e7d32", width: 1.9 });
    quizSign.position.set(0, 1.75, 0.6);
    libraryRoom.add(quizSign);
  }
  const libraryPlayerSpot = new THREE.Vector3(-1.4, 0, LIBRARY_ROOM.d / 2 - 1.2).add(LIBRARY_ORIGIN);

  const bedsGroup = new THREE.Group();
  bedsGroup.position.z = -0.4;
  interior.add(bedsGroup);
  const insidePlayerSpot = new THREE.Vector3(-INTERIOR.w / 2 + 1.1, 0, INTERIOR.d / 2 - 1.2).add(INTERIOR_ORIGIN); // junto a la puerta, a un lado para no tapar las camas
  let insideId = null; // "colegio" | "individual" | null (afuera)

  // ── Camas y plantas (igual que en la etapa 1) ──
  const totalW = COLS * BED_W + (COLS - 1) * GAP_X;
  const totalD = 2 * BED_D + GAP_Z;
  function bedCenter(index) {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    return new THREE.Vector3(-totalW / 2 + BED_W / 2 + col * (BED_W + GAP_X), 0, -totalD / 2 + BED_D / 2 + row * (BED_D + GAP_Z));
  }

  function buildPlant(crop) {
    const n = crop.stageCount || 3;
    const tier = crop.isReady ? "ready" : (crop.stageIndex <= 0 ? "sprout" : (crop.stageIndex >= n - 1 ? "mature" : "growing"));
    const gr = Math.max(0.05, Math.min(1, crop.progress || 0));
    const grow = (a, b) => a + (b - a) * gr;
    const plant = new THREE.Group();
    const id = crop.cropTypeId;
    // Tamaños = lado más grande del modelo, en metros (una cama mide 2 × 1.3)
    if (tier === "sprout") {
      plant.add(instance(protos.smallplant, grow(0.16, 0.26)));
    } else if (id === "lechuga") {
      plant.add(instance(protos.lettuce, tier === "growing" ? grow(0.24, 0.42) : (tier === "ready" ? 0.52 : 0.48)));
    } else if (id === "rabano") {
      if (tier === "growing") plant.add(instance(protos.smallplant, grow(0.26, 0.4)));
      else {
        const r = instance(protos.radish, tier === "ready" ? 0.5 : 0.42);
        r.position.y = -0.12;
        plant.add(r);
      }
    } else if (id === "zanahoria") {
      plant.add(instance(protos.smallplant, tier === "growing" ? grow(0.28, 0.42) : 0.44));
      if (tier !== "growing") {
        const c = instance(protos.carrot, tier === "ready" ? 0.8 : 0.7);
        c.position.y = -c.scale.y * 0.5;
        plant.add(c);
      }
    } else if (id === "tomate") {
      const bush = instance(protos.berries, tier === "growing" ? grow(0.42, 0.68) : (tier === "ready" ? 0.85 : 0.78));
      const flowering = (crop.stageName || "").toLowerCase().includes("flor");
      const berryColor = tier === "ready" ? COLORS.tomatoRipe : tier === "mature" ? COLORS.tomatoUnripe : flowering ? COLORS.flower : COLORS.leaf;
      setMaterialColor(bush, "Berry", berryColor);
      plant.add(bush);
      if (tier === "ready") {
        const t = instance(protos.tomato, 0.16);
        t.position.set(0.18, 0, 0.12);
        plant.add(t);
      }
    } else {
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

  const bedAnimated = [];
  const bedTargets = [];
  let currentBeds = [];
  let selectedBed = null; // índice de la cama con el panel abierto
  const selectRing = new THREE.Mesh(new THREE.RingGeometry(0.98, 1.08, 4, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }));
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.rotation.z = Math.PI / 4;
  selectRing.scale.set(BED_W * 0.78, BED_D * 0.78, 1);
  selectRing.visible = false;
  interior.add(selectRing);

  function buildBeds(beds) {
    disposeSprites(bedsGroup);
    bedsGroup.clear();
    bedAnimated.length = 0;
    bedTargets.length = 0;
    currentBeds = beds || [];
    (beds || []).forEach((bed) => {
      const bedGroup = new THREE.Group();
      bedGroup.position.copy(bedCenter(bed.index));
      const hit = new THREE.Mesh(new THREE.BoxGeometry(BED_W, 0.9, BED_D + 0.5), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData.ownGeometry = true;
      hit.userData.bedIndex = bed.index;
      hit.position.set(0, 0.45, 0.2);
      bedGroup.add(hit);
      bedTargets.push(hit);
      bedGroup.userData.bedIndex = bed.index;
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
          bedAnimated.push({ obj: p, kind: crop.isReady ? "ready" : "sway", phase: bed.index * 1.7 + i, baseY: p.position.y });
        });
        if (crop.isReady) {
          const ring = new THREE.Mesh(new THREE.RingGeometry(BED_W * 0.55, BED_W * 0.62, 40),
            new THREE.MeshBasicMaterial({ color: COLORS.readyRing, transparent: true, opacity: 0.7, depthWrite: false }));
          ring.userData.ownGeometry = true;
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 0.03;
          ring.scale.z = BED_D / BED_W;
          bedGroup.add(ring);
          bedAnimated.push({ obj: ring, kind: "pulse", phase: bed.index });
        }
        const bubbleEmoji = crop.isReady ? "🧺" : crop.needsWater ? "💧" : crop.needsFert ? "🍃" : null;
        if (bubbleEmoji) {
          const b = makeBubble(bubbleEmoji);
          b.position.set(BED_W / 2 - 0.1, 0.7, 0);
          bedGroup.add(b);
          bedAnimated.push({ obj: b, kind: "bob", phase: bed.index, baseY: b.position.y });
        }
        const label = makeLabel(`${crop.icon || "🌱"} ${crop.name}`,
          `${crop.isReady ? "¡Lista para cosechar!" : crop.stageName} · día ${crop.dayNumber}/${crop.totalDays}`,
          { accent: crop.isReady ? "#f9a825" : "#2e7d32" });
        label.position.set(0, 0.42, BED_D / 2 + 0.22);
        bedGroup.add(label);
      } else {
        const label = bed.isLocked ? makeLabel("🔒 Cama bloqueada", null, { accent: "#78909c" })
          : makeLabel(`Cama ${bed.index + 1} libre`, "Siembra desde la Granja 2.5D", { accent: "#8d6e63" });
        label.position.set(0, 0.42, BED_D / 2 + 0.22);
        label.scale.multiplyScalar(0.85);
        bedGroup.add(label);
      }
      bedsGroup.add(bedGroup);
    });
    // Si había una cama abierta, actualizar su panel con los datos nuevos
    if (selectedBed !== null) {
      const b = currentBeds.find((x) => x.index === selectedBed);
      if (b && b.crop) renderBedPanel(b); else closeBedPanel();
    }
  }

  // Punto del interior (coordenadas del mundo) frente a una cama
  function bedWorldPos(index, dz = 0) {
    const c = bedCenter(index);
    return new THREE.Vector3(c.x, 0, c.z + bedsGroup.position.z + dz).add(INTERIOR_ORIGIN);
  }

  // ── Panel de la cama: regar, abonar, cosechar ──
  let actionRunning = false;
  function closeBedPanel() {
    selectedBed = null;
    selectRing.visible = false;
    bedPanel.style.display = "none";
  }

  function renderBedPanel(bed) {
    const c = bed.crop;
    selectedBed = bed.index;
    const p = bedWorldPos(bed.index).sub(INTERIOR_ORIGIN);
    selectRing.position.set(p.x, 0.04, p.z);
    selectRing.visible = true;
    const btn = (action, emoji, caption, due) =>
      `<button class="h3d-act ${due ? "due" : "wait"}" data-action="${action}"><span class="h3d-act-emoji">${emoji}</span>${caption}</button>`;
    bedPanel.innerHTML = `
      <div class="h3d-panel-head">
        <span class="h3d-panel-title">${c.icon || "🌱"} ${c.name}</span>
        <button class="h3d-panel-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="h3d-panel-sub">${c.canHarvest ? "¡Lista para cosechar!" : c.stageName} · día ${c.dayNumber}/${c.totalDays}</div>
      <div class="h3d-panel-actions">
        ${btn("riego", "💧", "Regar · " + c.waterCaption, c.waterCaption === "¡Ya!")}
        ${btn("fertilizacion", "🍃", "Abonar · " + c.fertCaption, c.fertCaption === "¡Ya!")}
        ${btn("cosecha", "🧺", "Cosechar · " + c.harvestCaption, c.canHarvest)}
      </div>`;
    bedPanel.style.display = "block";
    bedPanel.querySelector(".h3d-panel-close").addEventListener("click", closeBedPanel);
    bedPanel.querySelectorAll(".h3d-act").forEach((b) => b.addEventListener("click", () => {
      const action = b.dataset.action;
      if (action === "cosecha" && c.canHarvest) showHarvestStepper(bed);
      else doBedAction(bed, action, 1);
    }));
  }

  // Panel de siembra: elegir semilla y cuántas plantas
  function renderPlantPanel(bed) {
    selectedBed = bed.index;
    const p = bedWorldPos(bed.index).sub(INTERIOR_ORIGIN);
    selectRing.position.set(p.x, 0.04, p.z);
    selectRing.visible = true;
    const seeds = currentState.catalog || [];
    bedPanel.innerHTML = `
      <div class="h3d-panel-head">
        <span class="h3d-panel-title">🌱 Sembrar en la cama ${bed.index + 1}</span>
        <button class="h3d-panel-close" aria-label="Cerrar">✕</button>
      </div>
      <div class="h3d-panel-sub">${escapeHtml(bed.plotName || "Cama libre")} · elige la semilla</div>
      ${seeds.length ? `<div class="h3d-seeds">${seeds.map((s) => `
        <button class="h3d-seed" data-seed="${escapeHtml(s.id)}"><span class="h3d-seed-icon">${escapeHtml(s.icon)}</span>${escapeHtml(s.name)}
          <small>🧺 ~${Math.round(s.daysToHarvest / 7)} sem · 💧 c/${s.wateringIntervalDays}d</small></button>`).join("")}</div>`
        : "<p>Cargando semillas… vuelve a tocar la cama en un momento.</p>"}`;
    bedPanel.style.display = "block";
    bedPanel.querySelector(".h3d-panel-close").addEventListener("click", closeBedPanel);
    bedPanel.querySelectorAll(".h3d-seed").forEach((btn) => btn.addEventListener("click", () => {
      const seed = seeds.find((s) => s.id === btn.dataset.seed);
      if (seed) showSowStepper(bed, seed);
    }));
  }

  function showSowStepper(bed, seed) {
    let qty = Math.max(1, seed.lastSown || 4);
    bedPanel.querySelectorAll(".h3d-seed").forEach((b) => b.classList.toggle("chosen", b.dataset.seed === seed.id));
    bedPanel.querySelector(".h3d-stepper")?.remove();
    const step = document.createElement("div");
    step.className = "h3d-stepper";
    step.style.marginTop = "10px";
    step.innerHTML = `<span class="h3d-stepper-label">${escapeHtml(seed.icon)} ${escapeHtml(seed.name)}: ¿cuántas plantas vas a sembrar?</span>
      <button class="h3d-step" data-step="-1">−</button><strong class="h3d-qty">${qty}</strong>
      <button class="h3d-step" data-step="1">+</button>
      <button class="h3d-harvest-go" style="background:#43a047;color:#fff">🌱 Sembrar</button>`;
    bedPanel.appendChild(step);
    step.querySelectorAll(".h3d-step").forEach((s) => s.addEventListener("click", () => {
      qty = Math.max(1, Math.min(9999, qty + Number(s.dataset.step)));
      step.querySelector(".h3d-qty").textContent = qty;
    }));
    step.querySelector(".h3d-harvest-go").addEventListener("click", () => doPlant(bed, seed, qty));
  }

  async function doPlant(bed, seed, qty) {
    if (actionRunning) return;
    if (!opts.onPlant) { showToast("La siembra no está disponible"); return; }
    if (!bed.plotId) { showToast("Esta cama aún no está lista para sembrar"); return; }
    actionRunning = true;
    bedPanel.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    playBedFx(bed.index, "siembra", seed.icon);
    let res;
    try {
      res = await opts.onPlant(seed.id, bed.plotId, qty);
    } catch (err) {
      res = { ok: false, message: "⚠️ " + err.message };
    }
    actionRunning = false;
    if (disposed) return;
    if (res && res.ok) {
      spawnFloatText(bed.index, `${seed.icon} ${qty} × ${seed.name} · +${res.xp} XP`);
      showToast(`🌱 ¡Sembraste ${seed.name}! Quedó registrado`);
      closeBedPanel();
    } else {
      showToast((res && res.message) || "No se pudo sembrar");
      bedPanel.querySelectorAll("button").forEach((b) => { b.disabled = false; });
    }
  }

  function showHarvestStepper(bed) {
    let qty = Math.max(1, parseInt(bed.crop.quantity, 10) || 1);
    const actions = bedPanel.querySelector(".h3d-panel-actions");
    actions.outerHTML = `<div class="h3d-stepper">
        <span class="h3d-stepper-label">¿Cuántas unidades cosechaste?</span>
        <button class="h3d-step" data-step="-1">−</button><strong class="h3d-qty">${qty}</strong>
        <button class="h3d-step" data-step="1">+</button>
        <button class="h3d-harvest-go">🧺 Cosechar</button>
      </div>`;
    bedPanel.querySelectorAll(".h3d-step").forEach((s) => s.addEventListener("click", () => {
      qty = Math.max(1, qty + Number(s.dataset.step));
      bedPanel.querySelector(".h3d-qty").textContent = qty;
    }));
    bedPanel.querySelector(".h3d-harvest-go").addEventListener("click", () => doBedAction(bed, "cosecha", qty));
  }

  function onBedTapped(index) {
    const bed = currentBeds.find((x) => x.index === index);
    if (!bed) return;
    if (!bed.crop && bed.isLocked) {
      closeBedPanel();
      showToast("🔒 Esta cama está bloqueada: cosecha para desbloquear más");
      return;
    }
    if (bed.crop) renderBedPanel(bed); else renderPlantPanel(bed);
    // El personaje camina por el pasillo hasta el frente de la cama
    const front = bedWorldPos(index, BED_D / 2 + 0.35);
    const aisleZ = bedWorldPos(COLS, BED_D / 2 + 0.45).z; // pasillo delante de la fila de adelante
    walkPath([new THREE.Vector3(player.position.x, 0, aisleZ), new THREE.Vector3(front.x, 0, aisleZ), front], null);
  }

  async function doBedAction(bed, action, qty) {
    if (actionRunning) return;
    if (!opts.onBedAction) { showToast("Esta acción no está disponible"); return; }
    actionRunning = true;
    bedPanel.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    // Animación de inmediato (como en la 2.5D); si la labor no toca, se avisa
    const preview = action === "riego" ? bed.crop.waterCaption === "¡Ya!" : action === "fertilizacion" ? bed.crop.fertCaption === "¡Ya!" : bed.crop.canHarvest;
    if (preview) playBedFx(bed.index, action, bed.crop.icon);
    let res;
    try {
      res = await opts.onBedAction(action, bed.crop.cropId, qty);
    } catch (err) {
      res = { ok: false, message: "⚠️ " + err.message };
    }
    actionRunning = false;
    if (disposed) return;
    if (res && res.ok) {
      spawnFloatText(bed.index, `+${res.xp} XP · +${res.coins} 🪙`);
      showToast(action === "riego" ? "💧 ¡Regada! Quedó registrado" : action === "fertilizacion" ? "🍃 ¡Abonada! Quedó registrado" : "🧺 ¡Cosecha registrada!");
      closeBedPanel();
    } else {
      showToast((res && res.message) || "No se pudo hacer");
      if (res && res.waiting) shakeBed(bed.index);
      bedPanel.querySelectorAll("button").forEach((b) => { b.disabled = false; });
    }
  }

  // ── Biblioteca: el mismo libro de la Granja 2.5D (library-book.js), con Bitácora ──
  // Cada estante abre su sección; la mesa abre "Pon a prueba tus conocimientos".
  let bookMod = null;
  async function openBook(tab) {
    try {
      bookMod = bookMod || await import("./library-book.js?v=83");
      if (disposed || insideId !== "biblioteca") return;
      bookMod.openLibraryBook(tab);
    } catch (err) {
      showToast("📶 No se pudo abrir el libro. Revisa tu conexión.");
    }
  }
  function closeBook() {
    if (bookMod) bookMod.closeLibraryBook();
  }
  function openQuizFromLibrary() {
    if (typeof window.openGreenQuiz === "function") window.openGreenQuiz();
    else import("./quiz.js?v=83").then((m) => m.openQuiz()).catch(() => showToast("📶 No se pudo abrir el quiz."));
  }

  // ── Efectos: gotas, abono, cosecha que sale volando, texto flotante ──
  const fx = [];
  const dropGeo = new THREE.SphereGeometry(0.035, 6, 4);
  function playBedFx(index, action, icon) {
    const p = bedWorldPos(index).sub(INTERIOR_ORIGIN);
    const color = action === "riego" ? 0x4fc3f7 : action === "fertilizacion" ? 0x6d4c41 : action === "siembra" ? 0x8bc34a : 0xffd54f;
    const count = action === "cosecha" ? 0 : 46;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(dropGeo, lambert(color));
      m.position.set(p.x + (Math.random() - 0.5) * BED_W * 0.9, 1.3 + Math.random() * 0.9, p.z + (Math.random() - 0.5) * BED_D * 0.8);
      interior.add(m);
      fx.push({ obj: m, vy: -(1.5 + Math.random()), life: 0.6 + Math.random() * 0.9, kind: "drop" });
    }
    if (action === "riego") player.userData.watering = 1.6;
    if (action === "cosecha") {
      for (let i = 0; i < 5; i++) {
        const s = makeBubble(icon || "🥬");
        s.position.set(p.x + (Math.random() - 0.5) * 1.2, 0.4, p.z + (Math.random() - 0.5) * 0.6);
        interior.add(s);
        fx.push({ obj: s, vy: 2 + Math.random(), vx: (Math.random() - 0.5) * 1.2, life: 1.4, kind: "fly", delay: i * 0.12 });
      }
    }
  }
  function spawnFloatText(index, text) {
    const p = bedWorldPos(index).sub(INTERIOR_ORIGIN);
    const s = makeLabel(text, null, { accent: "#f9a825", width: 1.5 });
    s.position.set(p.x, 1.1, p.z);
    interior.add(s);
    fx.push({ obj: s, vy: 0.6, life: 1.8, kind: "text" });
  }
  function shakeBed(index) {
    const g = bedsGroup.children.find((ch) => ch.userData.bedIndex === index);
    if (g) fx.push({ obj: g, life: 0.5, kind: "shake", baseX: g.position.x });
  }
  function updateFx(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const e = fx[i];
      if (e.delay > 0) { e.delay -= dt; continue; }
      e.life -= dt;
      if (e.kind === "drop") {
        e.obj.position.y += e.vy * dt;
        if (e.obj.position.y < 0.15) e.life = 0;
      } else if (e.kind === "fly") {
        e.obj.position.y += e.vy * dt;
        e.obj.position.x += e.vx * dt;
        e.vy -= 1.2 * dt;
        e.obj.material.opacity = Math.min(1, e.life * 1.5);
      } else if (e.kind === "text") {
        e.obj.position.y += e.vy * dt;
        e.obj.material.opacity = Math.min(1, e.life);
      } else if (e.kind === "shake") {
        e.obj.position.x = e.baseX + Math.sin(e.life * 60) * 0.05 * (e.life / 0.5);
        if (e.life <= 0) e.obj.position.x = e.baseX;
      }
      if (e.life <= 0) {
        if (e.kind !== "shake") {
          e.obj.parent && e.obj.parent.remove(e.obj);
          if (e.obj.isSprite) { e.obj.material.map?.dispose(); e.obj.material.dispose(); }
        }
        fx.splice(i, 1);
      }
    }
  }

  function viveroData(id) {
    return id === "colegio" ? currentState.school : currentState.personal;
  }

  // ══════════════════ Cámara ══════════════════
  function placeCameraOutside() {
    controls.minDistance = 4;
    controls.maxDistance = 24;
    controls.target.set(player.position.x, 1, player.position.z);
    // En celular vertical se ve menos a los lados: cámara más lejos y más alta
    const portrait = root.clientWidth < root.clientHeight;
    camera.position.copy(controls.target).add(portrait ? new THREE.Vector3(0, 10, 11) : new THREE.Vector3(0, 6.5, 8.5));
  }
  function placeCameraInside(origin = INTERIOR_ORIGIN) {
    controls.minDistance = 3.5;
    controls.maxDistance = 9.5;
    controls.target.copy(origin).add(new THREE.Vector3(0, 0.3, -0.4));
    const portrait = root.clientWidth < root.clientHeight;
    if (origin === LIBRARY_ORIGIN) {
      // En la biblioteca se mira de frente y un poco más bajo, para leer los letreros de los estantes
      controls.maxDistance = 12;
      controls.target.copy(origin).add(new THREE.Vector3(0, 1.4, -0.9));
      camera.position.copy(controls.target).add(portrait ? new THREE.Vector3(0, 4.6, 10) : new THREE.Vector3(0, 3.4, 7.6));
      return;
    }
    const dist = portrait ? 9 : 7;
    camera.position.copy(controls.target).add(new THREE.Vector3(0, dist * 0.75, dist * 0.7));
  }

  // ══════════════════ Entrar / salir ══════════════════
  let nearBuilding = null;

  // El lugar solo se muestra dentro de un edificio; afuera el encabezado lleva el nombre del jugador
  function setPlace(icon, label) {
    placeIcon.textContent = icon;
    placeLabel.textContent = label;
    placeLabel.parentElement.hidden = label === "La granja";
  }

  function updateActionButton() {
    actionBtn.classList.remove("locked", "exit");
    if (insideId) {
      actionBtn.textContent = "🚪 Salir a la granja";
      actionBtn.classList.add("exit");
      actionBtn.style.display = "block";
      return;
    }
    if (!nearBuilding) {
      actionBtn.style.display = "none";
      return;
    }
    const b = nearBuilding;
    if (b.kind === "locked" && b.open) {
      actionBtn.textContent = `${b.icon} ${b.name} abierta`.replace("Mercado verde abierta", "Mercado verde abierto");
    } else if (b.kind === "locked") {
      actionBtn.textContent = b.lockedText;
      actionBtn.classList.add("locked");
    } else if (b.id === "individual" && !(currentState.personal && currentState.personal.available)) {
      actionBtn.textContent = (currentState.personal && currentState.personal.lockedText) || "🔒 Inicia sesión para entrar";
      actionBtn.classList.add("locked");
    } else if (b.kind === "biblioteca") {
      actionBtn.textContent = "📚 Entrar a la biblioteca";
    } else {
      actionBtn.textContent = b.id === "individual" ? "🚪 Entrar a mi vivero" : "🚪 Entrar al vivero del colegio";
    }
    actionBtn.style.display = "block";
  }

  actionBtn.addEventListener("click", () => {
    if (insideId) { exitVivero(); return; }
    const b = nearBuilding;
    if (b && b.kind === "biblioteca") { enterLibrary(b); return; }
    if (b && b.kind === "locked" && b.open) { showToast(b.openText); return; }
    if (!b || b.kind !== "vivero") return;
    if (b.id === "individual" && !(currentState.personal && currentState.personal.available)) return;
    enterVivero(b);
  });

  function enterVivero(b) {
    insideId = b.id;
    const data = viveroData(b.id);
    buildBeds(data ? data.beds : []);
    world.visible = false;
    clouds.visible = false;
    interior.visible = true;
    walkTarget = null;
    marker.visible = false;
    player.position.copy(insidePlayerSpot);
    player.rotation.y = Math.PI * 0.8;
    setPlace(b.icon, data && data.label ? data.label : b.name);
    placeCameraInside();
    scene.fog.near = 40; scene.fog.far = 90;
    updateActionButton();
    showHint("👆 Toca una cama para regar, abonar o cosechar", 6000);
  }

  function enterLibrary(b) {
    insideId = "biblioteca";
    world.visible = false;
    clouds.visible = false;
    libraryRoom.visible = true;
    walkTarget = null;
    walkQueue = [];
    marker.visible = false;
    player.position.copy(libraryPlayerSpot);
    player.rotation.y = Math.PI * 0.85;
    setPlace(b.icon, b.name);
    placeCameraInside(LIBRARY_ORIGIN);
    scene.fog.near = 40; scene.fog.far = 90;
    updateActionButton();
    showHint("📚 Cada estante es una sección: tócalo para leer. La mesa es el quiz 🧠", 7000);
  }

  function exitVivero() {
    const b = BUILDINGS.find((x) => x.id === insideId);
    insideId = null;
    libraryRoom.visible = false;
    closeBook();
    closeBedPanel();
    fx.splice(0).forEach((e) => { if (e.kind !== "shake" && e.obj.parent) e.obj.parent.remove(e.obj); });
    disposeSprites(bedsGroup);
    bedsGroup.clear();
    bedAnimated.length = 0;
    interior.visible = false;
    world.visible = true;
    clouds.visible = true;
    player.position.copy(b ? b.door : SPAWN);
    player.position.z += 0.6;
    player.rotation.y = 0;
    setPlace("🌍", "La granja");
    placeCameraOutside();
    scene.fog.near = 30; scene.fog.far = 70;
    nearBuilding = b || null;
    updateActionButton();
    showHint("👆 Toca el suelo para caminar · arrastra para mirar", 3500);
  }

  // ══════════════════ Tocar para caminar ══════════════════
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downInfo = null;
  renderer.domElement.addEventListener("pointerdown", (e) => {
    downInfo = { x: e.clientX, y: e.clientY, t: performance.now(), multi: !e.isPrimary };
  });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!downInfo || !e.isPrimary) return;
    const moved = Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y);
    const quick = performance.now() - downInfo.t < 450;
    downInfo = null;
    if (moved > 10 || !quick) return; // fue un arrastre de cámara
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    if (insideId === "biblioteca") {
      const hitLib = raycaster.intersectObjects(libTargets, false)[0];
      if (hitLib && hitLib.object.userData.quiz) openQuizFromLibrary();
      else if (hitLib) openBook(hitLib.object.userData.bookTab);
      return;
    }
    if (insideId) {
      const hitBed = raycaster.intersectObjects(bedTargets, false)[0];
      if (hitBed) onBedTapped(hitBed.object.userData.bedIndex);
      else closeBedPanel();
      return;
    }
    // ¿Tocó un edificio? Caminar hasta su puerta
    const hitB = raycaster.intersectObjects(tapTargets, false)[0];
    if (hitB) {
      const b = hitB.object.userData.building;
      goTo(b.door.clone(), b);
      return;
    }
    const hitG = raycaster.intersectObject(ground, false)[0];
    if (hitG) goTo(hitG.point.clone(), null);
  });

  let walkQueue = [];
  function walkPath(points, building) {
    walkQueue = points.slice(1);
    goTo(points[0].clone(), building, true);
  }

  function goTo(point, building, keepQueue = false) {
    if (!keepQueue) walkQueue = [];
    if (insideId) {
      walkTarget = point;
      walkGoal = building;
      return;
    }
    point.y = 0;
    point.x = Math.max(-FARM_HALF + 0.6, Math.min(FARM_HALF - 0.6, point.x));
    point.z = Math.max(-FARM_HALF + 0.6, Math.min(FARM_HALF + 3, point.z));
    walkTarget = point;
    walkGoal = building;
    marker.position.set(point.x, 0.04, point.z);
    marker.visible = true;
    controls.autoRotate = false;
    hint.style.opacity = "0";
  }

  // Empuja al personaje fuera de edificios, árboles y la cerca (se desliza por los bordes)
  function resolveCollisions(pos) {
    const boxes = BUILDINGS.map((b) => b.box).concat(treeBoxes);
    for (const bx of boxes) {
      if (pos.x > bx.x1 && pos.x < bx.x2 && pos.z > bx.z1 && pos.z < bx.z2) {
        const dl = pos.x - bx.x1, dr = bx.x2 - pos.x, dt = pos.z - bx.z1, db = bx.z2 - pos.z;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) pos.x = bx.x1; else if (m === dr) pos.x = bx.x2; else if (m === dt) pos.z = bx.z1; else pos.z = bx.z2;
      }
    }
    const lim = FARM_HALF - 0.45;
    pos.x = Math.max(-lim, Math.min(lim, pos.x));
    // Por el sur solo se puede salir por la entrada
    const southLimit = Math.abs(pos.x) < 1.3 ? FARM_HALF + 3 : lim;
    pos.z = Math.max(-lim, Math.min(southLimit, pos.z));
  }

  function updateWalking(dt) {
    if (!walkTarget) return false;
    const toT = new THREE.Vector3(walkTarget.x - player.position.x, 0, walkTarget.z - player.position.z);
    const dist = toT.length();
    if (dist < 0.08) {
      walkTarget = walkQueue.length ? walkQueue.shift() : null;
      if (!walkTarget) marker.visible = false;
      return !!walkTarget;
    }
    const step = Math.min(dist, WALK_SPEED * dt);
    toT.normalize();
    const before = player.position.clone();
    player.position.addScaledVector(toT, step);
    if (!insideId) resolveCollisions(player.position);
    // Si choca y casi no avanza, se rinde (evita quedarse empujando contra una pared)
    if (player.position.distanceTo(before) < step * 0.15) {
      walkStuck += dt;
      if (walkStuck > 0.4) { walkTarget = null; walkQueue = []; marker.visible = false; walkStuck = 0; return false; }
    } else walkStuck = 0;
    const targetRot = Math.atan2(toT.x, toT.z);
    let dr = targetRot - player.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    player.rotation.y += dr * Math.min(1, dt * 12);
    return true;
  }
  let walkStuck = 0;

  function updateNearBuilding() {
    if (insideId) return;
    let found = null;
    for (const b of BUILDINGS) {
      if (Math.hypot(player.position.x - b.door.x, player.position.z - b.door.z) < DOOR_REACH) { found = b; break; }
    }
    if (found !== nearBuilding) {
      nearBuilding = found;
      updateActionButton();
    }
  }

  // ── Estado inicial ──
  setPlace("🌍", "La granja");
  placeCameraOutside();
  overlay.style.display = "none";

  // ── Tamaño ──
  function resize() {
    const w = root.clientWidth || 1, h = root.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 62 : 50;
    camera.updateProjectionMatrix();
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
  const prevTarget = new THREE.Vector3();
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.1);
    const t = clock.elapsedTime;

    const walking = updateWalking(dt);
    updateNearBuilding();

    // Piernas y brazos al caminar; respiración suave en quieto
    walkPhase += dt * (walking ? 10 : 2);
    const swing = walking ? Math.sin(walkPhase) * 0.6 : 0;
    player.userData.legs[0].rotation.x = swing;
    player.userData.legs[1].rotation.x = -swing;
    player.userData.arms[0].rotation.x = -swing * 0.8;
    player.userData.arms[1].rotation.x = swing * 0.8;
    if (player.userData.watering > 0) {
      player.userData.watering -= dt;
      player.userData.arms[1].rotation.x = -1.3 + Math.sin(t * 8) * 0.15;
    }
    const baseY = insideId ? INTERIOR_ORIGIN.y : 0;
    player.position.y = baseY + (walking ? Math.abs(Math.sin(walkPhase)) * 0.06 : Math.sin(walkPhase) * 0.01);

    // La cámara sigue al personaje afuera (manteniendo el ángulo que eligió el usuario)
    if (!insideId) {
      prevTarget.copy(controls.target);
      controls.target.x += (player.position.x - controls.target.x) * Math.min(1, dt * 6);
      controls.target.z += (player.position.z - controls.target.z) * Math.min(1, dt * 6);
      camera.position.x += controls.target.x - prevTarget.x;
      camera.position.z += controls.target.z - prevTarget.z;
      sun.position.copy(player.position).add(SUN_OFFSET);
      sun.target.position.copy(player.position);
    } else {
      const roomOrigin = insideId === "biblioteca" ? LIBRARY_ORIGIN : INTERIOR_ORIGIN;
      sun.position.copy(roomOrigin).add(SUN_OFFSET);
      sun.target.position.copy(roomOrigin);
    }
    controls.update(dt);

    updateFx(dt);
    if (marker.visible) marker.material.opacity = 0.55 + Math.sin(t * 6) * 0.3;
    for (const a of animated) {
      if (a.kind === "tree") a.obj.rotation.z = Math.sin(t * 0.8 + a.phase) * 0.02;
      else if (a.kind === "spin" && libraryRoom.visible) a.obj.rotation.y += dt * 0.6;
    }
    for (const a of bedAnimated) {
      if (a.kind === "sway") a.obj.rotation.z = Math.sin(t * 1.6 + a.phase) * 0.05;
      else if (a.kind === "ready") {
        a.obj.rotation.z = Math.sin(t * 2 + a.phase) * 0.06;
        a.obj.position.y = a.baseY + Math.abs(Math.sin(t * 2.4 + a.phase)) * 0.04;
      } else if (a.kind === "bob") a.obj.position.y = a.baseY + Math.sin(t * 2.2 + a.phase) * 0.08;
      else if (a.kind === "pulse") a.obj.material.opacity = 0.45 + Math.sin(t * 3 + a.phase) * 0.3;
    }
    if (world.visible) updateAnimals(dt, t);
    if (clouds.visible) clouds.children.forEach((c) => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 50) c.position.x = -50;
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

  return {
    update(s) {
      if (disposed || !s) return;
      currentState = s;
      setNameTag(s.playerName || "Tú");
      setStats(s.stats);
      // La sesión puede llegar después de abrir la 3D: se cambia "Invitado" por la ficha del jugador
      const playerChip = hud.querySelector(".gf-player");
      const chipKey = s.hudUser ? `${s.hudUser.displayName}|${s.hudUser.photoURL}` : "";
      if (playerChip && playerChip.dataset.key !== chipKey) {
        playerChip.outerHTML = gameHudPlayerChip(s.hudUser || null);
        const fresh = hud.querySelector(".gf-player");
        if (fresh) fresh.dataset.key = chipKey;
      }
      applyLevel(s.level);
      if (insideId && insideId !== "biblioteca") {
        const data = viveroData(insideId);
        buildBeds(data ? data.beds : []);
      }
      updateActionButton();
    },
    setActive,
    dispose() {
      disposed = true;
      closeBook();
      renderer.setAnimationLoop(null);
      clearTimeout(hintTimer);
      clearTimeout(toastTimer);
      document.removeEventListener("visibilitychange", onVisibility);
      ro.disconnect();
      controls.dispose();
      disposeSprites(scene);
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose(); m.dispose(); });
      });
      matCache.clear();
      renderer.dispose();
      renderer.forceContextLoss?.();
      container.innerHTML = "";
    }
  };
}
