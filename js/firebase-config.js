
 // js/firebase-config.js

// 1. Configuración de Firebase
const firebaseConfig = {
    apiKey: "AIzaSyCUqxh1Y49r-xdGswzUvJL-imdrItU2MvQ",
    authDomain: "devconnect-pwa-909dd.firebaseapp.com",
    projectId: "devconnect-pwa-909dd",
    storageBucket: "devconnect-pwa-909dd.firebasestorage.app",
    messagingSenderId: "179701561315",
    appId: "1:179701561315:web:f9e21be7c80fcbfdf652d6",
    measurementId: "G-G8JBPBH43M"
  };


// 2. Inicializamos Firebase
firebase.initializeApp(firebaseConfig);

// 3. Obtenemos Firestore
const dbFirestore = firebase.firestore();

// 4. Mensaje de confirmación
console.log('[Firebase] SDK conectado e inicializado correctamente.');
