
// js/db.js - Estructura de IndexedDB con idb

const DB_NAME = 'devconnect-db';
const DB_VERSION = 4;
const STORE_NAME = 'posts';
const SYNC_STORE_NAME = 'sync-posts';
const PROFILE_STORE_NAME = 'perfil';

// Inicialización de la Base de Datos
const dbPromise = idb.openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {

        // Almacén de publicaciones
        if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }

        // Almacén de sincronización de publicaciones
        if (!db.objectStoreNames.contains(SYNC_STORE_NAME)) {
            db.createObjectStore(SYNC_STORE_NAME, { keyPath: 'id' });
            console.log('[IndexedDB] Almacén sync-posts creado.');
        }

        // Almacén del perfil
        if (!db.objectStoreNames.contains(PROFILE_STORE_NAME)) {
            db.createObjectStore(PROFILE_STORE_NAME, { keyPath: 'id' });
            console.log('[IndexedDB] Almacén perfil creado.');
        }
    }
});

// ==========================================
// OPERACIONES SOBRE PUBLICACIONES ('posts')
// ==========================================

async function guardarPost(post) {
    const db = await dbPromise;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    await tx.objectStore(STORE_NAME).put(post);
    await tx.done;
    console.log('[DB] Post guardado:', post.id);
}

async function obtenerPosts() {
    const db = await dbPromise;
    return await db.getAll(STORE_NAME);
}

async function eliminarPost(id) {
    const db = await dbPromise;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    await tx.objectStore(STORE_NAME).delete(id);
    await tx.done;
}

async function limpiarPostsLocales() {
    const db = await dbPromise;
    const tx = db.transaction(STORE_NAME, 'readwrite');
    await tx.objectStore(STORE_NAME).clear();
    await tx.done;
}

// ==========================================
// OPERACIONES SOBRE LA COLA ('sync-posts')
// ==========================================

async function guardarEnColaSync(post) {
    const db = await dbPromise;
    const tx = db.transaction(SYNC_STORE_NAME, 'readwrite');
    await tx.objectStore(SYNC_STORE_NAME).put(post);
    await tx.done;
    console.log('[DB] Post agregado a sync-posts:', post.id);
}

async function obtenerColaSync() {
    const db = await dbPromise;
    return await db.getAll(SYNC_STORE_NAME);
}

async function eliminarDeColaSync(id) {
    const db = await dbPromise;
    const tx = db.transaction(SYNC_STORE_NAME, 'readwrite');
    await tx.objectStore(SYNC_STORE_NAME).delete(id);
    await tx.done;
}

// ==========================================
// OPERACIONES SOBRE EL PERFIL ('perfil')
// ==========================================

// Guardar o actualizar el perfil del usuario
async function guardarPerfil(perfil) {
    const db = await dbPromise;

    const perfilCompleto = {
        ...perfil,
        id: 'usuario_activo'
    };

    const tx = db.transaction(PROFILE_STORE_NAME, 'readwrite');
    await tx.objectStore(PROFILE_STORE_NAME).put(perfilCompleto);
    await tx.done;

    console.log('[DB] Perfil guardado localmente.');
}

// Obtener el perfil guardado
async function obtenerPerfil() {
    const db = await dbPromise;
    return await db.get(PROFILE_STORE_NAME, 'usuario_activo');
}

// Eliminar el perfil guardado
async function eliminarPerfil() {
    const db = await dbPromise;
    const tx = db.transaction(PROFILE_STORE_NAME, 'readwrite');
    await tx.objectStore(PROFILE_STORE_NAME).delete('usuario_activo');
    await tx.done;

    console.log('[DB] Perfil eliminado.');
}
