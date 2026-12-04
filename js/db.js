// js/db.js - Actualización de estructura para Background Sync
const DB_NAME = 'devconnect-db';
const DB_VERSION = 2; // Subimos la versión para disparar el upgrade
const STORE_NAME = 'posts';
const SYNC_STORE_NAME = 'sync-posts'; // Almacén de cola offline

const dbPromise = idb.openDB(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
        // Versión 1: Almacén principal
        if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
        // Versión 2: Almacén de cola para sincronización en segundo plano
        if (!db.objectStoreNames.contains(SYNC_STORE_NAME)) {
            db.createObjectStore(SYNC_STORE_NAME, { keyPath: 'id' });
            console.log('[IndexedDB] Almacén de sincronización "sync-posts" creado.');
        }
    }
});

// Funciones auxiliares para la cola de sincronización
async function guardarPostSincronizacion(post) {
    const db = await dbPromise;
    const tx = db.transaction(SYNC_STORE_NAME, 'readwrite');
    await tx.objectStore(SYNC_STORE_NAME).put(post);
    await tx.done;
}

async function obtenerPostsSincronizacion() {
    const db = await dbPromise;
    return await db.getAll(SYNC_STORE_NAME);
}

async function borrarPostSincronizacion(id) {
    const db = await dbPromise;
    const tx = db.transaction(SYNC_STORE_NAME, 'readwrite');
    await tx.objectStore(SYNC_STORE_NAME).delete(id);
    await tx.done;
}