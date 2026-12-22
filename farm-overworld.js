// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Módulo Huerta Escolar
//  farm-overworld.js — Motor de Mapa Isométrico 2.5D (Edificaciones 3D & Huerta)
// ══════════════════════════════════════════════════════════════════════════

import {
  playAmbientChirp,
  playActionBlocked,
  playBuildingEnterSound,
  playClickSound,
  playWatering,
  playFertilizing,
  playHarvest,
  playUnlockPlot
} from "./farm-sounds.js?v=58";

import {
  logRiego,
  logFertilizacion,
  logCosecha,
  awardUserGamification,
  createPracticePlot,
  createCrop,
  DEFAULT_CROP_TYPES,
  getCropStageInfo,
  updateCropPlantCount,
  logDeadPlants,
  DEAD_PLANT_CAUSES
} from "./huerta-service.js?v=83";
import { openLibraryBook } from "./library-book.js?v=83";
import { gameHudPlayerChip, gameHudSwitch, bindGameHudSwitch } from "./game-hud.js?v=83";

let onSelectZoneCallback = null;
let onRefreshDataCallback = null;

let currentSchoolCrops = [];
let currentPersonalCrops = [];
let currentSchoolPlots = [];
let currentPersonalPlots = [];
let currentCropTypes = [];
let isPlantingInProgress = false;

// Tamaño del campo (px del mundo). El río cruza de lado a lado y el puente lo atraviesa en el centro.
const WORLD_W = 2000;
const WORLD_H = 1600;
const RIVER_PATH = "M 0 1080 Q 500 960 1000 1050 T 2000 1100";
const BRIDGE = { x: 1000, y: 1050 };
const MIN_SCALE = 0.3;
const MAX_SCALE = 1.5;

// Coordenadas predeterminadas de los edificios (huertas y biblioteca arriba del río, compostera y mercado abajo)
const DEFAULT_BUILDING_LAYOUT = {
  colegio: { x: 260, y: 170 },
  individual: { x: 1240, y: 170 },
  biblioteca: { x: 790, y: 240 },
  locked_compost: { x: 330, y: 1200 },
  locked_market: { x: 1300, y: 1200 }
};

// Campos de flores: x, y = esquina de arriba a la izquierda (px del mundo); w = ancho del dibujo
const FLOWER_PATCHES = [
  { x: 60, y: 620, w: 230, img: 1 },
  { x: 1560, y: 600, w: 250, img: 2 },
  { x: 1680, y: 250, w: 200, img: 1 },
  { x: 650, y: 1380, w: 240, img: 2 },
  { x: 1660, y: 1350, w: 220, img: 1 }
];

// v2: campo más grande; las posiciones guardadas en v1 eran de un mapa de 1200x1000
const STORAGE_KEY_LAYOUT = "green_force_building_layout_v2";

function loadBuildingLayout() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_LAYOUT);
    if (saved) {
      const parsed = JSON.parse(saved);
      const layout = {};
      for (const [zone, def] of Object.entries(DEFAULT_BUILDING_LAYOUT)) {
        const p = parsed[zone];
        layout[zone] = (p && Number.isFinite(p.x) && Number.isFinite(p.y)) ? { x: p.x, y: p.y } : { ...def };
      }
      return layout;
    }
  } catch (e) {
    console.warn("Error cargando distribución de edificios:", e);
  }
  // Copia profunda: al arrastrar se modifican x/y y no deben cambiar los valores por defecto
  return JSON.parse(JSON.stringify(DEFAULT_BUILDING_LAYOUT));
}

function saveBuildingLayout(layout) {
  try {
    localStorage.setItem(STORAGE_KEY_LAYOUT, JSON.stringify(layout));
  } catch (e) {
    console.error("Error guardando distribución:", e);
  }
}

let cameraState = {
  x: 0,
  y: 0,
  scale: 0.85,
  isDragging: false,
  startX: 0,
  startY: 0,
  initialDistance: 0,
  isEditMode: false,
  activeDraggingBuilding: null,
  dragOffset: { x: 0, y: 0 }
};

let currentLayout = loadBuildingLayout();
let selectedPoiZone = 'colegio';
let farmerWorkerTimer = null;
let animalTimer = null;

export function renderOverworldMap(container, {
  schoolCrops = [],
  personalCrops = [],
  schoolPlots = [],
  personalPlots = [],
  cropTypes = [],
  user,
  role,
  onSelectZone,
  onRefreshData
}) {
  onSelectZoneCallback = onSelectZone;
  onRefreshDataCallback = onRefreshData;
  currentSchoolCrops = schoolCrops || [];
  currentPersonalCrops = personalCrops || [];
  currentSchoolPlots = schoolPlots || [];
  currentPersonalPlots = personalPlots || [];
  currentCropTypes = cropTypes || [];

  if (!container) return;

  const schoolPendingCount = countPendingCrops(currentSchoolCrops);

  currentLayout = loadBuildingLayout();

  container.innerHTML = `
    <div class="top-heroes-game-viewport" id="overworldViewport">
      
      <!-- 1. HUD SUPERIOR DE VIDEOJUEGO -->
      <!-- Mismo encabezado compacto que la Huerta 3D (estilos .gf-hud en styles.css) -->
      <div class="gf-hud gf-hud-25d">
        <div class="gf-hud-main">
          <div class="gf-hud-row">
            ${gameHudPlayerChip(user)}
            <span class="gf-chip gf-stats"><span title="Experiencia">⭐ <b id="hudXpValue">${user ? (user.farmXp || 0) : 0}</b> XP</span><span title="Monedas verdes">🪙 <b id="hudCoinsValue">${user ? (user.farmCoins || 0) : 0}</b></span></span>
          </div>
        </div>
        ${gameHudSwitch([
          { icon: "2D", label: "Granja 2D", desc: "El mapa de la granja", active: true },
          { icon: "3D", label: "Huerta 3D", desc: "Camina por la granja en 3D", attrs: `onclick="window.switchHuertaViewMode('3d')"` },
          { sep: true },
          { icon: "🧠", label: "Quiz", desc: "Pon a prueba lo que sabes", attrs: `onclick="window.openGreenQuiz && window.openGreenQuiz()"` },
          { icon: "📋", label: "Vista clásica", desc: "Lista de cultivos y registros", attrs: `onclick="window.switchHuertaViewMode('clasica')"` },
          { icon: "🏗️", label: "Mover edificios", desc: "Arrastra y reubica el mapa", attrs: `id="btnToggleEditMode" onclick="window.toggleMapEditMode()"` },
          { icon: "⚙️", label: "Ajustes", desc: "Sonido y animaciones", attrs: `onclick="document.getElementById('huertaSettingsModal')?.classList.add('active')"` }
        ])}
      </div>

      <!-- CONTROLES FLOTANTES DE CÁMARA (ZOOM; en el celular se usan los dedos) -->
      <div class="map-hud-controls">
        <button class="map-ctrl-btn btn-zoom-ctrl" onclick="window.mapZoomIn()" title="Acercar Cámara">➕</button>
        <button class="map-ctrl-btn btn-zoom-ctrl" onclick="window.mapZoomOut()" title="Alejar Cámara">➖</button>
        <button class="map-ctrl-btn btn-zoom-ctrl" onclick="window.resetCameraView()" title="Centrar Vista">🎯</button>
      </div>

      <!-- BANNER SUPERIOR DEL MODO EDICIÓN -->
      <div class="edit-mode-banner" id="editModeBanner" style="display: none;">
        <span>🏗️ Modo Mover: Arrastra los edificios para cambiarlos de lugar</span>
        <div style="display: flex; gap: 4px;">
          <button class="btn-save-layout" onclick="window.saveMapLayout()">💾 Guardar</button>
          <button class="btn-cancel-layout" onclick="window.cancelMapLayout()">✖️</button>
        </div>
      </div>

      <!-- 2. TRACKER DE MISIÓN FLOTANTE -->
      <div class="hud-quest-tracker">
        <div class="quest-icon">📜</div>
        <div class="quest-text">
          <span class="quest-label">MISIÓN ACTUAL</span>
          <span class="quest-title" id="hudQuestTitle">${questTitleText(schoolPendingCount)}</span>
        </div>
      </div>

      <!-- 3. LIENZO NAVEGABLE 2.5D (CAMPO DE ${WORLD_W}x${WORLD_H} px) -->
      <div class="world-camera-stage" id="worldCameraStage" style="width: ${WORLD_W}px; height: ${WORLD_H}px;">
        
        <!-- CIELO Y CLIMA ANIMADO -->
        <div class="iso-sky-layer">
          <div class="iso-cloud cloud-a">☁️</div>
          <div class="iso-cloud cloud-b">☁️</div>
          <div class="iso-sun-glow">☀️</div>
        </div>

        <!-- Aves vistas desde arriba: aletean y cruzan el campo en direcciones al azar (por encima de los edificios) -->
        <div class="farm-birds-layer" id="farmBirdsLayer"></div>

        <!-- Mariposas: revolotean sobre los campos de flores y a ratos vuelan de un campo a otro -->
        <div class="farm-butterflies-layer" id="farmButterfliesLayer"></div>

        <!-- PLANO DE TERRENO Y SENDEROS -->
        <div class="iso-terrain-grid" id="isoTerrainGrid">
          
          <!-- Cuadrícula de Colocación (Activa en Modo Edición) -->
          <div class="building-placement-grid"></div>

          <!-- Campos de flores (en zonas libres del campo, lejos de los edificios y del río) -->
          ${FLOWER_PATCHES.map((p, i) => `<img class="flower-patch" src="assets/images/farm/flower_patch_${p.img}.png?v=83" alt="" draggable="false" style="left: ${p.x}px; top: ${p.y}px; width: ${p.w}px;" data-patch="${i}" />`).join('')}

          <!-- SVG DEL RÍO, EL PUENTE Y LOS SENDEROS (cada sendero va de un edificio al puente y lo sigue al moverlo) -->
          <svg class="iso-paths-svg" viewBox="0 0 ${WORLD_W} ${WORLD_H}" preserveAspectRatio="none">
            <g id="farmPathsLayer"></g>
            <!-- Orilla y río de lado a lado -->
            <path d="${RIVER_PATH}" stroke="#bcaaa4" stroke-width="110" fill="none" opacity="0.6" stroke-linecap="round" />
            <path d="${RIVER_PATH}" stroke="#0288d1" stroke-width="84" fill="none" opacity="0.9" stroke-linecap="round" />
            <path d="${RIVER_PATH}" stroke="#4fc3f7" stroke-width="40" stroke-dasharray="16, 12" fill="none" class="river-flow" opacity="0.75" />
            <path d="${RIVER_PATH}" stroke="#ffffff" stroke-width="6" stroke-dasharray="6, 24" fill="none" class="river-flow" opacity="0.8" />

            ${getBridgeSVG()}
          </svg>

          <!-- DECORACIONES NATURALES (Árboles Grandes y Flores) -->
          <div class="iso-decor tree-tl">🌲</div>
          <div class="iso-decor tree-tr">🌳</div>
          <div class="iso-decor tree-bl">🌲</div>
          <div class="iso-decor tree-br">🌳</div>
          <div class="iso-decor tree-mid">🌲</div>
          <div class="iso-decor tree-mid-r">🌳</div>
          <div class="iso-decor flowers-l">🌸</div>
          <div class="iso-decor flowers-r">🌼</div>
          <div class="iso-decor flowers-c">🌷</div>

          <!-- ANIMALES DE CUERPO ENTERO QUE CAMINAN Y PASTAN (los mueve initAnimalWanderingAI) -->
          <div id="farmAnimalsLayer" class="farm-animals-layer">${getFarmAnimalsHtml()}</div>

          <!-- AGRICULTOR CAMINANTE (AVATAR TRABAJADOR) -->
          <div class="iso-farmer-avatar" id="farmerAvatar" style="top: ${BRIDGE.y - 220}px; left: ${BRIDGE.x - 20}px;">
            <div class="farmer-action-bubble" id="farmerBubble" style="display: none;">
              <span id="farmerTaskText">🛠️ Cuidando las plantas...</span>
            </div>
            <div class="farmer-sprite-wrapper" id="farmerSpriteWrapper">
              <span class="farmer-emoji" id="farmerEmoji">👩‍🌾</span>
              <span class="farmer-tool-icon" id="farmerToolIcon" style="display: none;">🔨</span>
            </div>
            <span class="farmer-shadow"></span>
          </div>

          <!-- EDIFICIO 1: ESCUELA IE BARRO BLANCO (ESTILO TOP HEROES) -->
          <div class="iso-building-structure school-building" id="building_colegio"
               style="left: ${currentLayout.colegio.x}px; top: ${currentLayout.colegio.y}px;"
               data-zone="colegio">
            <div class="building-map-pin school-pin">
              <i class="fas fa-map-marker-alt"></i> IE BARRO BLANCO
            </div>
            ${pendingBadgeHtml('colegio')}
            <div class="iso-building-sprite school-sprite">
              <img src="assets/images/farm/building_school.webp?v=83" class="iso-building-sprite-img" alt="IE Barro Blanco" draggable="false" />
            </div>
            <div class="building-title-plaque">🌾 Huerta Escolar • Entrar</div>

            <!-- HUERTA CON CERCA DE MADERA Y BANCALES DE CULTIVO -->
            ${getFencedHuertaGarden3D(currentSchoolCrops, currentSchoolPlots, 'colegio')}
          </div>

          <!-- EDIFICIO 2: MI GRANJA / RANCHO DEL ESTUDIANTE (ESTILO TOP HEROES) -->
          <div class="iso-building-structure farm-building" id="building_individual"
               style="left: ${currentLayout.individual.x}px; top: ${currentLayout.individual.y}px;"
               data-zone="individual">
            <div class="building-map-pin farm-pin">
              <i class="fas fa-star"></i> MI GRANJA
            </div>
            ${pendingBadgeHtml('individual')}
            <div class="iso-building-sprite ranch-sprite">
              <img src="assets/images/farm/building_house.webp?v=83" class="iso-building-sprite-img" alt="Mi Granja" draggable="false" />
            </div>
            <div class="building-title-plaque">👩‍🌾 Mi Parcela • Entrar</div>

            <!-- HUERTA CON CERCA DE MADERA Y BANCALES DE CULTIVO -->
            ${getFencedHuertaGarden3D(currentPersonalCrops, currentPersonalPlots, 'individual')}
          </div>

          <!-- EDIFICIO 3: COMPOSTERA ESCOLAR (Nivel 5) -->
          <div class="iso-building-structure locked-building" id="building_locked_compost"
               style="left: ${currentLayout.locked_compost.x}px; top: ${currentLayout.locked_compost.y}px;"
               data-zone="locked_compost">
            <div class="building-map-pin lock-pin">
              <i class="fas fa-lock"></i> COMPOSTERA
            </div>
            <div class="iso-building-sprite compost-sprite">
              <img src="assets/images/farm/building_compost.webp?v=83" class="iso-building-sprite-img" alt="Compostera" draggable="false" />
              ${getFliesHtml([[30, 38], [44, 30], [38, 48]])}
            </div>
            <div class="building-title-plaque" style="background: #4a5568; border-color: #a0aec0;">🔒 Nivel 5: Abonos</div>
          </div>

          <!-- EDIFICIO 4: MERCADO VERDE (Nivel 10) -->
          <div class="iso-building-structure locked-building" id="building_locked_market"
               style="left: ${currentLayout.locked_market.x}px; top: ${currentLayout.locked_market.y}px;"
               data-zone="locked_market">
            <div class="building-map-pin lock-pin">
              <i class="fas fa-lock"></i> MERCADO VERDE
            </div>
            <div class="iso-building-sprite market-sprite">
              <img src="assets/images/farm/building_market.webp?v=83" class="iso-building-sprite-img" alt="Mercado Verde" draggable="false" />
              ${getFliesHtml([[58, 52], [66, 60]])}
            </div>
            <div class="building-title-plaque" style="background: #4a5568; border-color: #a0aec0;">🔒 Nivel 10: Tienda</div>
          </div>

          <!-- EDIFICIO 5: BIBLIOTECA VERDE (abierta para todos: fichas de plantas, abonos, aliados y remedios) -->
          <div class="iso-building-structure library-building" id="building_biblioteca"
               style="left: ${currentLayout.biblioteca.x}px; top: ${currentLayout.biblioteca.y}px;"
               data-zone="biblioteca">
            <div class="building-map-pin library-pin">📚 BIBLIOTECA</div>
            <div class="iso-building-sprite library-sprite">
              <img src="assets/images/farm/building_library.png?v=83" class="iso-building-sprite-img" alt="Biblioteca verde" draggable="false" />
            </div>
            <div class="building-title-plaque library-plaque">📖 Biblioteca verde • Entrar</div>
          </div>

        </div>

      </div>

      <!-- MODAL FLOTANTE DE INTERIOR DE EDIFICIO Y BANCALES 2.5D (POR ENCIMA DEL MAPA) -->
      <div class="farm-building-modal-overlay" id="farmBuildingModal" style="display: none;" onclick="if(event.target===this) window.closeBuildingDialog()">
        <div class="farm-building-dialog-box">
          <div class="game-dialog-header">
            <div class="dialog-title-wrapper">
              <span class="dialog-building-icon" id="dialogBuildingIcon">🏫</span>
              <div class="dialog-titles">
                <h3 class="dialog-main-title" id="dialogBuildingTitle">IE Barro Blanco</h3>
                <span class="dialog-sub-title" id="dialogBuildingSubtitle">🌾 Camas de Siembra Colectiva</span>
              </div>
            </div>
            <button class="dialog-close-btn" onclick="window.closeBuildingDialog()">&times;</button>
          </div>

          <div class="dialog-stats-bar">
            <span class="stat-badge xp-badge"><i class="fas fa-star"></i> <strong id="dialogXp">0</strong> XP</span>
            <span class="stat-badge coins-badge"><i class="fas fa-coins"></i> <strong id="dialogCoins">0</strong> Monedas</span>
            <span class="dialog-hint">💧 Riego • 🍃 Abono • 🧺 Cosecha</span>
          </div>

          <!-- Cuerpo desplazable: acordeón de semillas + camas comparten un único scroll -->
          <div class="dialog-scroll-body" id="dialogScrollBody">
            <!-- ACORDEÓN DESPLEGABLE DE SIEMBRA ("uno escoger que va sembrar de un acordeón") -->
            <div class="planting-accordion-drawer" id="plantingAccordionDrawer" style="display: none;">
              <div class="accordion-drawer-header">
                <div class="accordion-drawer-title">
                  <span>🌱 Sembrar en:</span>
                  <strong id="accordionTargetPlotTitle" style="color: #ffd54f;">Bancal</strong>
                </div>
                <button class="accordion-close-btn" onclick="window.closePlantingAccordion()">✖️ Cerrar</button>
              </div>
              <!-- Después de elegir la semilla: cuántas plantas se siembran -->
              <div class="planting-count-bar" id="plantingCountBar" style="display: none;"></div>
              <div class="seeds-catalog-grid" id="seedsCatalogGrid">
                <!-- Semillas inyectadas dinámicamente -->
              </div>
            </div>

            <!-- PARRILLA VISUAL DE CAMAS DE MADERA 2.5D -->
            <div class="dialog-beds-visual-grid" id="dialogBedsGrid">
              <!-- Camas generadas dinámicamente -->
            </div>
          </div>

          <div class="game-dialog-footer">
            <button class="btn-back-to-map-dialog" onclick="window.closeBuildingDialog()">
              <i class="fas fa-map-marked-alt"></i> 🗺️ Volver a Explorar el Mapa
            </button>
          </div>
        </div>
      </div>

    </div>
  `;

  bindGameHudSwitch(container);
  setupCameraControls();
  setupBuildingDragHandlers();
  playAmbientChirp();
  updateFarmPaths();
  initFarmerWorkerAI();
  initAnimalWanderingAI();
  initFlyingBirds();
  initButterflies();
}

// Actualiza datos y huertas del mapa ya dibujado, sin reconstruirlo (no corta animaciones ni parpadea)
export function updateOverworldData({
  schoolCrops = [],
  personalCrops = [],
  schoolPlots = [],
  personalPlots = [],
  cropTypes = []
}) {
  currentSchoolCrops = schoolCrops || [];
  currentPersonalCrops = personalCrops || [];
  currentSchoolPlots = schoolPlots || [];
  currentPersonalPlots = personalPlots || [];
  currentCropTypes = cropTypes || [];
  refreshGardensInPlace();
}

export function isOverworldRendered() {
  return !!document.getElementById("overworldViewport");
}

function countPendingCrops(crops) {
  const dueSoonMs = Date.now() + 43200000;
  return crops.filter(c => {
    const isWaterDue = c.nextWateringDue && c.nextWateringDue.toMillis() <= dueSoonMs;
    const isFertDue = c.nextFertilizingDue && c.nextFertilizingDue.toMillis() <= dueSoonMs;
    return isWaterDue || isFertDue || c.status === 'listo_para_cosecha';
  }).length;
}

function questTitleText(schoolPendingCount) {
  return schoolPendingCount > 0 ? `Atender ${schoolPendingCount} labor(es) en Huerta Escolar` : '¡Huerta saludable y al día!';
}

function pendingBadgeHtml(scope) {
  const isSchool = scope === 'colegio';
  const count = countPendingCrops(isSchool ? currentSchoolCrops : currentPersonalCrops);
  if (count === 0) return `<div id="pendingBadge_${scope}" style="display: none;"></div>`;
  return `<div id="pendingBadge_${scope}" class="iso-crate-badge ${isSchool ? '' : 'farm-crate'} pulse-bounce">${isSchool ? '🧺' : '🪴'} ${count} pendientes</div>`;
}

function refreshGardensInPlace() {
  ['colegio', 'individual'].forEach(scope => {
    const isSchool = scope === 'colegio';
    const garden = document.getElementById(`garden_${scope}`);
    if (garden) {
      garden.outerHTML = getFencedHuertaGarden3D(
        isSchool ? currentSchoolCrops : currentPersonalCrops,
        isSchool ? currentSchoolPlots : currentPersonalPlots,
        scope
      );
    }
    const badge = document.getElementById(`pendingBadge_${scope}`);
    if (badge) badge.outerHTML = pendingBadgeHtml(scope);
  });
  const quest = document.getElementById("hudQuestTitle");
  if (quest) quest.textContent = questTitleText(countPendingCrops(currentSchoolCrops));
}

// ══════════════════════════════════════════════════════════════════════════
//  NOTIFICACIONES TOAST DE VIDEOJUEGO (HUD TOAST CON ESTILO RPG)
// ══════════════════════════════════════════════════════════════════════════

window.showGameToast = function(msg, icon = '🌱', title = null) {
  let container = document.getElementById("gameToastContainer");
  if (!container) {
    container = document.createElement("div");
    container.id = "gameToastContainer";
    container.className = "game-toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = "game-toast-bubble";
  toast.innerHTML = `
    <div class="toast-icon-badge">${icon}</div>
    <div class="toast-content-body">
      ${title ? `<strong class="toast-title-text">${title}</strong>` : ''}
      <span class="toast-msg-text">${msg}</span>
    </div>
    <button class="toast-close-btn" onclick="this.parentElement.remove()">&times;</button>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("toast-fade-out");
    setTimeout(() => {
      if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
    }, 350);
  }, 3200);
};

// Sobrescribir alert nativo para que nunca salgan ventanas feas del navegador
window.alert = function(msg) {
  window.showGameToast(msg, "🌱", "Green Force");
};

// ══════════════════════════════════════════════════════════════════════════
//  MODAL DE INTERIOR DE EDIFICIO Y CAMAS DE MADERA 2.5D (SOBRE EL MAPA)
// ══════════════════════════════════════════════════════════════════════════

window.openFarmBuildingModal = function(zone) {
  const modal = document.getElementById("farmBuildingModal");
  const iconEl = document.getElementById("dialogBuildingIcon");
  const titleEl = document.getElementById("dialogBuildingTitle");
  const subEl = document.getElementById("dialogBuildingSubtitle");
  const xpEl = document.getElementById("dialogXp");
  const coinsEl = document.getElementById("dialogCoins");
  const gridEl = document.getElementById("dialogBedsGrid");

  if (!modal || !gridEl) return;

  playBuildingEnterSound();

  const isSchool = zone === 'colegio';
  if (iconEl) iconEl.textContent = isSchool ? '🏫' : '🏡';
  if (titleEl) titleEl.textContent = isSchool ? 'IE Barro Blanco' : 'Mi Granja / Rancho';
  if (subEl) subEl.textContent = isSchool ? '🌾 Huerta Escolar Colectiva' : '👩‍🌾 Parcela de Práctica y Entrenamiento';

  const user = window.currentUserGlobal || null;
  if (xpEl) xpEl.textContent = user ? (user.farmXp || 0) : 0;
  if (coinsEl) coinsEl.textContent = user ? (user.farmCoins || 0) : 0;

  const currentCrops = isSchool ? currentSchoolCrops : currentPersonalCrops;
  const currentPlots = isSchool ? currentSchoolPlots : currentPersonalPlots;

  let html = '';
  const nowMs = Date.now();

  const drawer = document.getElementById("plantingAccordionDrawer");
  if (drawer) drawer.style.display = "none";

  if (isSchool) {
    // Solo bancales reales de Firestore: sembrar en IDs inventados crea cultivos huérfanos
    if (!currentPlots || currentPlots.length === 0) {
      html = `
        <div class="visual-planter-bed" style="grid-column: 1 / -1; text-align: center; padding: 20px;">
          <span style="font-size: 2.4rem;">🏫</span>
          <p style="color: #cbd5e0; margin: 8px 0 0;">Aún no hay bancales registrados en la huerta escolar. Un docente o líder debe crearlos.</p>
        </div>
      `;
    }

    currentPlots.forEach((plot, index) => {
      const crop = currentCrops.find(c => c.plotId === plot.id && c.status !== 'cosechado' && c.status !== 'perdido');
      html += renderVisualBedCard(plot, crop, index, nowMs);
    });
  } else {
    // Si es parcela individual (Mi Huerta)
    if (!currentPlots || currentPlots.length === 0) {
      for (let i = 1; i <= 3; i++) {
        html += `
          <div class="visual-planter-bed">
            <div class="visual-bed-header">
              <span class="visual-bed-title">🪴 Cama de Práctica #${i}</span>
              <span class="visual-bed-status-pill" style="color: #ffd54f;">Desbloqueada</span>
            </div>
            <div class="planter-box-container">
              <img src="assets/images/farm/garden_bed.webp?v=83" class="planter-box-texture-bg" alt="Cajón de madera" draggable="false" />
              <div class="empty-bed-action-zone">
                <span style="font-size: 2.2rem;">🪴</span>
                <button class="btn-open-planting-accordion" onclick="window.quickActivatePracticePlot(${i})">
                  ✨ + Activar y Sembrar 🪴
                </button>
              </div>
            </div>
          </div>
        `;
      }
    } else {
      currentPlots.forEach((plot, index) => {
        const crop = currentCrops.find(c => c.plotId === plot.id && c.status !== 'cosechado' && c.status !== 'perdido');
        html += renderVisualBedCard(plot, crop, index, nowMs);
      });
    }
  }

  gridEl.innerHTML = html;
  modal.classList.add("active");
  modal.style.display = "flex";
};

function renderVisualBedCard(plot, crop, index, nowMs) {
  if (!crop && plot.gameStatus === 'bloqueada') {
    return `
      <div class="visual-planter-bed bed-locked">
        <div class="visual-bed-header">
          <span class="visual-bed-title">${plot.name || `Bancal #${index + 1}`}</span>
          <span class="visual-bed-status-pill" style="color: #a0aec0;">🔒 Bloqueado</span>
        </div>
        <div class="planter-box-container">
          <img src="assets/images/farm/garden_bed.webp?v=83" class="planter-box-texture-bg" alt="Cajón de madera" draggable="false" style="filter: grayscale(0.8) brightness(0.6);" />
          <div class="empty-bed-action-zone">
            <span style="font-size: 2rem;">🔒</span>
            <small style="color: #e2e8f0; text-align: center; padding: 0 10px;">Cosecha el bancal anterior para desbloquearlo</small>
          </div>
        </div>
      </div>
    `;
  }

  if (crop) {
    const plantedMs = crop.plantedDate ? crop.plantedDate.toMillis() : nowMs;
    const harvestMs = crop.expectedHarvestDate ? crop.expectedHarvestDate.toMillis() : (plantedMs + 30 * 86400000);
    const totalCycle = Math.max(harvestMs - plantedMs, 1);
    const elapsed = Math.max(nowMs - plantedMs, 0);
    const growthRatio = Math.min(elapsed / totalCycle, 1.0);

    const isWaterDue = crop.nextWateringDue && crop.nextWateringDue.toMillis() <= nowMs + 43200000;
    const isFertDue = crop.nextFertilizingDue && crop.nextFertilizingDue.toMillis() <= nowMs + 43200000;
    const isReady = crop.status === 'listo_para_cosecha' || growthRatio >= 1.0;

    const stageInfo = getCropStageInfo(crop, findCropType(crop.cropTypeId), nowMs);
    const stageIcon = stageInfo.stage.icon;

    const statusText = isReady ? '🧺 Cosecha Lista' : (isWaterDue ? '💧 Regar' : (isFertDue ? '🍃 Abonar' : `${stageInfo.stage.icon} ${stageInfo.stage.name}`));

    return `
      <div class="visual-planter-bed">
        <div class="visual-bed-header">
          <span class="visual-bed-title">${plot.name || `Bancal #${index + 1}`}</span>
          <span class="visual-bed-status-pill">${statusText} • Sem. ${Math.min(stageInfo.week, stageInfo.totalWeeks)}/${stageInfo.totalWeeks}</span>
        </div>
        <div class="planter-box-container">
          <img src="assets/images/farm/garden_bed.webp?v=83" class="planter-box-texture-bg" alt="Cajón de madera" draggable="false" />
          <div class="crop-growth-avatar">
            <span class="crop-big-emoji">${stageIcon}</span>
            <span class="crop-variety-label">${crop.cropTypeName}</span>
            <span class="crop-plant-count-label">🌱 ${plantCountLabel(crop)}</span>
          </div>
        </div>
        <div class="dialog-progress-track">
          <div class="dialog-progress-fill" style="width: ${Math.round(growthRatio * 100)}%;"></div>
        </div>
        <div class="dialog-bed-actions">
          <button class="bed-action-btn btn-action-water ${isWaterDue ? '' : 'disabled-btn'}" onclick="window.onMapDirectAction(event, 'riego', '${crop.id}')">
            💧 Regar
          </button>
          <button class="bed-action-btn btn-action-fert ${isFertDue ? '' : 'disabled-btn'}" onclick="window.onMapDirectAction(event, 'fertilizacion', '${crop.id}')">
            🍃 Abonar
          </button>
          <button class="bed-action-btn btn-action-count" onclick="window.onMapDirectAction(event, 'contar', '${crop.id}')">
            ✏️ Contar
          </button>
          <button class="bed-action-btn btn-action-dead" onclick="window.onMapDirectAction(event, 'murieron', '${crop.id}')">
            🥀 Murieron
          </button>
          ${isReady ? `
            <button class="bed-action-btn btn-action-harvest" onclick="window.onMapDirectAction(event, 'cosecha', '${crop.id}')">
              🧺 Cosechar
            </button>
          ` : ''}
        </div>
      </div>
    `;
  } else {
    return `
      <div class="visual-planter-bed">
        <div class="visual-bed-header">
          <span class="visual-bed-title">${plot.name || `Bancal #${index + 1}`}</span>
          <span class="visual-bed-status-pill" style="color: #a5d6a7;">Tierra Fértil</span>
        </div>
        <div class="planter-box-container">
          <img src="assets/images/farm/garden_bed.webp?v=83" class="planter-box-texture-bg" alt="Cajón de madera" draggable="false" />
          <div class="empty-bed-action-zone">
            <span style="font-size: 2.2rem; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.6));">🪴</span>
            <button class="btn-open-planting-accordion" onclick="window.openPlantingAccordion('${plot.id}', '${plot.name || `Bancal #${index + 1}`}')">
              🌱 + Sembrar Cultivo
            </button>
          </div>
        </div>
      </div>
    `;
  }
}

let activePlantingPlotId = null;

// ── Conteo de plantas ──────────────────────────────────────────
// quantity = plantas que hay hoy; initialQuantity = las que se sembraron (cultivos viejos no lo tienen)
function plantCount(crop) {
  const n = Number(crop && crop.quantity);
  return Number.isFinite(n) && n >= 0 ? n : 1;
}

function plantCountSown(crop) {
  const n = Number(crop && crop.initialQuantity);
  return Number.isFinite(n) && n > 0 ? n : plantCount(crop);
}

function plantCountTitle(crop) {
  const now = plantCount(crop);
  const sown = plantCountSown(crop);
  // "de X" solo si faltan plantas: antes el mapa guardaba siempre 4 sembradas, y un conteo mayor no es una pérdida
  return now < sown ? `${now} plantas hoy (se sembraron ${sown})` : `${now} plantas`;
}

function plantCountLabel(crop) {
  const now = plantCount(crop);
  const sown = plantCountSown(crop);
  const word = now === 1 ? 'planta' : 'plantas';
  const dead = Number(crop && crop.deadCount) || 0;
  const base = now < sown ? `${now} ${word} de ${sown}` : `${now} ${word}`;
  return dead > 0 ? `${base} · 🥀 ${dead}` : base;
}

// Selector − N + reutilizable (siembra, conteo y cosecha)
function stepperHtml(label, value, confirmText) {
  return `
    <div class="bed-menu-stepper">
      <span class="bed-menu-stepper-label">${label}</span>
      <div class="bed-menu-stepper-row">
        <button class="stepper-btn" data-step="-1" type="button">−</button>
        <strong class="stepper-value">${value}</strong>
        <button class="stepper-btn" data-step="1" type="button">+</button>
        <button class="stepper-confirm" type="button">${confirmText}</button>
      </div>
    </div>
  `;
}

// Conecta los botones de un selector; mantener presionado sube o baja rápido (camas con muchas plantas)
function wireStepper(root, initial, min, max, onConfirm, onChange) {
  let value = initial;
  const valueEl = root.querySelector('.stepper-value');
  const render = () => {
    if (valueEl) valueEl.textContent = value;
    if (onChange) onChange(value);
  };
  root.querySelectorAll('.stepper-btn').forEach(btn => {
    const step = Number(btn.getAttribute('data-step'));
    let holdTimer = null;
    let repeatTimer = null;
    let held = false;
    const bump = () => {
      const next = Math.max(min, Math.min(max, value + step));
      if (next !== value) { value = next; render(); }
    };
    const stopHold = () => { clearTimeout(holdTimer); clearInterval(repeatTimer); holdTimer = repeatTimer = null; };
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      held = false;
      holdTimer = setTimeout(() => { held = true; repeatTimer = setInterval(bump, 80); }, 450);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => btn.addEventListener(t, stopHold));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (held) { held = false; return; } // ya subió/bajó mientras se mantenía presionado
      bump();
      playClickSound();
    });
  });
  const confirm = root.querySelector('.stepper-confirm');
  if (confirm) {
    confirm.addEventListener('click', (e) => {
      e.stopPropagation();
      onConfirm(value);
    });
  }
  render();
}

function findCropType(cropTypeId) {
  return currentCropTypes.find(t => t.id === cropTypeId) || DEFAULT_CROP_TYPES.find(t => t.id === cropTypeId) || null;
}

function seedMethodLabel(seed) {
  if (seed.method === 'trasplante') return `🌱 Plántula (semillero ${Math.round((seed.seedbedDays || 28) / 7)} sem.)`;
  if (seed.method === 'colinos') return '🌱 Por colinos (hijuelos)';
  const germ = seed.germinationDays;
  return germ && germ[1] ? `🌰 Semilla directa • germina ${germ[0]}-${germ[1]}d` : '🌰 Semilla directa';
}

window.openPlantingAccordion = function(plotId, plotName) {
  playClickSound();
  activePlantingPlotId = plotId;
  const drawer = document.getElementById("plantingAccordionDrawer");
  const titleEl = document.getElementById("accordionTargetPlotTitle");
  const grid = document.getElementById("seedsCatalogGrid");

  if (!drawer || !grid) return;
  if (titleEl) titleEl.textContent = plotName || "Bancal Seleccionado";

  // Las semillas salen del catálogo real de Firestore: createCrop rechaza IDs que no existen en cropTypes
  const availableSeeds = currentCropTypes.length > 0 ? currentCropTypes : DEFAULT_CROP_TYPES;

  let seedsHtml = '';
  availableSeeds.forEach(seed => {
    const safeName = String(seed.name || '').replace(/'/g, "\\'");
    seedsHtml += `
      <div class="seed-option-card" data-seed-id="${seed.id}" onclick="window.chooseSeedToPlant('${seed.id}', '${plotId}', '${safeName}')">
        <span class="seed-card-icon">${seed.icon || '🌱'}</span>
        <span class="seed-card-name">${seed.name}</span>
        <span class="seed-card-meta">🧺 ~${Math.round((seed.daysToHarvest || 60) / 7)} semanas • 💧 c/${seed.wateringIntervalDays || 2}d</span>
        <span class="seed-card-method">${seedMethodLabel(seed)}</span>
        <button class="btn-plant-this-seed">🌱 Elegir</button>
      </div>
    `;
  });

  grid.innerHTML = seedsHtml;
  const countBar = document.getElementById("plantingCountBar");
  if (countBar) { countBar.style.display = "none"; countBar.innerHTML = ''; }
  drawer.style.display = "flex";
};

// Paso 2 de la siembra: cuántas plantas (queda como conteo inicial del cultivo)
const LAST_SOWN_KEY = "hh_last_sown_count";

window.chooseSeedToPlant = function(cropTypeId, plotId, seedName) {
  playClickSound();
  const bar = document.getElementById("plantingCountBar");
  if (!bar) { window.quickDirectPlant(cropTypeId, plotId, seedName, 4); return; }
  document.querySelectorAll('.seed-option-card').forEach(c => c.classList.toggle('is-chosen', c.getAttribute('data-seed-id') === cropTypeId));

  const seed = findCropType(cropTypeId) || {};
  const remembered = Number(localStorage.getItem(`${LAST_SOWN_KEY}_${cropTypeId}`));
  const initial = Number.isFinite(remembered) && remembered > 0 ? remembered : 4;
  bar.innerHTML = `
    <div class="planting-count-seed">${seed.icon || '🌱'} <strong>${seedName}</strong></div>
    ${stepperHtml('¿Cuántas plantas vas a sembrar?', initial, '🌱 Sembrar')}
  `;
  bar.style.display = "flex";
  wireStepper(bar, initial, 1, 9999, (qty) => {
    try { localStorage.setItem(`${LAST_SOWN_KEY}_${cropTypeId}`, String(qty)); } catch (e) {}
    window.quickDirectPlant(cropTypeId, plotId, seedName, qty);
  });
  bar.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

window.closePlantingAccordion = function() {
  playClickSound();
  const drawer = document.getElementById("plantingAccordionDrawer");
  if (drawer) drawer.style.display = "none";
};

// Toque sobre un bancal del mapa: vacío → selector de semillas directo; bloqueado → aviso
window.openPlotFromMap = function(scope, index) {
  selectedPoiZone = scope;
  const plots = scope === 'colegio' ? currentSchoolPlots : currentPersonalPlots;
  const plot = plots[index];

  if (!plot) {
    if (scope === 'individual') {
      window.openFarmBuildingModal('individual');
    } else {
      playActionBlocked();
      window.showGameToast("Este bancal aún no existe en la huerta escolar.", "🔒", "Bancal no disponible");
    }
    return;
  }
  if (plot.gameStatus === 'bloqueada') {
    playActionBlocked();
    window.showGameToast("Cosecha el bancal anterior para desbloquear este.", "🔒", "Bancal bloqueado");
    return;
  }

  window.openFarmBuildingModal(scope);
  window.openPlantingAccordion(plot.id, plot.name || `Bancal #${index + 1}`);
};

window.quickDirectPlant = async function(cropTypeId, plotId, seedName, plantCountToSow = 4) {
  playClickSound();
  const user = window.currentUserGlobal || null;
  if (!user) {
    if (typeof window.showGameToast === 'function') {
      window.showGameToast("Debes iniciar sesión con tu cuenta de Green Force para sembrar.", "🔒", "Acceso Requerido");
    }
    return;
  }
  if (isPlantingInProgress) return;
  isPlantingInProgress = true;

  try {
    const drawer = document.getElementById("plantingAccordionDrawer");
    if (drawer) drawer.style.display = "none";

    // La siembra se ve en el mapa: cerrar el diálogo y dejar caer la semilla en el bancal
    window.closeBuildingDialog();
    const bedEl = document.querySelector(`.iso-crop-bed-cell[data-plot-id="${plotId}"]`);
    const seedIcon = (currentCropTypes.find(t => t.id === cropTypeId) || {}).icon;
    walkFarmerTo(bedEl);
    playFertilizing();
    animatePlanting(bedEl, '🌱');

    await createCrop({
      cropTypeId,
      plotId,
      quantity: Math.max(1, Math.round(Number(plantCountToSow) || 1)),
      notes: "Sembrado desde el jardín 2.5D",
      user
    });

    awardRewards(bedEl, 20, 10, '#a5d6a7');
    spawnWorldText(bedEl, `${seedIcon || '🌱'} ${Math.max(1, Math.round(Number(plantCountToSow) || 1))} × ${seedName}`, '#ffd54f');
    await awardUserGamification(user.uid, 20, 10);

    if (onRefreshDataCallback) {
      setTimeout(() => onRefreshDataCallback(), 900);
    }
  } catch (err) {
    console.error("Error al sembrar desde acordeón:", err);
    window.showGameToast("No se pudo sembrar: " + err.message, "⚠️", "Error");
  } finally {
    isPlantingInProgress = false;
  }
};

window.closeBuildingDialog = function() {
  playClickSound();
  const modal = document.getElementById("farmBuildingModal");
  if (modal) {
    modal.classList.remove("active");
    modal.style.display = "none";
  }
};

window.quickActivatePracticePlot = async function(slotNumber) {
  playClickSound();
  const user = window.currentUserGlobal || null;
  if (!user) {
    window.showGameToast("Debes iniciar sesión con tu cuenta de Green Force.", "🌱", "Acceso Requerido");
    return;
  }
  try {
    const name = `Cama de Práctica #${slotNumber}`;
    const description = "Parcela individual virtual de entrenamiento";
    await createPracticePlot({ name, description, user });
    window.showGameToast(`¡Cama de Práctica #${slotNumber} activada!`, "🪴", "Nueva Parcela");
    if (onRefreshDataCallback) {
      await onRefreshDataCallback();
      setTimeout(() => {
        window.openFarmBuildingModal('individual');
      }, 350);
    }
  } catch (err) {
    window.showGameToast(err.message, "⚠️", "Atención");
  }
};

window.triggerOpenSiembraModal = function(plotId) {
  playClickSound();
  window.closeBuildingDialog();
  const modal = document.getElementById("siembraModal");
  const selectPlot = document.getElementById("plotSelect");
  if (selectPlot && plotId) selectPlot.value = plotId;
  if (modal) modal.classList.add("active");
};

window.focusBuildingOnMap = function(zone) {
  const buildingEl = document.getElementById(`building_${zone}`);
  const viewport = document.getElementById("overworldViewport");
  if (!buildingEl || !viewport) return;

  const bLeft = parseFloat(buildingEl.style.left) || 200;
  const bTop = parseFloat(buildingEl.style.top) || 200;
  const vpWidth = viewport.clientWidth || 380;
  const vpHeight = viewport.clientHeight || 520;

  cameraState.x = (vpWidth / 2) - ((bLeft + 100) * cameraState.scale);
  cameraState.y = (vpHeight / 2) - ((bTop + 100) * cameraState.scale);
  clampCameraBounds(vpWidth, vpHeight);
  applyCameraTransform();
};

// ══════════════════════════════════════════════════════════════════════════
//  PUENTE Y ANIMALES DEL CAMPO
// ══════════════════════════════════════════════════════════════════════════

// Moscas zumbando sobre el abono y la fruta: van dentro del dibujo del edificio,
// así siguen a la compostera y al mercado aunque se cambien de lugar ([left%, top%] del dibujo)
function getFliesHtml(spots) {
  return spots.map(([left, top], i) => `
              <div class="iso-fly" style="top: ${top}%; left: ${left}%; animation-delay: -${(i * 0.37).toFixed(2)}s; animation-duration: ${(1.6 + (i % 3) * 0.35).toFixed(2)}s;">🪰</div>`).join('');
}

// Puente que ATRAVIESA el río (de la orilla de arriba a la de abajo): tablas atravesadas y barandas a los lados
function getBridgeSVG() {
  const w = 96, top = BRIDGE.y - 92, bottom = BRIDGE.y + 92;
  const left = BRIDGE.x - w / 2, right = BRIDGE.x + w / 2;
  let planks = '';
  for (let y = top + 6; y < bottom - 4; y += 13) {
    planks += `<rect x="${left + 4}" y="${y}" width="${w - 8}" height="10" rx="2" fill="${(y / 13) % 2 < 1 ? '#8d6e63' : '#7b5e52'}" stroke="#4e342e" stroke-width="1.5" />`;
  }
  const posts = [top + 4, BRIDGE.y - 30, BRIDGE.y + 30, bottom - 4]
    .map(y => `<circle cx="${left - 2}" cy="${y}" r="7" fill="#5d4037" stroke="#3e2723" stroke-width="2" /><circle cx="${right + 2}" cy="${y}" r="7" fill="#5d4037" stroke="#3e2723" stroke-width="2" />`)
    .join('');
  return `
    <g class="iso-bridge">
      <!-- Tierra pisada en cada orilla, donde empieza y termina el puente -->
      <ellipse cx="${BRIDGE.x}" cy="${top - 4}" rx="70" ry="22" fill="#a1887f" opacity="0.7" />
      <ellipse cx="${BRIDGE.x}" cy="${bottom + 4}" rx="70" ry="22" fill="#a1887f" opacity="0.7" />
      <!-- Sombra sobre el agua -->
      <rect x="${left + 10}" y="${top + 14}" width="${w}" height="${bottom - top}" rx="8" fill="rgba(0,0,0,0.28)" />
      <!-- Tablero -->
      <rect x="${left}" y="${top}" width="${w}" height="${bottom - top}" rx="8" fill="#6d4c41" stroke="#3e2723" stroke-width="4" />
      ${planks}
      <!-- Barandas a lo largo del puente -->
      <rect x="${left - 6}" y="${top}" width="8" height="${bottom - top}" rx="3" fill="#a1887f" stroke="#3e2723" stroke-width="2" />
      <rect x="${right - 2}" y="${top}" width="8" height="${bottom - top}" rx="3" fill="#a1887f" stroke="#3e2723" stroke-width="2" />
      ${posts}
    </g>
  `;
}

// Vaca vista de lado (mira a la derecha). Las patas en diagonal se mueven juntas, como al caminar de verdad.
function cowSVG(variant = 0) {
  const spot = variant === 1 ? '#6d4c41' : '#263238';
  return `
    <svg class="animal-svg" viewBox="0 0 92 64" width="92" height="64" aria-hidden="true">
      <g class="anim-body">
        <path class="cow-tail" d="M 16 24 Q 6 30 9 44" stroke="#455a64" stroke-width="3" fill="none" stroke-linecap="round" />
        <circle class="cow-tail-tip" cx="9" cy="45" r="3.5" fill="${spot}" />
        <!-- patas del fondo (más oscuras) -->
        <g class="leg leg-b"><rect x="22" y="36" width="7" height="20" rx="3" fill="#cfd8dc" /><rect x="22" y="52" width="7" height="5" rx="1.5" fill="#37474f" /></g>
        <g class="leg leg-a"><rect x="56" y="36" width="7" height="20" rx="3" fill="#cfd8dc" /><rect x="56" y="52" width="7" height="5" rx="1.5" fill="#37474f" /></g>
        <!-- cuerpo -->
        <ellipse cx="42" cy="30" rx="28" ry="15" fill="#fafafa" stroke="#37474f" stroke-width="2" />
        <path d="M 30 18 Q 40 14 44 22 Q 40 30 30 27 Z" fill="${spot}" />
        <path d="M 52 30 Q 62 26 64 36 Q 56 42 50 38 Z" fill="${spot}" />
        <ellipse cx="22" cy="34" rx="6" ry="5" fill="${spot}" />
        <ellipse cx="40" cy="44" rx="6" ry="3.5" fill="#f8bbd0" stroke="#c2185b" stroke-width="1" />
        <!-- patas del frente -->
        <g class="leg leg-a"><rect x="27" y="38" width="8" height="20" rx="3" fill="#fafafa" stroke="#37474f" stroke-width="1.5" /><rect x="27" y="54" width="8" height="5" rx="1.5" fill="#263238" /></g>
        <g class="leg leg-b"><rect x="60" y="38" width="8" height="20" rx="3" fill="#fafafa" stroke="#37474f" stroke-width="1.5" /><rect x="60" y="54" width="8" height="5" rx="1.5" fill="#263238" /></g>
        <!-- cabeza (baja al pastar) -->
        <g class="cow-head">
          <path d="M 74 16 L 70 9 M 82 16 L 85 9" stroke="#bcaaa4" stroke-width="3" stroke-linecap="round" />
          <ellipse cx="70" cy="18" rx="6" ry="3.5" fill="${spot}" transform="rotate(-25 70 18)" />
          <ellipse cx="78" cy="24" rx="10" ry="9" fill="#fafafa" stroke="#37474f" stroke-width="2" />
          <ellipse cx="84" cy="29" rx="7" ry="5.5" fill="#f8bbd0" stroke="#c2185b" stroke-width="1" />
          <circle cx="83" cy="29" r="1.1" fill="#880e4f" /><circle cx="87" cy="29" r="1.1" fill="#880e4f" />
          <circle cx="79" cy="21" r="1.8" fill="#263238" />
        </g>
      </g>
    </svg>
  `;
}

// Gallina vista de lado (mira a la derecha); picotea cuando se detiene
function chickenSVG(variant = 0) {
  const feather = variant === 1 ? '#a1662f' : '#fffdf7';
  const wing = variant === 1 ? '#7b4a1e' : '#eee6d6';
  return `
    <svg class="animal-svg" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">
      <g class="anim-body">
        <g class="leg leg-a"><path d="M 19 30 L 17 39 M 17 39 L 13 40 M 17 39 L 20 40" stroke="#f57c00" stroke-width="2.4" stroke-linecap="round" fill="none" /></g>
        <g class="leg leg-b"><path d="M 25 30 L 26 39 M 26 39 L 22 40 M 26 39 L 29 40" stroke="#ef6c00" stroke-width="2.4" stroke-linecap="round" fill="none" /></g>
        <path d="M 10 20 Q 3 10 7 6 Q 11 12 14 16 Z" fill="${variant === 1 ? '#3e2723' : '#cfd8dc'}" stroke="#5d4037" stroke-width="1" />
        <ellipse cx="21" cy="24" rx="12" ry="9.5" fill="${feather}" stroke="#795548" stroke-width="1.4" />
        <ellipse class="chicken-wing" cx="19" cy="24" rx="7" ry="4.5" fill="${wing}" stroke="#8d6e63" stroke-width="1" />
        <g class="chicken-head">
          <path d="M 29 8 Q 31 3 33 7 Q 35 3 37 8 Z" fill="#e53935" />
          <circle cx="33" cy="13" r="6" fill="${feather}" stroke="#795548" stroke-width="1.4" />
          <path d="M 38 12 L 43 14 L 38 16 Z" fill="#ffa000" />
          <path d="M 36 17 Q 37 21 35 21 Q 33 20 35 17 Z" fill="#e53935" />
          <circle cx="34.5" cy="11.5" r="1.3" fill="#212121" />
        </g>
      </g>
    </svg>
  `;
}

const FARM_ANIMALS = [
  { id: 'cow1', kind: 'cow', variant: 0, x: 560, y: 760, speed: 26 },
  { id: 'cow2', kind: 'cow', variant: 1, x: 1450, y: 800, speed: 22 },
  { id: 'hen1', kind: 'chicken', variant: 0, x: 900, y: 700, speed: 40 },
  { id: 'hen2', kind: 'chicken', variant: 1, x: 960, y: 760, speed: 36 },
  { id: 'hen3', kind: 'chicken', variant: 0, x: 1650, y: 1350, speed: 38 }
];

function getFarmAnimalsHtml() {
  return FARM_ANIMALS.map(a => `
    <div class="farm-animal farm-animal-${a.kind}" id="animal_${a.id}" style="left: ${a.x}px; top: ${a.y}px; z-index: ${16 + Math.round(a.y / 100)};">
      <div class="farm-animal-flip">${a.kind === 'cow' ? cowSVG(a.variant) : chickenSVG(a.variant)}</div>
      <span class="farm-animal-shadow"></span>
    </div>
  `).join('');
}

// ══════════════════════════════════════════════════════════════════════════
//  MODELOS SVG 2.5D ISOMÉTRICOS DE ALTA FIDELIDAD (ESTILO TOP HEROES)
// ══════════════════════════════════════════════════════════════════════════

function getSchool3DSVG() {
  return `
    <svg viewBox="0 0 240 210" width="220" height="195" class="iso-svg-building" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="schRoofL" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#34495e"/>
          <stop offset="100%" stop-color="#1c2833"/>
        </linearGradient>
        <linearGradient id="schRoofR" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#4a6572"/>
          <stop offset="100%" stop-color="#2c3e50"/>
        </linearGradient>
        <linearGradient id="schWallL" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#b0bec5"/>
          <stop offset="100%" stop-color="#78909c"/>
        </linearGradient>
        <linearGradient id="schWallR" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#cfd8dc"/>
          <stop offset="100%" stop-color="#90a4ae"/>
        </linearGradient>
        <linearGradient id="schDoor" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#8d5b36"/>
          <stop offset="100%" stop-color="#4a2e1b"/>
        </linearGradient>
        <linearGradient id="goldGlow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff59d"/>
          <stop offset="100%" stop-color="#fbc02d"/>
        </linearGradient>
      </defs>

      <ellipse cx="120" cy="180" rx="95" ry="24" fill="rgba(0,0,0,0.35)" />

      <polygon points="35,160 120,135 205,160 120,185" fill="#546e7a" />
      <polygon points="35,160 120,185 120,192 35,167" fill="#37474f" />
      <polygon points="120,185 205,160 205,167 120,192" fill="#263238" />

      <polygon points="50,150 120,130 120,80 50,100" fill="url(#schWallL)" />
      <polygon points="120,130 190,150 190,100 120,80" fill="url(#schWallR)" />

      <polygon points="62,118 78,113 78,135 62,140" fill="url(#goldGlow)" stroke="#37474f" stroke-width="1.5" />
      <polygon points="88,110 104,105 104,127 88,132" fill="url(#goldGlow)" stroke="#37474f" stroke-width="1.5" />
      <polygon points="136,105 152,110 152,132 136,127" fill="url(#goldGlow)" stroke="#37474f" stroke-width="1.5" />
      <polygon points="162,113 178,118 178,140 162,135" fill="url(#goldGlow)" stroke="#37474f" stroke-width="1.5" />

      <polygon points="110,133 130,127 130,165 110,171" fill="url(#schDoor)" stroke="#271810" stroke-width="2" />
      <circle cx="116" cy="151" r="1.8" fill="#ffd54f" />
      <circle cx="124" cy="148" r="1.8" fill="#ffd54f" />

      <polygon points="40,100 120,65 120,78 40,113" fill="url(#schRoofL)" />
      <polygon points="120,65 200,100 200,113 120,78" fill="url(#schRoofR)" />

      <polygon points="100,75 140,65 140,25 100,35" fill="url(#schWallL)" />
      <polygon points="140,65 155,70 155,30 140,25" fill="url(#schWallR)" />
      <polygon points="95,36 120,5 145,26" fill="#c0392b" />
      <polygon points="120,5 160,31 145,26" fill="#e74c3c" />

      <circle cx="120" cy="48" r="11" fill="#fffde7" stroke="#b78103" stroke-width="2" />
      <line x1="120" y1="48" x2="120" y2="40" stroke="#333" stroke-width="2" stroke-linecap="round" />
      <line x1="120" y1="48" x2="126" y2="48" stroke="#333" stroke-width="1.8" stroke-linecap="round" />

      <line x1="120" y1="5" x2="120" y2="-15" stroke="#eceff1" stroke-width="2" />
      <path d="M 120 -15 Q 135 -20 145 -13 Q 135 -8 120 -10 Z" fill="#2e7d32" stroke="#1b5e20" stroke-width="0.8" />

      <circle cx="45" cy="162" r="8" fill="#43a047" />
      <circle cx="53" cy="166" r="6" fill="#66bb6a" />
      <circle cx="195" cy="162" r="8" fill="#43a047" />
      <circle cx="187" cy="166" r="6" fill="#66bb6a" />
      <circle cx="47" cy="160" r="2.5" fill="#e91e63" />
      <circle cx="193" cy="160" r="2.5" fill="#ffeb3b" />
    </svg>
  `;
}

function getRanch3DSVG() {
  return `
    <svg viewBox="0 0 240 210" width="220" height="195" class="iso-svg-building" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="rnchRoofL" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#b71c1c"/>
          <stop offset="100%" stop-color="#7f0000"/>
        </linearGradient>
        <linearGradient id="rnchRoofR" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#e53935"/>
          <stop offset="100%" stop-color="#c62828"/>
        </linearGradient>
        <linearGradient id="rnchWoodL" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#8d5b36"/>
          <stop offset="100%" stop-color="#5a371c"/>
        </linearGradient>
        <linearGradient id="rnchWoodR" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#b27946"/>
          <stop offset="100%" stop-color="#824c24"/>
        </linearGradient>
      </defs>

      <ellipse cx="120" cy="180" rx="90" ry="24" fill="rgba(0,0,0,0.35)" />

      <polygon points="150,70 165,65 165,30 150,35" fill="#546e7a" />
      <polygon points="165,65 175,68 175,33 165,30" fill="#78909c" />
      <circle cx="168" cy="18" r="6" fill="rgba(236,239,241,0.5)" />
      <circle cx="173" cy="8" r="8" fill="rgba(236,239,241,0.4)" />
      <circle cx="180" cy="-4" r="10" fill="rgba(236,239,241,0.3)" />

      <polygon points="40,165 120,140 195,165 120,190" fill="#4e342e" />

      <polygon points="50,155 120,135 120,85 50,105" fill="url(#rnchWoodL)" />
      <line x1="50" y1="105" x2="120" y2="135" stroke="#3e2723" stroke-width="2.5" />
      <line x1="50" y1="155" x2="120" y2="85" stroke="#3e2723" stroke-width="2.5" />

      <polygon points="120,135 190,155 190,105 120,85" fill="url(#rnchWoodR)" />
      <line x1="120" y1="85" x2="190" y2="155" stroke="#4a2e1b" stroke-width="2.5" />
      <line x1="120" y1="135" x2="190" y2="105" stroke="#4a2e1b" stroke-width="2.5" />

      <polygon points="112,98 128,94 128,110 112,114" fill="#3e2723" />
      <path d="M 112 112 Q 120 122 130 112 Z" fill="#ffd54f" stroke="#f57f17" stroke-width="1" />

      <polygon points="110,140 130,134 130,172 110,178" fill="#3e2723" stroke="#211510" stroke-width="2" />
      <polygon points="112,143 128,138 128,170 112,175" fill="#6d4c41" />

      <polygon points="40,105 120,65 120,78 40,118" fill="url(#rnchRoofL)" />
      <polygon points="120,65 200,105 200,118 120,78" fill="url(#rnchRoofR)" />

      <line x1="102" y1="135" x2="102" y2="145" stroke="#333" stroke-width="1.5" />
      <circle cx="102" cy="148" r="4.5" fill="#ffe082" stroke="#ffb300" stroke-width="1.2" />

      <ellipse cx="65" cy="165" rx="7" ry="4" fill="#8d5b36" stroke="#4e342e" stroke-width="1.5" />
      <rect x="58" y="165" width="14" height="14" fill="#6d4c41" stroke="#4e342e" stroke-width="1.2" rx="2" />
      <line x1="58" y1="170" x2="72" y2="170" stroke="#333" stroke-width="1" />
      <line x1="58" y1="175" x2="72" y2="175" stroke="#333" stroke-width="1" />

      <circle cx="180" cy="168" r="9" fill="none" stroke="#5d4037" stroke-width="2" />
      <circle cx="180" cy="168" r="2.5" fill="#3e2723" />
      <line x1="171" y1="168" x2="189" y2="168" stroke="#5d4037" stroke-width="1.5" />
      <line x1="180" y1="159" x2="180" y2="177" stroke="#5d4037" stroke-width="1.5" />
    </svg>
  `;
}

function getCompost3DSVG() {
  return `
    <svg viewBox="0 0 200 170" width="170" height="145" class="iso-svg-building" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="100" cy="145" rx="75" ry="18" fill="rgba(0,0,0,0.35)" />

      <polygon points="25,125 100,105 175,125 100,145" fill="#3e2723" />
      <polygon points="30,120 100,102 100,65 30,83" fill="#5d4037" />
      <polygon points="100,102 170,120 170,83 100,65" fill="#795548" />

      <line x1="30" y1="95" x2="100" y2="77" stroke="#271810" stroke-width="2" />
      <line x1="30" y1="107" x2="100" y2="89" stroke="#271810" stroke-width="2" />
      <line x1="100" y1="77" x2="170" y2="95" stroke="#271810" stroke-width="2" />
      <line x1="100" y1="89" x2="170" y2="107" stroke="#271810" stroke-width="2" />

      <ellipse cx="100" cy="62" rx="42" ry="16" fill="#1b120c" />
      <circle cx="90" cy="58" r="8" fill="#2d1d13" />
      <circle cx="105" cy="56" r="10" fill="#3e2723" />
      <circle cx="118" cy="60" r="7" fill="#4e342e" />

      <circle cx="85" cy="58" r="4" fill="#4caf50" />
      <circle cx="112" cy="54" r="3.5" fill="#81c784" />
      <circle cx="98" cy="64" r="4.5" fill="#388e3c" />

      <line x1="130" y1="62" x2="148" y2="15" stroke="#d7ccc8" stroke-width="3" stroke-linecap="round" />
      <rect x="144" y="10" width="10" height="7" rx="1.5" fill="#ffb300" stroke="#333" stroke-width="1" />

      <circle cx="100" cy="100" r="14" fill="#2e7d32" stroke="#ffd54f" stroke-width="2" />
      <text x="100" y="105" font-size="14" text-anchor="middle" fill="#fff">♻️</text>
    </svg>
  `;
}

function getMarket3DSVG() {
  return `
    <svg viewBox="0 0 200 170" width="170" height="145" class="iso-svg-building" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="100" cy="145" rx="75" ry="18" fill="rgba(0,0,0,0.35)" />

      <polygon points="30,125 100,105 170,125 100,145" fill="#5d4037" />
      <polygon points="30,125 100,145 100,120 30,100" fill="#4e342e" />
      <polygon points="100,145 170,125 170,100 100,120" fill="#3e2723" />

      <line x1="42" y1="108" x2="42" y2="45" stroke="#8d5b36" stroke-width="4" stroke-linecap="round" />
      <line x1="158" y1="108" x2="158" y2="45" stroke="#8d5b36" stroke-width="4" stroke-linecap="round" />
      <line x1="100" y1="120" x2="100" y2="52" stroke="#5a371c" stroke-width="4" stroke-linecap="round" />

      <rect x="50" y="98" width="22" height="14" rx="2" fill="#8d6e63" stroke="#4e342e" stroke-width="1.5" />
      <circle cx="56" cy="103" r="3" fill="#e53935" />
      <circle cx="64" cy="103" r="3" fill="#e53935" />

      <rect x="76" y="104" width="22" height="14" rx="2" fill="#8d6e63" stroke="#4e342e" stroke-width="1.5" />
      <polygon points="80,106 87,112 85,104" fill="#fb8c00" />
      <polygon points="88,106 95,112 93,104" fill="#ff9800" />

      <rect x="105" y="104" width="22" height="14" rx="2" fill="#8d6e63" stroke="#4e342e" stroke-width="1.5" />
      <circle cx="112" cy="108" r="4" fill="#43a047" />
      <circle cx="120" cy="108" r="4" fill="#66bb6a" />

      <polygon points="25,50 100,20 175,50 100,75" fill="#ffffff" />
      <polygon points="40,44 55,38 70,62 55,68" fill="#2e7d32" />
      <polygon points="70,32 85,26 100,50 85,56" fill="#2e7d32" />
      <polygon points="100,20 115,26 130,50 115,44" fill="#2e7d32" />
      <polygon points="130,32 145,38 160,62 145,56" fill="#2e7d32" />

      <path d="M 25 50 Q 37 60 50 54 Q 62 65 75 58 Q 87 70 100 65 Q 112 70 125 58 Q 137 65 150 54 Q 162 60 175 50" fill="none" stroke="#1b5e20" stroke-width="3" />

      <line x1="140" y1="62" x2="140" y2="78" stroke="#ffb300" stroke-width="1.5" />
      <line x1="133" y1="78" x2="147" y2="78" stroke="#ffb300" stroke-width="2" />
      <ellipse cx="133" cy="85" rx="4" ry="2" fill="#ffe082" />
      <ellipse cx="147" cy="85" rx="4" ry="2" fill="#ffe082" />
    </svg>
  `;
}

// ══════════════════════════════════════════════════════════════════════════
//  HUERTA CON CERCA DE MADERA Y BANCALES ARADOS 2.5D (ESTILO TOP HEROES)
// ══════════════════════════════════════════════════════════════════════════

function getFencedHuertaGarden3D(cropsList, plotsList, scope) {
  const isSchool = scope === 'colegio';
  const label = isSchool ? '🌾 Huerta Escolar' : '🪴 Mi Parcela de Práctica';
  const nowMs = Date.now();

  let bedsHtml = '';
  const totalBeds = 6;

  for (let i = 0; i < totalBeds; i++) {
    const plot = (plotsList && plotsList[i]) ? plotsList[i] : null;
    const crop = (plot && cropsList) ? cropsList.find(c => c.plotId === plot.id && c.status !== 'cosechado' && c.status !== 'perdido') : null;

    // Bancal vacío o bloqueado: tierra sin plantas falsas, y un toque abre directamente el selector de semillas
    if (!crop) {
      const isLocked = !plot || plot.gameStatus === 'bloqueada';
      bedsHtml += `
        <div class="iso-crop-bed-cell ${isLocked ? 'bed-cell-locked' : 'bed-cell-empty'}"
             id="bed_${scope}_${i}" data-plot-id="${plot ? plot.id : ''}"
             title="${isLocked ? 'Bancal bloqueado' : 'Toca para sembrar'}"
             onclick="event.stopPropagation(); window.openPlotFromMap('${scope}', ${i});">
          <span class="bed-sprite-crop">${isLocked ? '🔒' : '➕'}</span>
        </div>
      `;
      continue;
    }

    let stageIcon = '🌱';
    let bubbleAction = null;
    let bubbleText = '';
    let bubbleClass = '';

    const plantedMs = crop.plantedDate ? crop.plantedDate.toMillis() : nowMs;
    const harvestMs = crop.expectedHarvestDate ? crop.expectedHarvestDate.toMillis() : (plantedMs + 30 * 86400000);
    const totalCycle = Math.max(harvestMs - plantedMs, 1);
    const elapsed = Math.max(nowMs - plantedMs, 0);
    const growthRatio = Math.min(elapsed / totalCycle, 1.0);

    const isWaterDue = crop.nextWateringDue && crop.nextWateringDue.toMillis() <= nowMs + 43200000;
    const isFertDue = crop.nextFertilizingDue && crop.nextFertilizingDue.toMillis() <= nowMs + 43200000;
    const isReady = crop.status === 'listo_para_cosecha' || growthRatio >= 1.0;

    const stageInfo = getCropStageInfo(crop, findCropType(crop.cropTypeId), nowMs);
    stageIcon = stageInfo.stage.icon;

    if (isReady) {
      bubbleAction = 'cosecha';
      bubbleText = '🧺';
      bubbleClass = 'ready-glow';
    } else if (isWaterDue) {
      bubbleAction = 'riego';
      bubbleText = '💧';
      bubbleClass = 'water-glow';
    } else if (isFertDue) {
      bubbleAction = 'fertilizacion';
      bubbleText = '🍃';
      bubbleClass = 'fert-glow';
    }

    bedsHtml += `
      <div class="iso-crop-bed-cell bed-cell-planted ${isReady ? 'bed-cell-ready' : ''}"
           id="bed_${scope}_${i}" data-plot-id="${plot.id}" data-crop-id="${crop.id}"
           title="${crop.cropTypeName}" onclick="event.stopPropagation(); window.openBedActionMenu('${crop.id}', this);">
        ${bubbleAction ? `<div class="mini-harvest-bubble ${bubbleClass}" data-action="${bubbleAction}">${bubbleText}</div>` : ''}
        <span class="bed-sprite-crop">${stageIcon}</span>
        <span class="bed-plant-count" title="${plantCountTitle(crop)}">${plantCount(crop)}</span>
        <span class="bed-growth-bar"><span style="width: ${Math.round(growthRatio * 100)}%;"></span></span>
      </div>
    `;
  }

  return `
    <div class="iso-fenced-garden" id="garden_${scope}" onclick="event.stopPropagation(); window.openFarmBuildingModal('${scope}');">
      <div class="fenced-garden-banner">
        <span>${label}</span>
        <small class="tap-hint"><i class="fas fa-door-open"></i> Entrar</small>
      </div>
      <div class="fenced-garden-fence-top">
        <span class="fence-post">🪵</span>
        <span class="fence-rail">════</span>
        <span class="fence-post">🪵</span>
        <span class="fence-rail">════</span>
        <span class="fence-post">🪵</span>
      </div>
      <div class="fenced-garden-soil-field">
        ${bedsHtml}
      </div>
      <div class="fenced-garden-fence-bottom">
        <span class="fence-post">🪵</span>
        <span class="fence-rail">════</span>
        <span class="fence-post">🪵</span>
        <span class="fence-rail">════</span>
        <span class="fence-post">🪵</span>
      </div>
    </div>
  `;
}

// ══════════════════════════════════════════════════════════════════════════
//  MOTOR DE CÁMARA 2.5D (PAN, ZOOM Y PINCH TÁCTIL)
// ══════════════════════════════════════════════════════════════════════════

// Elementos de interfaz sobre el mapa: tocarlos nunca debe arrastrar la cámara
const CAMERA_IGNORE_SELECTOR = '.farm-building-modal-overlay, .gf-hud, .map-hud-controls, .edit-mode-banner, .hud-quest-tracker, .bed-action-menu';
let hasCameraInitialized = false;
let hasWindowCameraListeners = false;

function setupCameraControls() {
  const viewport = document.getElementById("overworldViewport");
  const stage = document.getElementById("worldCameraStage");
  if (!viewport || !stage) return;

  // Conservar la posición de cámara entre re-renderizados (p. ej. tras sembrar o regar)
  if (!hasCameraInitialized && viewport.clientWidth > 0) {
    centerCameraOnWorld(viewport);
    hasCameraInitialized = true;
  }
  applyCameraTransform();

  viewport.addEventListener("pointerdown", (e) => {
    if (!e.target.closest('.bed-action-menu, .bed-cell-planted')) closeBedActionMenu();
    if (e.target.closest(CAMERA_IGNORE_SELECTOR)) return;
    if (cameraState.isEditMode && e.target.closest('.iso-building-structure')) {
      return;
    }
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      startPanFrom(e.clientX, e.clientY);
      viewport.classList.add("is-panning");
    } else if (activePointers.size === 2) {
      // Segundo dedo: deja de arrastrar y empieza a pellizcar
      cameraState.isDragging = false;
      pinchState = readPinch();
    }
  });

  setupWheelZoom(viewport);

  if (hasWindowCameraListeners) return;
  hasWindowCameraListeners = true;

  window.addEventListener("pointermove", (e) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const vp = document.getElementById("overworldViewport");
    if (!vp) return;

    if (activePointers.size >= 2 && pinchState) {
      const now = readPinch();
      const factor = now.dist / (pinchState.dist || 1);
      zoomCameraAt(vp, now.midX, now.midY, cameraState.scale * factor);
      // Mover también con los dos dedos
      cameraState.x += now.midX - pinchState.midX;
      cameraState.y += now.midY - pinchState.midY;
      clampCameraBounds(vp.clientWidth, vp.clientHeight);
      applyCameraTransform();
      pinchState = now;
      return;
    }
    if (!cameraState.isDragging) return;
    cameraState.x = e.clientX - cameraState.startX;
    cameraState.y = e.clientY - cameraState.startY;
    clampCameraBounds(vp.clientWidth, vp.clientHeight);
    applyCameraTransform();
  });

  const endPointer = (e) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) pinchState = null;
    if (activePointers.size === 1) {
      // Queda un dedo: seguir arrastrando desde donde está, sin saltos
      const [p] = activePointers.values();
      startPanFrom(p.x, p.y);
      return;
    }
    if (activePointers.size === 0 && cameraState.isDragging) {
      cameraState.isDragging = false;
      const vp = document.getElementById("overworldViewport");
      if (vp) vp.classList.remove("is-panning");
    }
  };
  window.addEventListener("pointerup", endPointer);
  window.addEventListener("pointercancel", endPointer);

  window.addEventListener("resize", () => {
    const vp = document.getElementById("overworldViewport");
    if (!vp || vp.clientWidth === 0) return;
    clampCameraBounds(vp.clientWidth, vp.clientHeight);
    applyCameraTransform();
  });
}

function centerCameraOnWorld(viewport) {
  const vpWidth = viewport.clientWidth || 380;
  const vpHeight = viewport.clientHeight || 520;
  cameraState.scale = Math.max(0.55, Math.min(vpWidth / 580, 0.95));
  // El campo es grande: empezar mirando la huerta del colegio y su vecina en vez del centro vacío
  const school = currentLayout.colegio || DEFAULT_BUILDING_LAYOUT.colegio;
  cameraState.x = vpWidth / 2 - (school.x + 110) * cameraState.scale;
  cameraState.y = vpHeight / 2 - (school.y + 230) * cameraState.scale;
  clampCameraBounds(vpWidth, vpHeight);
}

// Pellizco con dos dedos (eventos de puntero) y touchpad del computador
const activePointers = new Map();
let pinchState = null;

function startPanFrom(clientX, clientY) {
  cameraState.isDragging = true;
  cameraState.startX = clientX - cameraState.x;
  cameraState.startY = clientY - cameraState.y;
}

function readPinch() {
  const [a, b] = [...activePointers.values()];
  return { dist: Math.hypot(a.x - b.x, a.y - b.y), midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
}

// Acercar o alejar dejando quieto el punto que está bajo los dedos (o el puntero)
function zoomCameraAt(viewport, clientX, clientY, newScale) {
  const rect = viewport.getBoundingClientRect();
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale));
  const worldX = (px - cameraState.x) / cameraState.scale;
  const worldY = (py - cameraState.y) / cameraState.scale;
  cameraState.scale = scale;
  cameraState.x = px - worldX * scale;
  cameraState.y = py - worldY * scale;
}

// Touchpad del computador: pellizcar llega como rueda + Ctrl; deslizar con dos dedos mueve el mapa
function setupWheelZoom(viewport) {
  viewport.addEventListener("wheel", (e) => {
    if (e.target.closest('.farm-building-modal-overlay, .bed-action-menu')) return;
    e.preventDefault();
    if (e.ctrlKey) {
      zoomCameraAt(viewport, e.clientX, e.clientY, cameraState.scale * Math.exp(-e.deltaY * 0.01));
    } else {
      // Deslizar con dos dedos (o la rueda) mueve el mapa; para acercar están ➕ ➖ y el pellizco
      cameraState.x -= e.deltaX;
      cameraState.y -= e.deltaY;
    }
    clampCameraBounds(viewport.clientWidth, viewport.clientHeight);
    applyCameraTransform();
  }, { passive: false });
}

function clampCameraBounds(vpWidth, vpHeight) {
  const scaledWidth = WORLD_W * cameraState.scale;
  const scaledHeight = WORLD_H * cameraState.scale;

  // Si el campo entero cabe en pantalla (muy alejado), queda centrado
  if (scaledWidth + 200 <= vpWidth) {
    cameraState.x = (vpWidth - scaledWidth) / 2;
  } else {
    cameraState.x = Math.max(vpWidth - scaledWidth - 100, Math.min(100, cameraState.x));
  }
  if (scaledHeight + 200 <= vpHeight) {
    cameraState.y = (vpHeight - scaledHeight) / 2;
  } else {
    cameraState.y = Math.max(vpHeight - scaledHeight - 100, Math.min(100, cameraState.y));
  }
}

function applyCameraTransform() {
  const stage = document.getElementById("worldCameraStage");
  if (!stage) return;
  stage.style.transform = `translate3d(${cameraState.x}px, ${cameraState.y}px, 0px) scale(${cameraState.scale})`;
}

// Acercar/alejar manteniendo quieto lo que está en el centro de la pantalla
function zoomAroundCenter(newScale) {
  const viewport = document.getElementById("overworldViewport");
  if (!viewport) { cameraState.scale = newScale; return; }
  const cx = viewport.clientWidth / 2;
  const cy = viewport.clientHeight / 2;
  const worldX = (cx - cameraState.x) / cameraState.scale;
  const worldY = (cy - cameraState.y) / cameraState.scale;
  cameraState.scale = newScale;
  cameraState.x = cx - worldX * newScale;
  cameraState.y = cy - worldY * newScale;
}

window.mapZoomIn = function() {
  zoomAroundCenter(Math.min(MAX_SCALE, cameraState.scale * 1.2));
  const viewport = document.getElementById("overworldViewport");
  if (viewport) clampCameraBounds(viewport.clientWidth, viewport.clientHeight);
  applyCameraTransform();
  playClickSound();
};

window.mapZoomOut = function() {
  zoomAroundCenter(Math.max(MIN_SCALE, cameraState.scale / 1.2));
  const viewport = document.getElementById("overworldViewport");
  if (viewport) clampCameraBounds(viewport.clientWidth, viewport.clientHeight);
  applyCameraTransform();
  playClickSound();
};

window.resetCameraView = function({ silent = false } = {}) {
  const viewport = document.getElementById("overworldViewport");
  if (!viewport || viewport.clientWidth === 0) return;
  centerCameraOnWorld(viewport);
  hasCameraInitialized = true;
  applyCameraTransform();
  if (!silent) playClickSound();
};

// ══════════════════════════════════════════════════════════════════════════
//  SISTEMA DE EDICIÓN Y REUBICACIÓN DE EDIFICIOS (DRAG & DROP)
// ══════════════════════════════════════════════════════════════════════════

window.toggleMapEditMode = function() {
  cameraState.isEditMode = !cameraState.isEditMode;
  playClickSound();

  const viewport = document.getElementById("overworldViewport");
  const banner = document.getElementById("editModeBanner");
  const btn = document.getElementById("btnToggleEditMode");

  if (viewport) viewport.classList.toggle("is-edit-mode", cameraState.isEditMode);
  if (banner) banner.style.display = cameraState.isEditMode ? "flex" : "none";
  if (btn) btn.classList.toggle("active-mode", cameraState.isEditMode);
};

function setupBuildingDragHandlers() {
  const buildings = document.querySelectorAll(".iso-building-structure");

  buildings.forEach((el) => {
    // Lo que está más abajo en el campo se dibuja delante (profundidad)
    el.style.zIndex = String(15 + Math.round((parseFloat(el.style.top) || 0) / 100));
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;
    let isDraggingThis = false;
    let isTapCandidate = false;

    const onPointerDown = (e) => {
      startX = e.clientX;
      startY = e.clientY;
      isTapCandidate = true;

      if (!cameraState.isEditMode) {
        // En modo juego normal: NO abrir inmediatamente.
        // Permitir que el gesto sea panning del mapa si el usuario se mueve.
        return;
      }

      e.stopPropagation();
      isDraggingThis = true;
      el.classList.add("is-dragging");

      origLeft = parseFloat(el.style.left) || 0;
      origTop = parseFloat(el.style.top) || 0;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    };

    const onPointerMove = (e) => {
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
      if (dist > 8) {
        isTapCandidate = false; // Se movió más de 8px: es arrastre de cámara, NO un tap
      }

      if (!isDraggingThis || !cameraState.isEditMode) return;
      e.stopPropagation();

      const dx = (e.clientX - startX) / cameraState.scale;
      const dy = (e.clientY - startY) / cameraState.scale;

      // Todo el campo sirve: solo se impide salir del borde y quedar encima de otro edificio
      // (encimados, el de adelante tapaba las camas del otro y el toque abría el edificio equivocado)
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      const clampX = v => Math.max(10, Math.min(WORLD_W - w - 10, Math.round(v)));
      const clampY = v => Math.max(10, Math.min(WORLD_H - h - 10, Math.round(v)));
      const others = getBuildingRects(12, el);
      // Tampoco sobre el río (ni el puente, que está dentro de él): se muestrea la orilla en 5 puntos
      const onRiver = (x, y) => [0, 0.25, 0.5, 0.75, 1].some(f => {
        const ry = riverYAt(x + w * f);
        return ry - 60 < y + h && ry + 60 > y;
      });
      const fits = (x, y) => !onRiver(x, y) && !others.some(o => rectsOverlap({ left: x, top: y, right: x + w, bottom: y + h }, o));

      const curLeft = parseFloat(el.style.left) || 0;
      const curTop = parseFloat(el.style.top) || 0;
      let newLeft = clampX(origLeft + dx);
      let newTop = clampY(origTop + dy);
      // Si ya estaba encimado (distribución vieja), se deja mover libre hasta que salga
      if (fits(curLeft, curTop) && !fits(newLeft, newTop)) {
        // Deslizar a lo largo del otro edificio en vez de quedarse pegado
        if (fits(newLeft, curTop)) newTop = curTop;
        else if (fits(curLeft, newTop)) newLeft = curLeft;
        else { newLeft = curLeft; newTop = curTop; }
      }

      el.style.left = `${newLeft}px`;
      el.style.top = `${newTop}px`;
      el.style.zIndex = String(15 + Math.round(newTop / 100));

      const zone = el.getAttribute("data-zone");
      if (zone && currentLayout[zone]) {
        currentLayout[zone].x = newLeft;
        currentLayout[zone].y = newTop;
      }
      scheduleFarmPathsUpdate();
    };

    const onPointerUp = (e) => {
      if (isDraggingThis) {
        isDraggingThis = false;
        el.classList.remove("is-dragging");
        try { el.releasePointerCapture(e.pointerId); } catch (err) {}
        updateFarmPaths();
        playClickSound();
        return;
      }

      // La huerta cercada maneja sus propios toques (bancales y botón Entrar)
      if (e.target.closest('.iso-fenced-garden')) {
        isTapCandidate = false;
        return;
      }

      // Si no estábamos en modo edición y el movimiento fue mínimo (un tap genuino):
      if (!cameraState.isEditMode && isTapCandidate) {
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (dist < 8) {
          const zone = el.getAttribute("data-zone");
          if (zone) {
            window.onBuildingClick(zone);
          }
        }
      }
      isTapCandidate = false;
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", () => {
      isDraggingThis = false;
      isTapCandidate = false;
    });
  });
}

window.saveMapLayout = function() {
  const buildings = [...document.querySelectorAll('.iso-building-structure')];
  const overlapping = buildings.some(el => {
    const r = { left: el.offsetLeft, top: el.offsetTop, right: el.offsetLeft + el.offsetWidth, bottom: el.offsetTop + el.offsetHeight };
    return getBuildingRects(0, el).some(o => rectsOverlap(r, o));
  });
  if (overlapping) {
    playActionBlocked();
    window.showGameToast("Hay edificios encimados. Sepáralos para que cada toque abra el correcto.", "⚠️", "Revisa el mapa");
    return;
  }
  saveBuildingLayout(currentLayout);
  playBuildingEnterSound();
  window.showGameToast("Distribución de edificios guardada con éxito.", "✨", "Mapa Guardado");
  window.toggleMapEditMode();
};

window.cancelMapLayout = function() {
  playClickSound();
  currentLayout = loadBuildingLayout();
  for (const [zone, pos] of Object.entries(currentLayout)) {
    const el = document.getElementById(`building_${zone}`);
    if (el) {
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
    }
  }
  updateFarmPaths();
  window.toggleMapEditMode();
};

// ══════════════════════════════════════════════════════════════════════════
//  SENDEROS: de la entrada de cada edificio hasta el puente de su orilla
// ══════════════════════════════════════════════════════════════════════════
function updateFarmPaths() {
  const layer = document.getElementById("farmPathsLayer");
  if (!layer) return;
  // Si el mapa se armó oculto (se entra por la Huerta 3D), los edificios aún no miden nada:
  // se espera a que la Granja 2.5D se vea para trazar los senderos
  const anyBuilding = document.querySelector('.iso-building-structure');
  if (!anyBuilding || anyBuilding.offsetWidth === 0) {
    clearTimeout(farmPathsRetry);
    farmPathsRetry = setTimeout(() => { if (layer.isConnected) updateFarmPaths(); }, 600);
    return;
  }
  const paths = [...document.querySelectorAll('.iso-building-structure')].map(el => {
    const sprite = el.querySelector('.iso-building-sprite');
    const fx = el.offsetLeft + (sprite ? sprite.offsetLeft + sprite.offsetWidth / 2 : el.offsetWidth / 2);
    const fy = el.offsetTop + (sprite ? sprite.offsetTop + sprite.offsetHeight * 0.85 : el.offsetHeight);
    const north = fy < riverYAt(fx);
    const lx = BRIDGE.x;
    const ly = north ? BRIDGE.y - 100 : BRIDGE.y + 100;
    const midY = (fy + ly) / 2;
    return `M ${Math.round(fx)} ${Math.round(fy)} C ${Math.round(fx)} ${Math.round(midY)}, ${lx} ${Math.round(midY)}, ${lx} ${ly}`;
  });
  layer.innerHTML = paths.map(d => `
    <path d="${d}" stroke="#8d6e63" stroke-width="34" fill="none" opacity="0.5" stroke-linecap="round" />
    <path d="${d}" stroke="#d7ccc8" stroke-width="20" fill="none" opacity="0.45" stroke-linecap="round" />`).join('');
}

let farmPathsFrame = 0;
let farmPathsRetry = null;
function scheduleFarmPathsUpdate() {
  if (farmPathsFrame) return;
  farmPathsFrame = requestAnimationFrame(() => { farmPathsFrame = 0; updateFarmPaths(); });
}

// ══════════════════════════════════════════════════════════════════════════
//  SELECCIÓN Y ENTRADA INMEDIATA A LA HUERTA
// ══════════════════════════════════════════════════════════════════════════

let lastBuildingClickTime = 0;
window.onBuildingClick = function(zone) {
  if (cameraState.isEditMode) return;
  const now = Date.now();
  if (now - lastBuildingClickTime < 450) return;
  lastBuildingClickTime = now;

  playClickSound();
  selectedPoiZone = zone;

  const buildingEl = document.getElementById(`building_${zone}`);
  if (buildingEl) {
    const bLeft = parseFloat(buildingEl.style.left) || 200;
    const bTop = parseFloat(buildingEl.style.top) || 200;

    const farmer = document.getElementById("farmerAvatar");
    const spriteWrapper = document.getElementById("farmerSpriteWrapper");
    if (farmer) {
      const currentLeft = parseFloat(farmer.style.left) || 480;
      if (spriteWrapper) {
        if (bLeft < currentLeft) spriteWrapper.classList.add("facing-left");
        else spriteWrapper.classList.remove("facing-left");
      }
      farmer.style.transition = "top 0.8s cubic-bezier(0.25, 1, 0.5, 1), left 0.8s cubic-bezier(0.25, 1, 0.5, 1)";
      farmer.style.top = `${bTop + 80}px`;
      farmer.style.left = `${bLeft + 30}px`;
    }
  }

  // La biblioteca abre su libro (no necesita sesión: son fichas para leer)
  if (zone === 'biblioteca') {
    playBuildingEnterSound();
    openLibraryBook();
    return;
  }

  // Si es un edificio activo (Colegio o Mi Huerta), ABRIR EL DIÁLOGO DEL EDIFICIO SOBRE EL MAPA
  if (zone === 'colegio' || zone === 'individual') {
    window.openFarmBuildingModal(zone);
    return;
  }

  // Si está bloqueado (Compostera o Mercado), notificar con Game Toast con diseño
  if (zone.startsWith('locked')) {
    // El nivel lo calcula huerta.js (levels.js): la compostera se abre en el 5 y el mercado en el 10
    const level = (window.currentUserGlobal && window.currentUserGlobal.farmLevel) || 1;
    if (zone === 'locked_compost') {
      if (level >= 5) window.showGameToast("¡Ya la abriste! Muy pronto aquí prepararás abono con los restos de la huerta.", "🍂", "Compostera abierta");
      else { playActionBlocked(); window.showGameToast("Se abre en el nivel 5. Gana XP regando, sembrando, cosechando y en el quiz.", "🔒", "Compostera Bloqueada"); }
    } else {
      if (level >= 10) window.showGameToast("¡Ya lo abriste! Muy pronto aquí podrás cambiar semillas y cosechas.", "🧺", "Mercado verde abierto");
      else { playActionBlocked(); window.showGameToast("Se abre en el nivel 10. Gana XP regando, sembrando, cosechando y en el quiz.", "🔒", "Mercado Verde Bloqueado"); }
    }
  }
};

// ══════════════════════════════════════════════════════════════════════════
//  ACCIONES EN EL MUNDO: MENÚ SOBRE EL BANCAL + ANIMACIONES (SIN VENTANAS)
// ══════════════════════════════════════════════════════════════════════════

const DUE_SOON_MS = 43200000;
let isBedActionRunning = false;

function findCropById(cropId) {
  return [...currentSchoolCrops, ...currentPersonalCrops].find(c => c.id === cropId) || null;
}

function getCropActionState(crop) {
  const nowMs = Date.now();
  const plantedMs = crop.plantedDate ? crop.plantedDate.toMillis() : nowMs;
  const harvestMs = crop.expectedHarvestDate ? crop.expectedHarvestDate.toMillis() : (plantedMs + 30 * 86400000);
  const growthRatio = Math.min(Math.max(nowMs - plantedMs, 0) / Math.max(harvestMs - plantedMs, 1), 1.0);
  return {
    growthRatio,
    isWaterDue: !!(crop.nextWateringDue && crop.nextWateringDue.toMillis() <= nowMs + DUE_SOON_MS),
    isFertDue: !!(crop.nextFertilizingDue && crop.nextFertilizingDue.toMillis() <= nowMs + DUE_SOON_MS),
    isReady: crop.status === 'listo_para_cosecha' || growthRatio >= 1.0
  };
}

// "en 2d", "en 5h"… para las labores que aún no tocan
function timeUntilLabel(ts) {
  if (!ts) return '—';
  const diffMs = ts.toMillis() - Date.now();
  if (diffMs <= DUE_SOON_MS) return '¡Ya!';
  const days = Math.round(diffMs / 86400000);
  return days >= 1 ? `en ${days}d` : `en ${Math.max(1, Math.round(diffMs / 3600000))}h`;
}

// Posición de un elemento relativa al viewport del juego (x = centro, y = borde superior)
function getPointInViewport(el) {
  const viewport = document.getElementById("overworldViewport");
  if (!viewport || !el) return null;
  const vpRect = viewport.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2 - vpRect.left, y: r.top - vpRect.top, w: r.width, h: r.height, viewport };
}

function getBedElementForCrop(cropId) {
  return document.querySelector(`.iso-crop-bed-cell[data-crop-id="${cropId}"]`);
}

function closeBedActionMenu() {
  const menu = document.getElementById("bedActionMenu");
  if (menu) menu.remove();
  document.querySelectorAll('.bed-cell-selected').forEach(el => el.classList.remove('bed-cell-selected'));
}

window.openBedActionMenu = function(cropId, bedEl) {
  if (cameraState.isEditMode || isBedActionRunning) return;
  const crop = findCropById(cropId);
  if (!crop || !bedEl) return;

  closeBedActionMenu();
  playClickSound();
  bedEl.classList.add('bed-cell-selected');

  const st = getCropActionState(crop);
  const pos = getPointInViewport(bedEl);
  if (!pos) return;

  const info = getCropStageInfo(crop, findCropType(crop.cropTypeId));
  const harvestDateStr = info.expectedHarvestDate.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  const timelineHtml = info.stages.map((stage, i) => `
    <span class="stage-step ${i < info.stageIndex || info.isReady ? 'is-done' : ''} ${i === info.stageIndex && !info.isReady ? 'is-current' : ''}" title="${stage.name} (hasta el día ${stage.untilDay})">${stage.icon}</span>
  `).join('<span class="stage-link"></span>');

  const menu = document.createElement('div');
  menu.id = 'bedActionMenu';
  menu.className = 'bed-action-menu';
  menu.innerHTML = `
    <div class="bed-menu-title">${crop.cropTypeIcon || '🌱'} ${crop.cropTypeName}</div>
    <div class="bed-menu-stage">
      <strong>${info.stage.icon} ${info.stage.name}</strong>
      <span>${info.isReady ? '¡Lista para cosechar!' : `Semana ${info.week} de ${info.totalWeeks} • cosecha ~${harvestDateStr}`}</span>
      <div class="stage-timeline">${timelineHtml}</div>
    </div>
    <div class="bed-menu-count">
      <span>🌱 <strong>${plantCountLabel(crop)}</strong></span>
      <span class="bed-menu-count-btns">
        <button class="bed-menu-count-btn" type="button" data-count="1">✏️ Contar</button>
        <button class="bed-menu-count-btn bed-menu-dead-btn" type="button" title="Registrar plantas que se murieron" ${plantCount(crop) > 0 ? '' : 'disabled'}>🥀 Murieron</button>
      </span>
    </div>
    <div class="bed-menu-actions">
      <button class="bed-menu-btn ${st.isWaterDue ? 'is-due' : 'is-waiting'}" data-action="riego">
        <span class="bed-menu-icon">💧</span><span class="bed-menu-caption">${timeUntilLabel(crop.nextWateringDue)}</span>
      </button>
      <button class="bed-menu-btn ${st.isFertDue ? 'is-due' : 'is-waiting'}" data-action="fertilizacion">
        <span class="bed-menu-icon">🍃</span><span class="bed-menu-caption">${timeUntilLabel(crop.nextFertilizingDue)}</span>
      </button>
      <button class="bed-menu-btn ${st.isReady ? 'is-due' : 'is-waiting'}" data-action="cosecha">
        <span class="bed-menu-icon">🧺</span><span class="bed-menu-caption">${st.isReady ? '¡Ya!' : `en ${info.daysLeft}d`}</span>
      </button>
    </div>
    <button class="bed-menu-log-btn" type="button">📋 Bitácora: quién regó y cuándo</button>
  `;
  pos.viewport.appendChild(menu);
  positionFloatingMenu(menu, pos);

  const logBtn = menu.querySelector('.bed-menu-log-btn');
  if (logBtn) {
    logBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.remove();
      openLibraryBook('bitacora', { cropId: crop.id });
    });
  }

  const deadBtn = menu.querySelector('.bed-menu-dead-btn');
  if (deadBtn) {
    deadBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showDeadPlantsStepper(menu, crop, pos);
      positionFloatingMenu(menu, pos);
    });
  }

  const countBtn = menu.querySelector('.bed-menu-count-btn[data-count]');
  if (countBtn) {
    countBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      showPlantCountStepper(menu, crop);
      positionFloatingMenu(menu, pos);
    });
  }

  menu.querySelectorAll('.bed-menu-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = btn.getAttribute('data-action');
      if (action === 'cosecha' && st.isReady) {
        showHarvestQuantityStepper(menu, crop);
      } else {
        closeBedActionMenu();
        runBedAction(action, crop.id);
      }
    });
  });
};

function positionFloatingMenu(menu, pos) {
  const vpWidth = pos.viewport.clientWidth;
  const menuWidth = menu.offsetWidth || 200;
  const menuHeight = menu.offsetHeight || 90;
  const left = Math.max(8, Math.min(vpWidth - menuWidth - 8, pos.x - menuWidth / 2));
  // Encima del bancal; si no cabe (cerca del HUD), debajo
  let top = pos.y - menuHeight - 10;
  if (top < 140) top = pos.y + pos.h + 10;
  // Si tampoco cabe debajo (menú alto, p. ej. plantas muertas), que quede entero en pantalla sobre la barra inferior
  const vpHeight = pos.viewport.clientHeight;
  if (top + menuHeight > vpHeight - 95) top = Math.max(70, vpHeight - menuHeight - 95);
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
}

// Cantidad cosechada dentro del mismo menú: el dato es real y alimenta la investigación
function showHarvestQuantityStepper(menu, crop) {
  playClickSound();
  const countRow = menu.querySelector('.bed-menu-count');
  if (countRow) countRow.remove();
  const actions = menu.querySelector('.bed-menu-actions');
  if (!actions) return;
  actions.outerHTML = stepperHtml('¿Cuántas unidades cosechaste?', 1, '🧺 Cosechar');
  wireStepper(menu.querySelector('.bed-menu-stepper'), 1, 1, 9999, (qty) => {
    closeBedActionMenu();
    runBedAction('cosecha', crop.id, qty);
  });
}

// Conteo dentro del mismo menú: corregir cuántas plantas hay hoy en la cama
function showPlantCountStepper(menu, crop) {
  playClickSound();
  const countRow = menu.querySelector('.bed-menu-count');
  const actions = menu.querySelector('.bed-menu-actions');
  if (countRow) countRow.remove();
  if (!actions) return;
  const sown = plantCountSown(crop);
  actions.outerHTML = stepperHtml(`¿Cuántas plantas hay hoy? <small>(se sembraron ${sown})</small>`, plantCount(crop), '💾 Guardar');
  wireStepper(menu.querySelector('.bed-menu-stepper'), plantCount(crop), 0, 9999, (count) => {
    closeBedActionMenu();
    savePlantCount(crop.id, count);
  });
}

// Plantas muertas dentro del mismo menú: cuántas y por qué (sirve para aprender qué falló)
function showDeadPlantsStepper(menu, crop, pos) {
  playClickSound();
  const countRow = menu.querySelector('.bed-menu-count');
  const actions = menu.querySelector('.bed-menu-actions');
  if (countRow) countRow.remove();
  if (!actions) return;
  const alive = plantCount(crop);
  if (alive < 1) return;
  let cause = 'plaga';
  const causesHtml = Object.entries(DEAD_PLANT_CAUSES).map(([key, label]) =>
    `<button type="button" class="dead-cause-chip ${key === cause ? 'is-active' : ''}" data-cause="${key}">${label}</button>`).join('');
  actions.outerHTML = `
    <div class="dead-plants-panel">
      ${stepperHtml(`¿Cuántas plantas se murieron? <small>(hay ${alive})</small>`, 1, '🥀 Registrar')}
      <div class="dead-cause-label">¿Por qué?</div>
      <div class="dead-cause-chips">${causesHtml}</div>
      <div class="dead-all-warning" hidden>Se murieron todas: la cama quedará libre para sembrar de nuevo.</div>
    </div>`;
  const panel = menu.querySelector('.dead-plants-panel');
  panel.querySelectorAll('.dead-cause-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      cause = chip.getAttribute('data-cause');
      panel.querySelectorAll('.dead-cause-chip').forEach(c => c.classList.toggle('is-active', c === chip));
      playClickSound();
    });
  });
  const warning = panel.querySelector('.dead-all-warning');
  wireStepper(panel.querySelector('.bed-menu-stepper'), 1, 1, alive, (n) => {
    closeBedActionMenu();
    saveDeadPlants(crop.id, n, cause);
  }, (n) => {
    warning.hidden = n < alive;
    if (pos) positionFloatingMenu(menu, pos);
  });
  warning.hidden = 1 < alive;
}

async function saveDeadPlants(cropId, n, cause) {
  const crop = findCropById(cropId);
  const bedEl = getBedElementForCrop(cropId);
  if (!crop) return;
  const user = window.currentUserGlobal || null;
  if (!user) {
    playActionBlocked();
    window.showGameToast("Inicia sesión con tu cuenta de Green Force para registrar plantas muertas.", "🔒", "Acceso Requerido");
    return;
  }
  const before = plantCount(crop);
  const hasInitial = Number(crop.initialQuantity) > 0;
  try {
    const res = await logDeadPlants(cropId, { count: n, cause, user, missingInitial: hasInitial ? null : before });
    if (!hasInitial) crop.initialQuantity = before;
    crop.quantity = res.remaining;
    crop.deadCount = (Number(crop.deadCount) || 0) + res.died;
    if (res.allDead) crop.status = 'perdido';
    playActionBlocked();
    spawnWorldText(bedEl, `🥀 −${res.died}`, '#ef9a9a');
    if (res.allDead) {
      window.showGameToast(`Se perdió el cultivo de ${crop.cropTypeName}. La cama quedó libre para sembrar otra vez.`, "🥀", "Cultivo perdido");
    }
    refreshGardensAfter(300);
  } catch (err) {
    console.error("Error registrando plantas muertas:", err);
    playActionBlocked();
    window.showGameToast("No se pudo registrar: " + err.message, "⚠️", "Error");
  }
}

async function savePlantCount(cropId, count) {
  const crop = findCropById(cropId);
  const bedEl = getBedElementForCrop(cropId);
  if (!crop) return;
  const user = window.currentUserGlobal || null;
  if (!user) {
    playActionBlocked();
    window.showGameToast("Inicia sesión con tu cuenta de Green Force para contar las plantas.", "🔒", "Acceso Requerido");
    return;
  }
  if (count === plantCount(crop)) return;
  const before = plantCount(crop);
  // Cultivos viejos no tenían initialQuantity: lo sembrado era lo que decía quantity antes del primer conteo
  const hasInitial = Number.isFinite(Number(crop.initialQuantity)) && Number(crop.initialQuantity) > 0;
  try {
    await updateCropPlantCount(cropId, count, user, { missingInitial: hasInitial ? null : before });
    if (!hasInitial) crop.initialQuantity = before;
    crop.quantity = count;
    playClickSound();
    spawnWorldText(bedEl, `🌱 ${plantCountLabel(crop)}`, '#a5d6a7');
    refreshGardensAfter(300);
  } catch (err) {
    console.error("Error guardando el conteo de plantas:", err);
    playActionBlocked();
    window.showGameToast("No se pudo guardar el conteo: " + err.message, "⚠️", "Error");
  }
}

async function runBedAction(action, cropId, quantity = 1) {
  const crop = findCropById(cropId);
  const bedEl = getBedElementForCrop(cropId);
  if (!crop) return;

  const st = getCropActionState(crop);
  const allowed = action === 'riego' ? st.isWaterDue : action === 'fertilizacion' ? st.isFertDue : st.isReady;
  if (!allowed) {
    // El juego respeta los intervalos reales: el bancal "dice que no" en vez de abrir una ventana
    playActionBlocked();
    if (bedEl) {
      bedEl.classList.remove('bed-shake');
      void bedEl.offsetWidth;
      bedEl.classList.add('bed-shake');
    }
    const label = action === 'riego' ? `💧 ${timeUntilLabel(crop.nextWateringDue)}`
      : action === 'fertilizacion' ? `🍃 ${timeUntilLabel(crop.nextFertilizingDue)}`
      : `🧺 en ${getCropStageInfo(crop, findCropType(crop.cropTypeId)).daysLeft}d`;
    spawnWorldText(bedEl, `⏳ ${label}`, '#e2e8f0');
    return;
  }

  const user = window.currentUserGlobal || null;
  if (!user) {
    playActionBlocked();
    window.showGameToast("Inicia sesión con tu cuenta de Green Force para cuidar la huerta.", "🔒", "Acceso Requerido");
    return;
  }

  if (isBedActionRunning) return;
  isBedActionRunning = true;
  walkFarmerTo(bedEl);

  try {
    if (action === 'riego') {
      playWatering();
      animateWatering(bedEl);
      await logRiego(cropId, { notes: "Riego desde el mapa 2.5D", user });
      const interval = getCropTypeInterval(crop.cropTypeId, 'wateringIntervalDays', 2);
      crop.nextWateringDue = makeLocalTimestamp(Date.now() + interval * 86400000);
      awardRewards(bedEl, 10, 5, '#4fc3f7');
      await awardUserGamification(user.uid, 10, 5);
      refreshGardensAfter(900);
    } else if (action === 'fertilizacion') {
      playFertilizing();
      animateFertilizing(bedEl);
      await logFertilizacion(cropId, { product: "Compost escolar", notes: "Abono desde el mapa 2.5D", user });
      const interval = getCropTypeInterval(crop.cropTypeId, 'fertilizingIntervalDays', 21);
      crop.nextFertilizingDue = makeLocalTimestamp(Date.now() + interval * 86400000);
      awardRewards(bedEl, 15, 8, '#81c784');
      await awardUserGamification(user.uid, 15, 8);
      refreshGardensAfter(900);
    } else if (action === 'cosecha') {
      const result = await logCosecha(cropId, { quantity, unit: "unidades", isFinalHarvest: true, notes: "Cosecha desde el mapa 2.5D", user });
      animateHarvest(bedEl, crop.cropTypeIcon || '🥬');
      awardRewards(bedEl, 50, 25, '#ffd54f');
      await awardUserGamification(user.uid, 50, 25);
      if (result && result.plotUnlocked) {
        playUnlockPlot();
        // Desbloquear un bancal sí es un gran momento: merece la celebración completa
        window.dispatchEvent(new CustomEvent('huerta:celebrate', {
          detail: { kind: 'desbloqueo', title: `¡${result.unlockedPlotName || 'Nuevo bancal'} desbloqueado!`, subtitle: '+50 XP • +25 Monedas' }
        }));
      } else {
        playHarvest();
      }
      // La cosecha libera el bancal y puede desbloquear otro: recargar datos reales
      setTimeout(() => { if (onRefreshDataCallback) onRefreshDataCallback(); }, 1100);
    }
  } catch (err) {
    console.error("Error en labor del mapa:", err);
    playActionBlocked();
    window.showGameToast("No se pudo registrar la labor: " + err.message, "⚠️", "Error");
    if (onRefreshDataCallback) onRefreshDataCallback();
  } finally {
    isBedActionRunning = false;
  }
}

// Botones del diálogo del edificio: cierran el diálogo y la labor ocurre en el mapa
window.onMapDirectAction = function(evt, action, cropId) {
  if (evt) evt.stopPropagation();
  window.closeBuildingDialog();
  setTimeout(() => {
    const bedEl = getBedElementForCrop(cropId);
    const inMenu = action === 'cosecha' || action === 'contar' || action === 'murieron';
    if (inMenu && bedEl) {
      window.openBedActionMenu(cropId, bedEl);
      const menu = document.getElementById('bedActionMenu');
      const crop = findCropById(cropId);
      const pos = getPointInViewport(bedEl);
      if (menu && crop) {
        if (action === 'cosecha') showHarvestQuantityStepper(menu, crop);
        else if (action === 'murieron') showDeadPlantsStepper(menu, crop, pos);
        else showPlantCountStepper(menu, crop);
        if (pos) positionFloatingMenu(menu, pos);
      }
    } else if (!inMenu) {
      runBedAction(action, cropId);
    }
  }, 250);
};

function getCropTypeInterval(cropTypeId, field, fallback) {
  const type = currentCropTypes.find(t => t.id === cropTypeId);
  return (type && type[field]) || fallback;
}

function makeLocalTimestamp(ms) {
  return { toMillis: () => ms };
}

function refreshGardensAfter(delayMs) {
  setTimeout(refreshGardensInPlace, delayMs);
}

// ── Animaciones ──────────────────────────────────────────────

function isAnimEnabled() {
  return localStorage.getItem('hh_anim_enabled') !== 'false';
}

function spawnFx(className, text, x, y, styleExtra = '') {
  const viewport = document.getElementById("overworldViewport");
  if (!viewport) return null;
  const el = document.createElement('div');
  el.className = `world-fx ${className}`;
  el.textContent = text;
  el.style.cssText = `left: ${x}px; top: ${y}px; ${styleExtra}`;
  viewport.appendChild(el);
  el.addEventListener('animationend', () => el.remove(), { once: true });
  setTimeout(() => el.remove(), 2500);
  return el;
}

function spawnWorldText(bedEl, text, color) {
  const pos = getPointInViewport(bedEl);
  if (!pos) return;
  spawnFx('fx-float-text', text, pos.x, pos.y - 6, `color: ${color};`);
}

function pulseBed(bedEl, className, durationMs) {
  if (!bedEl) return;
  bedEl.classList.add(className);
  setTimeout(() => bedEl.classList.remove(className), durationMs);
}

function animateWatering(bedEl) {
  const pos = getPointInViewport(bedEl);
  if (!pos) return;
  pulseBed(bedEl, 'bed-wet', 1600);
  if (!isAnimEnabled()) return;
  spawnFx('fx-watering-can', '🚿', pos.x + pos.w * 0.35, pos.y - 34);
  for (let i = 0; i < 7; i++) {
    const dx = (Math.random() - 0.5) * pos.w * 0.8;
    spawnFx('fx-drop', '💧', pos.x + dx, pos.y - 20, `animation-delay: ${150 + i * 90}ms;`);
  }
}

function animateFertilizing(bedEl) {
  const pos = getPointInViewport(bedEl);
  if (!pos) return;
  pulseBed(bedEl, 'bed-fertilized', 1400);
  if (!isAnimEnabled()) return;
  ['🍃', '🟤', '🍂', '🍃', '🟤', '🍃'].forEach((bit, i) => {
    const dx = (Math.random() - 0.5) * pos.w;
    spawnFx('fx-sprinkle', bit, pos.x + dx, pos.y - 24, `animation-delay: ${i * 80}ms; --spin: ${Math.round((Math.random() - 0.5) * 540)}deg;`);
  });
}

function animateHarvest(bedEl, icon) {
  const pos = getPointInViewport(bedEl);
  if (!pos) return;
  pulseBed(bedEl, 'bed-harvested', 1200);
  if (!isAnimEnabled()) return;
  const target = getPointInViewport(document.getElementById('hudCoinsValue'));
  const dx = target ? target.x - pos.x : 0;
  const dy = target ? target.y - pos.y : -200;
  for (let i = 0; i < 3; i++) {
    spawnFx('fx-harvest-fly', icon, pos.x, pos.y + pos.h / 2, `--dx: ${dx}px; --dy: ${dy}px; animation-delay: ${i * 120}ms;`);
  }
}

function animatePlanting(bedEl, icon) {
  const pos = getPointInViewport(bedEl);
  if (!pos) return;
  pulseBed(bedEl, 'bed-planted-pop', 1200);
  if (!isAnimEnabled()) return;
  spawnFx('fx-seed-drop', '🌰', pos.x, pos.y - 40);
  setTimeout(() => spawnFx('fx-sprout-pop', icon || '🌱', pos.x, pos.y + pos.h / 2 - 10), 550);
}

// "+XP" que vuela del bancal a la barra superior y suma en vivo
function awardRewards(bedEl, xp, coins, color) {
  spawnWorldText(bedEl, `+${xp} XP`, color);
  const pos = getPointInViewport(bedEl);
  const xpTarget = getPointInViewport(document.getElementById('hudXpValue'));
  if (pos && xpTarget && isAnimEnabled()) {
    spawnFx('fx-xp-orb', '🌟', pos.x, pos.y, `--dx: ${xpTarget.x - pos.x}px; --dy: ${xpTarget.y - pos.y}px;`);
  }
  setTimeout(() => {
    bumpHudValue('hudXpValue', xp);
    bumpHudValue('hudCoinsValue', coins);
  }, 750);
}

function bumpHudValue(id, amount) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = (Number(el.textContent) || 0) + amount;
  const pill = el.closest('.resource-pill');
  if (pill) {
    pill.classList.remove('pill-bump');
    void pill.offsetWidth;
    pill.classList.add('pill-bump');
  }
}

function walkFarmerTo(bedEl) {
  const farmer = document.getElementById("farmerAvatar");
  const stage = document.getElementById("worldCameraStage");
  if (!farmer || !stage || !bedEl) return;
  const stageRect = stage.getBoundingClientRect();
  const r = bedEl.getBoundingClientRect();
  const worldX = (r.left - stageRect.left) / cameraState.scale;
  const worldY = (r.bottom - stageRect.top) / cameraState.scale;
  const spriteWrapper = document.getElementById("farmerSpriteWrapper");
  if (spriteWrapper) spriteWrapper.classList.toggle("facing-left", worldX < (parseFloat(farmer.style.left) || 0));
  farmer.style.transition = "top 0.6s ease-out, left 0.6s ease-out";
  farmer.style.left = `${worldX - 10}px`;
  farmer.style.top = `${worldY - 20}px`;
}

// ══════════════════════════════════════════════════════════════════════════
//  IA DE RUTINAS DE TRABAJO DEL GRANJERO Y ANIMALES
// ══════════════════════════════════════════════════════════════════════════

function initFarmerWorkerAI() {
  if (farmerWorkerTimer) clearInterval(farmerWorkerTimer);

  const farmer = document.getElementById("farmerAvatar");
  const bubble = document.getElementById("farmerBubble");
  const taskText = document.getElementById("farmerTaskText");
  const spriteWrapper = document.getElementById("farmerSpriteWrapper");
  if (!farmer || !bubble || !taskText) return;

  // Recorrido junto a cada edificio, donde esté ubicado. Para cambiar de orilla pasa por el puente.
  const nearBuilding = (zone, dy) => {
    const el = document.getElementById(`building_${zone}`);
    if (!el) return null;
    return { x: el.offsetLeft + el.offsetWidth + 10, y: el.offsetTop + el.offsetHeight * dy };
  };
  const route = [
    { at: () => nearBuilding('colegio', 0.75), text: "🌱 Cuidando los bancales de la Escuela..." },
    { at: () => nearBuilding('individual', 0.75), text: "🌻 Revisando Mi Parcela..." },
    { at: () => nearBuilding('biblioteca', 0.8), text: "📚 Leyendo sobre abonos en la biblioteca..." },
    { at: () => ({ x: BRIDGE.x - 20, y: BRIDGE.y - 150 }), text: "🌉 Cruzando el puente..." },
    { at: () => ({ x: BRIDGE.x - 20, y: BRIDGE.y + 110 }), text: "🚶 Del otro lado del río..." },
    { at: () => nearBuilding('locked_market', 0.6), text: "🧺 Mirando el Mercado Verde..." },
    { at: () => nearBuilding('locked_compost', 0.6), text: "🍂 Aireando el abono en la compostera..." },
    { at: () => ({ x: BRIDGE.x - 20, y: BRIDGE.y + 110 }), text: "🌉 Volviendo por el puente..." },
    { at: () => ({ x: BRIDGE.x - 20, y: BRIDGE.y - 150 }), text: "🚶 De regreso a la huerta..." }
  ];

  let currentWpIndex = 0;

  farmerWorkerTimer = setInterval(() => {
    if (cameraState.isEditMode) return;

    currentWpIndex = (currentWpIndex + 1) % route.length;
    const point = route[currentWpIndex].at();
    if (!point) return;
    const wp = { x: Math.round(point.x), y: Math.round(point.y), text: route[currentWpIndex].text };

    const currentLeft = parseFloat(farmer.style.left) || 480;
    if (spriteWrapper) {
      if (wp.x < currentLeft) spriteWrapper.classList.add("facing-left");
      else spriteWrapper.classList.remove("facing-left");
    }

    farmer.style.transition = "top 4s cubic-bezier(0.4, 0, 0.2, 1), left 4s cubic-bezier(0.4, 0, 0.2, 1)";
    farmer.style.top = `${wp.y}px`;
    farmer.style.left = `${wp.x}px`;

    setTimeout(() => {
      taskText.innerHTML = wp.text;
      bubble.style.display = "block";
      setTimeout(() => { bubble.style.display = "none"; }, 3500);
    }, 4000);
  }, 10000);
}

// Altura del centro del río en una x del mundo (las mismas curvas de RIVER_PATH)
function riverYAt(x) {
  if (x <= 1000) {
    const t = Math.max(0, x) / 1000;
    return (1 - t) * (1 - t) * 1080 + 2 * (1 - t) * t * 960 + t * t * 1050;
  }
  const t = Math.min(1, (x - 1000) / 1000);
  return (1 - t) * (1 - t) * 1050 + 2 * (1 - t) * t * 1140 + t * t * 1100;
}

function getBuildingRects(margin = 0, exceptEl = null) {
  return [...document.querySelectorAll('.iso-building-structure')]
    .filter(el => el !== exceptEl)
    .map(el => ({
      left: el.offsetLeft - margin,
      top: el.offsetTop - margin,
      right: el.offsetLeft + el.offsetWidth + margin,
      bottom: el.offsetTop + el.offsetHeight + margin
    }));
}

function rectsOverlap(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

// Punto de pasto libre: lejos del río y de los edificios, del mismo lado del río que el animal
function pickGrassSpot(fromX, fromY, w, h) {
  const northSide = fromY + h < riverYAt(fromX + w / 2);
  const buildings = getBuildingRects(14);
  for (let i = 0; i < 16; i++) {
    const nx = fromX + (Math.random() - 0.5) * 520;
    const ny = fromY + (Math.random() - 0.5) * 360;
    const x = Math.max(30, Math.min(WORLD_W - w - 30, nx));
    const y = Math.max(140, Math.min(WORLD_H - h - 30, ny));
    const riverY = riverYAt(x + w / 2);
    const feetY = y + h;
    if (northSide ? feetY > riverY - 70 : y < riverY + 60) continue;
    const r = { left: x, top: y, right: x + w, bottom: y + h };
    if (buildings.some(b => rectsOverlap(r, b))) continue;
    return { x, y };
  }
  return null;
}

let animalTimeouts = [];
window.refreshFarmAnimals = () => { initAnimalWanderingAI(); initFlyingBirds(); initButterflies(); };

// ── Aves ──────────────────────────────────────────────────────────
// Vistas desde arriba (como el resto del mapa), miran hacia donde vuelan.
// Cada vuelo entra por un borde al azar y sale por otro; aletean y a ratos planean.
const BIRD_TYPES = [
  { kind: 'paloma', body: '#eceff1', wing: '#cfd8dc', tip: '#90a4ae', head: '#b0bec5', beak: '#ffb74d', size: 46, speed: 150 },
  { kind: 'golondrina', body: '#263c6e', wing: '#1a2a52', tip: '#0d1733', head: '#c0392b', beak: '#37474f', size: 38, speed: 210 },
  { kind: 'gavilan', body: '#8d6e63', wing: '#6d4c41', tip: '#3e2723', head: '#efebe9', beak: '#fbc02d', size: 64, speed: 115 }
];

function birdSVG(t) {
  // Apunta hacia +x. Las alas se pliegan hacia el cuerpo al aletear (scaleY desde la línea del cuerpo).
  return `
    <svg class="bird-svg" viewBox="-50 -50 100 100" width="${t.size}" height="${t.size}">
      <g class="bird-wing bird-wing-top">
        <path d="M 8 -5 C 10 -22, 4 -38, -8 -49 C -12 -36, -16 -20, -14 -5 Z" fill="${t.wing}"/>
        <path d="M -1 -40 C -4 -44, -6 -47, -8 -49 C -11 -42, -12 -37, -12 -32 Z" fill="${t.tip}"/>
      </g>
      <g class="bird-wing bird-wing-bottom">
        <path d="M 8 5 C 10 22, 4 38, -8 49 C -12 36, -16 20, -14 5 Z" fill="${t.wing}"/>
        <path d="M -1 40 C -4 44, -6 47, -8 49 C -11 42, -12 37, -12 32 Z" fill="${t.tip}"/>
      </g>
      <path d="M -22 0 L -34 -9 L -31 0 L -34 9 Z" fill="${t.tip}"/>
      <ellipse cx="0" cy="0" rx="22" ry="8.5" fill="${t.body}"/>
      <circle cx="20" cy="0" r="7" fill="${t.head}"/>
      <path d="M 26 -2.5 L 34 0 L 26 2.5 Z" fill="${t.beak}"/>
    </svg>`;
}

let birdTimeouts = [];
let birdAnimations = [];

function initFlyingBirds() {
  birdTimeouts.forEach(clearTimeout);
  birdTimeouts = [];
  birdAnimations.forEach(a => { try { a.cancel(); } catch (e) {} });
  birdAnimations = [];

  const layer = document.getElementById("farmBirdsLayer");
  if (!layer) return;
  layer.innerHTML = '';
  const enabled = localStorage.getItem('hh_ambient_animals_enabled') !== 'false';
  layer.style.display = enabled ? '' : 'none';
  if (!enabled || typeof Element.prototype.animate !== 'function') return;

  // Un punto fuera del campo en el borde dado (0 arriba, 1 derecha, 2 abajo, 3 izquierda)
  const edgePoint = (edge) => {
    const m = 90;
    if (edge === 0) return { x: Math.random() * WORLD_W, y: -m };
    if (edge === 1) return { x: WORLD_W + m, y: Math.random() * WORLD_H };
    if (edge === 2) return { x: Math.random() * WORLD_W, y: WORLD_H + m };
    return { x: -m, y: Math.random() * WORLD_H };
  };

  BIRD_TYPES.forEach((t, i) => {
    const bird = document.createElement('div');
    bird.className = `farm-bird farm-bird-${t.kind}`;
    bird.innerHTML = `<span class="farm-bird-shadow"></span><span class="farm-bird-body">${birdSVG(t)}</span>`;
    bird.style.opacity = '0';
    layer.appendChild(bird);
    const body = bird.querySelector('.farm-bird-body');
    const shadow = bird.querySelector('.farm-bird-shadow');
    // Cada ave aletea a su ritmo
    bird.style.setProperty('--flap', `${(0.28 + Math.random() * 0.14).toFixed(2)}s`);

    const fly = () => {
      if (!bird.isConnected) return;
      if (document.visibilityState === 'hidden') { birdTimeouts.push(setTimeout(fly, 3000)); return; }
      const startEdge = Math.floor(Math.random() * 4);
      // Sale por otro borde (más a menudo el de enfrente, para que cruce el campo)
      const exitEdge = Math.random() < 0.6 ? (startEdge + 2) % 4 : (startEdge + (Math.random() < 0.5 ? 1 : 3)) % 4;
      const a = edgePoint(startEdge);
      const b = edgePoint(exitEdge);
      const angle = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const speed = t.speed * (0.85 + Math.random() * 0.3);
      const duration = (dist / speed) * 1000;
      body.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
      shadow.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
      bird.classList.toggle('is-gliding', false);
      bird.style.opacity = '1';

      const anim = bird.animate([
        { transform: `translate(${a.x}px, ${a.y}px)` },
        { transform: `translate(${b.x}px, ${b.y}px)` }
      ], { duration, easing: 'linear', fill: 'forwards' });
      birdAnimations.push(anim);

      // A ratos deja de aletear y planea
      const glideTimer = setInterval(() => {
        if (!bird.isConnected) return clearInterval(glideTimer);
        bird.classList.toggle('is-gliding', Math.random() < 0.4);
      }, 1800);

      anim.onfinish = () => {
        clearInterval(glideTimer);
        bird.style.opacity = '0';
        birdAnimations = birdAnimations.filter(x => x !== anim);
        birdTimeouts.push(setTimeout(fly, 2500 + Math.random() * 9000));
      };
    };
    birdTimeouts.push(setTimeout(fly, 800 + i * 3500 + Math.random() * 2500));
  });
}

// ── Mariposas ─────────────────────────────────────────────────────
// Vistas desde arriba: cada una tiene su campo de flores, revolotea sobre él y alrededor,
// a ratos se posa en una flor y de vez en cuando cruza volando hasta otro campo.
const BUTTERFLY_TYPES = [
  { fore: '#ff9800', hind: '#f57c00', edge: '#3e2723', dot: '#fff8e1' }, // monarca
  { fore: '#42a5f5', hind: '#1e88e5', edge: '#0d1b3e', dot: '#e3f2fd' }, // azul
  { fore: '#ffeb3b', hind: '#fbc02d', edge: '#5d4037', dot: '#fffde7' }, // amarilla
  { fore: '#fafafa', hind: '#eeeeee', edge: '#616161', dot: '#9e9e9e' }, // blanca de la col
  { fore: '#ec407a', hind: '#d81b60', edge: '#4a148c', dot: '#fce4ec' }  // rosada
];
const PATCH_RATIO = { 1: 311 / 420, 2: 277 / 420 };

function butterflySVG(t) {
  // Apunta hacia +x. Las alas se pliegan hacia el cuerpo al aletear (scaleY desde la línea del cuerpo).
  const wing = (s) => `
      <g class="bfly-wing">
        <path d="M 2 0 C 4 ${-14 * s}, 16 ${-22 * s}, 18 ${-12 * s} C 20 ${-4 * s}, 10 ${-1 * s}, 2 0 Z" fill="${t.fore}" stroke="${t.edge}" stroke-width="1.6"/>
        <path d="M -1 0 C -4 ${-12 * s}, -16 ${-16 * s}, -16 ${-8 * s} C -15 ${-2 * s}, -6 ${-1 * s}, -1 0 Z" fill="${t.hind}" stroke="${t.edge}" stroke-width="1.6"/>
        <circle cx="12" cy="${-11 * s}" r="2.2" fill="${t.dot}"/>
        <circle cx="-10" cy="${-8 * s}" r="1.7" fill="${t.dot}"/>
      </g>`;
  return `
    <svg class="bfly-svg" viewBox="-24 -24 48 48" width="42" height="42">
      ${wing(1)}
      <g transform="scale(1,-1)">${wing(1)}</g>
      <ellipse cx="0" cy="0" rx="9" ry="2" fill="#3e2723"/>
      <circle cx="9.5" cy="0" r="2.2" fill="#3e2723"/>
      <path d="M 11 -1 Q 16 -4, 18 -7 M 11 1 Q 16 4, 18 7" stroke="#3e2723" stroke-width="0.9" fill="none"/>
    </svg>`;
}

let butterflyTimeouts = [];
let butterflyAnimations = [];

function initButterflies() {
  butterflyTimeouts.forEach(clearTimeout);
  butterflyTimeouts = [];
  butterflyAnimations.forEach(a => { try { a.cancel(); } catch (e) {} });
  butterflyAnimations = [];

  const layer = document.getElementById('farmButterfliesLayer');
  if (!layer) return;
  layer.innerHTML = '';
  const enabled = localStorage.getItem('hh_ambient_animals_enabled') !== 'false';
  layer.style.display = enabled ? '' : 'none';
  if (!enabled || typeof Element.prototype.animate !== 'function') return;

  // Centro y medio tamaño de cada campo (la parte con flores, un poco más arriba que el centro del dibujo)
  const patches = FLOWER_PATCHES.map(p => {
    const h = p.w * (PATCH_RATIO[p.img] || 0.7);
    return { cx: p.x + p.w / 2, cy: p.y + h * 0.45, rx: p.w * 0.42, ry: h * 0.38 };
  });
  const pointIn = (p, spread = 1) => {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread;
    return { x: p.cx + Math.cos(a) * p.rx * r, y: p.cy + Math.sin(a) * p.ry * r };
  };

  const perPatch = [2, 2, 1, 2, 2];
  let n = 0;
  patches.forEach((patch, pi) => {
    for (let k = 0; k < (perPatch[pi] || 1); k++) {
      const t = BUTTERFLY_TYPES[(n++) % BUTTERFLY_TYPES.length];
      const el = document.createElement('div');
      el.className = 'farm-butterfly';
      el.innerHTML = `<span class="farm-butterfly-shadow"></span><span class="farm-butterfly-body">${butterflySVG(t)}</span>`;
      el.style.setProperty('--flap', `${(0.16 + Math.random() * 0.08).toFixed(2)}s`);
      layer.appendChild(el);
      const body = el.querySelector('.farm-butterfly-body');
      const state = { home: pi, pos: pointIn(patch) };
      el.style.transform = `translate(${state.pos.x}px, ${state.pos.y}px)`;

      const step = () => {
        if (!el.isConnected) return;
        if (document.visibilityState === 'hidden') { butterflyTimeouts.push(setTimeout(step, 3000)); return; }
        el.classList.remove('is-resting');
        let target, speed;
        const travel = patches.length > 1 && Math.random() < 0.1;
        if (travel) {
          // Cruza el campo hasta otro jardín de flores
          let to = state.home;
          while (to === state.home) to = Math.floor(Math.random() * patches.length);
          state.home = to;
          target = pointIn(patches[to], 0.6);
          speed = 75 + Math.random() * 25;
        } else {
          // Revolotea sobre su campo, a veces se sale un poco por el borde
          target = pointIn(patches[state.home], Math.random() < 0.3 ? 1.5 : 1);
          speed = 35 + Math.random() * 25;
        }
        const from = state.pos;
        const dx = target.x - from.x, dy = target.y - from.y;
        const dist = Math.hypot(dx, dy) || 1;
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        body.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
        // Vuelo en zigzag: un punto intermedio corrido hacia un lado
        const wob = (Math.random() - 0.5) * Math.min(90, dist * 0.5);
        const mid = { x: from.x + dx / 2 - (dy / dist) * wob, y: from.y + dy / 2 + (dx / dist) * wob };
        const anim = el.animate([
          { transform: `translate(${from.x}px, ${from.y}px)` },
          { transform: `translate(${mid.x}px, ${mid.y}px)` },
          { transform: `translate(${target.x}px, ${target.y}px)` }
        ], { duration: (dist / speed) * 1000, easing: 'ease-in-out', fill: 'forwards' });
        butterflyAnimations.push(anim);
        anim.onfinish = () => {
          butterflyAnimations = butterflyAnimations.filter(x => x !== anim);
          state.pos = target;
          el.style.transform = `translate(${target.x}px, ${target.y}px)`;
          try { anim.cancel(); } catch (e) {}
          // A veces se posa en una flor y abre y cierra las alas despacio
          if (!travel && Math.random() < 0.35) {
            el.classList.add('is-resting');
            butterflyTimeouts.push(setTimeout(step, 1500 + Math.random() * 3500));
          } else {
            butterflyTimeouts.push(setTimeout(step, 80 + Math.random() * 300));
          }
        };
      };
      butterflyTimeouts.push(setTimeout(step, 300 + Math.random() * 2500));
    }
  });
}

function initAnimalWanderingAI() {
  if (animalTimer) clearInterval(animalTimer);
  animalTimeouts.forEach(clearTimeout);
  animalTimeouts = [];

  const layer = document.getElementById("farmAnimalsLayer");
  if (!layer) return;
  // Respeta el interruptor "Animales Ambientales" de Preferencias de la Huerta.
  // No se apaga con "menos movimiento" del sistema: Windows lo activa con el ahorro de energía y congelaba el juego.
  const enabled = localStorage.getItem('hh_ambient_animals_enabled') !== 'false';
  layer.style.display = enabled ? '' : 'none';
  if (!enabled) return;

  FARM_ANIMALS.forEach((a, i) => {
    const el = document.getElementById(`animal_${a.id}`);
    if (!el) return;
    const flip = el.querySelector('.farm-animal-flip');

    const rest = () => {
      el.classList.remove('is-walking');
      el.classList.add('is-grazing');
      const pause = (a.kind === 'cow' ? 3500 : 1500) + Math.random() * (a.kind === 'cow' ? 5000 : 3000);
      animalTimeouts.push(setTimeout(walk, pause));
    };

    const walk = () => {
      if (!el.isConnected) return;
      if (cameraState.isEditMode || document.visibilityState === 'hidden') {
        animalTimeouts.push(setTimeout(walk, 2000));
        return;
      }
      const curX = parseFloat(el.style.left) || a.x;
      const curY = parseFloat(el.style.top) || a.y;
      const spot = pickGrassSpot(curX, curY, el.offsetWidth || 60, el.offsetHeight || 50);
      if (!spot) { rest(); return; }
      const dist = Math.hypot(spot.x - curX, spot.y - curY);
      const secs = Math.max(1.2, dist / a.speed);
      if (flip) flip.classList.toggle('facing-left', spot.x < curX);
      el.classList.remove('is-grazing');
      el.classList.add('is-walking');
      el.style.transition = `left ${secs}s linear, top ${secs}s linear`;
      el.style.left = `${Math.round(spot.x)}px`;
      el.style.top = `${Math.round(spot.y)}px`;
      el.style.zIndex = String(16 + Math.round(spot.y / 100));
      animalTimeouts.push(setTimeout(rest, secs * 1000));
    };

    // Arrancan desfasados para que no caminen todos a la vez
    el.classList.add('is-grazing');
    animalTimeouts.push(setTimeout(walk, 800 + i * 1300));
  });
}

// Generador de Efectos Flotantes de Partículas (+XP)
export function spawnFloatingText(text, x, y, color = "#ffd54f") {
  const el = document.createElement("div");
  el.className = "floating-action-text";
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.color = color;
  document.body.appendChild(el);

  setTimeout(() => {
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }, 1400);
}
