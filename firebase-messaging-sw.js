// Service Worker de Firebase Cloud Messaging
// Maneja las notificaciones cuando la app está en segundo plano o cerrada.

importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

// ============================================================
//  Debe coincidir EXACTAMENTE con la config de app.js
// ============================================================
firebase.initializeApp({
  apiKey: "AIzaSyAPP2s1FyFxy-z71ZYf9mCvqSbGqS6yrbA", // <-- Pega aquí la MISMA API key que en app.js
  authDomain: "prueba-pwa-abde1.firebaseapp.com",
  projectId: "prueba-pwa-abde1",
  storageBucket: "prueba-pwa-abde1.firebasestorage.app",
  messagingSenderId: "1094295888805",
  appId: "1:1094295888805:web:de58a53aedb159e75dbe4c",
  measurementId: "G-P1P7MN3G1F"
});

const messaging = firebase.messaging();

// Notificaciones recibidas en segundo plano
messaging.onBackgroundMessage((payload) => {
  console.log("[v0] Mensaje en segundo plano:", payload);

  const title = (payload.notification && payload.notification.title) || "Notificación";
  const options = {
    body: (payload.notification && payload.notification.body) || "",
    icon: "https://api.iconify.design/mdi:bell-ring.svg?color=%23ffffff&width=192&height=192",
    badge: "https://api.iconify.design/mdi:bell.svg?color=%23ffffff&width=96&height=96",
    // tag único + renotify: evita que el sistema colapse/silencie
    // notificaciones idénticas. Cada prueba aparece como nueva.
    tag: "msg-" + Date.now(),
    renotify: true,
    data: payload.data || {}
  };

  self.registration.showNotification(title, options);
});

// Al tocar la notificación, abre/enfoca la app
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow("./index.html");
    })
  );
});
