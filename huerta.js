// ══════════════════════════════════════════════════════════════════════════
//  Green Force — Módulo Bitácora de Cultivos (Huerta Escolar)
//  huerta.js — Lógica de Interfaz de Usuario y Controladores
// ══════════════════════════════════════════════════════════════════════════

import { auth, db } from "./firebase-config.js?v=83";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { doc, getDoc, updateDoc, arrayUnion, increment, serverTimestamp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import {
  seedHuertaIfNeeded,
  getCropTypes,
  getPlots,
  getActiveCrops,
  getCropById,
  createCrop,
  logRiego,
  logFertilizacion,
  logCosecha,
  logIncidencia,
  getCropEvents,
  addCropType,
  addPlot,
  saveUserViewPreference,
  awardUserGamification,
  createPracticePlot,
  assignIndividualRealPlot,
  getCropStageInfo,
  getGardenBeds,
  DEFAULT_CROP_TYPES
} from "./huerta-service.js?v=83";
import { LEVELS, levelInfo, showLevelUp, fmt, COMPOST_LEVEL, MARKET_LEVEL } from "./levels.js?v=83";
import { gameHudLevel } from "./game-hud.js?v=83";
import { uploadOrCompressPhoto } from "./image-utils.js?v=83";
import { renderFarmGame } from "./farm-game.js?v=83";
import { renderOverworldMap, updateOverworldData, isOverworldRendered } from "./farm-overworld.js?v=83";
import { initCelebrationOverlay } from "./celebration-overlay.js?v=83";
import { playActionBlocked as playActionBlocked3D, playWatering as playWatering3D, playFertilizing as playFertilizing3D, playHarvest as playHarvest3D, playUnlockPlot as playUnlockPlot3D } from "./farm-sounds.js?v=58";

function showGameAlert(message, icon = "🌱", title = "Green Force") {
  if (typeof window.showGameToast === "function") {
    window.showGameToast(message, icon, title);
  } else {
    alert(message);
  }
}

let currentUser = null;
let userRole = "integrante"; // 'admin', 'lider', 'integrante'
let cropTypesList = [];
let plotsList = [];
let activeCropsList = [];
let selectedCropId = null;
let activeView = "3d"; // 'juego' | 'clasica' | '3d' — la Huerta 3D es la vista al entrar (decisión de Luis)
let activeScope = "colegio"; // 'colegio' | 'individual'
let currentGameState = "overworld"; // 'overworld' | 'board'
let gardenSource = null; // últimos datos de ambas huertas, compartidos por la Granja 2.5D y la Huerta 3D
let huerta3D = null;      // controlador de la escena 3D (solo existe con la pestaña 3D abierta)
let huerta3DAbort = null;

// Elementos DOM
const authStatusElement = document.getElementById("authStatus");
const pendingTasksContainer = document.getElementById("pendingTasksContainer");
const activeCropsContainer = document.getElementById("activeCropsContainer");
const cropTypesContainer = document.getElementById("cropTypesContainer");
const newSiembraBtn = document.getElementById("newSiembraBtn");
const siembraModal = document.getElementById("siembraModal");
const closeSiembraModalBtn = document.getElementById("closeSiembraModalBtn");
const siembraForm = document.getElementById("siembraForm");

// Inicialización de la aplicación
document.addEventListener("DOMContentLoaded", () => {
  initCelebrationOverlay();
  // Al entrar siempre se abre la Huerta 3D; si el equipo no tiene WebGL, la Granja 2.5D
  activeView = hasWebGL() ? "3d" : "juego";
  switchViewTab(activeView);

  onAuthStateChanged(auth, async (user) => {
    if (user) {
      currentUser = user;
      await fetchUserRole(user.uid);
      updateAuthUI(user);

      // Precargar datos de la huerta
      await seedHuertaIfNeeded();
      await loadHuertaData();
    } else {
      currentUser = null;
      userRole = "invitado";
      updateAuthUI(null);
      renderUnauthenticatedState();
      await loadHuertaData();
    }
  });

  setupEventListeners();
  setupSettingsModal();
  setupScopeListeners();
  setupPracticePlotForm();
});

async function fetchUserRole(uid) {
  try {
    const userDoc = await getDoc(doc(db, "users", uid));
    if (userDoc.exists()) {
      const data = userDoc.data();
      userRole = data.role || "integrante";
      // La vista guardada ya no decide la entrada: siempre se abre la Huerta 3D
    }
  } catch (err) {
    console.warn("Error al cargar rol del usuario:", err);
    userRole = "integrante";
  }
}

function updateAuthUI(user) {
  if (authStatusElement) {
    if (user) {
      authStatusElement.innerHTML = `
        <span class="user-badge"><i class="fas fa-user-circle"></i> ${user.displayName || user.email} (${userRole})</span>
      `;
    } else {
      authStatusElement.innerHTML = `
        <a href="login.html" class="btn btn-sm btn-outline"><i class="fas fa-sign-in-alt"></i> Iniciar Sesión</a>
      `;
    }
  }

  // Visibilidad de acciones reservadas para Admin / Líder
  const isAdminOrLider = userRole === "admin" || userRole === "lider";
  if (newSiembraBtn) {
    newSiembraBtn.style.display = (isAdminOrLider || activeScope === 'individual') ? "inline-flex" : "none";
  }
  const practiceBtn = document.getElementById("newPracticePlotBtn");
  if (practiceBtn) {
    practiceBtn.style.display = (user && activeScope === 'individual') ? "inline-flex" : "none";
  }
}

function renderUnauthenticatedState() {
  if (pendingTasksContainer) {
    pendingTasksContainer.innerHTML = `
      <div class="glass-card warning-card">
        <i class="fas fa-lock"></i> Debes iniciar sesión con tu cuenta de Green Force para ver los cultivos y registrar tareas.
      </div>
    `;
  }
  if (activeCropsContainer) activeCropsContainer.innerHTML = "";
  if (cropTypesContainer) cropTypesContainer.innerHTML = "";
}

// El usuario de Firebase Auth no trae el XP ni las monedas: se leen de users/{uid}
// y se le pegan, porque la 2.5D, el tablero y la 3D los leen de ese objeto.
async function refreshUserStats() {
  if (!currentUser) return;
  try {
    const snap = await getDoc(doc(db, "users", currentUser.uid));
    const d = snap.exists() ? snap.data() : {};
    currentUser.farmXp = d.farmXp || 0;
    currentUser.farmCoins = d.farmCoins || 0;
    const info = levelInfo(currentUser.farmXp);
    currentUser.farmLevel = info.level;
    currentUser.levelInfo = info;
    checkLevelUp(info, d.farmLevelSeen);
  } catch (err) {
    console.warn("No se pudieron leer el XP y las monedas:", err);
    return;
  }
  // Si el mapa 2.5D o el tablero ya están dibujados, se actualizan sin redibujar
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("hudXpValue", currentUser.farmXp);
  set("hudCoinsValue", currentUser.farmCoins);
  set("farmXpDisplay", currentUser.farmXp);
  set("farmCoinsDisplay", currentUser.farmCoins);
  applyLevelToMap();
}

// Subida de nivel: el último nivel celebrado se guarda en la cuenta (farmLevelSeen) para
// celebrar una sola vez, en cualquier dispositivo. La primera vez solo se anota.
let levelUpShownFor = 0;
function checkLevelUp(info, seen) {
  if (!currentUser) return;
  const ref = doc(db, "users", currentUser.uid);
  if (typeof seen !== "number") {
    updateDoc(ref, { farmLevelSeen: info.level }).catch((e) => console.warn("Nivel:", e));
    return;
  }
  if (info.level <= seen || levelUpShownFor >= info.level) return;
  levelUpShownFor = info.level;
  updateDoc(ref, { farmLevelSeen: info.level }).catch((e) => console.warn("Nivel:", e));
  const name = currentUser.displayName || "";
  setTimeout(() => showLevelUp({ level: info.level, fromLevel: seen, xp: info.xp, playerName: name }), 700);
}

// 2.5D: insignia de nivel con barra de avance, y la compostera y el mercado se abren por nivel
function applyLevelToMap() {
  const info = currentUser && currentUser.levelInfo;
  // La ficha del jugador (game-hud.js) está en la 2D y en la 3D: se cambia en las dos
  if (info) document.querySelectorAll(".gf-player .gf-level").forEach((el) => { el.outerHTML = gameHudLevel(info); });
  const level = (info && info.level) || 1;
  [["building_locked_compost", COMPOST_LEVEL, "🍂 COMPOSTERA", "🍂 Compostera abierta"],
   ["building_locked_market", MARKET_LEVEL, "🧺 MERCADO VERDE", "🧺 Mercado verde abierto"]].forEach(([id, need, pin, plaque]) => {
    const el = document.getElementById(id);
    if (!el || level < need) return;
    el.classList.remove("locked-building");
    const pinEl = el.querySelector(".building-map-pin");
    if (pinEl) { pinEl.classList.remove("lock-pin"); pinEl.textContent = pin; }
    const pl = el.querySelector(".building-title-plaque");
    if (pl) { pl.textContent = plaque; pl.style.background = "#2e7d32"; pl.style.borderColor = "#a5d6a7"; }
  });
}

async function loadHuertaData() {
  try {
    const userUid = currentUser ? currentUser.uid : null;
    window.currentUserGlobal = currentUser;
    await refreshUserStats();
    window.switchHuertaViewModeGlobal = switchViewTab;
    window.switchHuertaViewMode = switchViewTab;

    const [types, plots, crops, schoolCrops, personalCrops, schoolPlots, personalPlots] = await Promise.all([
      getCropTypes(),
      getPlots(activeScope, userUid),
      getActiveCrops(activeScope, userUid),
      getActiveCrops('colegio', null),
      getActiveCrops('individual', userUid),
      getPlots('colegio', null),
      getPlots('individual', userUid)
    ]);

    cropTypesList = types;
    plotsList = plots;
    activeCropsList = crops;
    gardenSource = { schoolCrops, personalCrops, schoolPlots, personalPlots };
    if (huerta3D) huerta3D.update(build3DState());

    populateCropTypeOptions();
    populatePlotOptions();
    renderPendingTasks();
    renderActiveCrops();
    renderCropTypesCatalog();

    // Renderizado según estado del juego (Overworld vs Board)
    const farmContainer = document.getElementById("farmGameContainer");
    if (farmContainer) {
      if (currentGameState === 'overworld' && isOverworldRendered()) {
        // Mapa ya dibujado: refrescar solo las huertas para no cortar animaciones ni mover la cámara
        updateOverworldData({ schoolCrops, personalCrops, schoolPlots, personalPlots, cropTypes: cropTypesList });
      } else if (currentGameState === 'overworld') {
        renderOverworldMap(farmContainer, {
          schoolCrops,
          personalCrops,
          schoolPlots,
          personalPlots,
          cropTypes: cropTypesList,
          user: currentUser,
          role: userRole,
          onSelectZone: (zone) => {
            activeScope = zone;
            if (typeof window.focusBuildingOnMap === 'function') {
              window.focusBuildingOnMap(zone);
            }
          },
          onRefreshData: loadHuertaData
        });
      } else {
        renderFarmGame(farmContainer, {
          crops: activeCropsList,
          plots: plotsList,
          user: currentUser,
          role: userRole,
          scope: activeScope,
          onRefreshData: loadHuertaData,
          onBackToMap: () => {
            currentGameState = 'overworld';
            loadHuertaData();
          }
        });
      }
      applyLevelToMap(); // el mapa recién dibujado trae "NIVEL 1" y los candados de fábrica
    }
  } catch (err) {
    console.error("Error al cargar datos de la huerta:", err);
  }
}

function setupScopeListeners() {
  const btnColegio = document.getElementById("scopeTabColegio");
  const btnIndividual = document.getElementById("scopeTabIndividual");
  const practiceBtn = document.getElementById("newPracticePlotBtn");

  window.switchScopeGlobal = async (scope) => {
    if (scope === "individual" && !currentUser) {
      showGameAlert("Debes iniciar sesión con tu cuenta de Green Force para acceder a 'Mi huerta'.", "🔒", "Acceso Requerido");
      return;
    }
    activeScope = scope;
    if (btnColegio) {
      btnColegio.classList.toggle("active", scope === "colegio");
    }
    if (btnIndividual) {
      btnIndividual.classList.toggle("active", scope === "individual");
    }
    if (practiceBtn) {
      practiceBtn.style.display = (currentUser && scope === "individual") ? "inline-flex" : "none";
    }
    updateAuthUI(currentUser);

    if (activeView === '3d') {
      // La 3D dibuja la huerta elegida con los datos ya cargados
      if (huerta3D) huerta3D.update(build3DState());
    } else if (activeView === 'juego') {
      currentGameState = "overworld";
      if (typeof window.focusBuildingOnMap === 'function') {
        window.focusBuildingOnMap(scope);
      }
    } else {
      currentGameState = "board";
      await loadHuertaData();
    }
  };

  if (btnColegio) {
    btnColegio.addEventListener("click", () => window.switchScopeGlobal("colegio"));
  }

  if (btnIndividual) {
    btnIndividual.addEventListener("click", () => window.switchScopeGlobal("individual"));
  }
}

function setupPracticePlotForm() {
  const btnNewPractice = document.getElementById("newPracticePlotBtn");
  const modalPractice = document.getElementById("practicePlotModal");
  const closeBtn = document.getElementById("closePracticePlotModalBtn");
  const formPractice = document.getElementById("practicePlotForm");

  if (btnNewPractice && modalPractice) {
    btnNewPractice.addEventListener("click", () => modalPractice.classList.add("active"));
  }
  if (closeBtn && modalPractice) {
    closeBtn.addEventListener("click", () => modalPractice.classList.remove("active"));
  }

  if (formPractice) {
    formPractice.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser) return;
      const name = document.getElementById("practicePlotNameInput").value;
      const description = document.getElementById("practicePlotDescInput").value;

      try {
        await createPracticePlot({ name, description, user: currentUser });
        modalPractice.classList.remove("active");
        formPractice.reset();
        await loadHuertaData();
        showGameAlert("¡Cama de práctica virtual creada con éxito!", "🪴", "Bancal Creado");
      } catch (err) {
        showGameAlert(err.message, "⚠️", "Error");
      }
    });
  }
}

// ──────────────────────────────────────────────────────────────
//  RENDERIZADO: PENDIENTES HOY
// ──────────────────────────────────────────────────────────────
function renderPendingTasks() {
  if (!pendingTasksContainer) return;

  const nowMs = Date.now();
  const pendingTasks = [];

  activeCropsList.forEach(crop => {
    if (crop.status === 'cosechado' || crop.status === 'perdido') return;

    // Riego vencido o debido hoy
    if (crop.nextWateringDue) {
      const dueMs = crop.nextWateringDue.toMillis();
      if (dueMs <= nowMs + (12 * 60 * 60 * 1000)) { // Hoy o vencido
        pendingTasks.push({
          type: 'riego',
          title: `Riego pendiente: ${crop.cropTypeName}`,
          subtitle: crop.plotName || "Sin bancal asignado",
          cropId: crop.id,
          icon: "💧",
          badgeClass: "badge-water"
        });
      }
    }

    // Abonado vencido
    if (crop.nextFertilizingDue) {
      const dueMs = crop.nextFertilizingDue.toMillis();
      if (dueMs <= nowMs + (12 * 60 * 60 * 1000)) {
        pendingTasks.push({
          type: 'fertilizacion',
          title: `Abono pendiente: ${crop.cropTypeName}`,
          subtitle: crop.plotName || "Sin bancal asignado",
          cropId: crop.id,
          icon: "🍃",
          badgeClass: "badge-fert"
        });
      }
    }

    // Listo para cosecha
    if (crop.status === 'listo_para_cosecha') {
      pendingTasks.push({
        type: 'cosecha',
        title: `¡Listo para cosecha!: ${crop.cropTypeName}`,
        subtitle: crop.plotName || "Sin bancal asignado",
        cropId: crop.id,
        icon: "🧺",
        badgeClass: "badge-harvest"
      });
    }
  });

  if (pendingTasks.length === 0) {
    pendingTasksContainer.innerHTML = `
      <div class="glass-card success-card">
        <i class="fas fa-check-circle"></i> ¡Excelente! No hay riegos ni abonos pendientes por hoy en la huerta.
      </div>
    `;
    return;
  }

  // Notificación local del navegador (Fase 4: Resiliencia en plan Spark)
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      new Notification("🌱 Green Force — Huerta Escolar", {
        body: `Tienes ${pendingTasks.length} tarea(s) pendiente(s) en la huerta para el día de hoy.`,
        icon: "assets/icons/icon-192.png"
      });
    } catch (e) {
      console.warn("No se pudo mostrar la notificación del navegador:", e);
    }
  } else if ("Notification" in window && Notification.permission !== "denied") {
    Notification.requestPermission();
  }

  let html = `<div class="tasks-grid">`;
  pendingTasks.forEach(task => {
    html += `
      <div class="task-card ${task.badgeClass}">
        <div class="task-icon">${task.icon}</div>
        <div class="task-info">
          <h4>${task.title}</h4>
          <p>${task.subtitle}</p>
        </div>
        <button class="btn btn-sm btn-action" onclick="window.quickAction('${task.type}', '${task.cropId}')">
          Registrar ${task.type}
        </button>
      </div>
    `;
  });
  html += `</div>`;
  pendingTasksContainer.innerHTML = html;
}

// ──────────────────────────────────────────────────────────────
//  RENDERIZADO: CULTIVOS ACTIVOS
// ──────────────────────────────────────────────────────────────
function renderActiveCrops() {
  if (!activeCropsContainer) return;

  const currentCrops = activeCropsList.filter(c => c.status === 'creciendo' || c.status === 'listo_para_cosecha');

  if (currentCrops.length === 0) {
    activeCropsContainer.innerHTML = `
      <div class="glass-card empty-card">
        <p>No hay cultivos activos sembrados en este momento.</p>
        ${(userRole === 'admin' || userRole === 'lider') ? '<p><small>Haz clic en "Nueva Siembra" para comenzar.</small></p>' : ''}
      </div>
    `;
    return;
  }

  let html = `<div class="crops-grid">`;
  currentCrops.forEach(crop => {
    const plantedStr = crop.plantedDate ? new Date(crop.plantedDate.toMillis()).toLocaleDateString() : 'N/A';
    const harvestStr = crop.expectedHarvestDate ? new Date(crop.expectedHarvestDate.toMillis()).toLocaleDateString() : 'N/A';

    const isReady = crop.status === 'listo_para_cosecha';
    const statusLabel = isReady ? ' Ready for Harvest' : ' En Crecimiento';
    const statusBadgeClass = isReady ? 'badge-ready' : 'badge-growing';

    html += `
      <div class="crop-card glass-card">
        <div class="crop-card-header">
          <span class="crop-icon">${crop.cropTypeIcon || '🌱'}</span>
          <div>
            <h3>${crop.cropTypeName}</h3>
            <span class="crop-plot">${crop.plotName || 'Sin Bancal'}</span>
          </div>
          <span class="status-badge ${statusBadgeClass}">${statusLabel}</span>
        </div>
        
        <div class="crop-card-body">
          <div class="crop-meta">
            <span><strong>Siembra:</strong> ${plantedStr}</span>
            <span><strong>Est. Cosecha:</strong> ${harvestStr}</span>
            <span><strong>🌱 Plantas:</strong> ${crop.quantity ?? 1}${crop.initialQuantity && crop.initialQuantity > (crop.quantity ?? 1) ? ` de ${crop.initialQuantity} sembradas` : ''}${crop.deadCount ? ` · 🥀 ${crop.deadCount} murieron` : ''}</span>
          </div>
        </div>

        <div class="crop-card-actions">
          ${(() => { const w = classicCareState(crop, 'riego'); return `<button class="btn btn-sm btn-water${w.allowed ? '' : ' btn-waiting'}" title="${w.allowed ? 'Registrar Riego' : 'Todavía no toca regar'}" onclick="window.quickAction('riego', '${crop.id}')">
            💧 ${w.allowed ? 'Regar' : w.caption}
          </button>`; })()}
          ${(() => { const f = classicCareState(crop, 'fertilizacion'); return `<button class="btn btn-sm btn-fert${f.allowed ? '' : ' btn-waiting'}" title="${f.allowed ? 'Registrar Abono' : 'Todavía no toca abonar'}" onclick="window.quickAction('fertilizacion', '${crop.id}')">
            🍃 ${f.allowed ? 'Abonar' : f.caption}
          </button>`; })()}
          <button class="btn btn-sm btn-harvest" title="Registrar Cosecha" onclick="window.quickAction('cosecha', '${crop.id}')">
            🧺 Cosechar
          </button>
          <button class="btn btn-sm btn-incident" title="Reportar Incidencia" onclick="window.quickAction('incidencia', '${crop.id}')">
            ⚠️ Alerta
          </button>
          <button class="btn btn-sm btn-details" title="Ver Bitácora" onclick="window.viewCropDetails('${crop.id}')">
            📋 Bitácora
          </button>
        </div>
      </div>
    `;
  });
  html += `</div>`;
  activeCropsContainer.innerHTML = html;
}

// ──────────────────────────────────────────────────────────────
//  RENDERIZADO: CATÁLOGO DE ESPECIES
// ──────────────────────────────────────────────────────────────
function renderCropTypesCatalog() {
  if (!cropTypesContainer) return;

  let html = `<div class="catalog-grid">`;
  cropTypesList.forEach(item => {
    html += `
      <div class="catalog-card glass-card">
        <div class="catalog-header">
          <span class="catalog-icon">${item.icon || '🌱'}</span>
          <div>
            <h4>${item.name}</h4>
            <small><em>${item.scientificName || ''}</em></small>
          </div>
        </div>
        <div class="catalog-body">
          <p><strong>💧 Riego:</strong> Cada ${item.wateringIntervalDays} días</p>
          <p><strong>🍃 Abono:</strong> Cada ${item.fertilizingIntervalDays || 'N/A'} días</p>
          <p><strong>⏱️ A cosecha:</strong> ${item.daysToHarvest} días (~${Math.round(item.daysToHarvest / 7)} semanas)${item.harvestRangeDays ? ` • rango ${item.harvestRangeDays[0]}-${item.harvestRangeDays[1]} días` : ''}</p>
          ${item.seedbedDays ? `<p><strong>🌱 Semillero previo:</strong> ${item.seedbedDays} días</p>` : ''}
          <p><strong>☀️ Sol:</strong> ${item.sunlight || 'Pleno sol'}</p>
          ${item.stages ? `<p><strong>📈 Etapas:</strong> ${item.stages.map(st => `${st.icon} ${st.name} (hasta día ${st.untilDay})`).join(' → ')}</p>` : ''}
          ${item.notes ? `<p class="catalog-notes">${item.notes}</p>` : ''}
          ${item.source ? `<p class="catalog-notes" style="opacity: 0.75;">📚 Fuente: ${item.source}</p>` : ''}
        </div>
      </div>
    `;
  });
  html += `</div>`;
  cropTypesContainer.innerHTML = html;
}

function populateCropTypeOptions() {
  const select = document.getElementById("cropTypeSelect");
  if (!select) return;
  select.innerHTML = `<option value="">-- Seleccionar Especie --</option>`;
  cropTypesList.forEach(t => {
    select.innerHTML += `<option value="${t.id}">${t.icon || '🌱'} ${t.name} (${t.daysToHarvest} días a cosecha)</option>`;
  });
}

function populatePlotOptions() {
  const select = document.getElementById("plotSelect");
  if (!select) return;
  select.innerHTML = `<option value="">-- Sin Bancal Específico --</option>`;
  plotsList.forEach(p => {
    select.innerHTML += `<option value="${p.id}">${p.name}</option>`;
  });
}

// ──────────────────────────────────────────────────────────────
//  EVENT LISTENERS Y ACCIONES RÁPIDAS
// ──────────────────────────────────────────────────────────────
function setupEventListeners() {
  const btnGame = document.getElementById("viewTabGame");
  const btnClassic = document.getElementById("viewTabClassic");

  if (btnGame) {
    btnGame.addEventListener("click", () => switchViewTab("juego"));
  }
  if (btnClassic) {
    btnClassic.addEventListener("click", () => switchViewTab("clasica"));
  }
  const btn3D = document.getElementById("viewTab3D");
  if (btn3D) {
    btn3D.addEventListener("click", () => switchViewTab("3d"));
  }

  if (newSiembraBtn) {
    newSiembraBtn.addEventListener("click", () => {
      if (siembraModal) siembraModal.classList.add("active");
    });
  }

  if (closeSiembraModalBtn) {
    closeSiembraModalBtn.addEventListener("click", () => {
      if (siembraModal) siembraModal.classList.remove("active");
    });
  }

  if (siembraForm) {
    siembraForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!currentUser) {
        showGameAlert("Debes iniciar sesión para registrar una siembra.", "🔒", "Acceso Requerido");
        return;
      }

      const btnSubmit = siembraForm.querySelector('button[type="submit"]');
      const originalText = btnSubmit ? btnSubmit.innerText : "Confirmar y Registrar Siembra";

      try {
        if (btnSubmit) {
          btnSubmit.disabled = true;
          btnSubmit.innerText = "Procesando siembra...";
        }

        const cropTypeId = document.getElementById("cropTypeSelect").value;
        const plotId = document.getElementById("plotSelect").value;
        const quantity = document.getElementById("quantityInput").value;
        const notes = document.getElementById("notesInput").value;
        const photoInput = document.getElementById("photoInput");

        let photoUrl = null;
        if (photoInput && photoInput.files && photoInput.files[0]) {
          if (btnSubmit) btnSubmit.innerText = "Comprimiendo y procesando foto...";
          photoUrl = await uploadOrCompressPhoto(photoInput.files[0], `huerta/siembras`);
        }

        await createCrop({
          cropTypeId,
          plotId,
          quantity,
          notes,
          photo: photoUrl,
          user: currentUser
        });

        siembraModal.classList.remove("active");
        siembraForm.reset();
        await loadHuertaData();
        showGameAlert("¡Siembra registrada exitosamente!", "🌱", "Siembra Exitosa");
      } catch (err) {
        console.error("Error al registrar siembra:", err);
        showGameAlert("Error al registrar siembra: " + err.message, "⚠️", "Error de Siembra");
      } finally {
        if (btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerText = originalText;
        }
      }
    });
  }
}

function switchViewTab(view) {
  activeView = view;
  const gameSection = document.getElementById("farmGameSection");
  const section3D = document.getElementById("farm3DSection");
  const classicSection = document.getElementById("classicBitacoraSection");
  const headerSection = document.querySelector(".page-header-section");
  const scopeControl = document.querySelector(".scope-segmented-control");
  const btnGame = document.getElementById("viewTabGame");
  const btnClassic = document.getElementById("viewTabClassic");
  const btn3D = document.getElementById("viewTab3D");

  if (headerSection) headerSection.style.display = view === "clasica" ? "flex" : "none";
  if (scopeControl) scopeControl.style.display = "flex";
  if (gameSection) gameSection.style.display = view === "juego" ? "block" : "none";
  if (section3D) section3D.style.display = view === "3d" ? "block" : "none";
  if (classicSection) classicSection.style.display = view === "clasica" ? "block" : "none";
  if (btnGame) btnGame.classList.toggle("active", view === "juego");
  if (btnClassic) btnClassic.classList.toggle("active", view === "clasica");
  if (btn3D) btn3D.classList.toggle("active", view === "3d");

  // La 3D ocupa la pantalla completa igual que la Granja 2.5D
  applyGameModeLayout(view !== "clasica");

  if (view === "3d") {
    open3DView();
  } else {
    close3DView();
  }

  if (currentUser) {
    saveUserViewPreference(currentUser.uid, view);
  }
}

// ──────────────────────────────────────────────────────────────
//  HUERTA 3D (BETA): mismo estado que la 2.5D, solo otro dibujo
// ──────────────────────────────────────────────────────────────

function hasWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
  } catch (e) {
    return false;
  }
}

// "¡Ya!", "en 2d", "en 5h"… igual que el menú de la Granja 2.5D
// Vista clásica: regar o abonar solo cuando toca (mismo margen de 12 h que la Granja 2.5D y la 3D)
function classicCareState(crop, type) {
  const dueLimit = Date.now() + 43200000;
  const ts = type === 'riego' ? crop.nextWateringDue : crop.nextFertilizingDue;
  const allowed = !ts || ts.toMillis() <= dueLimit;
  return { allowed, caption: allowed ? '' : timeUntil3D(ts, dueLimit) };
}

function timeUntil3D(ts, dueLimit) {
  if (!ts) return "—";
  const ms = ts.toMillis();
  if (ms <= dueLimit) return "¡Ya!";
  const diff = ms - Date.now();
  const days = Math.round(diff / 86400000);
  return days >= 1 ? `en ${days}d` : `en ${Math.max(1, Math.round(diff / 3600000))}h`;
}

function findGardenCrop(cropId) {
  const src = gardenSource || {};
  return [...(src.schoolCrops || []), ...(src.personalCrops || [])].find(c => c.id === cropId) || null;
}

// Regar, abonar y cosechar desde la Huerta 3D: mismas reglas, registros y premios que la Granja 2.5D
async function run3DBedAction(action, cropId, quantity = 1) {
  const crop = findGardenCrop(cropId);
  if (!crop) return { ok: false, message: "No encontré ese cultivo. Vuelve a intentarlo." };
  const dueLimit = Date.now() + 43200000;
  const cropType = cropTypesList.find(t => t.id === crop.cropTypeId) || null;
  const info = getCropStageInfo(crop, cropType, Date.now());
  const isReady = info.isReady || crop.status === "listo_para_cosecha";
  const allowed = action === "riego" ? !crop.nextWateringDue || crop.nextWateringDue.toMillis() <= dueLimit
    : action === "fertilizacion" ? !crop.nextFertilizingDue || crop.nextFertilizingDue.toMillis() <= dueLimit
    : isReady;
  if (!allowed) {
    playActionBlocked3D();
    const label = action === "riego" ? `💧 ${timeUntil3D(crop.nextWateringDue, dueLimit)}`
      : action === "fertilizacion" ? `🍃 ${timeUntil3D(crop.nextFertilizingDue, dueLimit)}`
      : `🧺 en ${info.daysLeft}d`;
    return { ok: false, waiting: true, message: `⏳ Todavía no: ${label}` };
  }
  if (!currentUser) {
    playActionBlocked3D();
    return { ok: false, message: "🔒 Inicia sesión para cuidar la huerta." };
  }
  try {
    if (action === "riego") {
      playWatering3D();
      await logRiego(cropId, { notes: "Riego desde la Huerta 3D", user: currentUser });
      await awardUserGamification(currentUser.uid, 10, 5);
      setTimeout(loadHuertaData, 1200);
      return { ok: true, xp: 10, coins: 5 };
    }
    if (action === "fertilizacion") {
      playFertilizing3D();
      await logFertilizacion(cropId, { product: "Compost escolar", notes: "Abono desde la Huerta 3D", user: currentUser });
      await awardUserGamification(currentUser.uid, 15, 8);
      setTimeout(loadHuertaData, 1200);
      return { ok: true, xp: 15, coins: 8 };
    }
    const result = await logCosecha(cropId, { quantity, unit: "unidades", isFinalHarvest: true, notes: "Cosecha desde la Huerta 3D", user: currentUser });
    await awardUserGamification(currentUser.uid, 50, 25);
    if (result && result.plotUnlocked) {
      playUnlockPlot3D();
      window.dispatchEvent(new CustomEvent("huerta:celebrate", {
        detail: { kind: "desbloqueo", title: `¡${result.unlockedPlotName || "Nueva cama"} desbloqueada!`, subtitle: "+50 XP • +25 Monedas" }
      }));
    } else {
      playHarvest3D();
    }
    setTimeout(loadHuertaData, 1600);
    return { ok: true, xp: 50, coins: 25 };
  } catch (err) {
    console.error("Error en labor de la Huerta 3D:", err);
    playActionBlocked3D();
    loadHuertaData();
    return { ok: false, message: "⚠️ No se pudo registrar: " + err.message };
  }
}

// Sembrar desde la Huerta 3D: mismo createCrop y premio que la Granja 2.5D
async function run3DPlant(cropTypeId, plotId, quantity) {
  if (!currentUser) {
    playActionBlocked3D();
    return { ok: false, message: "🔒 Inicia sesión para sembrar." };
  }
  const qty = Math.max(1, Math.round(Number(quantity) || 1));
  try {
    playFertilizing3D();
    await createCrop({ cropTypeId, plotId, quantity: qty, notes: "Sembrado desde la Huerta 3D", user: currentUser });
    try { localStorage.setItem(`hh_last_sown_count_${cropTypeId}`, String(qty)); } catch (e) {}
    await awardUserGamification(currentUser.uid, 20, 10);
    setTimeout(loadHuertaData, 1000);
    return { ok: true, xp: 20, coins: 10 };
  } catch (err) {
    console.error("Error al sembrar desde la Huerta 3D:", err);
    playActionBlocked3D();
    return { ok: false, message: "⚠️ No se pudo sembrar: " + err.message };
  }
}

// La Biblioteca verde de la Granja 2.5D (library-book.js) usa el mismo catálogo
window.getHuertaCatalog = () => build3DCatalog();
// Pon a prueba tus conocimientos: botón 🧠 en las tres vistas y en la Biblioteca verde
// El quiz guarda en la cuenta (users/{uid}) qué preguntas ya se acertaron y da los puntos:
//  quizDone: las que ya no vuelven a salir (se vacía con "Empezar de nuevo")
//  quizRewarded: las que ya dieron XP (nunca se vacía: cada pregunta paga una sola vez)
window.greenQuizAccount = {
  async load() {
    if (!currentUser) return null;
    const snap = await getDoc(doc(db, "users", currentUser.uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return { uid: currentUser.uid, done: d.quizDone || [], rewarded: d.quizRewarded || [] };
  },
  async correct(id, xp) {
    if (!currentUser) return;
    const data = { quizDone: arrayUnion(id), updatedAt: serverTimestamp() };
    if (xp > 0) { data.quizRewarded = arrayUnion(id); data.farmXp = increment(xp); }
    await updateDoc(doc(db, "users", currentUser.uid), data);
  },
  async setDone(ids) {
    if (!currentUser) return;
    await updateDoc(doc(db, "users", currentUser.uid), { quizDone: ids, updatedAt: serverTimestamp() });
  },
  async bonus(coins) {
    if (!currentUser || !(coins > 0)) return;
    await updateDoc(doc(db, "users", currentUser.uid), { farmCoins: increment(coins), updatedAt: serverTimestamp() });
  },
  // Al cerrar el quiz con puntos ganados se recarga la huerta para que el HUD muestre el XP nuevo
  refresh() { loadHuertaData(); }
};
window.openGreenQuiz = () => import("./quiz.js?v=83").then((m) => m.openQuiz()).catch((err) => { console.error("Quiz:", err); showGameAlert("No se pudo abrir el quiz. Revisa tu conexión.", "📶"); });
document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#quizBtn")) window.openGreenQuiz(); });
// La bitácora de la biblioteca lee los cultivos ya cargados (huerta del colegio + la granja propia)
window.getHuertaGardenCrops = () => {
  const src = gardenSource || {};
  return { crops: [...(src.schoolCrops || []), ...(src.personalCrops || [])], user: currentUser || null };
};

// Catálogo de semillas para la 3D (siembra y biblioteca): datos reales de cropTypes
function build3DCatalog() {
  // Sin sesión Firebase no entrega el catálogo: la biblioteca usa el que trae la app
  const types = (cropTypesList && cropTypesList.length) ? cropTypesList : DEFAULT_CROP_TYPES;
  return types.map((t) => ({
    id: t.id, name: t.name, icon: t.icon || "🌱", scientificName: t.scientificName || "",
    method: t.method || "", seedbedDays: t.seedbedDays || 0, germinationDays: t.germinationDays || null,
    daysToHarvest: t.daysToHarvest || 60, harvestRangeDays: t.harvestRangeDays || null,
    wateringIntervalDays: t.wateringIntervalDays || 2, fertilizingIntervalDays: t.fertilizingIntervalDays || 21,
    sunlight: t.sunlight || "", stages: t.stages || [], notes: t.notes || "",
    lastSown: Number(localStorage.getItem(`hh_last_sown_count_${t.id}`)) || 4
  }));
}

// Estado de las 6 camas de un vivero (colegio o personal), listo para dibujar en 3D
function build3DBeds(crops, plots) {
  const nowMs = Date.now();
  const dueLimit = nowMs + 43200000; // mismo margen de 12 h que usa la Granja 2.5D

  const beds = getGardenBeds(crops, plots).map((bed) => {
    if (!bed.crop) return { index: bed.index, isLocked: bed.isLocked, crop: null, plotId: bed.plot ? bed.plot.id : null, plotName: bed.plot ? bed.plot.name : null };
    const crop = bed.crop;
    const cropType = cropTypesList.find(t => t.id === crop.cropTypeId) || null;
    const info = getCropStageInfo(crop, cropType, nowMs);
    return {
      index: bed.index,
      isLocked: false,
      crop: {
        cropTypeId: crop.cropTypeId,
        name: crop.cropTypeName || (cropType && cropType.name) || "Cultivo",
        icon: (cropType && cropType.icon) || info.stage.icon,
        stageName: info.stage.name,
        stageIndex: info.stageIndex,
        stageCount: info.stages.length,
        isReady: info.isReady,
        progress: Math.min(1, info.dayNumber / Math.max(1, info.totalDays)),
        dayNumber: info.dayNumber,
        totalDays: info.totalDays,
        quantity: crop.quantity,
        cropId: crop.id,
        needsWater: !!(crop.nextWateringDue && crop.nextWateringDue.toMillis() <= dueLimit),
        needsFert: !!(crop.nextFertilizingDue && crop.nextFertilizingDue.toMillis() <= dueLimit),
        canHarvest: info.isReady || crop.status === "listo_para_cosecha",
        waterCaption: timeUntil3D(crop.nextWateringDue, dueLimit),
        fertCaption: timeUntil3D(crop.nextFertilizingDue, dueLimit),
        harvestCaption: (info.isReady || crop.status === "listo_para_cosecha") ? "¡Ya!" : `en ${info.daysLeft}d`
      }
    };
  });

  return beds;
}

// La Huerta 3D es un mundo con los dos viveros: el del colegio y el del estudiante
function build3DState() {
  const src = gardenSource || {};
  const name = currentUser ? (currentUser.displayName || "").split(" ")[0] : "";
  return {
    playerName: name || "Tú",
    stats: currentUser ? { xp: currentUser.farmXp || 0, coins: currentUser.farmCoins || 0, level: currentUser.levelInfo || levelInfo(currentUser.farmXp) } : null,
    level: (currentUser && currentUser.farmLevel) || 1,
    hudUser: currentUser ? { displayName: currentUser.displayName, photoURL: currentUser.photoURL } : null,
    catalog: build3DCatalog(),
    school: { label: "Vivero del colegio", beds: build3DBeds(src.schoolCrops || [], src.schoolPlots || []) },
    personal: {
      label: "Mi vivero",
      available: !!currentUser,
      lockedText: "🔒 Inicia sesión para entrar",
      beds: currentUser ? build3DBeds(src.personalCrops || [], src.personalPlots || []) : []
    }
  };
}

function show3DMessage(container, emoji, title, text) {
  container.innerHTML = `
    <div class="glass-card" style="max-width: 380px; margin: 120px auto 0; text-align: center; padding: 22px;">
      <div style="font-size: 2.2rem;">${emoji}</div>
      <h3 style="margin: 8px 0; color: #2e7d32;">${title}</h3>
      <p style="margin: 0 0 14px;">${text}</p>
      <button class="btn btn-action" style="width: 100%;" onclick="window.switchHuertaViewMode('juego')">Volver a la Granja 2.5D</button>
    </div>`;
}

async function open3DView() {
  const container = document.getElementById("farm3DContainer");
  if (!container || huerta3D || huerta3DAbort) {
    if (huerta3D) huerta3D.setActive(true);
    return;
  }
  if (!hasWebGL()) {
    show3DMessage(container, "📵", "Este equipo no puede mostrar 3D",
      "Tu navegador no tiene WebGL activo. La Granja 2.5D muestra la misma huerta.");
    return;
  }

  const abort = new AbortController();
  huerta3DAbort = abort;
  try {
    // Three.js y los modelos se descargan solo aquí, al abrir la pestaña 3D
    const { mountHuerta3D } = await import("./farm-3d.js?v=83");
    if (abort.signal.aborted) return;
    const controller = await mountHuerta3D(container, build3DState(), {
      signal: abort.signal,
      onFallback: () => switchViewTab("juego"),
      onSwitchView: (view) => switchViewTab(view),
      onBedAction: run3DBedAction,
      onPlant: run3DPlant
    });
    if (abort.signal.aborted) {
      if (controller) controller.dispose();
      return;
    }
    huerta3D = controller;
    // Por si los datos llegaron de Firebase mientras se cargaba la escena
    if (huerta3D) huerta3D.update(build3DState());
  } catch (err) {
    console.error("Error al abrir la Huerta 3D:", err);
    if (!abort.signal.aborted) {
      show3DMessage(container, "📶", "No se pudo abrir la huerta 3D",
        "Revisa tu conexión e inténtalo de nuevo, o sigue en la Granja 2.5D.");
    }
  } finally {
    if (huerta3DAbort === abort) huerta3DAbort = null;
  }
}

// Al salir de la pestaña 3D se libera la memoria de la escena (importa en celulares sencillos)
function close3DView() {
  if (huerta3DAbort) {
    huerta3DAbort.abort();
    huerta3DAbort = null;
  }
  if (huerta3D) {
    huerta3D.dispose();
    huerta3D = null;
  }
}

// Modo juego a pantalla completa: el mapa ocupa todo el viewport, detrás del header y del menú inferior
function applyGameModeLayout(isGame) {
  document.documentElement.classList.toggle("huerta-game-mode", isGame);
  document.body.classList.toggle("huerta-game-mode", isGame);
  if (isGame) {
    // Si el mapa se renderizó estando oculto (vista clásica), recentrar con el tamaño real
    requestAnimationFrame(() => {
      if (typeof window.resetCameraView === "function") window.resetCameraView({ silent: true });
    });
  }
}

function setupSettingsModal() {
  const btnSettings = document.getElementById("huertaSettingsBtn");
  const modalSettings = document.getElementById("huertaSettingsModal");
  const closeBtn = document.getElementById("closeHuertaSettingsBtn");

  const toggleSound = document.getElementById("toggleSoundMaster");
  const toggleAnim = document.getElementById("toggleAnimMaster");
  const toggleAnimals = document.getElementById("toggleAnimalsMaster");
  const toggleVoice = document.getElementById("toggleVoiceMaster");

  if (toggleSound) {
    toggleSound.checked = localStorage.getItem("hh_sound_enabled") !== "false";
    toggleSound.addEventListener("change", (e) => {
      localStorage.setItem("hh_sound_enabled", e.target.checked ? "true" : "false");
    });
  }
  if (toggleAnim) {
    toggleAnim.checked = localStorage.getItem("hh_anim_enabled") !== "false";
    toggleAnim.addEventListener("change", (e) => {
      localStorage.setItem("hh_anim_enabled", e.target.checked ? "true" : "false");
    });
  }
  if (toggleAnimals) {
    toggleAnimals.checked = localStorage.getItem("hh_ambient_animals_enabled") !== "false";
    toggleAnimals.addEventListener("change", (e) => {
      localStorage.setItem("hh_ambient_animals_enabled", e.target.checked ? "true" : "false");
      // Mostrar u ocultar los animales del mapa al instante
      if (typeof window.refreshFarmAnimals === "function") window.refreshFarmAnimals();
    });
  }
  if (toggleVoice) {
    toggleVoice.checked = localStorage.getItem("hh_voice_enabled") === "true";
    toggleVoice.addEventListener("change", (e) => {
      localStorage.setItem("hh_voice_enabled", e.target.checked ? "true" : "false");
    });
  }

  if (btnSettings && modalSettings) {
    btnSettings.addEventListener("click", () => modalSettings.classList.add("active"));
  }
  // Probar la celebración de subir de nivel (no cambia nada en la cuenta)
  const testLevelBtn = document.getElementById("testLevelUpBtn");
  if (testLevelBtn) {
    testLevelBtn.addEventListener("click", () => {
      if (modalSettings) modalSettings.classList.remove("active");
      const cur = (currentUser && currentUser.farmLevel) || 1;
      const lv = cur >= 10 ? 10 : cur + 1;
      const xp = LEVELS[lv - 1].min;
      showLevelUp({ level: lv, fromLevel: lv - 1, xp, playerName: currentUser ? currentUser.displayName : "", preview: true });
    });
  }
  if (closeBtn && modalSettings) {
    closeBtn.addEventListener("click", () => modalSettings.classList.remove("active"));
  }
}

// Global quickAction para uso directo desde botones HTML
window.quickAction = async function(type, cropId) {
  if (!currentUser) {
    showGameAlert("Debes iniciar sesión para registrar acciones.", "🔒", "Acceso Requerido");
    return;
  }

  const crop = activeCropsList.find(c => c.id === cropId);
  if (!crop) return;

  if (type === 'riego' || type === 'fertilizacion') {
    const care = classicCareState(crop, type);
    if (!care.allowed) {
      const what = type === 'riego' ? 'regar' : 'abonar';
      showGameAlert(`Todavía no toca ${what} ${crop.cropTypeName}. Podrás hacerlo ${care.caption}.`, "⏳", "Todavía no");
      return;
    }
  }

  if (type === 'riego') {
    const isRain = confirm(`¿Fue un riego por lluvia natural para ${crop.cropTypeName}? (Aceptar para Lluvia, Cancelar para Riego Manual)`);
    const notes = prompt("Notas adicionales (opcional):", "");
    try {
      await logRiego(cropId, { notes, isRain, user: currentUser });
      window.dispatchEvent(new CustomEvent('huerta:celebrate', {
        detail: { kind: 'riego', title: `¡Riego Registrado!`, subtitle: '+10 XP' }
      }));
      await awardUserGamification(currentUser.uid, 10, 5);
      await loadHuertaData();
    } catch (err) {
      showGameAlert("Error al registrar riego: " + err.message, "⚠️", "Error");
    }
  } else if (type === 'fertilizacion') {
    const product = prompt("Producto o tipo de abono utilizado:", "Compost orgánico escolar");
    if (!product) return;
    const notes = prompt("Notas del abonado (opcional):", "");
    try {
      await logFertilizacion(cropId, { product, notes, user: currentUser });
      window.dispatchEvent(new CustomEvent('huerta:celebrate', {
        detail: { kind: 'abono', title: `¡Abonado Registrado!`, subtitle: '+15 XP' }
      }));
      await awardUserGamification(currentUser.uid, 15, 10);
      await loadHuertaData();
    } catch (err) {
      showGameAlert("Error al registrar abono: " + err.message, "⚠️", "Error");
    }
  } else if (type === 'cosecha') {
    const qtyStr = prompt(`Cantidad cosechada de ${crop.cropTypeName}:`, "1");
    if (!qtyStr) return;
    const isFinal = confirm("¿Es esta la cosecha final del cultivo? (Aceptar = marca cultivo como cosechado)");
    const notes = prompt("Notas de la cosecha (opcional):", "");
    try {
      const res = await logCosecha(cropId, { quantity: Number(qtyStr), isFinalHarvest: isFinal, notes, user: currentUser });
      if (res && res.plotUnlocked) {
        window.dispatchEvent(new CustomEvent('huerta:celebrate', {
          detail: { kind: 'desbloqueo', title: `¡Bancal Desbloqueado!`, subtitle: '+50 XP' }
        }));
        await awardUserGamification(currentUser.uid, 50, 25);
      } else {
        window.dispatchEvent(new CustomEvent('huerta:celebrate', {
          detail: { kind: 'cosecha', title: `¡Cosecha Registrada!`, subtitle: '+30 XP' }
        }));
        await awardUserGamification(currentUser.uid, 30, 15);
      }
      await loadHuertaData();
    } catch (err) {
      showGameAlert("Error al registrar cosecha: " + err.message, "⚠️", "Error");
    }
  } else if (type === 'incidencia') {
    const description = prompt("Describe la plaga, enfermedad o alteración climatológica observada:", "");
    if (!description) return;
    try {
      await logIncidencia(cropId, { type: "incidencia", description, user: currentUser });
      showGameAlert("Alerta / Incidencia registrada", "⚠️", "Incidencia");
      await loadHuertaData();
    } catch (err) {
      showGameAlert("Error al registrar incidencia: " + err.message, "⚠️", "Error");
    }
  }
};

window.openLightbox = function(photoUrl) {
  if (!photoUrl) return;
  const modalHtml = `
    <div class="modal active" id="lightboxModal" style="z-index: 30000;" onclick="document.getElementById('lightboxModal').remove()">
      <div style="position: relative; max-width: 90vw; max-height: 90vh;">
        <img src="${photoUrl}" style="max-width: 100%; max-height: 85vh; border-radius: 12px; box-shadow: 0 10px 40px rgba(0,0,0,0.8);" />
        <p style="text-align: center; color: #fff; margin-top: 10px;">Clic en cualquier lugar para cerrar</p>
      </div>
    </div>
  `;
  const existing = document.getElementById("lightboxModal");
  if (existing) existing.remove();
  document.body.insertAdjacentHTML("beforeend", modalHtml);
};

window.viewCropDetails = async function(cropId) {
  const crop = await getCropById(cropId);
  if (!crop) return;

  const events = await getCropEvents(cropId);
  let modalHtml = `
    <div class="modal active" id="detailsModal">
      <div class="modal-content glass-card">
        <div class="modal-header">
          <h3>${crop.cropTypeIcon || '🌱'} ${crop.cropTypeName} — Historial y Bitácora</h3>
          <button class="close-btn" onclick="document.getElementById('detailsModal').remove()">&times;</button>
        </div>
        <div class="modal-body">
          <p><strong>Bancal:</strong> ${crop.plotName || 'Sin asignación'}</p>
          <p><strong>Sembrado por:</strong> ${crop.plantedByName} (${new Date(crop.plantedDate.toMillis()).toLocaleDateString()})</p>
          <p><strong>Estado:</strong> ${crop.status}</p>
          ${crop.photo ? `<div style="margin: 10px 0;"><img src="${crop.photo}" onclick="window.openLightbox('${crop.photo}')" style="width:100%; max-height:200px; object-fit:cover; border-radius:10px; cursor:pointer;" title="Clic para ampliar foto de siembra" /></div>` : ''}
          <hr/>
          <h4>Línea de Tiempo de Eventos</h4>
          ${events.length === 0 ? '<p>No se han registrado eventos para este cultivo aún.</p>' : ''}
          <ul class="events-list">
  `;

  events.forEach(ev => {
    const evDate = ev.date ? new Date(ev.date.toMillis()).toLocaleString() : '';
    let icon = "📝";
    if (ev.eventType === 'riego') icon = ev.isRain ? "🌧️" : "💧";
    if (ev.eventType === 'fertilizacion') icon = "🍃";
    if (ev.eventType === 'cosecha') icon = "🧺";
    if (ev.eventType === 'incidencia') icon = ev.type === 'plantas_muertas' ? "🥀" : "⚠️";
    const evTitle = ev.type === 'plantas_muertas' ? 'PLANTAS MUERTAS' : ev.eventType.toUpperCase();

    modalHtml += `
      <li class="event-item">
        <span class="event-icon">${icon}</span>
        <div>
          <strong>${evTitle}</strong> — <small>${evDate}</small><br/>
          <span>Por: ${ev.doneByName}</span>
          ${ev.notes ? `<p class="event-notes">${ev.notes}</p>` : ''}
          ${ev.description ? `<p class="event-notes">${ev.description}</p>` : ''}
          ${ev.photo ? `<div style="margin-top:6px;"><img src="${ev.photo}" onclick="window.openLightbox('${ev.photo}')" style="width:60px; height:60px; object-fit:cover; border-radius:6px; cursor:pointer;" title="Clic para ampliar" /></div>` : ''}
        </div>
      </li>
    `;
  });

  modalHtml += `
          </ul>
        </div>
      </div>
    </div>
  `;

  const existingModal = document.getElementById("detailsModal");
  if (existingModal) existingModal.remove();

  document.body.insertAdjacentHTML("beforeend", modalHtml);
};
