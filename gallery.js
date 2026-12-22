import { db, storage } from './firebase-config.js';
import { auth } from './auth.js';
import { uploadOrCompressPhoto } from './image-utils.js';
import {
    collection,
    addDoc,
    getDocs,
    getDoc,
    doc,
    query,
    where,
    orderBy,
    deleteDoc,
    updateDoc,
    arrayUnion,
    arrayRemove,
    serverTimestamp,
    onSnapshot,
    runTransaction,
    setDoc,
    Timestamp
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";
import {
    ref,
    uploadBytes,
    getDownloadURL
} from "https://www.gstatic.com/firebasejs/9.23.0/firebase-storage.js";

/**
 * Formatea y sanitiza la URL de una imagen.
 * Codifica espacios y caracteres especiales para asegurar que las rutas relativas se carguen correctamente.
 * Proporciona un fallback automático para evitar imágenes rotas o vacías.
 */
export function formatImageUrl(url) {
    if (!url || typeof url !== 'string') {
        return 'assets/images/1.%20logo%201.jpg';
    }
    const trimmed = url.trim();
    if (!trimmed) {
        return 'assets/images/1.%20logo%201.jpg';
    }
    if (trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
        return trimmed;
    }
    // Codificar segmentos de ruta para evitar errores con espacios y acentos
    return trimmed.split('/').map(segment => encodeURIComponent(segment)).join('/');
}
window.formatImageUrl = formatImageUrl;

// --- BACKGROUND IMAGES ---
export const allBackgroundImages = [
    "assets/images/1. logo 1.jpg",
    "assets/images/1. logo 2.jpg",
    "assets/images/1. logo 3.jpg",
    "assets/images/10. Capacitación CORNARE - 1.jpg",
    "assets/images/10. Capacitación CORNARE - 2.jpg",
    "assets/images/10. Capacitación CORNARE - 3.jpg",
    "assets/images/10. Capacitación CORNARE - 4.jpg",
    "assets/images/10. Capacitación CORNARE - 5.jpg",
    "assets/images/10. Encuentro regional 2025 - 1.jpg",
    "assets/images/10. Encuentro regional 2025 - 10.jpg",
    "assets/images/10. Encuentro regional 2025 - 2.jpg",
    "assets/images/10. Encuentro regional 2025 - 3.jpg",
    "assets/images/10. Encuentro regional 2025 - 4.jpg",
    "assets/images/10. Encuentro regional 2025 - 5.jpg",
    "assets/images/10. Encuentro regional 2025 - 6.jpg",
    "assets/images/10. Encuentro regional 2025 - 7.jpg",
    "assets/images/10. Encuentro regional 2025 - 8.jpg",
    "assets/images/10. Encuentro regional 2025 - 9.jpg",
    "assets/images/10. Reforestación institucional - 1.jpg",
    "assets/images/10. Reforestación institucional - 2.jpg",
    "assets/images/10. Reforestación institucional - 3.jpg",
    "assets/images/10. Reforestación institucional - 4.jpg",
    "assets/images/10. Reforestación institucional - 5.jpg",
    "assets/images/11. Campaña ambiental - 1.jpg",
    "assets/images/11. Campaña ambiental - 2.jpg",
    "assets/images/11. Campaña ambiental - 3.jpg",
    "assets/images/11. Campaña ambiental - 4.jpg",
    "assets/images/11. Campaña ambiental - 5.jpg",
    "assets/images/11. Campaña ambiental - 6.jpg",
    "assets/images/11. Campaña ambiental - 7.jpg",
    "assets/images/11. Encuentro departamental 2025 - 1.jpg",
    "assets/images/11. Encuentro departamental 2025 - 10.jpg",
    "assets/images/11. Encuentro departamental 2025 - 11.jpg",
    "assets/images/11. Encuentro departamental 2025 - 12.jpg",
    "assets/images/11. Encuentro departamental 2025 - 13.jpg",
    "assets/images/11. Encuentro departamental 2025 - 14.jpg",
    "assets/images/11. Encuentro departamental 2025 - 15.jpg",
    "assets/images/11. Encuentro departamental 2025 - 16.jpg",
    "assets/images/11. Encuentro departamental 2025 - 17.jpg",
    "assets/images/11. Encuentro departamental 2025 - 18.jpg",
    "assets/images/11. Encuentro departamental 2025 - 2.jpg",
    "assets/images/11. Encuentro departamental 2025 - 3.jpg",
    "assets/images/11. Encuentro departamental 2025 - 4.jpg",
    "assets/images/11. Encuentro departamental 2025 - 5.jpg",
    "assets/images/11. Encuentro departamental 2025 - 6.jpg",
    "assets/images/11. Encuentro departamental 2025 - 7.jpg",
    "assets/images/11. Encuentro departamental 2025 - 8.jpg",
    "assets/images/11. Encuentro departamental 2025 - 9.jpg",
    "assets/images/12. Visita agrosavia 2025 - 1.jpg",
    "assets/images/12. Visita agrosavia 2025 - 2.jpg",
    "assets/images/12. Visita agrosavia 2025 - 3.jpg",
    "assets/images/12. Visita agrosavia 2025 - 4.jpg",
    "assets/images/12. Visita agrosavia 2025 - 5.jpg",
    "assets/images/12. Visita agrosavia 2025 - 6.jpg",
    "assets/images/12. Visita agrosavia 2025 - 7.jpg",
    "assets/images/12. Visita agrosavia 2025 - 8.jpg",
    "assets/images/13. Preparación compostaje 2025 - 1.jpg",
    "assets/images/13. Preparación compostaje 2025 - 2.jpg",
    "assets/images/13. Preparación compostaje 2025 - 3.jpg",
    "assets/images/13. Preparación compostaje 2025 - 4.jpg",
    "assets/images/13. Preparación compostaje 2025 - 5.jpg",
    "assets/images/13. Preparación compostaje 2025 - 6.jpg",
    "assets/images/13. Preparación compostaje 2025 - 7.jpg",
    "assets/images/13. Preparación compostaje 2025 - 8.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 1.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 2.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 3.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 4.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 5.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 6.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 7.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 8.jpg",
    "assets/images/13. Segunda capacitación CORNARE - 9.jpg",
    "assets/images/13. Segunda siembra - 1.jpg",
    "assets/images/13. Segunda siembra - 2.jpg",
    "assets/images/13. Segunda siembra - 3.jpg",
    "assets/images/13. Segunda siembra - 4.jpg",
    "assets/images/13. Segunda siembra - 5.jpg",
    "assets/images/13. Segunda siembra - 6.jpg",
    "assets/images/13. Segunda siembra - 7.jpg",
    "assets/images/13. Segunda siembra - 8.jpg",
    "assets/images/13. Segunda siembra - 9.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 1.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 10.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 11.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 12.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 13.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 14.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 15.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 16.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 17.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 18.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 2.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 3.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 4.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 5.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 6.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 7.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 8.jpg",
    "assets/images/14. Sembraton de 1000 árboles - 9.jpg",
    "assets/images/15. Siembra y mantenimiento - 1.jpg",
    "assets/images/15. Siembra y mantenimiento 2.jpg",
    "assets/images/15. Siembra y mantenimiento 3.jpg",
    "assets/images/15. Siembra y mantenimiento 4.jpg",
    "assets/images/15. Siembra y mantenimiento 5.jpg",
    "assets/images/15. Siembra y mantenimiento 6.jpg",
    "assets/images/16. Miroorganismos del suelo - 1.jpg",
    "assets/images/16. Miroorganismos del suelo - 2.jpg",
    "assets/images/16. Miroorganismos del suelo - 3.jpg",
    "assets/images/16. Miroorganismos del suelo - 4.jpg",
    "assets/images/16. Miroorganismos del suelo - 5.jpg",
    "assets/images/16. Miroorganismos del suelo - 6.jpg",
    "assets/images/16. Miroorganismos del suelo - 7.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 1.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 10.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 11.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 12.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 13.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 14.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 15.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 2.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 3.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 4.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 5.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 6.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 7.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 8.jpg",
    "assets/images/17. Visita Microcuenca ARSA - 9.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 1.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 10.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 11.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 12.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 13.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 14.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 15.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 16.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 2.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 3.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 4.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 5.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 6.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 7.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 8.jpg",
    "assets/images/18. Encuentro semilleros IEBB - 9.jpg",
    "assets/images/19. Encuentro UCO - 1.jpg",
    "assets/images/19. Encuentro UCO - 10.jpg",
    "assets/images/19. Encuentro UCO - 11.jpg",
    "assets/images/19. Encuentro UCO - 12.jpg",
    "assets/images/19. Encuentro UCO - 2.jpg",
    "assets/images/19. Encuentro UCO - 3.jpg",
    "assets/images/19. Encuentro UCO - 4.jpg",
    "assets/images/19. Encuentro UCO - 5.jpg",
    "assets/images/19. Encuentro UCO - 6.jpg",
    "assets/images/19. Encuentro UCO - 7.jpg",
    "assets/images/19. Encuentro UCO - 8.jpg",
    "assets/images/19. Encuentro UCO - 9.jpg",
    "assets/images/19. Vivero actual 2025 - 1.jpg",
    "assets/images/19. Vivero actual 2025 - 2.jpg",
    "assets/images/19. Vivero actual 2025 - 3.jpg",
    "assets/images/19. Vivero actual 2025 - 4.jpg",
    "assets/images/19. Vivero actual 2025 - 5.jpg",
    "assets/images/19. Vivero actual 2025 - 6.jpg",
    "assets/images/2. Inicio marzo 2023 - 0.jpg",
    "assets/images/2. Inicio marzo 2023 - 1.jpg",
    "assets/images/2. Inicio marzo 2023 - 2.jpg",
    "assets/images/2. Inicio marzo 2023 - 3.jpg",
    "assets/images/2. Inicio marzo 2023 - 4.jpg",
    "assets/images/2. Inicio marzo 2023 - 5.jpg",
    "assets/images/2. Inicio marzo 2023 - 6.jpg",
    "assets/images/2. Inicio marzo 2023 - 7.jpg",
    "assets/images/2. Inicio marzo 2023 - 8.jpg",
    "assets/images/2. Inicio marzo 2023 - 9.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 1.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 10.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 11.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 12.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 2.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 3.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 4.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 5.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 6.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 7.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 8.jpg",
    "assets/images/20. Encuentro Nacional 2025 - 9.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 1.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 10.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 2.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 3.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 4.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 5.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 6.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 7.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 8.jpg",
    "assets/images/3. Plántulas reforestación 2023 - 9.jpg",
    "assets/images/4. 4 marzo 2024 Estacas - 1.jpg",
    "assets/images/4. 4 marzo 2024 Estacas - 2.jpg",
    "assets/images/4. 4 marzo 2024 Estacas - 3.jpg",
    "assets/images/4. 4 marzo 2024 Estacas - 4.jpg",
    "assets/images/4. 4 marzo 2024 Estacas - 5.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 1.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 2.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 3.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 4.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 5.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 6.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 7.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 8.jpg",
    "assets/images/4. Visita agrosavia octubre 2024 - 9.jpg",
    "assets/images/5. Limpieza de zonas 2024 - 1.jpg",
    "assets/images/5. Limpieza de zonas 2024 - 2.jpg",
    "assets/images/5. Limpieza de zonas 2024 - 3.jpg",
    "assets/images/5. Limpieza de zonas 2024 - 4.jpg",
    "assets/images/5. Limpieza de zonas 2024 - 5.jpg",
    "assets/images/5. Limpieza de zonas 2024 - 6.jpg",
    "assets/images/5. Limpieza de zonas 2024 - 7.jpg",
    "assets/images/6. Embellecimiento 2024 - 1.jpg",
    "assets/images/6. Embellecimiento 2024 - 10.jpg",
    "assets/images/6. Embellecimiento 2024 - 2.jpg",
    "assets/images/6. Embellecimiento 2024 - 3.jpg",
    "assets/images/6. Embellecimiento 2024 - 4.jpg",
    "assets/images/6. Embellecimiento 2024 - 5.jpg",
    "assets/images/6. Embellecimiento 2024 - 6.jpg",
    "assets/images/6. Embellecimiento 2024 - 7.jpg",
    "assets/images/6. Embellecimiento 2024 - 8.jpg",
    "assets/images/6. Embellecimiento 2024 - 9.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 1.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 2.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 3.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 4.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 5.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 6.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 7.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 8.jpg",
    "assets/images/6. Riego y mantenimiento 2024 - 9.jpg",
    "assets/images/6. Segunda limpieza 2024 - 1.jpg",
    "assets/images/6. Segunda limpieza 2024 - 2.jpg",
    "assets/images/6. Segunda limpieza 2024 - 3.jpg",
    "assets/images/6. Segunda limpieza 2024 - 4.jpg",
    "assets/images/6. Segunda limpieza 2024 - 5.jpg",
    "assets/images/7. Reciclaje de tapas 2024 - 1.jpg",
    "assets/images/7. Reciclaje de tapas 2024 - 2.jpg",
    "assets/images/7. Reciclaje de tapas 2024 - 3.jpg",
    "assets/images/7. Reciclaje de tapas 2024 - 4.jpg",
    "assets/images/7. Reciclaje de tapas 2024 - 5.jpg",
    "assets/images/8. sep 2024 mantenimiento - 1.jpg",
    "assets/images/8. sep 2024 mantenimiento - 10.jpg",
    "assets/images/8. sep 2024 mantenimiento - 11.jpg",
    "assets/images/8. sep 2024 mantenimiento - 2.jpg",
    "assets/images/8. sep 2024 mantenimiento - 3.jpg",
    "assets/images/8. sep 2024 mantenimiento - 4.jpg",
    "assets/images/8. sep 2024 mantenimiento - 5.jpg",
    "assets/images/8. sep 2024 mantenimiento - 6.jpg",
    "assets/images/8. sep 2024 mantenimiento - 7.jpg",
    "assets/images/8. sep 2024 mantenimiento - 8.jpg",
    "assets/images/8. sep 2024 mantenimiento - 9.jpg",
    "assets/images/9. Reciclaje tapas 2024 - 1.jpg",
    "assets/images/9. Reciclaje tapas 2024 - 2.jpg",
    "assets/images/9. Reciclaje tapas 2024 - 3.jpg",
    "assets/images/9. Reciclaje tapas 2024 - 4.jpg",
    "assets/images/9. Reciclaje tapas 2024 - 5.jpg",
    "assets/images/9. Reciclaje tapas 2024 - 6.jpg",
    "assets/images/9. Reforestación 2024 - 1.jpg",
    "assets/images/9. Reforestación 2024 - 2.jpg",
    "assets/images/9. Reforestación 2024 - 3.jpg",
    "assets/images/9. Reforestación 2024 - 4.jpg",
    "assets/images/9. Reforestación 2024 - 5.jpg",
    "assets/images/9. Reforestación 2024 - 6.jpg",
    "assets/images/9. Reforestación 2024 - 7.jpg"
];

// --- TEMPORARY DATA FOR MIGRATION ---
const activitiesSeedData = [
    { id: 'seed_2023_huerta', title: 'Creación de la huerta y primera siembra', description: 'Iniciamos nuestro proyecto en marzo de 2023 con la construcción de nuestra huerta escolar, involucrando a estudiantes y docentes.', year: '2023', thumbnail: 'assets/images/2. Inicio marzo 2023 - 1.jpg', images: ['assets/images/2. Inicio marzo 2023 - 0.jpg', 'assets/images/2. Inicio marzo 2023 - 1.jpg', 'assets/images/2. Inicio marzo 2023 - 2.jpg', 'assets/images/2. Inicio marzo 2023 - 3.jpg', 'assets/images/2. Inicio marzo 2023 - 4.jpg', 'assets/images/2. Inicio marzo 2023 - 5.jpg', 'assets/images/2. Inicio marzo 2023 - 6.jpg', 'assets/images/2. Inicio marzo 2023 - 7.jpg', 'assets/images/2. Inicio marzo 2023 - 8.jpg', 'assets/images/2. Inicio marzo 2023 - 9.jpg'] },
    { id: 'seed_2023_plantulas', title: 'Entrega de plántulas para huerta casera - 20 de sep', description: 'Recibimos y distribuimos plántulas de árboles nativos para reforestación y huertas caseras', year: '2023', thumbnail: 'assets/images/3. Plántulas reforestación 2023 - 1.jpg', images: ['assets/images/3. Plántulas reforestación 2023 - 1.jpg', 'assets/images/3. Plántulas reforestación 2023 - 2.jpg', 'assets/images/3. Plántulas reforestación 2023 - 3.jpg', 'assets/images/3. Plántulas reforestación 2023 - 4.jpg', 'assets/images/3. Plántulas reforestación 2023 - 5.jpg', 'assets/images/3. Plántulas reforestación 2023 - 6.jpg', 'assets/images/3. Plántulas reforestación 2023 - 7.jpg', 'assets/images/3. Plántulas reforestación 2023 - 8.jpg', 'assets/images/3. Plántulas reforestación 2023 - 9.jpg', 'assets/images/3. Plántulas reforestación 2023 - 10.jpg'] },
    { id: 'seed_2024_estacas', title: 'Mantenimiento y puesta de estacas - 4 de marzo', description: 'Jornada de mantenimiento y adecuaciones de la huerta', year: '2024', thumbnail: 'assets/images/4. 4 marzo 2024 Estacas - 1.jpg', images: ['assets/images/4. 4 marzo 2024 Estacas - 1.jpg', 'assets/images/4. 4 marzo 2024 Estacas - 2.jpg', 'assets/images/4. 4 marzo 2024 Estacas - 3.jpg', 'assets/images/4. 4 marzo 2024 Estacas - 4.jpg', 'assets/images/4. 4 marzo 2024 Estacas - 5.jpg'] },
    { id: 'seed_2024_limpieza_1', title: 'Limpieza de zonas aledañas - 19 de marzo', description: 'Jornada de limpieza en las áreas cercanas a nuestra institución.', year: '2024', thumbnail: 'assets/images/5. Limpieza de zonas 2024 - 5.jpg', images: ['assets/images/5. Limpieza de zonas 2024 - 1.jpg', 'assets/images/5. Limpieza de zonas 2024 - 2.jpg', 'assets/images/5. Limpieza de zonas 2024 - 3.jpg', 'assets/images/5. Limpieza de zonas 2024 - 4.jpg', 'assets/images/5. Limpieza de zonas 2024 - 5.jpg', 'assets/images/5. Limpieza de zonas 2024 - 6.jpg', 'assets/images/5. Limpieza de zonas 2024 - 7.jpg'] },
    { id: 'seed_2024_riego', title: 'Mantenimiento, plástico y riego - Todo abril', description: 'Actividades diarias de cuidado de nuestra huerta orgánica.', year: '2024', thumbnail: 'assets/images/6. Riego y mantenimiento 2024 - 1.jpg', images: ['assets/images/6. Riego y mantenimiento 2024 - 1.jpg', 'assets/images/6. Riego y mantenimiento 2024 - 2.jpg', 'assets/images/6. Riego y mantenimiento 2024 - 3.jpg', 'assets/images/6. Riego y mantenimiento 2024 - 4.jpg', 'assets/images/6. Riego y mantenimiento 2024 - 5.jpg', 'assets/images/6. Riego y mantenimiento 2024 - 6.jpg', 'assets/images/6. Riego y mantenimiento 2024 - 7.jpg', 'assets/images/6. Riego y mantenimiento 2024 - 8.jpg'] },
    { id: 'seed_2024_limpieza_2', title: 'Segunda jornada de limpieza - 30 abril', description: 'Segunda jornada de limpieza de zonas aledañas', year: '2024', thumbnail: 'assets/images/6. Segunda limpieza 2024 - 1.jpg', images: ['assets/images/6. Segunda limpieza 2024 - 1.jpg', 'assets/images/6. Segunda limpieza 2024 - 2.jpg', 'assets/images/6. Segunda limpieza 2024 - 3.jpg', 'assets/images/6. Segunda limpieza 2024 - 4.jpg', 'assets/images/6. Segunda limpieza 2024 - 5.jpg'] },
    { id: 'seed_2024_embellecimiento', title: 'Embellecimiento de la Huerta - Todo mayo', description: 'Transformando la imagen y el espacio de la huerta orgánica', year: '2024', thumbnail: 'assets/images/6. Embellecimiento 2024 - 10.jpg', images: ['assets/images/6. Embellecimiento 2024 - 1.jpg', 'assets/images/6. Embellecimiento 2024 - 2.jpg', 'assets/images/6. Embellecimiento 2024 - 3.jpg', 'assets/images/6. Embellecimiento 2024 - 4.jpg', 'assets/images/6. Embellecimiento 2024 - 5.jpg', 'assets/images/6. Embellecimiento 2024 - 6.jpg', 'assets/images/6. Embellecimiento 2024 - 7.jpg', 'assets/images/6. Embellecimiento 2024 - 8.jpg', 'assets/images/6. Embellecimiento 2024 - 9.jpg', 'assets/images/6. Embellecimiento 2024 - 10.jpg'] },
    { id: 'seed_2024_tapas_1', title: 'Reciclaje de tapas - 19 de Julio', description: 'Convirtiendo tapas en canecas para basuras. Proyecto de economía circular transformando tapas plásticas.', year: '2024', thumbnail: 'assets/images/7. Reciclaje de tapas 2024 - 3.jpg', images: ['assets/images/7. Reciclaje de tapas 2024 - 1.jpg', 'assets/images/7. Reciclaje de tapas 2024 - 2.jpg', 'assets/images/7. Reciclaje de tapas 2024 - 3.jpg', 'assets/images/7. Reciclaje de tapas 2024 - 4.jpg', 'assets/images/7. Reciclaje de tapas 2024 - 5.jpg'] },
    { id: 'seed_2024_mantenimiento_sep', title: 'Matenimiento - 9 de septiembre', description: 'Nuevas labores de mejora y adecuación', year: '2024', thumbnail: 'assets/images/8. sep 2024 mantenimiento - 5.jpg', images: ['assets/images/8. sep 2024 mantenimiento - 1.jpg', 'assets/images/8. sep 2024 mantenimiento - 2.jpg', 'assets/images/8. sep 2024 mantenimiento - 3.jpg', 'assets/images/8. sep 2024 mantenimiento - 4.jpg', 'assets/images/8. sep 2024 mantenimiento - 5.jpg', 'assets/images/8. sep 2024 mantenimiento - 6.jpg', 'assets/images/8. sep 2024 mantenimiento - 7.jpg', 'assets/images/8. sep 2024 mantenimiento - 8.jpg', 'assets/images/8. sep 2024 mantenimiento - 9.jpg', 'assets/images/8. sep 2024 mantenimiento - 10.jpg', 'assets/images/8. sep 2024 mantenimiento - 11.jpg'] },
    { id: 'seed_2024_agrosavia', title: 'Visita académica Agrosavia - 13 de septiembre', description: 'Visita educativa al Centro de Investigación La Selva de Agrosavia.', year: '2024', thumbnail: 'assets/images/4. Visita agrosavia octubre 2024 - 1.jpg', images: ['assets/images/4. Visita agrosavia octubre 2024 - 1.jpg', 'assets/images/4. Visita agrosavia octubre 2024 - 2.jpg', 'assets/images/4. Visita agrosavia octubre 2024 - 3.jpg', 'assets/images/4. Visita agrosavia octubre 2024 - 4.jpg', 'assets/images/4. Visita agrosavia octubre 2024 - 5.jpg', 'assets/images/4. Visita agrosavia octubre 2024 - 6.jpg', 'assets/images/4. Visita agrosavia octubre 2024 - 7.jpg', 'assets/images/4. Visita agrosavia octubre 2024 - 8.jpg', 'assets/images/4. Visita agrosavia octubre 2024 - 9.jpg'] },
    { id: 'seed_2024_tapas_2', title: 'Segundo Reciclaje de tapas - 27 de sep', description: 'Proyecto de economía circular transformando tapas plásticas.', year: '2024', thumbnail: 'assets/images/9. Reciclaje tapas 2024 - 1.jpg', images: ['assets/images/9. Reciclaje tapas 2024 - 1.jpg', 'assets/images/9. Reciclaje tapas 2024 - 2.jpg', 'assets/images/9. Reciclaje tapas 2024 - 3.jpg', 'assets/images/9. Reciclaje tapas 2024 - 4.jpg', 'assets/images/9. Reciclaje tapas 2024 - 5.jpg', 'assets/images/9. Reciclaje tapas 2024 - 6.jpg'] },
    { id: 'seed_2024_siembra_oct', title: 'Donación y siembra de árboles - 3 de octubre', description: 'Recibimos más de 50 árboles nativos para reforestación.', year: '2024', thumbnail: 'assets/images/9. Reforestación 2024 - 5.jpg', images: ['assets/images/9. Reforestación 2024 - 1.jpg', 'assets/images/9. Reforestación 2024 - 2.jpg', 'assets/images/9. Reforestación 2024 - 3.jpg', 'assets/images/9. Reforestación 2024 - 4.jpg', 'assets/images/9. Reforestación 2024 - 5.jpg', 'assets/images/9. Reforestación 2024 - 6.jpg', 'assets/images/9. Reforestación 2024 - 7.jpg'] },
    { id: 'seed_2025_cornare_1', title: 'Capacitación CORNARE - 17 Febrero', description: 'Capacitación hortalizas y compost', year: '2025', thumbnail: 'assets/images/10. Capacitación CORNARE - 1.jpg', images: ['assets/images/10. Capacitación CORNARE - 1.jpg', 'assets/images/10. Capacitación CORNARE - 2.jpg', 'assets/images/10. Capacitación CORNARE - 3.jpg', 'assets/images/10. Capacitación CORNARE - 4.jpg', 'assets/images/10. Capacitación CORNARE - 5.jpg'] },
    { id: 'seed_2025_reforestacion', title: 'Reforestación Institucional - 4 de Marzo', description: 'Embelleciendo Barro Blanco', year: '2025', thumbnail: 'assets/images/10. Reforestación institucional - 4.jpg', images: ['assets/images/10. Reforestación institucional - 1.jpg', 'assets/images/10. Reforestación institucional - 2.jpg', 'assets/images/10. Reforestación institucional - 3.jpg', 'assets/images/10. Reforestación institucional - 4.jpg', 'assets/images/10. Reforestación institucional - 5.jpg'] },
    { id: 'seed_2025_semilleros_reg', title: 'Encuentro regional de semilleros - 7 de Marzo', description: 'Participación en encuentro regional de semilleros.', year: '2025', thumbnail: 'assets/images/10. Encuentro regional 2025 - 1.jpg', images: ['assets/images/10. Encuentro regional 2025 - 1.jpg', 'assets/images/10. Encuentro regional 2025 - 2.jpg', 'assets/images/10. Encuentro regional 2025 - 3.jpg', 'assets/images/10. Encuentro regional 2025 - 4.jpg', 'assets/images/10. Encuentro regional 2025 - 5.jpg', 'assets/images/10. Encuentro regional 2025 - 6.jpg', 'assets/images/10. Encuentro regional 2025 - 7.jpg', 'assets/images/10. Encuentro regional 2025 - 8.jpg', 'assets/images/10. Encuentro regional 2025 - 9.jpg', 'assets/images/10. Encuentro regional 2025 - 10.jpg'] },
    { id: 'seed_2025_campana', title: 'Campaña ambiental 21 - 25 de Abril', description: 'Cuidado del medio ambiente en la institución', year: '2025', thumbnail: 'assets/images/11. Campaña ambiental - 7.jpg', images: ['assets/images/11. Campaña ambiental - 1.jpg', 'assets/images/11. Campaña ambiental - 2.jpg', 'assets/images/11. Campaña ambiental - 3.jpg', 'assets/images/11. Campaña ambiental - 4.jpg', 'assets/images/11. Campaña ambiental - 5.jpg', 'assets/images/11. Campaña ambiental - 6.jpg', 'assets/images/11. Campaña ambiental - 7.jpg',] },
    { id: 'seed_2025_semilleros_dep', title: 'Encuentro departamental de semilleros - 7 de Mayo', description: 'Representación en encuentro departamental de investigación.', year: '2025', thumbnail: 'assets/images/11. Encuentro departamental 2025 - 1.jpg', images: ['assets/images/11. Encuentro departamental 2025 - 1.jpg', 'assets/images/11. Encuentro departamental 2025 - 2.jpg', 'assets/images/11. Encuentro departamental 2025 - 3.jpg', 'assets/images/11. Encuentro departamental 2025 - 4.jpg', 'assets/images/11. Encuentro departamental 2025 - 5.jpg', 'assets/images/11. Encuentro departamental 2025 - 6.jpg', 'assets/images/11. Encuentro departamental 2025 - 7.jpg', 'assets/images/11. Encuentro departamental 2025 - 8.jpg', 'assets/images/11. Encuentro departamental 2025 - 9.jpg', 'assets/images/11. Encuentro departamental 2025 - 10.jpg', 'assets/images/11. Encuentro departamental 2025 - 11.jpg', 'assets/images/11. Encuentro departamental 2025 - 12.jpg', 'assets/images/11. Encuentro departamental 2025 - 13.jpg', 'assets/images/11. Encuentro departamental 2025 - 14.jpg', 'assets/images/11. Encuentro departamental 2025 - 15.jpg', 'assets/images/11. Encuentro departamental 2025 - 16.jpg', 'assets/images/11. Encuentro departamental 2025 - 17.jpg', 'assets/images/11. Encuentro departamental 2025 - 18.jpg'] },
    { id: 'seed_2025_agrosavia_2', title: 'Visita Agrosavia - Zanahoria - 13 de Mayo', description: 'Segunda visita enfocada en cultivo de zanahoria.', year: '2025', thumbnail: 'assets/images/12. Visita agrosavia 2025 - 1.jpg', images: ['assets/images/12. Visita agrosavia 2025 - 1.jpg', 'assets/images/12. Visita agrosavia 2025 - 2.jpg', 'assets/images/12. Visita agrosavia 2025 - 3.jpg', 'assets/images/12. Visita agrosavia 2025 - 4.jpg', 'assets/images/12. Visita agrosavia 2025 - 5.jpg', 'assets/images/12. Visita agrosavia 2025 - 6.jpg', 'assets/images/12. Visita agrosavia 2025 - 7.jpg', 'assets/images/12. Visita agrosavia 2025 - 8.jpg'] },
    { id: 'seed_2025_siembra_may', title: 'Segunda siembra - 21 de Mayo', description: 'Segunda siembra del año en El vivero institucional', year: '2025', thumbnail: 'assets/images/13. Segunda siembra - 3.jpg', images: ['assets/images/13. Segunda siembra - 1.jpg', 'assets/images/13. Segunda siembra - 2.jpg', 'assets/images/13. Segunda siembra - 3.jpg', 'assets/images/13. Segunda siembra - 4.jpg', 'assets/images/13. Segunda siembra - 5.jpg', 'assets/images/13. Segunda siembra - 6.jpg', 'assets/images/13. Segunda siembra - 7.jpg', 'assets/images/13. Segunda siembra - 8.jpg', 'assets/images/13. Segunda siembra - 9.jpg',] },
    { id: 'seed_2025_cornare_2', title: 'Segunda Capacitación CORNARE - 27 de Mayo', description: 'CORNARE fortaleciendo la eduación ambiental ', year: '2025', thumbnail: 'assets/images/13. Segunda capacitación CORNARE - 1.jpg', images: ['assets/images/13. Segunda capacitación CORNARE - 1.jpg', 'assets/images/13. Segunda capacitación CORNARE - 2.jpg', 'assets/images/13. Segunda capacitación CORNARE - 3.jpg', 'assets/images/13. Segunda capacitación CORNARE - 4.jpg', 'assets/images/13. Segunda capacitación CORNARE - 5.jpg', 'assets/images/13. Segunda capacitación CORNARE - 6.jpg', 'assets/images/13. Segunda capacitación CORNARE - 7.jpg', 'assets/images/13. Segunda capacitación CORNARE - 8.jpg', 'assets/images/13. Segunda capacitación CORNARE - 9.jpg'] },
    { id: 'seed_2025_compostaje', title: 'Preparación de compostaje - 3 de junio', description: 'Gracias a la capacitación del coordinador Jaime y CORNARE', year: '2025', thumbnail: 'assets/images/13. Preparación compostaje 2025 - 3.jpg', images: ['assets/images/13. Preparación compostaje 2025 - 1.jpg', 'assets/images/13. Preparación compostaje 2025 - 2.jpg', 'assets/images/13. Preparación compostaje 2025 - 3.jpg', 'assets/images/13. Preparación compostaje 2025 - 4.jpg', 'assets/images/13. Preparación compostaje 2025 - 5.jpg', 'assets/images/13. Preparación compostaje 2025 - 6.jpg', 'assets/images/13. Preparación compostaje 2025 - 7.jpg', 'assets/images/13. Preparación compostaje 2025 - 8.jpg'] },
    { id: 'seed_2025_sembraton', title: 'Sembratón 1000 árboles 5 JUNIO', description: 'Sembratón en el lago de corazón y cumpleaños del líder ambiental', year: '2025', thumbnail: 'assets/images/14. Sembraton de 1000 árboles - 16.jpg', images: ['assets/images/14. Sembraton de 1000 árboles - 1.jpg', 'assets/images/14. Sembraton de 1000 árboles - 2.jpg', 'assets/images/14. Sembraton de 1000 árboles - 3.jpg', 'assets/images/14. Sembraton de 1000 árboles - 4.jpg', 'assets/images/14. Sembraton de 1000 árboles - 5.jpg', 'assets/images/14. Sembraton de 1000 árboles - 6.jpg', 'assets/images/14. Sembraton de 1000 árboles - 7.jpg', 'assets/images/14. Sembraton de 1000 árboles - 8.jpg', 'assets/images/14. Sembraton de 1000 árboles - 9.jpg', 'assets/images/14. Sembraton de 1000 árboles - 10.jpg', 'assets/images/14. Sembraton de 1000 árboles - 11.jpg', 'assets/images/14. Sembraton de 1000 árboles - 12.jpg', 'assets/images/14. Sembraton de 1000 árboles - 13.jpg', 'assets/images/14. Sembraton de 1000 árboles - 14.jpg', 'assets/images/14. Sembraton de 1000 árboles - 15.jpg', 'assets/images/14. Sembraton de 1000 árboles - 16.jpg', 'assets/images/14. Sembraton de 1000 árboles - 17.jpg', 'assets/images/14. Sembraton de 1000 árboles - 18.jpg'] },
    { id: 'seed_2025_siembra_jul', title: 'Mantenimiento y siembra - 15 de Julio', description: 'Cuidando y sembrando en el vívero', year: '2025', thumbnail: 'assets/images/15. Siembra y mantenimiento 3.jpg', images: ['assets/images/15. Siembra y mantenimiento - 1.jpg', 'assets/images/15. Siembra y mantenimiento 2.jpg', 'assets/images/15. Siembra y mantenimiento 3.jpg', 'assets/images/15. Siembra y mantenimiento 4.jpg', 'assets/images/15. Siembra y mantenimiento 5.jpg', 'assets/images/15. Siembra y mantenimiento 6.jpg'] },
    { id: 'seed_2025_microorganismos', title: 'Microorganismos del suelo - 12 de Agosto', description: 'Se destapó el cultivo de microorganismos', year: '2025', thumbnail: 'assets/images/16. Miroorganismos del suelo - 1.jpg', images: ['assets/images/16. Miroorganismos del suelo - 1.jpg', 'assets/images/16. Miroorganismos del suelo - 2.jpg', 'assets/images/16. Miroorganismos del suelo - 3.jpg', 'assets/images/16. Miroorganismos del suelo - 4.jpg', 'assets/images/16. Miroorganismos del suelo - 5.jpg', 'assets/images/16. Miroorganismos del suelo - 2.jpg', 'assets/images/16. Miroorganismos del suelo - 3.jpg', 'assets/images/16. Miroorganismos del suelo - 4.jpg', 'assets/images/16. Miroorganismos del suelo - 5.jpg', 'assets/images/16. Miroorganismos del suelo - 6.jpg', 'assets/images/16. Miroorganismos del suelo - 7.jpg'] },
    { id: 'seed_2025_microcuenca', title: 'Visita microcuenca ARSA - 29 de Agosto', description: 'Planta de tratamiento y enseñanza de los procesos de purificación de agua', year: '2025', thumbnail: 'assets/images/17. Visita Microcuenca ARSA - 3.jpg', images: ['assets/images/17. Visita Microcuenca ARSA - 1.jpg', 'assets/images/17. Visita Microcuenca ARSA - 2.jpg', 'assets/images/17. Visita Microcuenca ARSA - 3.jpg', 'assets/images/17. Visita Microcuenca ARSA - 4.jpg', 'assets/images/17. Visita Microcuenca ARSA - 5.jpg', 'assets/images/17. Visita Microcuenca ARSA - 6.jpg', 'assets/images/17. Visita Microcuenca ARSA - 7.jpg', 'assets/images/17. Visita Microcuenca ARSA - 8.jpg', 'assets/images/17. Visita Microcuenca ARSA - 9.jpg', 'assets/images/17. Visita Microcuenca ARSA - 10.jpg', 'assets/images/17. Visita Microcuenca ARSA - 11.jpg', 'assets/images/17. Visita Microcuenca ARSA - 12.jpg', 'assets/images/17. Visita Microcuenca ARSA - 13.jpg', 'assets/images/17. Visita Microcuenca ARSA - 14.jpg', 'assets/images/17. Visita Microcuenca ARSA - 15.jpg'] },
    { id: 'seed_2025_semilleros_iebb', title: 'Encuentro de semilleros IEBB 12 de Septiembre', description: 'Segundo conversatorio zonal de juventudes', year: '2025', thumbnail: 'assets/images/18. Encuentro semilleros IEBB - 4.jpg', images: ['assets/images/18. Encuentro semilleros IEBB - 1.jpg', 'assets/images/18. Encuentro semilleros IEBB - 2.jpg', 'assets/images/18. Encuentro semilleros IEBB - 3.jpg', 'assets/images/18. Encuentro semilleros IEBB - 4.jpg', 'assets/images/18. Encuentro semilleros IEBB - 5.jpg', 'assets/images/18. Encuentro semilleros IEBB - 6.jpg', 'assets/images/18. Encuentro semilleros IEBB - 7.jpg', 'assets/images/18. Encuentro semilleros IEBB - 8.jpg', 'assets/images/18. Encuentro semilleros IEBB - 9.jpg', 'assets/images/18. Encuentro semilleros IEBB - 10.jpg', 'assets/images/18. Encuentro semilleros IEBB - 11.jpg', 'assets/images/18. Encuentro semilleros IEBB - 12.jpg', 'assets/images/18. Encuentro semilleros IEBB - 13.jpg', 'assets/images/18. Encuentro semilleros IEBB - 14.jpg', 'assets/images/18. Encuentro semilleros IEBB - 15.jpg', 'assets/images/18. Encuentro semilleros IEBB - 16.jpg'] },
    { id: 'seed_2025_uco', title: 'Décimo tercer (XIII) encuentro de ciencia, innovación e investigación formativa – ECIF 2025', description: 'Evento entre el 22 y 26 de septiembre en la Universidad Católica de Oriente (UCO).', year: '2025', thumbnail: 'assets/images/19. Encuentro UCO - 4.jpg', images: ['assets/images/19. Encuentro UCO - 1.jpg', 'assets/images/19. Encuentro UCO - 2.jpg', 'assets/images/19. Encuentro UCO - 3.jpg', 'assets/images/19. Encuentro UCO - 4.jpg', 'assets/images/19. Encuentro UCO - 5.jpg', 'assets/images/19. Encuentro UCO - 6.jpg', 'assets/images/19. Encuentro UCO - 7.jpg', 'assets/images/19. Encuentro UCO - 8.jpg', 'assets/images/19. Encuentro UCO - 9.jpg', 'assets/images/19. Encuentro UCO - 10.jpg', 'assets/images/19. Encuentro UCO - 11.jpg', 'assets/images/19. Encuentro UCO - 12.jpg'] },
    { id: 'seed_2025_vivero', title: 'Estado Actual de la huerta septiembre', description: 'Ahora la huerta escolar convertida en un vivero', year: '2025', thumbnail: 'assets/images/19. Vivero actual 2025 - 1.jpg', images: ['assets/images/19. Vivero actual 2025 - 1.jpg', 'assets/images/19. Vivero actual 2025 - 2.jpg', 'assets/images/19. Vivero actual 2025 - 3.jpg', 'assets/images/19. Vivero actual 2025 - 4.jpg', 'assets/images/19. Vivero actual 2025 - 5.jpg', 'assets/images/19. Vivero actual 2025 - 6.jpg'] },
    { id: 'seed_2025_bogota', title: 'Encuentro Nacional de semilleros de investigación', description: 'Participación en encuentro nacional de semilleros de investigación -Bogotá 7 - 10 de octubre 2025', year: '2025', thumbnail: 'assets/images/20. Encuentro Nacional 2025 - 8.jpg', images: ['assets/images/20. Encuentro Nacional 2025 - 1.jpg', 'assets/images/20. Encuentro Nacional 2025 - 2.jpg', 'assets/images/20. Encuentro Nacional 2025 - 3.jpg', 'assets/images/20. Encuentro Nacional 2025 - 4.jpg', 'assets/images/20. Encuentro Nacional 2025 - 5.jpg', 'assets/images/20. Encuentro Nacional 2025 - 6.jpg', 'assets/images/20. Encuentro Nacional 2025 - 7.jpg', 'assets/images/20. Encuentro Nacional 2025 - 8.jpg', 'assets/images/20. Encuentro Nacional 2025 - 9.jpg', 'assets/images/20. Encuentro Nacional 2025 - 10.jpg', 'assets/images/20. Encuentro Nacional 2025 - 11.jpg', 'assets/images/20. Encuentro Nacional 2025 - 12.jpg'] },
    { id: 'seed_2026_mantenimiento_feb', title: 'Jornada de mantenimiento y siembra 10 de febrero 2026', description: 'Jornada de mantenimiento con Duvan Serna de la CAM - 10 de febrero 2026', year: '2026', thumbnail: 'assets/images/21. Mantenimiento y Siembra 13.23.06 -3.jpeg', images: ['assets/images/21. Mantenimiento y Siembra 13.23.06 -1.jpeg', 'assets/images/21. Mantenimiento y Siembra 13.23.06 -2.jpeg', 'assets/images/21. Mantenimiento y Siembra 13.23.06 -3.jpeg', 'assets/images/21. Mantenimiento y Siembra 13.23.06 -4.jpeg', 'assets/images/21. Mantenimiento y Siembra 13.23.06 -5.jpeg', 'assets/images/21. Mantenimiento y Siembra 13.23.06 -6.jpeg', 'assets/images/21. Mantenimiento y Siembra 13.23.06 -7.jpeg', 'assets/images/21. Mantenimiento y Siembra 13.23.06 -8.jpeg'] },
    { id: 'seed_2026_agrosavia', title: 'Visita Agrosavia La Selva - 15 de Abril', description: 'Recorrido por el Centro de Investigación La Selva: charlas, laboratorio y muestras del proyecto Antioquia Zana.', year: '2026', thumbnail: 'assets/images/22. Visita Agrosavia 2026 - 1.jpg', images: ['assets/images/22. Visita Agrosavia 2026 - 1.jpg', 'assets/images/22. Visita Agrosavia 2026 - 2.jpg', 'assets/images/22. Visita Agrosavia 2026 - 3.jpg', 'assets/images/22. Visita Agrosavia 2026 - 4.jpg', 'assets/images/22. Visita Agrosavia 2026 - 5.jpg', 'assets/images/22. Visita Agrosavia 2026 - 6.jpg', 'assets/images/22. Visita Agrosavia 2026 - 7.jpg', 'assets/images/22. Visita Agrosavia 2026 - 8.jpg', 'assets/images/22. Visita Agrosavia 2026 - 9.jpg', 'assets/images/22. Visita Agrosavia 2026 - 10.jpg'] },
    { id: 'seed_2026_museo_agua', title: 'Museo del Agua y Parque de la Conservación - 7 de Mayo', description: 'Salida pedagógica a Medellín: Parques del Río, Museo del Agua EPM y Parque de la Conservación.', year: '2026', thumbnail: 'assets/images/23. Museo del Agua 2026 - 1.jpg', images: ['assets/images/23. Museo del Agua 2026 - 1.jpg', 'assets/images/23. Museo del Agua 2026 - 2.jpg', 'assets/images/23. Museo del Agua 2026 - 3.jpg', 'assets/images/23. Museo del Agua 2026 - 4.jpg', 'assets/images/23. Museo del Agua 2026 - 5.jpg', 'assets/images/23. Museo del Agua 2026 - 6.jpg', 'assets/images/23. Museo del Agua 2026 - 7.jpg', 'assets/images/23. Museo del Agua 2026 - 8.jpg', 'assets/images/23. Museo del Agua 2026 - 9.jpg', 'assets/images/23. Museo del Agua 2026 - 10.jpg', 'assets/images/23. Museo del Agua 2026 - 11.jpg'] },
    { id: 'seed_2026_cubo', title: 'Visita al Cubo de la Innovación - 20 de Mayo', description: 'Recorrido y taller de los estudiantes en el Cubo de la Innovación.', year: '2026', thumbnail: 'assets/images/24. Cubo de la innovación 2026 - 1.jpg', images: ['assets/images/24. Cubo de la innovación 2026 - 1.jpg', 'assets/images/24. Cubo de la innovación 2026 - 2.jpg', 'assets/images/24. Cubo de la innovación 2026 - 3.jpg', 'assets/images/24. Cubo de la innovación 2026 - 4.jpg', 'assets/images/24. Cubo de la innovación 2026 - 5.jpg', 'assets/images/24. Cubo de la innovación 2026 - 6.jpg', 'assets/images/24. Cubo de la innovación 2026 - 7.jpg', 'assets/images/24. Cubo de la innovación 2026 - 8.jpg', 'assets/images/24. Cubo de la innovación 2026 - 9.jpg', 'assets/images/24. Cubo de la innovación 2026 - 10.jpg'] },
    { id: 'seed_2026_huerta_jul', title: 'Trabajo en la huerta - 14 de Julio', description: 'Riego, deshierbe y mantenimiento de las camas de la huerta escolar.', year: '2026', thumbnail: 'assets/images/25. Huerta julio 2026 - 5.jpg', images: ['assets/images/25. Huerta julio 2026 - 1.jpg', 'assets/images/25. Huerta julio 2026 - 2.jpg', 'assets/images/25. Huerta julio 2026 - 3.jpg', 'assets/images/25. Huerta julio 2026 - 4.jpg', 'assets/images/25. Huerta julio 2026 - 5.jpg', 'assets/images/25. Huerta julio 2026 - 6.jpg'] },
    { id: 'seed_2026_huerta_ago', title: 'Trabajo en la huerta - 12 de Agosto', description: 'Jornada de los estudiantes en las camas de la huerta escolar.', year: '2026', thumbnail: 'assets/images/26. Huerta agosto 2026 - 1.jpg', images: ['assets/images/26. Huerta agosto 2026 - 1.jpg', 'assets/images/26. Huerta agosto 2026 - 2.jpg', 'assets/images/26. Huerta agosto 2026 - 3.jpg', 'assets/images/26. Huerta agosto 2026 - 4.jpg'] },
    { id: 'seed_2026_expotalento', title: 'Expotalento 2026 - 25 de Septiembre', description: 'Encuentro de capacidades y talentos excepcionales de los estudiantes de Rionegro, con participación de la IE Barro Blanco.', year: '2026', thumbnail: 'assets/images/28. Expotalento 2026 - 3.jpg', images: ['assets/images/28. Expotalento 2026 - 1.jpg', 'assets/images/28. Expotalento 2026 - 2.jpg', 'assets/images/28. Expotalento 2026 - 3.jpg', 'assets/images/28. Expotalento 2026 - 4.jpg'] },
    { id: 'seed_2026_planeacion_feb', title: 'Huerta escolar - 25 de Febrero', description: 'Estado de la huerta en la jornada de mantenimiento y planeación de la salida al Parque Explora.', year: '2026', thumbnail: 'assets/images/29. Huerta febrero 2026 - 1.jpg', images: ['assets/images/29. Huerta febrero 2026 - 1.jpg'] },
    { id: 'seed_2026_taller_mar', title: 'Taller con la CAM en el laboratorio - 13 de Marzo', description: 'Taller de compostaje y observación científica con los estudiantes en el laboratorio.', year: '2026', thumbnail: 'assets/images/30. Taller marzo 2026 - 3.jpg', images: ['assets/images/30. Taller marzo 2026 - 1.jpg', 'assets/images/30. Taller marzo 2026 - 2.jpg', 'assets/images/30. Taller marzo 2026 - 3.jpg'] },
    { id: 'seed_2026_baldomero', title: 'Exposición en la IE Baldomero Sanín Cano - 27 de Mayo', description: 'Estudiantes de Green Force con el póster de su proyecto de investigación.', year: '2026', thumbnail: 'assets/images/31. Baldomero Sanín Cano 2026 - 4.jpg', images: ['assets/images/31. Baldomero Sanín Cano 2026 - 1.jpg', 'assets/images/31. Baldomero Sanín Cano 2026 - 2.jpg', 'assets/images/31. Baldomero Sanín Cano 2026 - 3.jpg', 'assets/images/31. Baldomero Sanín Cano 2026 - 4.jpg', 'assets/images/31. Baldomero Sanín Cano 2026 - 5.jpg'] },
    { id: 'seed_2026_zonal_sep', title: 'Encuentro zonal de semilleros - 17 de Septiembre', description: 'Participación de Green Force en el tercer encuentro zonal, en la IE Barro Blanco.', year: '2026', thumbnail: 'assets/images/32. Encuentro zonal 2026 - 2.jpg', images: ['assets/images/32. Encuentro zonal 2026 - 1.jpg', 'assets/images/32. Encuentro zonal 2026 - 2.jpg', 'assets/images/32. Encuentro zonal 2026 - 3.jpg'] },
    { id: 'seed_2026_semaforo', title: 'Semáforo Ambiental: Huella Verde Barro Blanco', description: 'Afiche de la campaña ambiental de marzo de 2026: residuos, agua y energía en cada salón.', year: '2026', thumbnail: 'assets/images/33. Semáforo ambiental 2026 - 1.jpg', images: ['assets/images/33. Semáforo ambiental 2026 - 1.jpg'] },
    { id: 'seed_2026_laboratorio_jun', title: 'Estudiantes en el laboratorio - 4 de Junio', description: 'Trabajo de los estudiantes en el laboratorio, en la semana del Día del Medio Ambiente.', year: '2026', thumbnail: 'assets/images/34. Laboratorio junio 2026 - 1.jpg', images: ['assets/images/34. Laboratorio junio 2026 - 1.jpg'] },
    { id: 'seed_2026_enisi', title: 'Encuentro Nacional e Internacional de Semilleros - 7 al 9 de Octubre', description: 'Presentación del póster «Green Force 2.0: Innovación Digital y Gestión Hídrica para la Sostenibilidad», y momentos del viaje en la playa.', year: '2026', thumbnail: 'assets/images/27. Encuentro Nacional 2026 - 5.jpg', images: ['assets/images/27. Encuentro Nacional 2026 - 1.jpg', 'assets/images/27. Encuentro Nacional 2026 - 2.jpg', 'assets/images/27. Encuentro Nacional 2026 - 3.jpg', 'assets/images/27. Encuentro Nacional 2026 - 4.jpg', 'assets/images/27. Encuentro Nacional 2026 - 5.jpg', 'assets/images/27. Encuentro Nacional 2026 - 6.jpg', 'assets/images/27. Encuentro Nacional 2026 - 7.jpg', 'assets/images/27. Encuentro Nacional 2026 - 8.jpg', 'assets/images/27. Encuentro Nacional 2026 - 9.jpg', 'assets/images/27. Encuentro Nacional 2026 - 10.jpg', 'assets/images/27. Encuentro Nacional 2026 - 11.jpg'] }
];

const videosSeedData = [
    { title: 'Planting a Sustainable Future', description: 'Documental completo sobre nuestro proyecto Green Force y nuestra postulación al Premio Zayed 2025.', videoId: 'vtDMUoF_4R0', thumbnail: 'https://img.youtube.com/vi/vtDMUoF_4R0/hqdefault.jpg', year: '2025' },
    { title: 'Cómo crear un huerto familiar', description: 'Aprende a crear tu propio huerto familiar en casa paso a paso.', videoId: 'LsuVuMZlMEk', thumbnail: 'https://img.youtube.com/vi/LsuVuMZlMEk/hqdefault.jpg', year: '2026' },
    { title: 'Fomentando la Conciencia Ambiental', description: 'Video sobre el fomento de la conciencia ambiental en nuestra institución.', videoId: 'XeIvLfG3K3A', thumbnail: 'https://img.youtube.com/vi/XeIvLfG3K3A/hqdefault.jpg', year: '2024' },
    { title: 'Green Force: Nace un Movimiento Ambiental', description: 'Presentación inicial de nuestro proyecto Green Force en la IE Barro Blanco.', videoId: '9StDvt-2Nbs', thumbnail: 'https://img.youtube.com/vi/9StDvt-2Nbs/hqdefault.jpg', year: '2023' },
    { title: 'Reforestación - 1000 Árboles (Short)', description: 'Jornada de reforestación como parte de nuestra postulación al Premio Zayed 2025.', videoId: 'QUC-DD5WTRI', thumbnail: 'https://img.youtube.com/vi/QUC-DD5WTRI/hqdefault.jpg', isShort: true, year: '2025' }
];

const seedData = {
    activities: activitiesSeedData,
    videos: videosSeedData
};

// --- SEED FUNCTION ---
window.seedDatabase = async () => {
    console.log("Starting DB Seed...");
    if (!confirm("This will upload all activities and videos to Firestore. Continue?")) return;

    try {
        const activitiesColl = collection(db, "activities");
        for (const act of activitiesSeedData) {
            await addDoc(activitiesColl, {
                ...act,
                createdAt: serverTimestamp(),
                date: serverTimestamp(), // Default to now, need to edit later or parse title dates
                status: 'published',
                createdBy: { uid: 'system', name: 'System' }
            });
            console.log("Added:", act.title);
        }

        const videosColl = collection(db, "videos");
        for (const vid of videosSeedData) {
            await addDoc(videosColl, {
                ...vid,
                createdAt: serverTimestamp(),
                status: 'published',
                createdBy: { uid: 'system', name: 'System' }
            });
            console.log("Added video:", vid.title);
        }
        alert("Seeding complete! Refresh page.");
    } catch (e) {
        console.error("Seeding failed", e);
        alert("Error seeding DB: " + e.message);
    }
};

// --- GLOBAL STATE ---
window.currentGalleryActivities = [];
window.currentGalleryVideos = [];
window.currentDocuments = [];

// --- DOCUMENTS LOGIC ---

const staticDocuments = [
    { title: 'Informe consolidado 2023 - 2026', type: 'pdf', year: '2026', url: 'assets/documents/2026-09 Informe consolidado Green Force 2023-2026.pdf', fileName: '2026-09 Informe consolidado Green Force 2023-2026.pdf' },
    { title: 'Póster Green Force 2.0 - Encuentro Nacional 2026', type: 'pdf', year: '2026', url: 'assets/documents/2026-10 Poster Green Force 2.0 ENISI 2026.pdf', fileName: '2026-10 Poster Green Force 2.0 ENISI 2026.pdf' },
    { title: 'Informe de actividades - Primer semestre 2026', type: 'pdf', year: '2026', url: 'assets/documents/2026-06-10 Informe de actividades primer semestre 2026.pdf', fileName: '2026-06-10 Informe de actividades primer semestre 2026.pdf' },
    { title: 'PRAE Huella Verde Barro Blanco 2026 - 2029', type: 'pdf', year: '2026', url: 'assets/documents/PRAE Huella Verde Barro Blanco 2026-2029.pdf', fileName: 'PRAE Huella Verde Barro Blanco 2026-2029.pdf' },
    { title: 'Permiso salida Día de Campo AGROSAVIA (Abril 2026)', type: 'pdf', year: '2026', url: 'assets/documents/2026-04-07 Permiso salida Dia de Campo Agrosavia.pdf', fileName: '2026-04-07 Permiso salida Dia de Campo Agrosavia.pdf' },
    { title: 'Permiso salida Museo del Agua y Parque de la Conservación (Mayo 2026)', type: 'pdf', year: '2026', url: 'assets/documents/2026-03-25 Permiso salida Museo del Agua y Parque de la Conservacion.pdf', fileName: '2026-03-25 Permiso salida Museo del Agua y Parque de la Conservacion.pdf' },
    { title: 'Solicitud de donación de árboles a EPM (Marzo 2026)', type: 'pdf', year: '2026', url: 'assets/documents/2026-03-25 Solicitud de donacion de arboles EPM.pdf', fileName: '2026-03-25 Solicitud de donacion de arboles EPM.pdf' },
    { title: 'Solicitud de vinculación a la CAM (Febrero 2026)', type: 'pdf', year: '2026', url: 'assets/documents/2026-02-10 Solicitud de vinculacion a practicas ambientales CAM.pdf', fileName: '2026-02-10 Solicitud de vinculacion a practicas ambientales CAM.pdf' },
    { title: 'Reconocimiento Oficial Grupo Ambiental 2026', type: 'pdf', year: '2026', url: 'assets/documents/2026-01-24 Reconocimiento oficial del Grupo Ambiental 2026.pdf', fileName: '2026-01-24 Reconocimiento oficial del Grupo Ambiental 2026.pdf' },
    { title: 'Solicitud de insumos para 2026', type: 'pdf', year: '2026', url: 'assets/documents/2025-11-23 Solicitud de insumos Green Force 2026.pdf', fileName: '2025-11-23 Solicitud de insumos Green Force 2026.pdf' },
    { title: 'Reconocimiento Oficial Grupo Ambiental 2024', type: 'pdf', year: '2024', url: 'assets/documents/1.1 Reconocimiento Oficial del Grupo Ambiental 2024.pdf', fileName: '1.1 Reconocimiento Oficial del Grupo Ambiental 2024.pdf', backgroundImage: 'assets/images/1. logo 1.jpg' },
    { title: 'Solicitud vinculación CORNARE', type: 'pdf', year: '2025', url: 'assets/documents/1.10. 6. Carta Solicitud de vinculación a prácticas ambientales y visitas pedagógicas CAM CORNARE.pdf', fileName: '1.10. 6. Carta Solicitud de vinculación.pdf', backgroundImage: 'assets/images/10. Capacitación CORNARE - 1.jpg' },
    { title: 'Solicitud visita Planta Tratamiento', type: 'pdf', year: '2025', url: 'assets/documents/1.11. 11. Carta Solicitud de pedagógica a la planta de tratamiento y participación en jornada de siembra de árboles.pdf', fileName: '1.11. 11. Carta Solicitud visita.pdf', backgroundImage: 'assets/images/13. Segunda siembra - 1.jpg' },
    { title: 'Solicitud permiso evento UCO (Sep 2025)', type: 'pdf', year: '2025', url: 'assets/documents/1.12. 12. Carta Solicitud de permiso para participación en evento académico de 22 al 26 de septiembre de 2025 en la UCO.pdf', fileName: '1.12. 12. Solicitud UCO.pdf', backgroundImage: 'assets/images/19. Encuentro UCO - 1.jpg' },
    { title: 'Poster Green Force - ENISIS', type: 'pdf', year: '2025', url: 'assets/documents/1.13. Poster 3 Green force - ENISIS.pdf', fileName: '1.13. Poster 3 Green force.pdf', backgroundImage: 'assets/images/20. Encuentro Nacional 2025 - 1.jpg' },
    { title: 'Informe 1 - Evaluación PRAE 2024', type: 'pdf', year: '2024', url: 'assets/documents/1.2. Informe 1 - Evaluación del Proyecto Ambiental Escolar (GREEN FORCE).pdf', fileName: '1.2. Informe 1.pdf', backgroundImage: 'assets/images/1. logo 2.jpg' },
    { title: 'Solicitud Actividades Extracurriculares 2024', type: 'pdf', year: '2024', url: 'assets/documents/1.3. Solicitud de Autorización para Actividades Extracurriculares del Grupo Ambiental “Green Force” – Segundo Semestre 2024.pdf', fileName: '1.3. Solicitud Extracurriculares.pdf', backgroundImage: 'assets/images/6. Riego y mantenimiento 2024 - 1.jpg' },
    { title: 'Informe 2 de Actividades', type: 'pdf', year: '2024', url: 'assets/documents/1.4. Informe 2 de Actividades del Grupo Ambiental.pdf', fileName: '1.4. Informe 2.pdf', backgroundImage: 'assets/images/14. Sembraton de 1000 árboles - 1.jpg' },
    { title: 'Poster 1 - Conciencia Ambiental', type: 'pdf', year: '2025', url: 'assets/documents/1.5. Poster 1 Fomento de la conciencia ambiental y desarrollo sostenible a través de la creación del grupo.pdf', fileName: '1.5. Poster 1.pdf', backgroundImage: 'assets/images/11. Campaña ambiental - 1.jpg' },
    { title: 'Poster 2 - Semillero Green Force', type: 'pdf', year: '2025', url: 'assets/documents/1.6. Poster 2 Semillero IE Barro Blanco Green Force 2025.pdf', fileName: '1.6. Poster 2.pdf', backgroundImage: 'assets/images/18. Encuentro semilleros IEBB - 1.jpg' },
    { title: 'Reconocimiento Oficial 2025', type: 'pdf', year: '2025', url: 'assets/documents/1.8. Reconocimiento Oficial del Grupo Ambiental 2025.pdf', fileName: '1.8. Reconocimiento 2025.pdf', backgroundImage: 'assets/images/1. logo green force v6 fondo blanco.png' },
    { title: 'Solicitud Visita AGROSAVIA (Mayo 2025)', type: 'pdf', year: '2025', url: 'assets/documents/1.9. Carta Solicitud de Visita Educativa AGROSAVIA para la Semana del 12 al 16 de mayo de 2025.pdf', fileName: '1.9. Solicitud AGROSAVIA.pdf', backgroundImage: 'assets/images/12. Visita agrosavia 2025 - 1.jpg' },
    { title: 'Encuentro Departamental 2025', type: 'pdf', year: '2025', url: 'assets/documents/11. Encuentro departamental 2025 - 18 - copia.pdf', fileName: '11. Encuentro departamental 2025.pdf', backgroundImage: 'assets/images/11. Encuentro departamental 2025 - 1.jpg' },
    { title: 'Propuesta Educativa', type: 'pdf', year: '2025', url: 'assets/documents/propuesta_educativa.pdf', fileName: 'propuesta_educativa.pdf', backgroundImage: 'assets/images/1. logo 3.jpg' }
];

// --- DOCUMENT LOGIC ---

export async function loadDocuments() {
    const grid = document.getElementById('documentsGrid');
    if (!grid) return;

    grid.innerHTML = '<div class="loader"><i class="fas fa-spinner fa-spin"></i> Cargando documentos...</div>';

    let dbDocuments = [];
    try {
        const q = query(collection(db, "documents"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);
        querySnapshot.forEach((doc) => {
            dbDocuments.push({ id: doc.id, ...doc.data() });
        });
        console.log("Documents FETCHED from DB:", dbDocuments);
    } catch (e) {
        console.error("Error loading documents from Firestore, falling back to static:", e);
        if (window.showToast) {
            window.showToast("Cargando archivos del sistema local.", "info");
        }
    }

    // Always merge database documents with static documents
    const documents = [...dbDocuments, ...staticDocuments];
    window.currentDocuments = documents;

    // Default filter to active year
    const activeYearBtn = document.querySelector('#docsYearSelector .year-pill.active');
    const defaultYear = activeYearBtn ? activeYearBtn.getAttribute('data-year') : 'all';

    filterDocumentsByYear(defaultYear);
}

export function filterDocumentsByYear(year) {
    // Update UI buttons
    document.querySelectorAll('#docsYearSelector .year-pill').forEach(btn => {
        if (btn.getAttribute('data-year') === year) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });

    if (!window.currentDocuments) return;

    const filtered = window.currentDocuments.filter(doc => {
        if (year === 'all') return true;
        // Ensure string comparison
        return (doc.year || '').toString() === year;
    });

    renderDocumentCards(filtered);
}

function renderDocumentCards(documents) {
    const grid = document.getElementById('documentsGrid');
    if (!grid) return;

    if (documents.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: #666;">No hay documentos disponibles para este año.</p>';
        return;
    }

    // Check admin role (using same simplistic check as gallery for now, should use auth.currentUser limits in real app)
    const isAdmin = window.currentUserEmail === 'greenforceiebb@gmail.com' || (auth.currentUser && auth.currentUser.email === 'greenforceiebb@gmail.com');

    grid.innerHTML = documents.map(doc => {
        let iconClass = 'fa-file-alt';
        if (doc.type === 'pdf') iconClass = 'fa-file-pdf';
        else if (doc.type === 'word') iconClass = 'fa-file-word';
        else if (doc.type === 'excel') iconClass = 'fa-file-excel';

        let bgStyle = '';
        let cardClass = 'document-card';

        // REVERT: Removed background image logic
        let bgImage = null;

        const cardClassFinal = cardClass;

        return `
        <div class="${cardClassFinal}" style="${bgStyle}" onclick="window.open('${doc.url}', '_blank')">
            <div class="doc-overlay"></div>
            <div class="doc-icon-container">
                <i class="fas ${iconClass}"></i>
            </div>
            <div class="doc-info">
                <h4>${doc.title}</h4>
                <span class="doc-year">${doc.year}</span>
            </div>
            ${isAdmin ? `<button class="delete-btn-doc" onclick="event.stopPropagation(); deleteDocument('${doc.id}', '${doc.fileName}')"><i class="fas fa-trash"></i></button>` : ''}
        </div>
        `;
    }).join('');
}

export async function deleteDocument(docId, fileName) {
    if (!confirm("¿Estás seguro de que deseas eliminar este documento?")) return;

    try {
        // 1. Delete from Firestore
        await deleteDoc(doc(db, "documents", docId));

        // 2. Delete from Storage (if fileName is available)
        // Note: We need to store reference or path to delete cleanly. 
        // For now, if we don't have exact path, we might skip or try to guess.
        // Ideally we store 'storagePath' in the doc.

        alert("Documento eliminado.");
        loadDocuments(); // Reload
    } catch (e) {
        console.error("Error deleting document:", e);
        alert("Error al eliminar documento: " + e.message);
    }
}
window.deleteDocument = deleteDocument; // Expose globally for onclick
window.filterDocumentsByYear = filterDocumentsByYear; // Expose globally
window.loadDocuments = loadDocuments; // Expose globally for navigation


// La variable seedData ya fue definida correctamente arriba agrupando las constantes activitiesSeedData y videosSeedData corregidas.

// Configuración de fondo
// (Movido arriba para evitar problemas de referencia)


export async function loadActivities(targetId = 'galleryGridFull') {
    const grid = document.getElementById(targetId);
    if (!grid) return;

    grid.innerHTML = '<div class="loader"><i class="fas fa-spinner fa-spin"></i> Cargando actividades...</div>';

    try {
        const q = query(collection(db, "activities"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);

        const activities = [];
        querySnapshot.forEach((doc) => {
            activities.push({ id: doc.id, ...doc.data() });
        });

        // Combinar datos de Firestore con Seed Data para asegurar que se muestre todo
        // Usamos un Map por título para evitar duplicados si ya se subieron
        const activitiesMap = new Map();

        // Primero cargamos los seed (históricos)
        seedData.activities.forEach(act => activitiesMap.set(act.title, act));

        // Luego sobreescribimos/añadimos con los de Firestore (más recientes o editados)
        activities.forEach(act => activitiesMap.set(act.title, act));

        const finalActivitiesRaw = Array.from(activitiesMap.values())
            .sort((a, b) => (b.year || '0').localeCompare(a.year || '0'));

        // FILTRO CRÍTICO: La Galería (Álbum) solo muestra eventos con fotos
        const finalActivities = finalActivitiesRaw.filter(act => act.images && act.images.length > 0);

        window.currentGalleryActivities = finalActivities;
        
        // ─── CACHE PARA OFFLINE ───────────────────────────────────────
        // Guardar últimas actividades en localStorage para mostrar en offline.html
        try {
            const lastActivitiesData = finalActivities.slice(0, 5).map(act => ({
                id: act.id,
                title: act.title,
                description: act.description,
                year: act.year,
                images: act.images ? act.images.slice(0, 1) : [] // Solo primera imagen
            }));
            localStorage.setItem('lastActivities', JSON.stringify(lastActivitiesData));
        } catch (e) {
            console.warn('No se pudo guardar actividades en cache local:', e);
        }
        // ─── FIN CACHE PARA OFFLINE ───────────────────────────────────
        
        renderActivityCards(finalActivities, targetId);

    } catch (e) {
        console.error("Error loading activities:", e);
        window.currentGalleryActivities = seedData.activities;
        renderActivityCards(seedData.activities, targetId);
    }
}

/**
 * Filtra las actividades cargadas por una fecha específica o año.
 * @param {string} dateString - El valor del input date (YYYY-MM-DD).
 */
export function filterActivitiesByDate(dateString) {
    if (!window.currentGalleryActivities) return;

    if (!dateString) {
        renderActivityCards(window.currentGalleryActivities);
        return;
    }

    const filtered = window.currentGalleryActivities.filter(act => {
        // Si hay una fecha en Firestore (como Timestamp)
        if (act.date && act.date.toDate) {
            const actDate = act.date.toDate().toISOString().split('T')[0];
            return actDate === dateString;
        }
        // Si el título contiene la fecha (legacy) o el año coincide
        const year = dateString.split('-')[0];
        return act.title.toLowerCase().includes(dateString) || act.year === year;
    });

    renderActivityCards(filtered);
}

/**
 * Crea una nueva actividad/evento en Firestore con soporte para múltiples fotos.
 */
// --- CREATE & UPDATE ACTIVITIES ---

export async function createActivity(data, photos) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error("Debes iniciar sesión para crear eventos.");

        const imageUrls = [];

        // Compresión directa a Base64 (0 costo, sin errores CORS)
        if (photos && photos.length > 0) {
            for (let i = 0; i < photos.length; i++) {
                const file = photos[i];
                const base64Url = await fileToBase64(file);
                imageUrls.push(base64Url);
            }
        }

        // Create Date object with time if provided
        let eventDate;
        if (data.time) {
            eventDate = new Date(`${data.date}T${data.time}`);
        } else {
            eventDate = new Date(`${data.date}T00:00:00`);
        }

        const newActivity = {
            title: data.title,
            description: data.notes || '',
            date: Timestamp.fromDate(eventDate),
            year: data.date.split('-')[0],
            thumbnail: imageUrls[0] || 'assets/images/1. logo 1.jpg',
            images: imageUrls,
            createdAt: serverTimestamp(),
            createdBy: {
                uid: user.uid,
                name: user.displayName || user.email
            },
            status: 'published'
        };

        const docRef = await addDoc(collection(db, "activities"), newActivity);
        console.log("Actividad creada con ID:", docRef.id);

        // Recargar actividades y cronograma
        await loadActivities();
        await loadCronograma();
        return docRef.id;

    } catch (error) {
        console.error("Error en createActivity:", error);
        throw error;
    }
}

export async function updateActivity(id, data, newPhotos) {
    try {
        const user = auth.currentUser;
        if (!user) throw new Error("Debes iniciar sesión para editar eventos.");

        const imageUrls = data.existingImages || [];

        // Compresión directa a Base64 para fotos nuevas (0 costo, sin errores CORS)
        if (newPhotos && newPhotos.length > 0) {
            for (let i = 0; i < newPhotos.length; i++) {
                const file = newPhotos[i];
                const base64Url = await fileToBase64(file);
                imageUrls.push(base64Url);
            }
        }

        // Create Date object with time if provided
        let eventDate;
        if (data.time) {
            eventDate = new Date(`${data.date}T${data.time}`);
        } else {
            eventDate = new Date(`${data.date}T00:00:00`);
        }

        const updatedData = {
            title: data.title,
            description: data.notes || '',
            date: Timestamp.fromDate(eventDate),
            year: data.date.split('-')[0],
            updatedAt: serverTimestamp(),
            updatedBy: {
                uid: user.uid,
                name: user.displayName || user.email
            }
        };

        if (imageUrls.length > 0) {
            updatedData.images = imageUrls;
            updatedData.thumbnail = imageUrls[0];
        }

        const docRef = doc(db, "activities", id);
        await updateDoc(docRef, updatedData);
        console.log("Actividad actualizada con ID:", id);

        // Recargar actividades y cronograma
        await loadActivities();
        await loadCronograma();
        return id;

    } catch (error) {
        console.error("Error en updateActivity:", error);
        throw error;
    }
}

/**
 * Carga videos desde Firestore y datos locales.
 * 
 * Estructura de video (YouTube):
 * { id, videoId: "YouTubeID", title, description, thumbnail, year, createdAt }
 * 
 * Estructura de video (Local):
 * { id, videoUrl: "assets/videos/mi-video.mp4", title, description, thumbnail, year, createdAt }
 * 
 * El reproductor detecta automáticamente el tipo y muestra:
 * - Video HTML5 nativo si tiene videoUrl
 * - YouTube embed si tiene videoId
 */
export async function loadVideos() {
    const grid = document.getElementById('videosGrid');
    if (!grid) return;

    grid.innerHTML = '<div class="loader"><i class="fas fa-spinner fa-spin"></i> Cargando videos...</div>';

    try {
        const q = query(collection(db, "videos"), orderBy("createdAt", "desc"));
        const querySnapshot = await getDocs(q);

        const firestoreVideos = [];
        querySnapshot.forEach((doc) => {
            firestoreVideos.push({ id: doc.id, ...doc.data() });
        });

        // Combinar videos
        const videosMap = new Map();
        seedData.videos.forEach(v => videosMap.set(v.videoId, v));
        firestoreVideos.forEach(v => videosMap.set(v.videoId, v));

        const videosToRender = Array.from(videosMap.values()).map(v => {
            // Extraer el año del título si el video no tiene el campo 'year'
            if (!v.year && v.title) {
                const yearMatch = v.title.match(/20\d{2}/);
                v.year = yearMatch ? yearMatch[0] : "2024";
            }
            // Asegurar que usamos hqdefault de youtube para evitar 404s en videos que no son HD
            if (v.thumbnail && v.thumbnail.includes('maxresdefault.jpg')) {
                v.thumbnail = v.thumbnail.replace('maxresdefault.jpg', 'hqdefault.jpg');
            }
            return v;
        });

        window.currentGalleryVideos = videosToRender;
        renderVideoCards(videosToRender);

    } catch (e) {
        console.error("Error// Reading file first:", e);
        renderVideoCards(seedData.videos);
    }
}

/**
 * Inicia el carrusel de fondo aleatorio.
 * @param {string[]} customImages - Lista opcional de imágenes. Si no se pasa, usa todas las disponibles.
 */
export function initBackgroundSlideshow(customImages = null) {
    const bgContainer = document.getElementById('app-background');
    if (!bgContainer) return;

    const imagesToUse = customImages || allBackgroundImages;
    // Mezclar imágenes
    const shuffled = [...imagesToUse].sort(() => 0.5 - Math.random());

    bgContainer.innerHTML = ''; // Limpiar si había algo

    // Crear capas de slide
    shuffled.forEach((img, index) => {
        const slide = document.createElement('div');
        slide.className = 'bg-slide';
        // Usar la ruta completa
        const imgPath = img.startsWith('assets') ? img : `assets/images/${encodeURIComponent(img)}`;
        slide.style.backgroundImage = `url('${imgPath}')`;
        if (index === 0) slide.classList.add('active');
        bgContainer.appendChild(slide);
    });

    let currentSlide = 0;
    const slides = bgContainer.querySelectorAll('.bg-slide');

    if (slides.length < 2) return;

    setInterval(() => {
        slides[currentSlide].classList.remove('active');

        // Selección aleatoria que no sea el mismo slide actual
        let nextSlide;
        do {
            nextSlide = Math.floor(Math.random() * slides.length);
        } while (nextSlide === currentSlide);

        currentSlide = nextSlide;
        slides[currentSlide].classList.add('active');
    }, 6000); // Cambiar cada 6 segundos
}

// Iniciar automáticamente si el contenedor existe (para index.html)
document.addEventListener('DOMContentLoaded', () => {
    // Si estamos en index.html, cargamos todas las imágenes
    if (document.getElementById('app-background') && !window.location.pathname.includes('login.html')) {
        initBackgroundSlideshow();
    }
});

// --- RENDER HELPERS ---
function renderActivityCards(activities, targetId = 'activitiesGrid') {
    const grid = document.getElementById(targetId);
    if (!grid) return;

    // Check if user is admin
    const admins = ['greenforceiebb@gmail.com', 'lfalzatel@gmail.com'];
    const isAdmin = auth.currentUser && admins.includes(auth.currentUser.email);

    const fallbackUrl = formatImageUrl('assets/images/1. logo 1.jpg');

    grid.innerHTML = activities.map((a, i) => {
        const photoCount = a.images ? a.images.length : 0;
        const rawThumb = a.thumbnail || (a.images && a.images.length > 0 ? a.images[0] : null);
        const thumbUrl = formatImageUrl(rawThumb);

        // Admin buttons for Gallery (Album mode)
        const adminLayer = isAdmin ? `
            <div class="admin-card-overlay">
                <button class="admin-action-btn edit-photos-btn" title="Añadir/Gestionar Fotos" onclick="event.stopPropagation(); window.openEditActivityModal('${a.id}')">
                    <i class="fas fa-camera-retro"></i>
                </button>
                <button class="admin-action-btn delete-activity-btn" title="Eliminar Álbum" onclick="event.stopPropagation(); deleteActivity('${a.id}')">
                    <i class="fas fa-trash-alt"></i>
                </button>
            </div>
        ` : '';

        return `
            <div class="activity-card gallery-album-card" onclick="openGalleryModalById('${a.id}')">
                <div class="activity-card-image">
                    <img src="${thumbUrl}" onerror="this.onerror=null; this.src='${fallbackUrl}';" alt="${a.title}">
                    <div class="image-count-badge">
                        <i class="fas fa-images"></i> ${photoCount}
                    </div>
                    ${adminLayer}
                </div>
                <div class="activity-card-content">
                    <span class="activity-tag">Álbum ${a.year || '2025'}</span>
                    <h3>${a.title}</h3>
                    <p>${a.description || ''}</p>
                    <div class="activity-card-footer">
                        <button class="view-album-btn">Ver Fotos <i class="fas fa-expand-alt"></i></button>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function renderVideoCards(videos) {
    const grid = document.getElementById('videosGrid');
    if (!grid) return;
    const isAdmin = window.currentUserRole === 'admin';
    const fallbackUrl = formatImageUrl('assets/images/1. logo 1.jpg');

    grid.innerHTML = videos.map((v, i) => {
        const videoThumb = formatImageUrl(v.thumbnail);
        return `
        <div class="video-card" onclick="openVideoModal(${i})">
          <div class="video-card-thumbnail">
            <img src="${videoThumb}" onerror="if(this.src.includes('maxresdefault.jpg')){this.src=this.src.replace('maxresdefault.jpg','hqdefault.jpg');}else{this.onerror=null;this.src='${fallbackUrl}';}" alt="${v.title}">
            <div class="play-icon"><i class="fas fa-play-circle"></i></div>
            ${isAdmin ? `<button class="delete-btn" onclick="event.stopPropagation(); deleteVideo('${v.id}')"><i class="fas fa-trash"></i></button>` : ''}
          </div>
          <div class="video-card-content">
            <h3>${v.title}</h3>
            <p>${v.description}</p>
          </div>
        </div>
    `;
    }).join('');
}

// --- DELETE FUNCTIONS (Admin Only) ---
window.deleteActivity = async (id) => {
    if (!confirm("¿Seguro que deseas eliminar este evento/álbum fotográfico completo? ¡Esta acción no se puede deshacer!")) return;

    try {
        if (id) {
            await deleteDoc(doc(db, "activities", id));
        }
        // También remover de seedData local si existe
        if (window.seedData && Array.isArray(window.seedData.activities)) {
            window.seedData.activities = window.seedData.activities.filter(a => a.id !== id);
        }
        if (window.currentCronogramaItems) {
            window.currentCronogramaItems = window.currentCronogramaItems.filter(a => a.id !== id);
        }
        
        showToast('Actividad eliminada correctamente.', 'success');
        
        // Recargar Galería y Cronograma simultáneamente
        if (typeof loadActivities === 'function') {
            await loadActivities();
            await loadActivities('activitiesGrid');
        }
        if (typeof loadCronograma === 'function') {
            await loadCronograma();
        }
    } catch (e) {
        console.error("Error eliminando actividad:", e);
        showToast("Error al eliminar: " + e.message, 'error');
    }
};

window.deleteVideo = async (id) => {
    if (!confirm('¿Estás seguro de que deseas eliminar este video?')) return;

    try {
        await deleteDoc(doc(db, "videos", id));
        alert('Video eliminado correctamente.');
        loadVideos(); // Reload list
    } catch (e) {
        console.error("Error eliminando video:", e);
        alert("Error al eliminar: " + e.message);
    }
};

// --- ADMIN UI CONTROL ---
window.updateAdminUI = () => {
    const isAdmin = window.currentUserRole === 'admin';
    document.querySelectorAll('.admin-controls').forEach(el => {
        el.style.display = isAdmin ? 'block' : 'none';
    });
    // Explicitly handle document new button if it doesn't have the class
    const btnNewDoc = document.getElementById('btnNewDoc');
    if (btnNewDoc) btnNewDoc.style.display = isAdmin ? 'inline-block' : 'none'; // inline-block to match other buttons behavior
};

// --- UPLOAD MODAL LOGIC ---
window.openUploadModal = (type) => {
    const modal = document.getElementById('uploadModal');
    const title = document.getElementById('uploadModalTitle');
    const typeInput = document.getElementById('uploadType');
    const activityFields = document.getElementById('activityFields');
    const videoFields = document.getElementById('videoFields');
    const documentFields = document.getElementById('documentFields');

    if (!modal) return;

    typeInput.value = type;
    // Reset all
    activityFields.style.display = 'none';
    videoFields.style.display = 'none';
    if (documentFields) documentFields.style.display = 'none';

    if (type === 'activity' || type === 'event') {
        title.innerHTML = type === 'event' ? '<i class="fas fa-calendar-plus"></i> Nueva Actividad' : '<i class="fas fa-camera"></i> Nueva Actividad';
        activityFields.style.display = 'block';
    } else if (type === 'video') {
        title.innerHTML = '<i class="fas fa-video"></i> Nuevo Video';
        videoFields.style.display = 'block';
    } else if (type === 'document') {
        title.innerHTML = '<i class="fas fa-file-upload"></i> Subir Documento';
        if (documentFields) documentFields.style.display = 'block';
    }

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
};

window.closeUploadModal = () => {
    const modal = document.getElementById('uploadModal');
    if (modal) modal.classList.remove('active');
    document.getElementById('uploadForm').reset();
    document.body.style.overflow = 'auto';
};

// --- BASE64 COMPRESSION FALLBACK (0 COST, NO BILLING REQUIRED) ---
export async function fileToBase64(file, maxWidth = 1000, maxHeight = 1000, quality = 0.75) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (event) => {
            const img = new Image();
            img.src = event.target.result;
            img.onload = () => {
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > maxWidth) {
                        height = Math.round((height * maxWidth) / width);
                        width = maxWidth;
                    }
                } else {
                    if (height > maxHeight) {
                        width = Math.round((width * maxHeight) / height);
                        height = maxHeight;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                try {
                    const webpData = canvas.toDataURL('image/webp', quality);
                    if (webpData && webpData.startsWith('data:image/webp')) {
                        return resolve(webpData);
                    }
                } catch (e) {}
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => resolve(event.target.result);
        };
        reader.onerror = (err) => reject(err);
    });
}

// --- UPLOAD HELPERS ---
async function uploadImage(file, path) {
    if (file && file.type && file.type.startsWith('image/')) {
        const folder = path ? path.substring(0, path.lastIndexOf('/')) : 'activities';
        return await uploadOrCompressPhoto(file, folder);
    }
    return await fileToBase64(file);
}

// --- HANDLE UPLOAD SUBMISSION ---
document.getElementById('uploadForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const type = document.getElementById('uploadType').value;
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn.innerHTML;

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Subiendo...';

    try {
        const title = document.getElementById('uploadTitle').value;
        const description = document.getElementById('uploadDescription').value;
        const year = document.getElementById('uploadYear').value;

        const data = {
            title,
            description,
            year: parseInt(year) || new Date().getFullYear(),
            createdAt: serverTimestamp()
        };

        if (type === 'activity' || type === 'event') {
            const thumbnailFile = document.getElementById('uploadThumbnail').files[0];
            const imageFiles = document.getElementById('uploadImages').files;

            let thumbnail = 'assets/images/default.jpg';
            if (thumbnailFile) {
                thumbnail = await uploadImage(thumbnailFile, `activities/${Date.now()}_thumb_${thumbnailFile.name}`);
            }
            data.thumbnail = thumbnail;

            const images = [];
            if (imageFiles && imageFiles.length > 0) {
                for (let i = 0; i < imageFiles.length; i++) {
                    const url = await uploadImage(imageFiles[i], `activities/${Date.now()}_img_${i}_${imageFiles[i].name}`);
                    images.push(url);
                }
            } else if (thumbnailFile) {
                // If no gallery images but thumbnail exists, use thumbnail as first image
                images.push(thumbnail);
            }
            data.images = images;

            await addDoc(collection(db, "activities"), data);
            alert('Actividad creada exitosamente');
            loadActivities();
            if (window.loadCronograma) window.loadCronograma();
        } else if (type === 'document') {
            const docFile = document.getElementById('uploadDocumentFile').files[0];
            const bgImageFile = document.getElementById('uploadDocumentImage').files[0]; // New field

            if (!docFile) throw new Error("Debes seleccionar un archivo.");

            const storagePath = `documents/${Date.now()}_${docFile.name}`;
            const url = await uploadImage(docFile, storagePath);

            data.url = url;
            data.fileName = docFile.name;

            // Handle background image if exists
            if (bgImageFile) {
                const bgPath = `documents/bg_${Date.now()}_${bgImageFile.name}`;
                data.backgroundImage = await uploadImage(bgImageFile, bgPath);
            }

            // Determine type
            const ext = docFile.name.split('.').pop().toLowerCase();
            if (ext === 'pdf') data.type = 'pdf';
            else if (['doc', 'docx'].includes(ext)) data.type = 'word';
            else if (['xls', 'xlsx'].includes(ext)) data.type = 'excel';
            else data.type = 'other';

            await addDoc(collection(db, "documents"), data);
            alert('Documento subido exitosamente');
            loadDocuments();

        } else {
            const videoId = document.getElementById('uploadVideoId').value;
            const thumbnailFile = document.getElementById('uploadVideoThumbnail').files[0];

            data.videoId = videoId;

            if (thumbnailFile) {
                data.thumbnail = await uploadImage(thumbnailFile, `videos/${Date.now()}_thumb_${thumbnailFile.name}`);
            } else {
                data.thumbnail = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
            }

            await addDoc(collection(db, "videos"), data);
            alert('Video agregado exitosamente');
            loadVideos();
        }

        window.closeUploadModal();
    } catch (error) {
        console.error("Error al guardar:", error);
        alert("Error al guardar: " + error.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
    }
});

// --- MODAL LOGIC (Global attachment) ---
let currentLightboxIndex = 0;

window.openGalleryModal = (index) => mostrarAlbum(window.currentGalleryActivities[index]);

function mostrarAlbum(activity) {
    if (!activity) return;

    const modal = document.getElementById('galleryModal');
    // Using correct ID from index.html
    const title = document.getElementById('galleryModalTitle');
    // Using correct ID for body/grid from index.html
    const grid = document.getElementById('galleryModalBody');

    // Also update description and date if they exist
    const desc = document.getElementById('galleryModalDescription');
    const date = document.getElementById('galleryModalDate');

    // Set global for lightbox
    window.currentActivityImages = activity.images || [];

    if (title) title.textContent = activity.title;
    if (desc) desc.textContent = activity.description || '';
    if (date) date.textContent = activity.year || '';

    if (grid) {
        const fallbackUrl = formatImageUrl('assets/images/1. logo 1.jpg');
        grid.innerHTML = (activity.images || []).map((img, i) => `
            <div class="gallery-item" onclick="openLightbox(${i})">
                <img src="${formatImageUrl(img)}" onerror="this.onerror=null; this.src='${fallbackUrl}';" loading="lazy" alt="Foto ${i + 1}">
            </div>
        `).join('');
    }

    // Initialize social features for this activity
    initSocialFeatures(activity.id);

    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
}

// Open modal by activity ID — safe against filtered arrays
window.openGalleryModalById = (activityId) => {
    const activities = window.currentGalleryActivities || [];
    const index = activities.findIndex(a => a.id === activityId);
    if (index !== -1) {
        window.openGalleryModal(index);
    } else {
        console.warn('openGalleryModalById: activity not found:', activityId);
    }
};

window.closeGalleryModal = () => {
    // Unsubscribe from real-time listeners
    if (unsubscribeLikes) unsubscribeLikes();
    if (unsubscribeComments) unsubscribeComments();

    const modal = document.getElementById('galleryModal');
    if (modal) {
        modal.classList.remove('active');
        setTimeout(() => {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }, 300); // Wait for transition
    }
};

window.openVideoModal = (index) => {
    const video = window.currentGalleryVideos[index];
    if (!video) return;

    const modal = document.getElementById('videoModal');
    const title = document.getElementById('videoModalTitle');
    const iframe = document.getElementById('videoModalIframe');
    const videoPlayer = document.getElementById('videoModalPlayer');
    const videoSource = document.getElementById('videoModalSource');

    if (title) title.innerHTML = `<i class="fab fa-youtube"></i> ${video.title}`;

    // Detectar si es un video local o YouTube
    const isLocalVideo = video.videoUrl && (video.videoUrl.includes('assets/') || video.videoUrl.startsWith('http') && !video.videoUrl.includes('youtube'));
    const hasVideoId = video.videoId && (typeof video.videoId === 'string' && video.videoId.length > 0);

    if (isLocalVideo && videoPlayer && videoSource) {
        // Mostrar reproductor local de video
        videoPlayer.style.display = 'block';
        videoPlayer.poster = video.thumbnail || '';
        videoSource.src = video.videoUrl;
        videoSource.type = 'video/mp4';
        videoPlayer.load();

        // Ocultar iframe
        if (iframe) iframe.style.display = 'none';
    } else if (hasVideoId && iframe) {
        // Mostrar YouTube embed
        iframe.style.display = 'block';
        iframe.src = `https://www.youtube.com/embed/${video.videoId}?autoplay=1`;

        // Ocultar reproductor local
        if (videoPlayer) videoPlayer.style.display = 'none';
    }

    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
};

window.closeVideoModal = () => {
    const modal = document.getElementById('videoModal');
    const iframe = document.getElementById('videoModalIframe');
    const videoPlayer = document.getElementById('videoModalPlayer');

    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
    }
    
    // Limpiar iframe de YouTube
    if (iframe) {
        iframe.src = '';
        iframe.style.display = 'none';
    }
    
    // Detener y limpiar reproductor local
    if (videoPlayer) {
        videoPlayer.pause();
        videoPlayer.currentTime = 0;
        videoPlayer.style.display = 'none';
    }
    
    document.body.style.overflow = 'auto';
};

// --- LIGHTBOX LOGIC ---
// Swipe support
let lbTouchStartX = 0;

function lbUpdateUI() {
    const images = window.currentActivityImages || [];
    const total = images.length;
    const idx = currentLightboxIndex;

    const counter = document.getElementById('lightboxCounter');
    if (counter) counter.textContent = `${idx + 1} / ${total}`;

    const caption = document.getElementById('lightboxCaption');
    if (caption) {
        // Show alt/title text if available, else empty
        caption.textContent = (window.currentActivityImageCaptions && window.currentActivityImageCaptions[idx]) || '';
    }

    const img = document.getElementById('lightboxImage');
    if (img && images[idx]) {
        // Re-trigger animation
        img.style.animation = 'none';
        requestAnimationFrame(() => { img.style.animation = ''; });
        img.src = formatImageUrl(images[idx]);
        img.onerror = function() {
            this.onerror = null;
            this.src = formatImageUrl('assets/images/1. logo 1.jpg');
        };
        img.alt = `Foto ${idx + 1} de ${total}`;
    }
}

window.openLightbox = (index) => {
    currentLightboxIndex = index;
    const modal = document.getElementById('lightboxModal');

    if (modal) {
        modal.classList.add('active');
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }

    lbUpdateUI();
    // Load per-photo social data
    if (currentActivityId) initPhotoSocial(currentActivityId, String(currentLightboxIndex));

    // Touch swipe events
    if (modal && !modal._lbSwipeInit) {
        modal._lbSwipeInit = true;
        modal.addEventListener('touchstart', (e) => { lbTouchStartX = e.touches[0].clientX; }, { passive: true });
        modal.addEventListener('touchend', (e) => {
            const diff = lbTouchStartX - e.changedTouches[0].clientX;
            if (Math.abs(diff) > 40) window.navigateLightbox(diff > 0 ? 1 : -1);
        }, { passive: true });
    }
};

window.closeLightbox = () => {
    const modal = document.getElementById('lightboxModal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
    // Cleanup per-photo listeners
    if (lbUnsubLikes) { lbUnsubLikes(); lbUnsubLikes = null; }
    if (lbUnsubComments) { lbUnsubComments(); lbUnsubComments = null; }
};

window.navigateLightbox = (dir) => {
    const images = window.currentActivityImages || [];
    currentLightboxIndex += dir;
    if (currentLightboxIndex < 0) currentLightboxIndex = images.length - 1;
    if (currentLightboxIndex >= images.length) currentLightboxIndex = 0;
    lbUpdateUI();
    // Reload per-photo social for new photo
    if (currentActivityId) initPhotoSocial(currentActivityId, String(currentLightboxIndex));
};

window.downloadLightboxImage = () => {
    const images = window.currentActivityImages || [];
    const src = images[currentLightboxIndex];
    if (!src) return;
    const a = document.createElement('a');
    a.href = src;
    a.download = `foto-actividad-${currentLightboxIndex + 1}.jpg`;
    a.target = '_blank';
    a.click();
};

// Keyboard navigation for lightbox
document.addEventListener('keydown', (e) => {
    const modal = document.getElementById('lightboxModal');
    if (!modal || !modal.classList.contains('active')) return;
    if (e.key === 'Escape') window.closeLightbox();
    if (e.key === 'ArrowRight') window.navigateLightbox(1);
    if (e.key === 'ArrowLeft') window.navigateLightbox(-1);
});


// ============================================================
// ALBUM-LEVEL SOCIAL (likes + comments sobre el álbum completo)
// ============================================================

let currentActivityId = null;
let unsubscribeLikes = null;
let unsubscribeComments = null;

function initSocialFeatures(activityId) {
    currentActivityId = activityId;

    // Reset UI
    const btnLike = document.getElementById('btnLike');
    const likeCount = document.getElementById('likeCount');
    const commentsList = document.getElementById('commentsList');
    if (btnLike) { btnLike.classList.remove('liked'); btnLike.querySelector('i').className = 'far fa-heart'; }
    if (likeCount) likeCount.textContent = '0';
    if (commentsList) commentsList.innerHTML = '<p class="no-comments">Cargando...</p>';

    // Unsubscribe previous listeners
    if (unsubscribeLikes) unsubscribeLikes();
    if (unsubscribeComments) unsubscribeComments();

    if (!activityId) return;

    // 1. Listen to like count in real-time (always)
    unsubscribeLikes = onSnapshot(doc(db, 'activities', activityId), (docSnap) => {
        if (docSnap.exists() && likeCount) {
            likeCount.textContent = docSnap.data().likeCount || 0;
        }
    });

    // 2. Check if current user liked it — wait for auth to be ready
    const checkMyLike = (user) => {
        if (!user || !btnLike) return;
        const likeDocId = `${activityId}_${user.uid}`;
        getDoc(doc(db, 'activity_likes', likeDocId)).then(snap => {
            if (snap.exists()) {
                btnLike.classList.add('liked');
                btnLike.querySelector('i').className = 'fas fa-heart';
            } else {
                btnLike.classList.remove('liked');
                btnLike.querySelector('i').className = 'far fa-heart';
            }
        }).catch(() => { });
    };

    // If auth is already resolved use current user, otherwise wait for it
    if (auth.currentUser) {
        checkMyLike(auth.currentUser);
    } else {
        const unsubAuth = auth.onAuthStateChanged(user => {
            checkMyLike(user);
            unsubAuth(); // one-time
        });
    }

    // 3. Listen to album-level comments in real-time
    const qComments = query(
        collection(db, `activities/${activityId}/comments`),
        orderBy('createdAt', 'desc')
    );
    unsubscribeComments = onSnapshot(qComments, (snapshot) => {
        if (!commentsList) return;
        const user = auth.currentUser;
        if (snapshot.empty) {
            commentsList.innerHTML = '<p class="no-comments">Sé el primero en comentar.</p>';
            return;
        }
        commentsList.innerHTML = snapshot.docs.map(d => {
            const c = d.data();
            const isMyComment = user && c.userId === user.uid;
            const isAdmin = window.currentUserRole === 'admin';
            const date = c.createdAt ? c.createdAt.toDate().toLocaleDateString('es-CO') : '';
            const initial = (c.userName || '?')[0].toUpperCase();
            return `
                <div class="comment-item">
                    <div class="comment-avatar">${initial}</div>
                    <div class="comment-bubble">
                        <span class="comment-author">${c.userName}</span>
                        <span class="comment-text-inner">${c.text}</span>
                        <span class="comment-date">${date}</span>
                    </div>
                    ${(isMyComment || isAdmin)
                    ? `<button class="comment-delete" onclick="deleteComment('${activityId}','${d.id}')"><i class="fas fa-trash"></i></button>`
                    : ''}
                </div>`;
        }).join('');
    });
}

window.toggleLike = async () => {
    const user = auth.currentUser;
    if (!user) { alert('Debes iniciar sesión para dar like.'); return; }
    if (!currentActivityId) return;

    const likeDocId = `${currentActivityId}_${user.uid}`;
    const activityRef = doc(db, 'activities', currentActivityId);
    const likeRef = doc(db, 'activity_likes', likeDocId);
    const btnLike = document.getElementById('btnLike');

    try {
        await runTransaction(db, async (tx) => {
            const likeDoc = await tx.get(likeRef);
            const actDoc = await tx.get(activityRef);

            let count = 0;
            if (actDoc.exists()) {
                count = actDoc.data().likeCount || 0;
            }

            if (likeDoc.exists()) {
                // Remove Like
                tx.delete(likeRef);
                tx.set(activityRef, {
                    likeCount: Math.max(0, count - 1),
                    updatedAt: serverTimestamp()
                }, { merge: true });
                if (btnLike) {
                    btnLike.classList.remove('liked');
                    btnLike.querySelector('i').className = 'far fa-heart';
                }
            } else {
                // Add Like
                tx.set(likeRef, {
                    userId: user.uid,
                    activityId: currentActivityId,
                    createdAt: serverTimestamp()
                });
                tx.set(activityRef, {
                    likeCount: count + 1,
                    updatedAt: serverTimestamp()
                }, { merge: true });
                if (btnLike) {
                    btnLike.classList.add('liked');
                    btnLike.querySelector('i').className = 'fas fa-heart';
                }
            }
        });
    } catch (e) {
        console.error('Like transaction failed:', e);
        if (e.code === 'permission-denied') {
            console.warn('Check if activities document exists or rules allow writing.');
        }
    }
};

window.handleCommentSubmit = async (e) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) { alert('Debes iniciar sesión para comentar.'); return; }
    const input = document.getElementById('commentInput');
    const text = input?.value.trim();
    if (!text) return;
    try {
        await addDoc(collection(db, `activities/${currentActivityId}/comments`), {
            text, userId: user.uid,
            userName: user.displayName || user.email.split('@')[0],
            createdAt: serverTimestamp()
        });
        if (input) input.value = '';
    } catch (err) {
        console.error('Comment error:', err);
        if (err.code === 'permission-denied') {
            alert('Error de permisos: Asegúrate de haber iniciado sesión correctamente.');
        }
    }
};

window.deleteComment = async (activityId, commentId) => {
    if (!confirm('¿Borrar comentario?')) return;
    try { await deleteDoc(doc(db, `activities/${activityId}/comments`, commentId)); }
    catch (e) { console.error('Delete error:', e); }
};

// Web Share API for Activities
window.shareActivity = async () => {
    if (!navigator.share) {
        showToast('Compartir no soportado en este navegador', 'info');
        return;
    }
    
    const title = document.getElementById('galleryModalTitle')?.textContent || 'Green Force';
    const description = document.getElementById('galleryModalDescription')?.textContent || 'Mira esta actividad del proyecto Green Force';
    
    try {
        await navigator.share({
            title: 'Green Force',
            text: title + ' - ' + description,
            url: window.location.href
        });
    } catch (err) {
        if (err.name !== 'AbortError') {
            console.error('Share error:', err);
        }
    }
};

// Show share button if Web Share API is available
document.addEventListener('DOMContentLoaded', () => {
    if (navigator.share) {
        const shareBtn = document.getElementById('btnShare');
        if (shareBtn) shareBtn.style.display = 'inline-flex';
    }
});

// ============================================================
// PER-PHOTO SOCIAL (likes + comments sobre una foto individual)
// ============================================================

let lbUnsubLikes = null;
let lbUnsubComments = null;

function initPhotoSocial(activityId, photoIndex) {
    // Cleanup previous listeners
    if (lbUnsubLikes) lbUnsubLikes();
    if (lbUnsubComments) lbUnsubComments();

    const photoIndexStr = String(photoIndex);
    const photoRef = doc(db, `activities/${activityId}/photoStats`, photoIndexStr);
    const likesCol = collection(db, `activities/${activityId}/photoStats/${photoIndexStr}/likes`);
    const commentsCol = collection(db, `activities/${activityId}/photoStats/${photoIndexStr}/comments`);

    // Reset UI
    const lbBtnLike = document.getElementById('lbBtnLike');
    const lbLikeCount = document.getElementById('lbLikeCount');
    const lbCommentCount = document.getElementById('lbCommentCount');
    const lbCommentsList = document.getElementById('lbCommentsList');
    if (lbBtnLike) { lbBtnLike.classList.remove('liked'); lbBtnLike.querySelector('i').className = 'far fa-heart'; }
    if (lbLikeCount) lbLikeCount.textContent = '0';
    if (lbCommentCount) lbCommentCount.textContent = '0';
    if (lbCommentsList) lbCommentsList.innerHTML = '';

    // Listen to likes count
    lbUnsubLikes = onSnapshot(likesCol, (snap) => {
        if (lbLikeCount) lbLikeCount.textContent = snap.size;
        const user = auth.currentUser;
        if (user && lbBtnLike) {
            const myLike = snap.docs.find(d => d.id === user.uid);
            if (myLike) {
                lbBtnLike.classList.add('liked');
                lbBtnLike.querySelector('i').className = 'fas fa-heart';
            } else {
                lbBtnLike.classList.remove('liked');
                lbBtnLike.querySelector('i').className = 'far fa-heart';
            }
        }
    });

    // Listen to comments
    const qPhotoComments = query(commentsCol, orderBy('createdAt', 'asc'));
    lbUnsubComments = onSnapshot(qPhotoComments, (snap) => {
        const user = auth.currentUser;
        if (lbCommentCount) lbCommentCount.textContent = snap.size;
        if (!lbCommentsList) return;
        if (snap.empty) {
            lbCommentsList.innerHTML = '<p class="lb-no-comments">Sé el primero en comentar esta foto.</p>';
            return;
        }
        lbCommentsList.innerHTML = snap.docs.map(d => {
            const c = d.data();
            const isAdmin = window.currentUserRole === 'admin';
            const isMe = user && c.userId === user.uid;
            const initial = (c.userName || '?')[0].toUpperCase();
            return `
                <div class="lb-comment-item">
                    <div class="lb-comment-avatar">${initial}</div>
                    <div class="lb-comment-bubble">
                        <b>${c.userName}</b> ${c.text}
                        ${(isMe || isAdmin)
                    ? `<button class="lb-comment-delete" onclick="deletePhotoComment('${activityId}','${photoIndex}','${d.id}')"><i class="fas fa-times"></i></button>`
                    : ''}
                    </div>
                </div>`;
        }).join('');
        // Auto-scroll to bottom
        lbCommentsList.scrollTop = lbCommentsList.scrollHeight;
    });
}

window.togglePhotoLike = async () => {
    const user = auth.currentUser;
    if (!user) { alert('Debes iniciar sesión para dar like.'); return; }
    if (!currentActivityId) return;

    const photoIndexStr = String(currentLightboxIndex);
    const photoRef = doc(db, `activities/${currentActivityId}/photoStats`, photoIndexStr);
    const likeRef = doc(db, `activities/${currentActivityId}/photoStats/${photoIndexStr}/likes`, user.uid);
    const lbBtnLike = document.getElementById('lbBtnLike');

    try {
        await runTransaction(db, async (tx) => {
            const likeDoc = await tx.get(likeRef);
            const photoDoc = await tx.get(photoRef);

            let count = 0;
            if (photoDoc.exists()) {
                count = photoDoc.data().likeCount || 0;
            }

            if (likeDoc.exists()) {
                // Un-like
                tx.delete(likeRef);
                tx.set(photoRef, {
                    likeCount: Math.max(0, count - 1),
                    updatedAt: serverTimestamp()
                }, { merge: true });
                if (lbBtnLike) {
                    lbBtnLike.classList.remove('liked');
                    lbBtnLike.querySelector('i').className = 'far fa-heart';
                }
            } else {
                // Like
                tx.set(likeRef, { userId: user.uid, createdAt: serverTimestamp() });
                tx.set(photoRef, {
                    likeCount: count + 1,
                    updatedAt: serverTimestamp()
                }, { merge: true });
                if (lbBtnLike) {
                    lbBtnLike.classList.add('liked');
                    lbBtnLike.querySelector('i').className = 'fas fa-heart';
                    // Micro-animation
                    lbBtnLike.style.transform = 'scale(1.2)';
                    setTimeout(() => lbBtnLike.style.transform = '', 200);
                }
            }
        });
    } catch (e) {
        console.error('Photo like transaction failed:', e);
        if (e.code === 'permission-denied') {
            alert('Error de permisos. Verifica que hayas iniciado sesión.');
        }
    }
};

window.handlePhotoCommentSubmit = async (e) => {
    e.preventDefault();
    const user = auth.currentUser;
    if (!user) { alert('Debes iniciar sesión para comentar.'); return; }
    const input = document.getElementById('lbCommentInput');
    const text = input?.value.trim();
    if (!text || !currentActivityId) return;

    const photoIndexStr = String(currentLightboxIndex);
    try {
        await addDoc(
            collection(db, `activities/${currentActivityId}/photoStats/${photoIndexStr}/comments`),
            { text, userId: user.uid, userName: user.displayName || user.email.split('@')[0], createdAt: serverTimestamp() }
        );
        if (input) input.value = '';
    } catch (err) {
        console.error('Photo comment error:', err);
        if (err.code === 'permission-denied') {
            alert('No tienes permisos para comentar. Esto puede ser por un error de sesión.');
        }
    }
};

window.deletePhotoComment = async (activityId, photoIndex, commentId) => {
    if (!confirm('¿Borrar comentario?')) return;
    const photoIndexStr = String(photoIndex);
    try { await deleteDoc(doc(db, `activities/${activityId}/photoStats/${photoIndexStr}/comments`, commentId)); }
    catch (e) { console.error('Delete error:', e); }
};

// --- INITIALIZATION ---
window.currentYearFilter = 'all';

window.filterActivitiesByYear = (year) => {
    window.currentYearFilter = year;

    // Update UI
    document.querySelectorAll('#yearTrack .year-pill').forEach(btn => {
        if (btn.dataset.year === year) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    if (!window.currentGalleryActivities) return;

    const filtered = year === 'all'
        ? window.currentGalleryActivities
        : window.currentGalleryActivities.filter(act => (act.year || '').toString() === year);

    // Determine valid grid ID
    const targetId = document.getElementById('activitiesGrid') ? 'activitiesGrid' : 'galleryGridFull';
    renderActivityCards(filtered, targetId);
};

// --- CRONOGRAMA LOGIC ---
// La agenda abre con los meses que tienen actividades y, del mes elegido, solo sus días
// con actividad. El calendario completo queda guardado detrás de un botón.

let agendaMes = null;                 // 'AAAA-MM', 'todo' (todos los meses) o null = elegir solo
let selectedCalendarDay = null;       // Día elegido dentro del mes
let calendarioAbierto = false;

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// Álbum de la galería que corresponde a cada evento de la agenda.
// Se enlaza por id y no por fecha: el 20 de mayo hubo dos eventos distintos.
const ALBUM_POR_EVENTO = {
    n7EwSLpqBeZNu9HLU39Z: 'seed_2026_mantenimiento_feb',
    tZpd4xTBqc6UZQLGY3RK: 'seed_2026_agrosavia',
    '1tyzTFafwIevcD3wr29b': 'seed_2026_museo_agua',
    ww4xuTaCiTNA4Qshd6Yj: 'seed_2026_cubo',
    '56wgS4pmqEXZInqUMCLc': 'seed_2026_huerta_jul',
    q3ivWPmBtud9JfllsFZS: 'seed_2026_huerta_ago',
    rr23xBefWNM0DdhM6BLR: 'seed_2026_expotalento',
    MB97OYrAt7E6lmJi71RW: 'seed_2026_enisi',
    'Bb0QLkik8xUbikCpRgPH': 'seed_2026_planeacion_feb',
    'Zwl49RaFMRVJy7pDlu81': 'seed_2026_taller_mar',
    'O6QoBWSEWGxkrZSddyEm': 'seed_2026_baldomero',
    '8hFfSOzRwEDSA1sLg9cl': 'seed_2026_zonal_sep',
    GXiEwk1F5IynJP76YnsV: 'seed_2026_semaforo',
    FnsbT8dOIjlAHmzQ0mvF: 'seed_2026_laboratorio_jun'
};

// Actividades de años anteriores: no están en Firestore, salen de los álbumes de la galería.
// fecha: 'AAAA-MM-DD', o 'AAAA-MM' cuando solo se sabe el mes. hasta: último día si duró varios.
const ACTIVIDADES_ANTERIORES = [
    { albumId: 'seed_2023_huerta', fecha: '2023-03', title: 'Creación de la huerta y primera siembra' },
    { albumId: 'seed_2023_plantulas', fecha: '2023-09-20', title: 'Entrega de plántulas para huerta casera' },
    { albumId: 'seed_2024_estacas', fecha: '2024-03-04', title: 'Mantenimiento y puesta de estacas' },
    { albumId: 'seed_2024_limpieza_1', fecha: '2024-03-19', title: 'Limpieza de zonas aledañas' },
    { albumId: 'seed_2024_riego', fecha: '2024-04', title: 'Mantenimiento, plástico y riego' },
    { albumId: 'seed_2024_limpieza_2', fecha: '2024-04-30', title: 'Segunda jornada de limpieza' },
    { albumId: 'seed_2024_embellecimiento', fecha: '2024-05', title: 'Embellecimiento de la huerta' },
    { albumId: 'seed_2024_tapas_1', fecha: '2024-07-19', title: 'Reciclaje de tapas' },
    { albumId: 'seed_2024_mantenimiento_sep', fecha: '2024-09-09', title: 'Mantenimiento de la huerta' },
    { albumId: 'seed_2024_agrosavia', fecha: '2024-09-13', title: 'Visita académica a Agrosavia', lugar: 'C.I. La Selva, Agrosavia' },
    { albumId: 'seed_2024_tapas_2', fecha: '2024-09-27', title: 'Segundo reciclaje de tapas' },
    { albumId: 'seed_2024_siembra_oct', fecha: '2024-10-03', title: 'Donación y siembra de árboles' },
    { albumId: 'seed_2025_cornare_1', fecha: '2025-02-17', title: 'Capacitación CORNARE' },
    { albumId: 'seed_2025_reforestacion', fecha: '2025-03-04', title: 'Reforestación institucional' },
    { albumId: 'seed_2025_semilleros_reg', fecha: '2025-03-07', title: 'Encuentro regional de semilleros' },
    { albumId: 'seed_2025_campana', fecha: '2025-04-21', hasta: 25, title: 'Campaña ambiental' },
    { albumId: 'seed_2025_semilleros_dep', fecha: '2025-05-07', title: 'Encuentro departamental de semilleros' },
    { albumId: 'seed_2025_agrosavia_2', fecha: '2025-05-13', title: 'Visita a Agrosavia: cultivo de zanahoria', lugar: 'C.I. La Selva, Agrosavia' },
    { albumId: 'seed_2025_siembra_may', fecha: '2025-05-21', title: 'Segunda siembra' },
    { albumId: 'seed_2025_cornare_2', fecha: '2025-05-27', title: 'Segunda capacitación CORNARE' },
    { albumId: 'seed_2025_compostaje', fecha: '2025-06-03', title: 'Preparación de compostaje' },
    { albumId: 'seed_2025_sembraton', fecha: '2025-06-05', title: 'Sembratón de 1000 árboles', lugar: 'Lago del Corazón' },
    { albumId: 'seed_2025_siembra_jul', fecha: '2025-07-15', title: 'Mantenimiento y siembra' },
    { albumId: 'seed_2025_microorganismos', fecha: '2025-08-12', title: 'Microorganismos del suelo' },
    { albumId: 'seed_2025_microcuenca', fecha: '2025-08-29', title: 'Visita a la microcuenca ARSA', lugar: 'Planta de tratamiento ARSA' },
    { albumId: 'seed_2025_semilleros_iebb', fecha: '2025-09-12', title: 'Encuentro de semilleros IEBB' },
    { albumId: 'seed_2025_uco', fecha: '2025-09-22', hasta: 26, title: 'XIII Encuentro de ciencia, innovación e investigación formativa (ECIF 2025)', lugar: 'Universidad Católica de Oriente' },
    { albumId: 'seed_2025_vivero', fecha: '2025-09', title: 'La huerta convertida en vivero' },
    { albumId: 'seed_2025_bogota', fecha: '2025-10-07', hasta: 10, title: 'Encuentro Nacional de Semilleros de Investigación', lugar: 'Bogotá' }
];

function actividadesAnteriores() {
    return ACTIVIDADES_ANTERIORES.map(a => {
        const [anio, mes, dia] = a.fecha.split('-').map(Number);
        const album = seedData.activities.find(x => x.id === a.albumId);
        return {
            id: `ant_${a.albumId}`,
            albumId: a.albumId,
            title: a.title,
            description: album?.description || '',
            date: new Date(anio, mes - 1, dia || 1),
            soloMes: !dia,
            hasta: a.hasta,
            lugar: a.lugar,
            anterior: true
        };
    });
}

// Fecha en palabras; no inventa el día cuando solo se conoce el mes
function textoFecha(event, opciones = { day: 'numeric', month: 'long', year: 'numeric' }) {
    const d = fechaDeEvento(event);
    if (event.soloMes) return `${MESES[d.getMonth()]} de ${d.getFullYear()}`;
    if (event.hasta) return `${d.getDate()} al ${event.hasta} de ${MESES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`;
    return d.toLocaleDateString('es-CO', opciones);
}

const LARGO_DESCRIPCION = 120;
const escaparHtml = (t) => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Descripción corta con botón para leerla completa
function htmlDescripcion(event) {
    const texto = (event.description || 'Sin descripción adicional.').trim();
    if (texto.length <= LARGO_DESCRIPCION + 30) return `<p>${escaparHtml(texto)}</p>`;
    return `<p>${escaparHtml(recortar(texto))}</p>
                        <button type="button" class="agenda-ver-mas" aria-expanded="false" onclick="window.alternarDescripcion(this, '${event.id}')">Ver más</button>`;
}

function recortar(texto) {
    return texto.slice(0, LARGO_DESCRIPCION).replace(/\s+\S*$/, '').replace(/[\s,.;:•(-]+$/, '') + '…';
}

window.alternarDescripcion = (boton, eventId) => {
    const event = (window.currentCronogramaItems || []).find(e => e.id === eventId);
    if (!event) return;
    const abrir = boton.getAttribute('aria-expanded') !== 'true';
    boton.previousElementSibling.textContent = abrir ? event.description.trim() : recortar(event.description.trim());
    boton.setAttribute('aria-expanded', abrir);
    boton.textContent = abrir ? 'Ver menos' : 'Ver más';
};

// Álbum con fotos de un evento: las suyas propias o las del álbum enlazado
function albumDeEvento(event) {
    if (event.images && event.images.length > 0) return event;
    const albumId = event.albumId || ALBUM_POR_EVENTO[event.id];
    if (!albumId) return null;
    const album = (window.currentGalleryActivities || []).find(a => a.id === albumId)
        || seedData.activities.find(a => a.id === albumId);
    return album && album.images && album.images.length > 0 ? album : null;
}

window.verFotosDeEvento = (eventId) => {
    const event = (window.currentCronogramaItems || []).find(e => e.id === eventId);
    const album = event && albumDeEvento(event);
    if (album) mostrarAlbum(album);
};

function fechaDeEvento(event) {
    if (event.date && event.date.toDate) return event.date.toDate();
    if (typeof event.date === 'string') return new Date(event.date.length === 10 ? event.date + 'T00:00:00' : event.date);
    if (event.date) return new Date(event.date);
    return null;
}

const claveMes = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

function inicioDeHoy() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return hoy;
}

// Eventos según los filtros de año y estado
function eventosFiltrados() {
    const year = document.getElementById('cronogramaYearSelect')?.value || 'all';
    const status = document.getElementById('cronogramaStatusSelect')?.value || 'all';
    const hoy = inicioDeHoy();

    return (window.currentCronogramaItems || []).filter(event => {
        const fecha = fechaDeEvento(event);
        if (!fecha) return false;
        if (year !== 'all' && String(fecha.getFullYear()) !== year) return false;
        if (status === 'upcoming') return fecha >= hoy;
        if (status === 'past') return fecha < hoy;
        return true;
    });
}

// Mes con el que abre la agenda: el actual, si no el próximo con actividades, si no el último
function mesInicial(claves) {
    const actual = claveMes(new Date());
    return claves.find(c => c >= actual) || claves[claves.length - 1] || null;
}

function eventosVisibles(eventos) {
    if (agendaMes === 'todo') return eventos;
    return eventos.filter(e => {
        const f = fechaDeEvento(e);
        return claveMes(f) === agendaMes && (selectedCalendarDay === null || (!e.soloMes && f.getDate() === selectedCalendarDay));
    });
}

function renderAgenda() {
    const eventos = eventosFiltrados();
    const claves = [...new Set(eventos.map(e => claveMes(fechaDeEvento(e))))].sort();
    if (agendaMes !== 'todo' && !claves.includes(agendaMes)) {
        // Con el calendario abierto se puede mirar un mes sin actividades
        if (!agendaMes || !calendarioAbierto) {
            agendaMes = mesInicial(claves);
            selectedCalendarDay = null;
        }
    }
    renderCalendar(eventos, claves);
    renderCronogramaItems(eventosVisibles(eventos));
}

export function renderCalendar(eventos = eventosFiltrados(), claves = null) {
    const container = document.getElementById('calendar-container');
    if (!container) return;
    if (!claves) claves = [...new Set(eventos.map(e => claveMes(fechaDeEvento(e))))].sort();

    const wrapper = document.getElementById('calendar-wrapper');
    if (wrapper) wrapper.style.display = claves.length === 0 && !calendarioAbierto ? 'none' : '';

    const variosAnios = new Set(claves.map(c => c.slice(0, 4))).size > 1;
    const cuenta = (clave) => eventos.filter(e => claveMes(fechaDeEvento(e)) === clave).length;

    const pestanas = [
        `<button type="button" class="agenda-mes ${agendaMes === 'todo' ? 'active' : ''}" aria-pressed="${agendaMes === 'todo'}" onclick="window.elegirMesAgenda('todo')">Todo <span>${eventos.length}</span></button>`,
        ...claves.map(c => {
            const [anio, mes] = c.split('-');
            const activo = c === agendaMes;
            return `<button type="button" class="agenda-mes ${activo ? 'active' : ''}" aria-pressed="${activo}" onclick="window.elegirMesAgenda('${c}')">${MESES[mes - 1].slice(0, 3)}${variosAnios ? ` ${anio.slice(2)}` : ''} <span>${cuenta(c)}</span></button>`;
        })
    ].join('');

    let diasHtml = '';
    if (agendaMes && agendaMes !== 'todo') {
        const [anio, mes] = agendaMes.split('-').map(Number);
        const hoy = inicioDeHoy();
        const delMes = eventos.filter(e => claveMes(fechaDeEvento(e)) === agendaMes);
        const conDia = delMes.filter(e => !e.soloMes);
        const dias = [...new Set(conDia.map(e => fechaDeEvento(e).getDate()))].sort((a, b) => a - b);
        const chips = dias.map(dia => {
            const fecha = new Date(anio, mes - 1, dia);
            const n = conDia.filter(e => fechaDeEvento(e).getDate() === dia).length;
            const elegido = selectedCalendarDay === dia;
            return `
                <button type="button" class="agenda-dia ${fecha < hoy ? 'done' : 'upcoming'} ${elegido ? 'selected' : ''}" aria-pressed="${elegido}"
                        aria-label="${dia} de ${MESES[mes - 1]}, ${n} ${n === 1 ? 'actividad' : 'actividades'}" onclick="window.scrollToEventOnDay(${dia})">
                    <small>${DIAS_CORTOS[fecha.getDay()]}</small>
                    <strong>${dia}</strong>
                    <span class="agenda-dia-puntos">${'<i></i>'.repeat(Math.min(n, 3))}</span>
                </button>`;
        }).join('');

        diasHtml = `
            <div class="agenda-mes-titulo">
                <h3>${MESES[mes - 1]} ${anio}</h3>
                <button type="button" class="agenda-calendario-btn" aria-expanded="${calendarioAbierto}" onclick="window.alternarCalendario()">
                    <i class="fas fa-calendar-alt"></i> ${calendarioAbierto ? 'Ocultar calendario' : 'Ver calendario'}
                </button>
            </div>
            ${calendarioAbierto ? htmlCalendario(anio, mes - 1, conDia) : `<div class="agenda-dias">${chips}</div>`}`;
    }

    container.innerHTML = `<div class="agenda-meses" role="group" aria-label="Meses con actividades">${pestanas}</div>${diasHtml}`;

    // Dejar a la vista el mes elegido sin mover la página
    const tira = container.querySelector('.agenda-meses');
    const activo = tira.querySelector('.active');
    if (activo) tira.scrollLeft = activo.offsetLeft - (tira.clientWidth - activo.offsetWidth) / 2;
}

// Cuadrícula del mes completo (solo cuando se pide)
function htmlCalendario(year, month, delMes) {
    const hoy = inicioDeHoy();
    const totalDias = new Date(year, month + 1, 0).getDate();
    let celdas = DIAS_CORTOS.map(d => `<div class="cal-weekday">${d}</div>`).join('');
    celdas += '<div class="cal-day empty"></div>'.repeat(new Date(year, month, 1).getDay());

    for (let day = 1; day <= totalDias; day++) {
        const fecha = new Date(year, month, day);
        const tiene = delMes.some(e => fechaDeEvento(e).getDate() === day);
        const clases = [
            fecha.getTime() === hoy.getTime() ? 'today' : '',
            tiene ? `has-event ${fecha < hoy ? 'done' : 'upcoming'}` : '',
            selectedCalendarDay === day ? 'selected' : ''
        ].join(' ');
        celdas += `<div class="cal-day ${clases}" ${tiene ? `onclick="window.scrollToEventOnDay(${day})"` : ''}>${day}${tiene ? '<div class="event-dot"></div>' : ''}</div>`;
    }

    return `
        <div class="calendar-nav agenda-cal-nav">
            <button type="button" class="cal-btn" aria-label="Mes anterior" onclick="window.changeCalendarMonth(-1)"><i class="fas fa-chevron-left"></i></button>
            <button type="button" class="cal-btn" aria-label="Mes siguiente" onclick="window.changeCalendarMonth(1)"><i class="fas fa-chevron-right"></i></button>
        </div>
        <div class="calendar-grid">${celdas}</div>`;
}

window.elegirMesAgenda = (clave) => {
    agendaMes = clave;
    selectedCalendarDay = null;
    renderAgenda();
};

window.alternarCalendario = () => {
    calendarioAbierto = !calendarioAbierto;
    renderAgenda();
};

window.changeCalendarMonth = (offset) => {
    const [anio, mes] = agendaMes.split('-').map(Number);
    const nuevo = new Date(anio, mes - 1 + offset, 1);
    // El filtro de año acompaña al calendario para que no parezca vacío al cambiar de año
    const yearSelect = document.getElementById('cronogramaYearSelect');
    if (yearSelect && yearSelect.value !== 'all' && yearSelect.value !== String(nuevo.getFullYear())) {
        const existe = [...yearSelect.options].some(o => o.value === String(nuevo.getFullYear()));
        yearSelect.value = existe ? String(nuevo.getFullYear()) : 'all';
    }
    agendaMes = claveMes(nuevo);
    selectedCalendarDay = null;
    renderAgenda();
};

// Tocar un día muestra solo ese día; tocarlo otra vez vuelve al mes
window.scrollToEventOnDay = (day) => {
    selectedCalendarDay = selectedCalendarDay === day ? null : day;
    renderAgenda();
};

export async function loadCronograma() {
    const container = document.getElementById('timeline-container');
    if (!container) return;

    container.innerHTML = '<div class="loader"><i class="fas fa-spinner fa-spin"></i> Cargando cronograma...</div>';

    try {
        // Ordenamos por fecha ASCENDENTE para ver lo más próximo primero
        const q = query(collection(db, "activities"), orderBy("date", "asc"));
        const querySnapshot = await getDocs(q);

        const events = [];
        querySnapshot.forEach((doc) => {
            events.push({ id: doc.id, ...doc.data() });
        });

        window.currentCronogramaItems = [...actividadesAnteriores(), ...events]
            .sort((a, b) => (fechaDeEvento(a) || 0) - (fechaDeEvento(b) || 0));
        renderAgenda();

    } catch (e) {
        console.error("Error loading timeline:", e);
        container.innerHTML = '<p class="error">Error cargando el cronograma.</p>';
    }
}

export function filterCronogramaByYear() {
    applyCronogramaFilters();
}

window.verTodaLaAgenda = () => {
    const year = document.getElementById('cronogramaYearSelect');
    const status = document.getElementById('cronogramaStatusSelect');
    if (status) status.value = 'all';
    agendaMes = 'todo';
    if (year && eventosFiltrados().length === 0) year.value = 'all';
    selectedCalendarDay = null;
    renderAgenda();
};

window.filterCronogramaByStatus = function () {
    applyCronogramaFilters();
};

// Al cambiar año o estado se vuelve a elegir el mes más útil
export function applyCronogramaFilters() {
    if (!window.currentCronogramaItems) return;
    if (agendaMes !== 'todo') agendaMes = null;
    selectedCalendarDay = null;
    renderAgenda();
}

function renderCronogramaItems(events) {
    const container = document.getElementById('timeline-container');
    if (!container) return;

    if (events.length === 0) {
        const estado = document.getElementById('cronogramaStatusSelect')?.value;
        const texto = eventosFiltrados().length > 0 ? 'No hay actividades en este mes.'
            : estado === 'upcoming' ? 'Por ahora no hay actividades próximas.'
                : 'No hay actividades con estos filtros.';
        container.innerHTML = `
            <div class="agenda-vacia">
                <i class="far fa-calendar"></i>
                <p>${texto}</p>
                <button type="button" class="btn-view-photos-link" onclick="window.verTodaLaAgenda()">Ver todas las actividades</button>
            </div>`;
        return;
    }

    const hoy = inicioDeHoy();

    const variosAnios = new Set(events.map(e => fechaDeEvento(e)?.getFullYear())).size > 1;

    const eventsHtml = events.map((event) => {
        const eventDate = fechaDeEvento(event) || event.createdAt?.toDate() || new Date();
        const album = albumDeEvento(event);
        const portada = album && formatImageUrl(album.thumbnail || album.images[0]);

        const isPast = eventDate < hoy;
        const statusClass = isPast ? 'status-done' : 'status-upcoming';
        // Check if user is admin
        const admins = ['greenforceiebb@gmail.com', 'lfalzatel@gmail.com'];
        const isAdmin = auth.currentUser && admins.includes(auth.currentUser.email);

        const editBtnHtml = isAdmin && !event.anterior ? `
            <button class="agenda-action-btn edit-activity-btn" title="Editar Evento" 
                    onclick="event.stopPropagation(); window.openEditActivityModal('${event.id}')">
                <i class="fas fa-edit"></i>
            </button>
            <button class="agenda-action-btn delete-activity-btn" title="Eliminar Evento" 
                    onclick="event.stopPropagation(); window.deleteActivity('${event.id}')" style="color: #ef4444; border-color: rgba(239, 68, 68, 0.3);">
                <i class="fas fa-trash"></i>
            </button>
        ` : '';

        return `
            <div class="activity-card agenda-item-card ${statusClass}">
                <div class="agenda-header">
                    <div class="agenda-status">
                        <div class="card-status-pill ${statusClass}">
                            <i class="${isPast ? 'fas fa-check-circle' : 'fas fa-clock'}"></i>
                            ${isPast ? 'Realizada' : 'Próxima'}
                        </div>
                    </div>
                    <div class="agenda-actions">
                        ${event.anterior ? '' : `<button class="agenda-action-btn calendar-add-btn" title="Añadir a Google Calendar" 
                                onclick="event.stopPropagation(); window.addToGoogleCalendar('${event.id}')">
                            <i class="fas fa-calendar-plus"></i>
                        </button>`}
                        ${editBtnHtml}
                    </div>
                </div>
                
                <div class="agenda-body">
                    <div class="agenda-date-box" title="${textoFecha(event)}">
                        ${event.soloMes ? '' : `<span class="agenda-day ${event.hasta ? 'rango' : ''}">${eventDate.getDate()}${event.hasta ? `-${event.hasta}` : ''}</span>`}
                        <span class="agenda-month">${eventDate.toLocaleDateString('es-CO', { month: 'short' }).toUpperCase()}</span>
                        ${event.soloMes || variosAnios ? `<span class="agenda-anio">${eventDate.getFullYear()}</span>` : ''}
                    </div>
                    <div class="agenda-details">
                        <h3>${event.title}</h3>
                        ${htmlDescripcion(event)}
                        <div class="agenda-meta">
                            ${eventDate.getHours() + eventDate.getMinutes() > 0 ? `<span><i class="far fa-clock"></i> ${eventDate.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}</span>` : ''}
                            <span><i class="fas fa-map-marker-alt"></i> ${event.lugar || 'IE Barro Blanco'}</span>
                        </div>
                    </div>
                </div>

                ${album ? `
                    <button type="button" class="agenda-fotos" onclick="window.verFotosDeEvento('${event.id}')">
                        <img src="${portada}" alt="" loading="lazy" onerror="this.style.display='none'">
                        <span><i class="fas fa-images"></i> Ver ${album.images.length} ${album.images.length === 1 ? 'foto' : 'fotos'}</span>
                        <i class="fas fa-chevron-right"></i>
                    </button>
                ` : ''}
            </div>
        `;
    }).join('');

    container.innerHTML = `<div class="agenda-list-container">${eventsHtml}</div>`;
}

// --- EDIT MODAL LOGIC ---

window.openEditActivityModal = (id) => {
    const event = (window.currentCronogramaItems || []).find(e => e.id === id);
    if (!event) return;

    const modal = document.getElementById('eventModal');
    if (!modal) return;

    // Set Modal Title
    const modalTitle = modal.querySelector('.modal-header-premium h3');
    if (modalTitle) modalTitle.innerHTML = '<i class="fas fa-edit"></i> Editar Evento';

    // Fill form
    document.getElementById('eventId').value = event.id;
    document.getElementById('eventTitle').value = event.title;

    let dateStr = '';
    let timeStr = '';

    if (event.date) {
        let d = event.date.toDate ? event.date.toDate() : new Date(event.date);
        // Date in YYYY-MM-DD
        dateStr = d.toISOString().split('T')[0];
        // Time in HH:MM
        timeStr = d.toTimeString().split(' ')[0].substring(0, 5);
    }

    document.getElementById('eventDate').value = dateStr;
    document.getElementById('eventTime').value = timeStr;
    document.getElementById('eventNotes').value = event.description || '';

    // Clear photos
    document.getElementById('eventPhotos').value = '';
    const photoCount = document.getElementById('photoCount');
    if (photoCount) photoCount.innerText = '';

    modal.classList.add('active');
};

// Helper to open gallery modal by ID
window.openGalleryModalFromId = async (id) => {
    // Try to find in currentGalleryActivities
    if (!window.currentGalleryActivities) window.currentGalleryActivities = [];

    let index = window.currentGalleryActivities.findIndex(a => a.id === id);

    if (index === -1) {
        // If not found, try finding in cronograma items and adding it
        const item = window.currentCronogramaItems ? window.currentCronogramaItems.find(a => a.id === id) : null;
        if (item) {
            window.currentGalleryActivities.push(item);
            index = window.currentGalleryActivities.length - 1;
        }
    }

    if (index !== -1) {
        window.openGalleryModal(index);
    }
};

// --- VIDEO FILTERING ---

export function filterVideosByYear(year) {
    // Update UI
    document.querySelectorAll('#videoYearTrack .year-pill').forEach(btn => {
        if (btn.dataset.year === year) btn.classList.add('active');
        else btn.classList.remove('active');
    });

    if (!window.currentGalleryVideos) return;

    const filtered = window.currentGalleryVideos.filter(video => {
        if (year === 'all') return true;
        // Default check on year property. If string/number mismatch, coerce to string.
        return (video.year || '').toString() === year;
    });

    renderVideoCards(filtered);
}


// --- INITIALIZATION ---

async function initGallery() {
    console.log("Initializing Gallery & Timeline...");

    // 1. Load Data
    if (document.getElementById('activitiesGrid')) {
        await loadActivities('activitiesGrid');
    }

    // Load Timeline (if container exists)
    if (document.getElementById('timeline-container')) {
        loadCronograma();
    }

    // Load Videos
    if (document.getElementById('videosGrid')) {
        loadVideos();
    }

    // Initial Video Filter
    filterVideosByYear('all');



    setTimeout(updateAdminUI, 1000);
}

// Start when DOM is ready
document.addEventListener('DOMContentLoaded', initGallery);

// Exports
export { initGallery };


// --- YEAR SELECTOR LOGIC ---
// Documentos y Videos filtran con su propio onclick; aqui solo se conecta la Galeria.
export function initYearSelector() {
    document.querySelectorAll('#yearTrack .year-pill').forEach(btn => {
        btn.onclick = () => window.filterActivitiesByYear(btn.dataset.year);
    });
}

// --- NOTIFICATIONS & CALENDAR LOGIC ---

export function closeNotificationDropdown() {
    const notificationDropdown = document.getElementById('notificationsDropdown');
    if (notificationDropdown) notificationDropdown.classList.remove('active');
    const profileDropdown = document.getElementById('profileDropdown');
    if (profileDropdown) profileDropdown.classList.remove('active');
}

// Close profile dropdown
function closeProfileDropdown() {
    const profileDropdown = document.getElementById('profileDropdown');
    if (profileDropdown) profileDropdown.classList.remove('active');
}





// Download Cronograma as PDF
function downloadCronogramaPDF() {
    // Get selected year from dropdown
    const yearValue = document.getElementById('cronogramaYearSelect')?.value || '2026';
    const selectedYear = yearValue === 'all' ? 'Todos' : yearValue;

    // Get all events
    let filteredEvents = window.currentCronogramaItems || [];

    // Filter events by selected year
    if (selectedYear !== 'Todos') {
        filteredEvents = filteredEvents.filter(event => {
            // Handle Firestore Timestamp
            const eventDate = event.date && event.date.toDate ? event.date.toDate() : new Date(event.date);
            const eventYear = eventDate.getFullYear().toString();
            return eventYear === selectedYear;
        });
    }

    // Sort by date
    filteredEvents = [...filteredEvents].sort((a, b) => {
        const dateA = a.date && a.date.toDate ? a.date.toDate() : new Date(a.date);
        const dateB = b.date && b.date.toDate ? b.date.toDate() : new Date(b.date);
        return dateA - dateB;
    });

    if (filteredEvents.length === 0) {
        alert('No hay eventos para el año seleccionado');
        return;
    }

    // Check if jsPDF is available
    if (typeof window.jspdf === 'undefined') {
        console.error('jsPDF library not loaded');
        // Fallback to text file
        downloadAsTextFile(filteredEvents, selectedYear);
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Title
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(`CRONOGRAMA DE ACTIVIDADES ${selectedYear}`, 105, 20, { align: 'center' });

    // Subtitle
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('IE Barro Blanco - Rionegro', 105, 28, { align: 'center' });

    // Date generated
    doc.setFontSize(9);
    doc.setTextColor(100);
    const today = new Date().toLocaleDateString('es-CO');
    doc.text(`Generado: ${today}`, 105, 35, { align: 'center' });

    // Reset color
    doc.setTextColor(0);

    let yPosition = 45;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 20;

    filteredEvents.forEach((event, index) => {
        // Check if we need a new page
        if (yPosition > pageHeight - 40) {
            doc.addPage();
            yPosition = 20;
        }

        // Event number
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text(`${index + 1}. ${event.title}`, margin, yPosition);
        yPosition += 7;

        // Date and time
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        // Handle Firestore Timestamp
        const formattedDate = textoFecha(event, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        doc.text(`Fecha: ${formattedDate}`, margin + 5, yPosition);
        yPosition += 5;

        if (event.time) {
            doc.text(`Hora: ${event.time}`, margin + 5, yPosition);
            yPosition += 5;
        }

        // Description
        if (event.description) {
            doc.setFont('helvetica', 'italic');
            const splitDescription = doc.splitTextToSize(event.description, 170);
            doc.text(splitDescription, margin + 5, yPosition);
            yPosition += splitDescription.length * 5;
        }

        // Separator
        yPosition += 3;
        doc.setDrawColor(200);
        doc.line(margin, yPosition, 190, yPosition);
        yPosition += 8;
    });

    // Save PDF
    doc.save(`Cronograma_${selectedYear}_${today.replace(/\//g, '-')}.pdf`);
}

// Fallback function to download as text file
function downloadAsTextFile(events, year) {
    let content = `CRONOGRAMA DE ACTIVIDADES ${year}\n`;
    content += `IE Barro Blanco - Rionegro\n`;
    content += `Generado: ${new Date().toLocaleDateString('es-CO')}\n\n`;
    content += `${'='.repeat(80)}\n\n`;

    events.forEach((event, index) => {
        content += `${index + 1}. ${event.title}\n`;
        // Handle Firestore Timestamp
        content += `   Fecha: ${textoFecha(event, {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        })}\n`;
        if (event.time) content += `   Hora: ${event.time}\n`;
        if (event.description) content += `   Descripción: ${event.description}\n`;
        content += `\n${'-'.repeat(80)}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Cronograma_${year}_${new Date().toLocaleDateString('es-CO').replace(/\//g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Toggle Year Dropdown
function toggleYearDropdown() {
    const dropdown = document.getElementById('yearDropdownMenu');
    // This function is no longer needed as we are using pills instead of a dropdown.
    // The year selection is now handled directly by clicking on the year pills.
}

// Select Year from Dropdown
window.selectYear = function (year) {
    applyCronogramaFilters();
}

// ─── AÑADIR AL CALENDARIO ─────────────────────────────────────────────────────
function addToGoogleCalendar(eventId) {
    const events = window.currentCronogramaItems || [];
    const event = events.find(e => e.id === eventId);
    if (!event) {
        console.warn('addToGoogleCalendar: event not found', eventId);
        return;
    }

    let eventDate = null;
    if (event.date?.toDate) {
        eventDate = event.date.toDate();
    } else if (event.date) {
        eventDate = new Date(event.date + 'T00:00:00');
    } else {
        eventDate = new Date();
    }

    // Format: YYYYMMDDTHHMMSSZ
    function toGCalDate(d, isEnd = false) {
        const dt = new Date(d);
        if (isEnd) dt.setHours(dt.getHours() + 2); // default 2h duration
        return dt.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    }

    const title = encodeURIComponent(event.title || 'Evento Green Force');
    const description = encodeURIComponent(
        (event.description || 'Actividad del Semillero Green Force - IE Barro Blanco') +
        '\n\nMás info: https://green-force-pwa-2025.web.app'
    );
    const location = encodeURIComponent('IE Barro Blanco, Rionegro, Antioquia, Colombia');
    const start = toGCalDate(eventDate);
    const end = toGCalDate(eventDate, true);

    const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${description}&location=${location}`;

    window.open(gcalUrl, '_blank');
}

// Global exposure

window.addToGoogleCalendar = addToGoogleCalendar;

// Exports
window.filterCronogramaByYear = filterCronogramaByYear;
window.closeProfileDropdown = closeProfileDropdown;
window.downloadCronogramaPDF = downloadCronogramaPDF;
window.toggleYearDropdown = toggleYearDropdown;
window.selectYear = selectYear;
window.filterVideosByYear = filterVideosByYear;
window.loadCronograma = loadCronograma;
window.filterActivitiesByYear = filterActivitiesByYear;
window.loadActivities = loadActivities;
window.initYearSelector = initYearSelector;
