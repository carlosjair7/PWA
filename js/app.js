// js/app.js - Lógica del Cliente con Estrategia Offline-First y Background Sync

// Caché de publicaciones
let postsCache = [];

// 1. Registro del Service Worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(registro => console.log('¡Éxito! Service Worker registrado:', registro))
        .catch(error => console.warn('Error al registrar Service Worker:', error));
} else {
    console.error('Este navegador no soporta Service Workers.');
}

// 2. Renderizado del Feed de Publicaciones
function renderizarFeed(posts) {
    const contenedorFeed = document.getElementById('feed');
    if (!contenedorFeed) return;

    contenedorFeed.innerHTML = '';

    if (!posts || posts.length === 0) {
        contenedorFeed.innerHTML =
            '<p class="text-center text-gray-500 py-8">No hay publicaciones que mostrar.</p>';
        return;
    }

    posts.forEach(post => {
        const inicial = post.autor
            ? post.autor.charAt(0).toUpperCase()
            : '?';

        const tiempo = post.tiempo || 'Reciente';

        const badgePendiente = post.pendienteSync
            ? '<span class="ml-2 text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-semibold"><i class="fa-solid fa-clock mr-1"></i>Pendiente de red</span>'
            : '';

        const tarjetaHTML = `
            <article class="bg-white p-4 rounded-lg shadow mb-4 animate-fade-in">
                <div class="flex items-center justify-between mb-3">
                    <div class="flex items-center">
                        <div class="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold mr-3">
                            ${inicial}
                        </div>
                        <div>
                            <h2 class="font-bold text-gray-800 flex items-center">
                                ${post.autor || 'Anónimo'}
                                ${badgePendiente}
                            </h2>
                            <p class="text-xs text-gray-500">${tiempo}</p>
                        </div>
                    </div>
                </div>
                <p class="text-gray-700">${post.contenido || ''}</p>
            </article>
        `;

        contenedorFeed.innerHTML += tarjetaHTML;
    });
}

// 3. Cargar publicaciones desde IndexedDB
async function cargarDesdeIndexedDB() {
    try {
        const postsLocales = await obtenerPosts();

        postsLocales.sort(
            (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
        );

        postsCache = postsLocales;
        renderizarFeed(postsCache);

    } catch (error) {
        console.error('[IndexedDB] Error al leer posts locales:', error);
    }
}

// 4. Inicialización del DOM
document.addEventListener('DOMContentLoaded', () => {

    const modalPost = document.getElementById('modal-post');
    const btnNuevoPost = document.getElementById('btn-nuevo-post');
    const btnCerrarModal = document.getElementById('btn-cerrar-modal');
    const btnSyncManual = document.getElementById('btn-sync');
    const formTest = document.getElementById('form-firestore-test');
    const inputAutor = document.getElementById('input-autor');
    const inputMensaje = document.getElementById('input-mensaje');
    const btnGuardar = document.getElementById('btn-guardar-firestore');

    // ==========================================
    // 5. BUSCADOR REACTIVO
    // ==========================================

    const btnBuscar = document.getElementById('btn-abrir-busqueda');
    const feed = document.getElementById('feed');

    let inputBusqueda = null;

    if (btnBuscar && feed) {
        btnBuscar.addEventListener('click', (e) => {
            e.preventDefault();

            if (inputBusqueda) {
                inputBusqueda.focus();
                return;
            }

            inputBusqueda = document.createElement('input');
            inputBusqueda.type = 'search';
            inputBusqueda.placeholder = 'Buscar publicaciones...';
            inputBusqueda.className =
                'w-full p-3 mb-4 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500';

            feed.parentNode.insertBefore(inputBusqueda, feed);

            inputBusqueda.addEventListener('input', () => {
                const texto = inputBusqueda.value.toLowerCase().trim();

                const resultados = postsCache.filter(post =>
                    (post.autor || '').toLowerCase().includes(texto) ||
                    (post.contenido || '').toLowerCase().includes(texto)
                );

                renderizarFeed(resultados);
            });

            inputBusqueda.focus();
        });
    }

    // ==========================================
    // 6. MÓDULO DE PERFIL DEL USUARIO
    // ==========================================

    const modalPerfil = document.getElementById('modal-perfil');
    const btnAbrirPerfil = document.getElementById('btn-abrir-perfil');
    const btnCerrarPerfil = document.getElementById('btn-cerrar-perfil');

    const formPerfil = document.getElementById('form-perfil');

    const perfilNombre = document.getElementById('perfil-nombre');
    const perfilCorreo = document.getElementById('perfil-correo');
    const perfilDescripcion = document.getElementById('perfil-descripcion');

    const mensajePerfil = document.getElementById('mensaje-perfil');

    // Abrir perfil y recuperar los datos guardados
    if (btnAbrirPerfil && modalPerfil) {
        btnAbrirPerfil.addEventListener('click', async (e) => {
            e.preventDefault();

            modalPerfil.classList.remove('hidden');

            try {
                const perfilGuardado = await obtenerPerfil();

                if (perfilGuardado) {
                    perfilNombre.value = perfilGuardado.nombre || '';
                    perfilCorreo.value = perfilGuardado.correo || '';
                    perfilDescripcion.value = perfilGuardado.descripcion || '';

                    console.log('[Perfil] Datos recuperados:', perfilGuardado);
                } else {
                    console.log('[Perfil] Todavía no hay un perfil guardado.');
                }

            } catch (error) {
                console.error('[Perfil] Error al recuperar los datos:', error);
            }

            if (mensajePerfil) {
                mensajePerfil.textContent = '';
                mensajePerfil.classList.add('hidden');
            }
        });
    }

    // Cerrar perfil
    if (btnCerrarPerfil && modalPerfil) {
        btnCerrarPerfil.addEventListener('click', () => {
            modalPerfil.classList.add('hidden');
        });
    }

    // Cerrar perfil al hacer clic fuera del formulario
    if (modalPerfil) {
        modalPerfil.addEventListener('click', (e) => {
            if (e.target === modalPerfil) {
                modalPerfil.classList.add('hidden');
            }
        });
    }

    // Guardar perfil en IndexedDB y sincronizar con Firestore
    if (formPerfil) {
        formPerfil.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log('[Perfil] Submit detectado');

            const perfil = {
                nombre: perfilNombre.value.trim(),
                correo: perfilCorreo.value.trim(),
                descripcion: perfilDescripcion.value.trim()
            };

            // 1. Guardar en IndexedDB (registro usuario_activo)
            try {
                await guardarPerfil(perfil);
                console.log('[Perfil] Guardado en IndexedDB como usuario_activo');

                if (mensajePerfil) {
                    mensajePerfil.textContent = 'Perfil guardado correctamente.';
                    mensajePerfil.classList.remove('hidden');
                }
            } catch (error) {
                console.error('[Perfil] Error al guardar en IndexedDB:', error);

                if (mensajePerfil) {
                    mensajePerfil.textContent = 'No se pudo guardar el perfil.';
                    mensajePerfil.classList.remove('hidden');
                }
                return;
            }

            // 2. Sincronizar con Firestore (colección perfiles)
            if (typeof dbFirestore !== 'undefined') {
                try {
                    await dbFirestore.collection('perfiles').doc('usuario_activo').set({
                        nombre: perfil.nombre,
                        correo: perfil.correo,
                        descripcion: perfil.descripcion,
                        fecha: firebase.firestore.FieldValue.serverTimestamp()
                    }, { merge: true });

                    console.log('[Perfil] Sincronizado en Firestore (perfiles/usuario_activo)');
                } catch (error) {
                    console.error('[Perfil] Error al sincronizar con Firestore:', error);
                }
            } else {
                console.warn('[Perfil] dbFirestore no está definido');
            }
        });
    }

    // ==========================================
    // 7. APERTURA Y CIERRE DEL MODAL DE PUBLICACIÓN
    // ==========================================

    if (btnNuevoPost && modalPost) {
        btnNuevoPost.addEventListener('click', () => {
            modalPost.classList.remove('hidden');
            inputAutor.focus();
        });
    }

    if (btnCerrarModal && modalPost) {
        btnCerrarModal.addEventListener('click', () => {
            modalPost.classList.add('hidden');
        });
    }

    if (modalPost) {
        modalPost.addEventListener('click', (e) => {
            if (e.target === modalPost) {
                modalPost.classList.add('hidden');
            }
        });
    }

    // ==========================================
    // 8. BOTÓN SUPERIOR PARA SINCRONIZAR
    // ==========================================

    if (btnSyncManual) {
        btnSyncManual.addEventListener('click', async () => {
            if ('serviceWorker' in navigator && 'SyncManager' in window) {
                try {
                    const swReg = await navigator.serviceWorker.ready;
                    await swReg.sync.register('sync-firebase-posts');
                    alert('Sincronización en segundo plano solicitada.');
                } catch (error) {
                    console.error('[Sync] Error al solicitar sincronización:', error);
                    await cargarDesdeIndexedDB();
                }
            } else {
                await cargarDesdeIndexedDB();
            }
        });
    }

    // ==========================================
    // 9. CARGAR CONTENIDO LOCAL AL INICIAR
    // ==========================================

    cargarDesdeIndexedDB();

    // ==========================================
    // 10. PUBLICAR CON ESTRATEGIA OFFLINE-FIRST
    // ==========================================

    if (formTest) {
        formTest.addEventListener('submit', async (e) => {
            e.preventDefault();

            const autor = inputAutor.value.trim();
            const mensaje = inputMensaje.value.trim();

            if (!autor || !mensaje) return;

            btnGuardar.disabled = true;
            btnGuardar.innerHTML =
                '<i class="fa-solid fa-spinner fa-spin mr-2"></i> Publicando...';

            const ahora = new Date();
            const postId = 'local-' + Date.now();

            const postLocal = {
                id: postId,
                autor: autor,
                contenido: mensaje,
                tiempo: ahora.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit'
                }),
                timestamp: ahora.getTime(),
                pendienteSync: true
            };

            const postParaCola = {
                id: postId,
                autor: autor,
                contenido: mensaje,
                fecha: ahora.toISOString()
            };

            try {
                await guardarPost(postLocal);
                await guardarEnColaSync(postParaCola);
                await cargarDesdeIndexedDB();

                inputMensaje.value = '';
                modalPost.classList.add('hidden');

                if (navigator.onLine && typeof dbFirestore !== 'undefined') {
                    const envioFirestore = dbFirestore.collection('posts').add({
                        autor: autor,
                        contenido: mensaje,
                        fecha: firebase.firestore.FieldValue.serverTimestamp()
                    });

                    const timeoutRed = new Promise((_, reject) =>
                        setTimeout(
                            () => reject(new Error('Timeout de red: sin acceso real a internet')),
                            3000
                        )
                    );

                    await Promise.race([envioFirestore, timeoutRed]);

                    await eliminarPost(postId);
                    await eliminarDeColaSync(postId);

                    console.log('[App] Publicado online con éxito.');

                } else {
                    throw new Error('Navegador en modo offline');
                }

            } catch (error) {
                console.warn(
                    '[App] Sin conexión real. Dejando en cola sync-posts:',
                    error.message
                );

                if ('serviceWorker' in navigator && 'SyncManager' in window) {
                    try {
                        const swReg = await navigator.serviceWorker.ready;
                        await swReg.sync.register('sync-firebase-posts');
                    } catch (syncError) {
                        console.error('[App] Error al registrar Background Sync:', syncError);
                    }
                }

            } finally {
                btnGuardar.disabled = false;
                btnGuardar.innerHTML =
                    '<i class="fa-solid fa-paper-plane mr-2"></i> Publicar Mensaje';
            }
        });
    }

    // ==========================================
    // 11. ESCUCHA EN TIEMPO REAL DE CLOUD FIRESTORE
    // ==========================================

    function activarEscuchaEnTiempoReal() {
        if (typeof dbFirestore === 'undefined') return;

        dbFirestore.collection('posts')
            .orderBy('fecha', 'desc')
            .onSnapshot(async (snapshot) => {

                if (snapshot.empty && !navigator.onLine) return;

                const postsNube = [];

                for (const doc of snapshot.docs) {
                    const data = doc.data();

                    let fechaTexto = 'Reciente';
                    let timestampMs = Date.now();

                    if (data.fecha && data.fecha.toDate) {
                        const dateObj = data.fecha.toDate();

                        fechaTexto = dateObj.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                        });

                        timestampMs = dateObj.getTime();
                    }

                    postsNube.push({
                        id: doc.id,
                        autor: data.autor || 'Anónimo',
                        contenido: data.contenido,
                        tiempo: fechaTexto,
                        timestamp: timestampMs,
                        pendienteSync: false
                    });
                }

                // Conservar publicaciones pendientes de sincronización
                const pendientes = await obtenerColaSync();

                const postsPendientesFormateados = pendientes.map(p => ({
                    id: p.id,
                    autor: p.autor,
                    contenido: p.contenido,
                    tiempo: new Date(p.fecha).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                    }),
                    timestamp: new Date(p.fecha).getTime(),
                    pendienteSync: true
                }));

                const feedCompleto = [
                    ...postsPendientesFormateados,
                    ...postsNube
                ];

                feedCompleto.sort(
                    (a, b) => (b.timestamp || 0) - (a.timestamp || 0)
                );

                await limpiarPostsLocales();

                for (const item of feedCompleto) {
                    await guardarPost(item);
                }

                postsCache = feedCompleto;

                // Conservar el filtro si hay una búsqueda activa
                if (inputBusqueda && inputBusqueda.value.trim()) {
                    const texto = inputBusqueda.value.toLowerCase().trim();

                    const resultados = postsCache.filter(post =>
                        (post.autor || '').toLowerCase().includes(texto) ||
                        (post.contenido || '').toLowerCase().includes(texto)
                    );

                    renderizarFeed(resultados);
                } else {
                    renderizarFeed(postsCache);
                }

            }, (error) => {
                console.warn(
                    '[Firestore] Modo offline o error de lectura, usando IndexedDB:',
                    error
                );

                cargarDesdeIndexedDB();
            });
    }

    activarEscuchaEnTiempoReal();
});