// ============================================================
//  auth.js  —  Green Force PWA
//  Changed to signInWithPopup to avoid 404 handler errors
// ============================================================

import { auth, db } from './firebase-config.js';
import {
    GoogleAuthProvider,
    signInWithPopup,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    signOut,
    onAuthStateChanged,
    setPersistence,
    browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

// -----------------------------------------------------------
//  GUARDAR USUARIO EN FIRESTORE
// -----------------------------------------------------------
async function saveUserToFirestore(user) {
    try {
        const userRef = doc(db, 'users', user.uid);

        // Define Admins list (consistent with updateUI)
        const admins = ['greenforceiebb@gmail.com', 'lfalzatel@gmail.com'];
        const role = admins.includes(user.email) ? 'admin' : 'miembro';

        await setDoc(userRef, {
            name: user.displayName,
            email: user.email,
            photo: user.photoURL,
            role: role, // Persist role for Firestore Rules
            lastLogin: serverTimestamp()
        }, { merge: true });
    } catch (e) {
        console.warn('No se pudo guardar en Firestore:', e.message);
    }
}

// -----------------------------------------------------------
//  LOGIN CON GOOGLE (POPUP)
// -----------------------------------------------------------
export const loginWithGoogle = async () => {
    try {
        await setPersistence(auth, browserLocalPersistence);
        const result = await signInWithPopup(auth, provider);

        await saveUserToFirestore(result.user);

        // onAuthStateChanged in login.html will handle the redirect, 
        // but we can force it here too for snappy feel.
        if (window.location.pathname.includes('login') || window.location.pathname.endsWith('/')) {
            window.location.href = 'index.html';
        }
        return result.user;

    } catch (error) {
        console.error("Google Login Popup failed:", error);
        if (error.code === 'auth/popup-closed-by-user') {
            console.warn("Popup closed by user");
        } else {
            if (window.showToast) window.showToast("Error al iniciar sesión: " + error.message, "error");
        }
        throw error;
    }
};

// -----------------------------------------------------------
//  HANDLERS (No-op for Redirect compatibility)
// -----------------------------------------------------------
// Deprecated: No needed for Popup flow, kept to avoid breaking imports in login.html
export const handleRedirectAuth = async () => {
    console.log("handleRedirectAuth called (noop for popup mode)");
    return null;
};

// -----------------------------------------------------------
//  LOGIN CON EMAIL/CONTRASEÑA
// -----------------------------------------------------------
export const loginWithEmail = async (email, password) => {
    try {
        const result = await signInWithEmailAndPassword(auth, email, password);
        await saveUserToFirestore(result.user);
        return result.user;
    } catch (error) {
        console.error("Email Login failed:", error);
        throw error;
    }
};

// -----------------------------------------------------------
//  REGISTRO CON EMAIL/CONTRASEÑA
// -----------------------------------------------------------
export const registerWithEmail = async (email, password, name) => {
    try {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(result.user, { displayName: name });
        await saveUserToFirestore(result.user);
        return result.user;
    } catch (error) {
        console.error("Register failed:", error);
        throw error;
    }
};

// -----------------------------------------------------------
//  LOGOUT
// -----------------------------------------------------------
export const logout = async () => {
    try {
        const loader = document.getElementById('auth-loader');
        const loaderStatus = document.getElementById('splash-status');
        const menu = document.getElementById('profileDropdown');
        if (menu) menu.classList.remove('active');

        if (loader) {
            loader.style.display = 'flex';
            loader.style.opacity = '1';
            loader.style.visibility = 'visible';
            loader.classList.remove('hide');
            if (loaderStatus) loaderStatus.innerText = 'Cerrando sesión...';
            
            const bar = loader.querySelector('.splash-bar');
            if (bar) {
                bar.style.animation = 'none';
                setTimeout(() => { bar.style.animation = 'splashLoad 2.4s ease 0.6s forwards'; }, 10);
            }

            sessionStorage.setItem('isLoggingOut', 'true');
            
            await signOut(auth);
            
            setTimeout(() => {
                sessionStorage.removeItem('isLoggingOut');
                window.location.href = 'login.html';
            }, 3000);
        } else {
            await signOut(auth);
            window.location.href = 'login.html';
        }
    } catch (error) {
        console.error("Logout failed:", error);
    }
};

// -----------------------------------------------------------
//  MANEJAR EL RESULTADO DEL REDIRECT DE GOOGLE
//  (Lógica centralizada en handleRedirectAuth exportada)
// -----------------------------------------------------------
// handleRedirectResult eliminado para evitar llamadas duplicadas.
// Usar handleRedirectAuth() explícitamente donde sea necesario.

// -----------------------------------------------------------
//  ACCIÓN GLOBAL (Dropdown header)
// -----------------------------------------------------------
window.handleAuthAction = () => {
    if (auth.currentUser) {
        logout();
    } else {
        loginWithGoogle();
    }
};

// -----------------------------------------------------------
//  UI: Actualizar elementos según estado de sesión
// -----------------------------------------------------------
const uiIds = {
    mobileAuthBtn: 'mobileAuthBtn',
    headerProfileAvatar: 'headerProfileAvatar',
    menuProfileName: 'menuProfileName',
    menuProfileEmail: 'menuProfileEmail',
    menuLoginBtn: 'menuLoginBtn',
    loginBtn: 'loginBtn',
    logoutBtn: 'logoutBtn',
    userProfile: 'userProfile',
    userAvatar: 'userAvatar',
    userName: 'userName',
    galleryOverlay: 'galleryOverlay',
    videoOverlay: 'videoOverlay',
    docsOverlay: 'docsOverlay'
};

const getEl = (id) => document.getElementById(id);

const updateUI = (user) => {
    // 1. Botón móvil inferior - Removido el acceso a perfil para evitar redundancia
    // El menú inferior ahora solo muestra opciones de navegación principales

    // 2. Header avatar y pill info
    const avatar = getEl(uiIds.headerProfileAvatar);
    const headerName = getEl('headerUserName');
    const headerRole = getEl('headerUserRole');
    const menuName = getEl(uiIds.menuProfileName);
    const menuEmail = getEl(uiIds.menuProfileEmail);
    const menuBtn = getEl(uiIds.menuLoginBtn);

    if (user) {
        if (avatar) avatar.src = user.photoURL || 'assets/icons/icon-192.png';
        if (headerName) headerName.textContent = (user.displayName || 'Usuario').split(' ')[0];

        // Define Admins
        const admins = ['greenforceiebb@gmail.com', 'lfalzatel@gmail.com'];
        const uniqueRole = admins.includes(user.email) ? 'admin' : 'miembro';
        window.currentUserRole = uniqueRole; // Set global for gallery.js

        // Display Role
        const roleDisplay = uniqueRole === 'admin' ? 'Admin' : 'Miembro';
        if (headerRole) headerRole.textContent = roleDisplay;

        if (menuName) menuName.textContent = user.displayName || 'Usuario';
        if (menuEmail) menuEmail.textContent = user.email || '';

        if (menuBtn) {
            menuBtn.innerHTML = '<i class="fas fa-sign-out-alt"></i> <span>Cerrar Sesión</span>';
            menuBtn.classList.remove('btn-login');
            menuBtn.classList.add('btn-logout');
        }
    } else {
        window.currentUserRole = 'visitor';
        if (avatar) avatar.src = 'assets/icons/icon-192.png';
        if (headerName) headerName.textContent = 'Invitado';
        if (headerRole) headerRole.textContent = 'Visitante';

        if (menuName) menuName.textContent = 'Invitado';
        if (menuEmail) menuEmail.textContent = 'Inicia sesión para acceder';

        if (menuBtn) {
            menuBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> <span>Iniciar Sesión</span>';
            menuBtn.classList.remove('btn-logout');
            menuBtn.classList.add('btn-login');
        }
    }

    // 3. Overlays de contenido protegido - Galería, Videos y Documentos son públicos para visitantes
    ['galleryOverlay', 'videoOverlay', 'docsOverlay'].forEach(id => {
        const el = getEl(id);
        if (el) {
            el.style.display = 'none';
        }
    });

    // 4. Nav de escritorio (legacy)
    const lBtn = getEl(uiIds.loginBtn);
    const uProf = getEl(uiIds.userProfile);
    const uName = getEl(uiIds.userName);
    const uAvatar = getEl(uiIds.userAvatar);

    if (user) {
        if (lBtn) lBtn.style.display = 'none';
        if (uProf) uProf.style.display = 'flex';
        if (uName) uName.textContent = (user.displayName || '').split(' ')[0];
        if (uAvatar) uAvatar.src = user.photoURL || '';
    } else {
        if (lBtn) lBtn.style.display = 'block';
        if (uProf) uProf.style.display = 'none';
    }

    // 5. Cargar contenido seguro tras login
    if (user && window.loadSecureContent) {
        window.loadSecureContent();
    }
};

// -----------------------------------------------------------
//  OBSERVADOR DE ESTADO
// -----------------------------------------------------------
onAuthStateChanged(auth, (user) => {
    updateUI(user);
});

// Listeners para overlay buttons y nav legacy
document.querySelectorAll('.overlay-login-btn').forEach(btn => {
    btn.addEventListener('click', loginWithGoogle);
});

const lgBtn = getEl(uiIds.loginBtn);
if (lgBtn) lgBtn.addEventListener('click', loginWithGoogle);

const lgOutBtn = getEl(uiIds.logoutBtn);
if (lgOutBtn) lgOutBtn.addEventListener('click', logout);

export { auth };
