
// js/app.js - Práctica Firebase Firestore

document.addEventListener('DOMContentLoaded', () => {

    const formulario = document.getElementById('form-firestore-test');
    const inputAutor = document.getElementById('input-autor');
    const inputMensaje = document.getElementById('input-mensaje');
    const feed = document.getElementById('feed');

    // Elementos del modal de publicaciones
    const btnNuevoPost = document.getElementById('btn-nuevo-post');
    const btnCerrarModal = document.getElementById('btn-cerrar-modal');
    const modalPost = document.getElementById('modal-post');

    // Abrir modal al presionar el lápiz
    btnNuevoPost?.addEventListener('click', () => {
        modalPost?.classList.remove('hidden');
    });

    // Cerrar modal
    btnCerrarModal?.addEventListener('click', () => {
        modalPost?.classList.add('hidden');
    });


    // Verificamos que los elementos existan
    if (!formulario || !inputAutor || !inputMensaje || !feed) {
        console.error('[App] No se encontraron los elementos del formulario o feed.');
        return;
    }

    // Verificamos la conexión con Firestore
    if (typeof dbFirestore === 'undefined') {
        console.error('[Firebase] No se encontró dbFirestore. Revisa firebase-config.js');
        feed.textContent = 'No se pudo conectar con Firebase.';
        return;
    }

    // Cargar publicaciones al iniciar la aplicación
    cargarPublicaciones();

    // Guardar una nueva publicación
    formulario.addEventListener('submit', async (e) => {
        e.preventDefault();

        const autor = inputAutor.value.trim();
        const mensaje = inputMensaje.value.trim();

        if (!autor || !mensaje) {
            alert('Completa todos los campos.');
            return;
        }

        const nuevoPost = {
            autor: autor,
            mensaje: mensaje,
            fecha: firebase.firestore.FieldValue.serverTimestamp()
        };

        try {
            // Guardar documento en Firestore
            await dbFirestore.collection('posts').add(nuevoPost);

            console.log('[Firebase] Publicación guardada correctamente.');

            formulario.reset();

            // Actualizar el feed
            await cargarPublicaciones();

            // Cerrar modal si existe el botón de cierre
            const modal = document.getElementById('modal-post');
            if (modal) {
                modal.classList.add('hidden');
            }

        } catch (error) {
            console.error('[Firebase] Error al guardar publicación:', error);
            alert('No se pudo guardar la publicación.');
        }
    });

    // Recuperar publicaciones desde Firestore
    async function cargarPublicaciones() {

        feed.innerHTML = '<p class="text-center p-4">Cargando publicaciones...</p>';

        try {
            const resultado = await dbFirestore
                .collection('posts')
                .orderBy('fecha', 'desc')
                .get();

            feed.innerHTML = '';

            if (resultado.empty) {
                feed.innerHTML = `
                    <p class="text-center text-gray-500 p-4">
                        Todavía no hay publicaciones. ¡Sé el primero en publicar!
                    </p>
                `;
                return;
            }

            resultado.forEach((documento) => {

                const post = documento.data();

                const tarjeta = document.createElement('article');

                tarjeta.className =
                    'bg-white rounded-xl shadow-md p-5 mb-4 border border-gray-100';

                const encabezado = document.createElement('div');
                encabezado.className = 'flex items-center gap-3 mb-3';

                const avatar = document.createElement('div');
                avatar.className =
                    'w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold';

                avatar.textContent = (post.autor || 'U').charAt(0).toUpperCase();

                const datosAutor = document.createElement('div');

                const nombre = document.createElement('h3');
                nombre.className = 'font-semibold text-gray-800';
                nombre.textContent = post.autor || 'Usuario';

                const fecha = document.createElement('p');
                fecha.className = 'text-xs text-gray-500';

                if (post.fecha && typeof post.fecha.toDate === 'function') {
                    fecha.textContent = post.fecha.toDate().toLocaleString('es-MX');
                } else {
                    fecha.textContent = 'Fecha no disponible';
                }

                datosAutor.appendChild(nombre);
                datosAutor.appendChild(fecha);

                encabezado.appendChild(avatar);
                encabezado.appendChild(datosAutor);

                const contenido = document.createElement('p');
                contenido.className = 'text-gray-700 whitespace-pre-wrap';
                contenido.textContent = post.mensaje || post.contenido || '';

                tarjeta.appendChild(encabezado);
                tarjeta.appendChild(contenido);

                feed.appendChild(tarjeta);
            });

            console.log('[Firebase] Publicaciones cargadas:', resultado.size);

        } catch (error) {
            console.error('[Firebase] Error al recuperar publicaciones:', error);
            feed.innerHTML = `
                <p class="text-center text-red-500 p-4">
                    No se pudieron cargar las publicaciones.
                </p>
            `;
        }
    }

});
