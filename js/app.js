// js/app.js - Registro de la tarea de sincronización
document.getElementById('form-post')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const contenido = document.getElementById('input-contenido').value;
    if (!contenido.trim()) return;

    const nuevoPost = {
        id: Date.now().toString(),
        autor: 'Estudiante PWA',
        contenido: contenido,
        fecha: new Date().toLocaleTimeString()
    };

    // 1. Guardamos localmente en el feed para actualización visual inmediata
    await guardarPost(nuevoPost);
    await cargarYRenderizarPosts();
    document.getElementById('form-post').reset();

    // 2. Verificamos soporte de Background Sync y Service Worker
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
        try {
            const registration = await navigator.serviceWorker.ready;
            // Guardamos en la cola temporal de IndexedDB
            await guardarPostSincronizacion(nuevoPost);
            // Registramos la etiqueta de sincronización
            await registration.sync.register('sync-nuevos-posts');
            console.log('[App] Tarea de Background Sync registrada con éxito.');
        } catch (error) {
            console.warn('[App] Error al registrar Sync, intentando envío normal:', error);
            enviarAlServidor(nuevoPost);
        }
    } else {
        // Fallback para navegadores que no soportan SyncManager
        enviarAlServidor(nuevoPost);
    }
});

async function enviarAlServidor(post) {
    // Simulación de envío a un endpoint backend o API REST externa
    console.log('[API] Enviando post al servidor en tiempo real:', post);
}