// ============================================================
//  layout.js — Green Force PWA
//  Header + Bottom Nav compartidos para todas las páginas
//  Uso: import { initLayout } from './layout.js';
//       initLayout({ activeNav: 'asistencia' });
// ============================================================

import { auth, db } from './firebase-config.js';
import {
    doc, getDoc, query, collection, where, orderBy, limit, getDocs
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";

// ── Roles ───────────────────────────────────────────────────────────────────
const PRIVILEGED_ROLES = ['admin', 'lider'];
const ADMIN_ROLES      = ['admin'];
const ADMIN_EMAILS     = ['greenforceiebb@gmail.com', 'lfalzatel@gmail.com'];

// ── Opciones por defecto ────────────────────────────────────────────────────
const DEFAULTS = { activeNav: null, basePath: '' };

// ── Helper: ¿Estamos en la página de inicio? ──────────────────────────────
function isHomePage() {
    const p = window.location.pathname.toLowerCase();
    return p.endsWith('/') || p.endsWith('index.html');
}

// ── Detectar ítem activo por hash de URL ────────────────────────────────────
function detectActiveNavFromHash() {
    const hash = window.location.hash.replace('#', '');
    const map = { 'sobre': 'inicio', 'cronograma': 'cronograma',
                  'galeria': 'galeria', 'video': 'video', 'documentos': 'docs' };
    return map[hash] || null;
}

// ── Bottom Nav — 5 Botones Principales ──────────────────────────────────
function getNavItems(basePath, activeNav) {
    // En la página inicio: usar #anchor (sin recarga). En otras: index.html#anchor
    const home = isHomePage();
    const homeHref = (anchor) => home ? `#${anchor}` : `${basePath}index.html#${anchor}`;

    const items = [
        { id: 'nav-inicio',     href: homeHref('sobre'),      icon: 'fa-home',        label: 'Inicio',     key: 'inicio',     section: 'sobre' },
        { id: 'nav-huerta',     href: `${basePath}huerta.html`, icon: 'fa-seedling',   label: 'Huerta',     key: 'huerta' },
        { id: 'nav-cronograma', href: homeHref('cronograma'), icon: 'fa-calendar-alt', label: 'Agenda',     key: 'cronograma', section: 'cronograma' },
        { id: 'nav-galeria',    href: homeHref('galeria'),    icon: 'fa-images',      label: 'Galería',    key: 'galeria',    section: 'galeria' },
        { id: 'nav-docs',       href: homeHref('documentos'), icon: 'fa-file-alt',    label: 'Docs',       key: 'docs',       section: 'documentos' },
    ];
    // Prioridad: parámetro explícito > hash de URL > ruta
    const currentKey = activeNav || detectActiveNavFromHash() || detectActiveNav();
    return items.map(item => ({ ...item, isActive: item.key === currentKey }));
}

function detectActiveNav() {
    const path = window.location.pathname.toLowerCase();
    if (path.includes('huerta'))                return 'huerta';
    if (path.includes('formulario_asistencia')) return 'inicio'; // Fallback a inicio
    if (path.includes('gallery'))               return 'galeria';
    if (path.includes('gestion_usuarios'))      return null;
    if (path.includes('index') || path.endsWith('/')) return 'inicio';
    return null;
}

// ── HTML del Header (idéntico al de index.html + extras) ───────────────────
function buildHeaderHTML(basePath) {
    return `
<header class="app-header" id="app-header-root">
  <div class="header-left" onclick="window.showSplashScreen && window.showSplashScreen('${basePath}')" style="cursor:pointer;" title="Ver Presentación Green Force">
    <img src="${basePath}assets/images/1. logo 3.jpg" alt="Logo Green Force" class="header-logo">
    <div class="header-brand">
      <span class="header-title">Green Force</span>
      <span class="header-subtitle">Sembrando Futuro</span>
    </div>
  </div>

  <div class="header-actions">
    <a href="https://chat.whatsapp.com/L0hrcQ9JWmUB5DQui9ZrXv" target="_blank" rel="noopener noreferrer" class="header-whatsapp-btn" title="Comunidad de WhatsApp">
      <i class="fab fa-whatsapp"></i>
    </a>
    <div class="notifications-wrapper">
      <div class="notification-bell-btn" id="notifBellBtn" title="Notificaciones">
        <i class="fas fa-bell"></i>
        <span id="notificationBadge" class="notification-badge" style="display:none;">0</span>
      </div>
      <div id="notificationsDropdown" class="notifications-dropdown">
        <div class="notifications-header">
          <h3>Próximos Eventos</h3>
        </div>
        <div id="notificationList" class="notification-list">
          <div class="notification-loader"><i class="fas fa-spinner fa-spin"></i></div>
        </div>
      </div>
    </div>
  </div>

  <div class="profile-menu-container">
    <div class="header-avatar-container" id="profilePillBtn">
      <img src="${basePath}assets/icons/icon-192.png" alt="Profile" id="headerProfileAvatar" class="header-avatar" referrerpolicy="no-referrer">
      <div class="user-info-pill">
        <span id="headerUserName" class="user-name-pill">Invitado</span>
        <span id="headerUserRole" class="user-role-pill">Visitante</span>
      </div>
      <i class="fas fa-chevron-down pill-chevron"></i>
    </div>

    <div id="profileDropdown" class="profile-dropdown">
      <div class="dropdown-card">
        <div class="user-card-header">
          <div class="user-card-info">
            <span id="menuProfileName" class="user-card-name">Invitado</span>
            <span id="menuProfileEmail" class="user-card-email">Inicia sesión para más</span>
          </div>
        </div>

        <div class="dropdown-menu-list">
          <!-- Selector de tema (lo maneja tema.js) -->
          <div class="dropdown-theme-section" style="padding:10px 12px 14px 12px; border-bottom:1px solid rgba(255,255,255,0.08); margin-bottom:8px;">
            <span class="theme-label" style="font-size:0.72rem; letter-spacing:0.5px; font-weight:700; color:rgba(255,255,255,0.7); display:block; margin-bottom:8px;">TEMA</span>
            <div class="theme-selector-group">
              <button type="button" class="theme-btn" data-tema-btn="claro" title="Fondo claro y tarjetas blancas">
                <i class="fas fa-sun"></i> Claro
              </button>
              <button type="button" class="theme-btn" data-tema-btn="oscuro" title="Fondo oscuro, sin fotos">
                <i class="fas fa-moon"></i> Oscuro
              </button>
              <button type="button" class="theme-btn" data-tema-btn="original" title="Fotos de Green Force de fondo">
                <i class="fas fa-leaf"></i> Original
              </button>
            </div>
          </div>

          <!-- Acceso Directo a Centro de Control / Configuración -->
          <div class="menu-item" onclick="window.showView && window.showView('configuracion'); window.closeProfileDropdown();">
            <div class="menu-item-icon bg-gray"><i class="fas fa-sliders-h"></i></div>
            <span>Configuración y Ajustes</span>
            <i class="fas fa-chevron-right arrow-link"></i>
          </div>

          <a href="${basePath}formulario_asistencia_eventos.html" class="menu-item" onclick="window.closeProfileDropdown()">
            <div class="menu-item-icon bg-green"><i class="fas fa-poll"></i></div>
            <span>Encuestas y Asistencia</span>
            <i class="fas fa-chevron-right arrow-link"></i>
          </a>

          <div class="menu-item" id="downloadPdfBtnMenu" onclick="window.closeProfileDropdown();">
            <div class="menu-item-icon bg-red"><i class="fas fa-file-pdf"></i></div>
            <span>Descargar Informe PDF</span>
          </div>

          <div class="menu-item" id="installAppBtn" style="display:none;"
               onclick="window.installPWA && window.installPWA(); window.closeProfileDropdown();">
            <div class="menu-item-icon bg-green"><i class="fas fa-download"></i></div>
            <span>Instalar Aplicación PWA</span>
          </div>

          <div class="menu-item" onclick="window.shareApp && window.shareApp(); window.closeProfileDropdown();">
            <div class="menu-item-icon bg-blue"><i class="fas fa-share-alt"></i></div>
            <span>Compartir App</span>
            <i class="fas fa-chevron-right arrow-link"></i>
          </div>

          <!-- Toggle Alertas Push -->
          <div class="dropdown-theme-section" style="padding:10px 12px 6px 12px; border-top:1px solid rgba(255,255,255,0.08); margin-top:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
              <span class="theme-label" style="margin:0;display:flex;align-items:center;gap:8px; font-size:0.75rem; color:rgba(255,255,255,0.8);">
                <div class="menu-item-icon bg-blue" style="width:24px;height:24px;min-width:24px;font-size:0.7rem;">
                  <i class="fas fa-bell"></i>
                </div>
                ALERTAS PUSH
              </span>
              <label class="settings-toggle" style="margin:0;pointer-events:none;">
                <input type="checkbox" id="menuPushToggle"
                       onchange="window.handleMenuPushToggle && window.handleMenuPushToggle(this.checked)"
                       style="pointer-events:auto;">
                <span class="toggle-track" style="margin:0;pointer-events:auto;"><span class="toggle-thumb"></span></span>
              </label>
            </div>
          </div>

          <div class="dropdown-footer">
            <button class="logout-pill-btn" id="menuLoginBtn" onclick="window.handleAuthAction()">
              <i class="fas fa-sign-out-alt"></i> <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</header>`;
}

// ── HTML del Bottom Nav ─────────────────────────────────────────────────────
function buildNavHTML(navItems) {
    const itemsHTML = navItems.map(item => {
        const cls      = item.isActive ? ' active' : '';
        const external = item.external ? ' target="_blank" rel="noopener noreferrer"' : '';
        const prefix   = item.iconPrefix || 'fas';
        return `<a id="${item.id}" href="${item.href}" class="nav-item${cls}"${external}>
      <i class="${prefix} ${item.icon}"></i><span>${item.label}</span></a>`;
    }).join('');
    return `<nav class="bottom-nav" id="bottom-nav-root">${itemsHTML}</nav>`;
}

// ── Fondo dinámico ultraligero ──────────────────────────────────────────────
function initBackground(basePath) {
    const container = document.getElementById('app-background');
    if (!container || container.children.length > 0) return; // Ya inicializado

    const images = [
        'assets/images/25. Huerta julio 2026 - 1.jpg',
        'assets/images/26. Huerta agosto 2026 - 1.jpg',
        'assets/images/29. Huerta febrero 2026 - 1.jpg',
        'assets/images/22. Visita Agrosavia 2026 - 1.jpg',
        'assets/images/23. Museo del Agua 2026 - 1.jpg'
    ];
    // Seleccionar solo 3 imágenes aleatorias para no saturar memoria RAM
    const selected = [...images].sort(() => 0.5 - Math.random()).slice(0, 3);
    selected.forEach((src, i) => {
        const slide = document.createElement('div');
        slide.className = 'bg-slide' + (i === 0 ? ' active' : '');
        slide.style.backgroundImage = `url('${basePath}${src}')`;
        container.appendChild(slide);
    });

    let current = 0;
    const slides = container.querySelectorAll('.bg-slide');
    if (slides.length > 1) {
        setInterval(() => {
            slides[current].classList.remove('active');
            current = (current + 1) % slides.length;
            slides[current].classList.add('active');
        }, 8000);
    }
}

// ── Tema ────────────────────────────────────────────────────────────────────
function initTheme() {
    // El tema vive en tema.js; aquí solo se marca el botón activo del menú recién creado
    window.refrescarTema && window.refrescarTema();
}

// ── Dropdowns ───────────────────────────────────────────────────────────────
function initDropdowns() {
    const profileDropdown = document.getElementById('profileDropdown');
    const notifDropdown   = document.getElementById('notificationsDropdown');
    const profilePill     = document.getElementById('profilePillBtn');
    const notifBell       = document.getElementById('notifBellBtn');

    profilePill?.addEventListener('click', () => {
        profileDropdown?.classList.toggle('active');
        notifDropdown?.classList.remove('active');
    });
    notifBell?.addEventListener('click', () => {
        notifDropdown?.classList.toggle('active');
        profileDropdown?.classList.remove('active');
    });
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.profile-menu-container')) profileDropdown?.classList.remove('active');
        if (!e.target.closest('.notifications-wrapper'))  notifDropdown?.classList.remove('active');
    });

    // Exponer globalmente (compatibilidad con onclick en index.html)
    window.toggleProfileMenu    = () => profileDropdown?.classList.toggle('active');
    window.toggleNotifications  = () => notifDropdown?.classList.toggle('active');
    window.closeProfileDropdown = () => profileDropdown?.classList.remove('active');

    // Compartir App
    window.shareApp = () => {
        if (navigator.share) {
            navigator.share({ title: 'Green Force', url: window.location.origin });
        } else {
            navigator.clipboard?.writeText(window.location.origin);
            if (window.showToast) window.showToast('Enlace copiado al portapapeles', 'success');
        }
    };
}

// ── Auth UI ─────────────────────────────────────────────────────────────────
function initAuthUI(basePath) {
    const ROLE_LABELS = {
        admin:      'Admin',
        lider:      'Líder',
        integrante: 'Integrante',
        usuario:    'Usuario',
        miembro:    'Miembro',
    };

    async function updateHeaderUI(user) {
        const avatar    = document.getElementById('headerProfileAvatar');
        const nameEl    = document.getElementById('headerUserName');
        const roleEl    = document.getElementById('headerUserRole');
        const menuName  = document.getElementById('menuProfileName');
        const menuEmail = document.getElementById('menuProfileEmail');
        const loginBtn  = document.getElementById('menuLoginBtn');
        const adminLink = document.getElementById('menuGestionUsuarios');

        if (user) {
            if (avatar)    avatar.src = user.photoURL || `${basePath}assets/icons/icon-192.png`;
            if (menuName)  menuName.textContent  = user.displayName || 'Usuario';
            if (menuEmail) menuEmail.textContent = user.email || '';

            // Leer rol desde Firestore
            let role = ADMIN_EMAILS.includes(user.email) ? 'admin' : 'miembro';
            try {
                const snap = await getDoc(doc(db, 'users', user.uid));
                if (snap.exists() && snap.data().role) role = snap.data().role;
            } catch (_) {}

            window.currentUserRole = role;
            if (nameEl)  nameEl.textContent  = (user.displayName || 'Usuario').split(' ')[0];
            if (roleEl)  roleEl.textContent  = ROLE_LABELS[role] || 'Miembro';

            // Mostrar enlace de gestión solo a admins
            if (adminLink) adminLink.style.display = ADMIN_ROLES.includes(role) ? 'flex' : 'none';

            if (loginBtn) {
                loginBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i> <span>Cerrar Sesión</span>';
            }
        } else {
            window.currentUserRole = 'visitor';
            if (avatar)    avatar.src = `${basePath}assets/icons/icon-192.png`;
            if (nameEl)    nameEl.textContent  = 'Invitado';
            if (roleEl)    roleEl.textContent  = 'Visitante';
            if (menuName)  menuName.textContent  = 'Invitado';
            if (menuEmail) menuEmail.textContent = 'Inicia sesión para acceder';
            if (adminLink) adminLink.style.display = 'none';
            if (loginBtn) {
                loginBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> <span>Iniciar Sesión</span>';
            }
        }
    }

    window.handleAuthAction = async () => {
        if (auth.currentUser) {
            const { logout } = await import('./auth.js');
            logout();
        } else {
            window.location.href = `${basePath}login.html`;
        }
    };

    onAuthStateChanged(auth, updateHeaderUI);
}

// ── Notificaciones desde Firestore ──────────────────────────────────────────
async function loadNotifications() {
    const list  = document.getElementById('notificationList');
    const badge = document.getElementById('notificationBadge');
    if (!list) return;
    try {
        const today = new Date(); today.setHours(0,0,0,0);
        const in30  = new Date(today); in30.setDate(today.getDate() + 30);
        const q = query(collection(db, 'activities'),
            where('date', '>=', today.toISOString().split('T')[0]),
            where('date', '<=', in30.toISOString().split('T')[0]),
            orderBy('date','asc'), limit(5));
        const snap = await getDocs(q);
        if (snap.empty) {
            list.innerHTML = `<div class="notification-empty"><i class="fas fa-calendar-check"></i> Sin eventos en los próximos 30 días</div>`;
            return;
        }
        if (badge) { badge.textContent = snap.size; badge.style.display = 'flex'; }
        list.innerHTML = snap.docs.map(d => {
            const ev   = d.data();
            const diff = Math.round((new Date(ev.date+'T00:00:00') - today) / 86400000);
            const lbl  = diff === 0 ? '¡Hoy!' : diff === 1 ? 'Mañana' : `En ${diff} días`;
            const chip = diff === 0 ? 'today' : diff <= 7 ? 'soon' : 'upcoming';
            return `<div class="notification-item">
              <div class="notif-icon"><i class="fas fa-calendar-day"></i></div>
              <div class="notif-content">
                <div class="notif-title">${ev.title || 'Actividad'}</div>
                <div class="notif-meta">
                  <span class="notif-date">${ev.date || ''}</span>
                  <span class="notif-days-chip ${chip}">${lbl}</span>
                </div>
              </div></div>`;
        }).join('');
    } catch (e) {
        list.innerHTML = `<div class="notification-empty"><i class="fas fa-wifi-slash"></i> Sin conexión</div>`;
    }
}

// ── Scrollspy para index.html ────────────────────────────────────────────────
function initHomeScrollspy() {
    if (!isHomePage()) return;

    function setNavActive(key) {
        document.querySelectorAll('#bottom-nav-root .nav-item').forEach(a => {
            a.classList.toggle('active', a.id === `nav-${key}`);
        });
    }

    // Actualizar active al hacer clic (inmediato)
    document.querySelectorAll('#bottom-nav-root .nav-item').forEach(a => {
        a.addEventListener('click', () => {
            const key = a.id.replace('nav-', '');
            if (key !== 'chat') setNavActive(key);
        });
    });

    // IntersectionObserver: actualiza active al hacer scroll
    const sections = [
        { id: 'sobre',      key: 'inicio' },
        { id: 'cronograma', key: 'cronograma' },
        { id: 'galeria',    key: 'galeria' },
        { id: 'video',      key: 'video' },
        { id: 'documentos', key: 'docs' },
    ];

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const sec = sections.find(s => s.id === entry.target.id);
                if (sec) setNavActive(sec.key);
            }
        });
    }, {
        // Dispara cuando el 30% de la sección es visible
        threshold: 0.3,
        rootMargin: '-70px 0px -50% 0px'
    });

    sections.forEach(sec => {
        const el = document.getElementById(sec.id);
        if (el) observer.observe(el);
    });

    // Actualizar al cambiar el hash (navegación por teclado, etc.)
    window.addEventListener('hashchange', () => {
        const key = detectActiveNavFromHash();
        if (key) setNavActive(key);
    });
}

// ── Clicks y Navegación del Menú Inferior ────────────────────────────────────
function initNavClickHandlers() {
    document.querySelectorAll('#bottom-nav-root .nav-item').forEach(a => {
        a.addEventListener('click', (e) => {
            const href = a.getAttribute('href');
            const key = a.id.replace('nav-', '');

            if (isHomePage()) {
                if (key === 'huerta') {
                    e.preventDefault();
                    window.location.href = href || 'huerta.html';
                    return;
                }
                e.preventDefault();
                const viewMap = {
                    'inicio': 'home',
                    'cronograma': 'cronograma',
                    'galeria': 'galeria',
                    'docs': 'documentos'
                };
                const targetView = viewMap[key] || key;

                // Actualizar clase activa
                document.querySelectorAll('#bottom-nav-root .nav-item').forEach(el => el.classList.remove('active'));
                a.classList.add('active');

                if (window.showView) {
                    window.showView(targetView);
                } else if (href && href.startsWith('#')) {
                    const secId = href.substring(1);
                    const el = document.getElementById(secId);
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                }
            } else {
                // En huerta.html u otras subpáginas
                if (key === 'huerta') {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else {
                    e.preventDefault();
                    sessionStorage.setItem('isReload', 'true');
                    window.location.href = href;
                }
            }
        });
    });
}

// ── Función principal ───────────────────────────────────────────────────────
export function initLayout(options = {}) {
    const opts = { ...DEFAULTS, ...options };

    initBackground(opts.basePath);

    // Inyectar Header
    const headerHTML = buildHeaderHTML(opts.basePath);
    const hp = document.getElementById('app-header-placeholder');
    if (hp) hp.outerHTML = headerHTML;
    else if (!document.getElementById('app-header-root'))
        document.body.insertAdjacentHTML('afterbegin', headerHTML);

    // Inyectar Bottom Nav
    const navHTML = buildNavHTML(getNavItems(opts.basePath, opts.activeNav));
    const np = document.getElementById('bottom-nav-placeholder');
    if (np) np.outerHTML = navHTML;
    else if (!document.getElementById('bottom-nav-root'))
        document.body.insertAdjacentHTML('beforeend', navHTML);

    initTheme();
    initDropdowns();
    initAuthUI(opts.basePath);
    loadNotifications();
    initHomeScrollspy();   // ← activa solo en index.html
    initNavClickHandlers(); // ← eventos de click en menú inferior
}

// ── Modal de Splash Screen de Presentación ──────────────────────────────────
if (typeof window !== 'undefined') {
    window.showSplashScreen = function(basePath = '') {
        let splashModal = document.getElementById('manualSplashModal');
        if (!splashModal) {
            splashModal = document.createElement('div');
            splashModal.id = 'manualSplashModal';
            splashModal.className = 'gf-modal-overlay active';
            splashModal.style.zIndex = '999999';
            splashModal.style.background = 'rgba(4, 15, 10, 0.94)';
            splashModal.style.backdropFilter = 'blur(16px)';
            splashModal.style.webkitBackdropFilter = 'blur(16px)';
            splashModal.style.cursor = 'pointer';
            splashModal.style.display = 'flex';
            splashModal.style.flexDirection = 'column';
            splashModal.style.alignItems = 'center';
            splashModal.style.justifyContent = 'center';
            splashModal.style.padding = '20px';

            const logoUrl = `${basePath}assets/images/1. logo 3.jpg`;

            splashModal.innerHTML = `
                <div class="splash-content" style="text-align:center; padding:28px 24px; max-width:400px; width:90%; border-radius:28px; background:rgba(18,24,27,0.88); border:1px solid rgba(255,255,255,0.15); box-shadow:0 25px 60px rgba(0,0,0,0.7); animation: splashPop 0.5s cubic-bezier(0.34,1.56,0.64,1) both;">
                    <div class="splash-logo-wrap" style="position:relative; width:105px; height:105px; margin:0 auto 16px auto;">
                        <img src="${logoUrl}" alt="Green Force" class="splash-logo" style="width:105px; height:105px; border-radius:50%; object-fit:cover; box-shadow: 0 0 30px rgba(16,185,129,0.5);">
                        <div class="splash-ring" style="position:absolute; inset:-8px; border-radius:50%; border:3px solid transparent; border-top-color:#10b981; border-right-color:#10b981; animation:splashSpin 1.2s linear infinite;"></div>
                    </div>
                    <h2 class="splash-title" style="font-family:'Poppins',sans-serif; font-size:1.8rem; font-weight:800; color:#ffffff; margin:8px 0 4px 0; letter-spacing:0.5px;">Green Force</h2>
                    <p class="splash-sub" style="font-family:'Poppins',sans-serif; font-size:0.85rem; color:#10b981; letter-spacing:0.18em; text-transform:uppercase; font-weight:700; margin:0 0 16px 0;">Sembrando Futuro</p>
                    
                    <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1); border-radius:18px; padding:14px 16px; margin:0 auto 22px auto; color:#f3f4f6; font-size:0.84rem; line-height:1.5; text-align:center;">
                        <p style="margin:0 0 4px 0; font-weight:700; color:#ffffff; font-size:0.9rem;">🌱 IE Barro Blanco</p>
                        <p style="margin:0; color:rgba(255,255,255,0.85);">Proyecto Educativo de Sostenibilidad Ambiental, Huerta Escolar Orgánica y Economía Circular.</p>
                    </div>

                    <div style="display:inline-flex; align-items:center; gap:8px; padding:10px 20px; border-radius:99px; background:rgba(16,185,129,0.2); border:1px solid rgba(16,185,129,0.4); color:#10b981; font-size:0.82rem; font-weight:700;">
                        <span>👆 Toca en cualquier lugar para continuar 🌿</span>
                    </div>
                </div>
            `;

            document.body.appendChild(splashModal);

            splashModal.addEventListener('click', () => {
                splashModal.classList.remove('active');
                setTimeout(() => {
                    splashModal.style.display = 'none';
                }, 300);
            });
        }

        splashModal.style.display = 'flex';
        requestAnimationFrame(() => {
            splashModal.classList.add('active');
        });
    };
}

// ── Helpers exportados ──────────────────────────────────────────────────────
export { PRIVILEGED_ROLES, ADMIN_ROLES };
