
// sw.js - Service Worker Completo con Cache y Background Sync


// 1. IMPORTAR LIBRERÍA IDB


importScripts('https://cdn.jsdelivr.net/npm/idb@7/build/umd.js');


// 2. CONFIGURACIÓN DE CACHÉ

const CACHE_NAME = 'devconnect-shell-v3';

const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/css/style.css',
    '/js/app.js',
    '/manifest.json',
    '/images/icon-192x192.png',
    '/images/icon-512x512.png',
    //'https://cdn.tailwindcss.com',
    //'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];


// 3. FASE DE INSTALACIÓN (PRECACHÉ)


self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(STATIC_ASSETS))
            .then(() => self.skipWaiting())
    );
});


// 4. FASE DE ACTIVACIÓN (TOMA DE CONTROL)


self.addEventListener('activate', event => {
    event.waitUntil(
        self.clients.claim()
    );
});


// 5. FASE FETCH (CACHE FIRST)


self.addEventListener('fetch', event => {

    event.respondWith(
        caches.match(event.request)
            .then(responseInCache => {

                // Si el recurso existe en caché, lo devolvemos
                if (responseInCache) {
                    console.log(
                        'SW: Sirviendo desde Caché ->',
                        event.request.url
                    );

                    return responseInCache;
                }

                // Si no existe, intentamos obtenerlo de Internet
                console.log(
                    'SW: No está en caché. Buscando en Red ->',
                    event.request.url
                );

                return fetch(event.request);

            })
            .catch(error => {

                console.error(
                    'SW: Error en fetch y recurso no disponible en caché:',
                    error
                );

                throw error;

            })
    );

});



// 6. EVENTO SYNC (BACKGROUND SYNC)


self.addEventListener('sync', event => {

    console.log('[SW] Evento Sync disparado:', event.tag);

    if (event.tag === 'sync-nuevos-posts') {

        // Mantiene activo el Service Worker mientras procesa la cola
        event.waitUntil(enviarPostsEncolados());

    }

});



// 7. FUNCIÓN PARA ENVIAR POSTS ENCOLADOS


async function enviarPostsEncolados() {

    try {

        // Abrimos la base de datos IndexedDB
        const db = await idb.openDB('devconnect-db', 2);

        // Recuperamos las publicaciones pendientes
        const postsPendientes = await db.getAll('sync-posts');

        console.log(
            `[SW] Procesando ${postsPendientes.length} publicaciones pendientes...`
        );

        // Recorremos las publicaciones pendientes
        for (const post of postsPendientes) {

            try {

                // Simulación de envío al servidor
                console.log(
                    '[SW] Sincronizando con el servidor ->',
                    post.contenido
                );

                // En un entorno real se realizaría:
                //
                // const respuesta = await fetch('URL_DE_TU_API', {
                //     method: 'POST',
                //     body: JSON.stringify(post),
                //     headers: {
                //         'Content-Type': 'application/json'
                //     }
                // });
                //
                // if (!respuesta.ok) {
                //     throw new Error('Error al enviar la publicación');
                // }

                // Eliminamos el post de la cola
                const tx = db.transaction('sync-posts', 'readwrite');

                await tx.objectStore('sync-posts').delete(post.id);

                await tx.done;

                console.log(
                    `[SW] Post ${post.id} sincronizado y eliminado de la cola.`
                );

            } catch (errorEnvio) {

                console.error(
                    '[SW] Error al enviar post individual:',
                    errorEnvio
                );

                // Si ocurre un error, el navegador podrá reintentar
                throw errorEnvio;

            }

        }

    } catch (error) {

        console.error(
            '[SW] Error general en el proceso de Background Sync:',
            error
        );

        throw error;

    }

}
