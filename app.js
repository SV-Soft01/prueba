// ============================================================
//  CONFIGURACIÓN DE FIREBASE
//  Reemplaza estos valores con los de tu proyecto de Firebase
//  (Consola Firebase > Configuración del proyecto > Tus apps)
// ============================================================
const firebaseConfig = {
  apiKey: "AIzaSyAPP2s1FyFxy-z71ZYf9mCvqSbGqS6yrbA", // <-- Pega aquí tu API key
  authDomain: "prueba-pwa-abde1.firebaseapp.com",
  projectId: "prueba-pwa-abde1",
  storageBucket: "prueba-pwa-abde1.firebasestorage.app",
  messagingSenderId: "1094295888805",
  appId: "1:1094295888805:web:de58a53aedb159e75dbe4c",
  measurementId: "G-P1P7MN3G1F"
};

// Clave VAPID pública (Consola Firebase > Cloud Messaging > Certificados push web)
const VAPID_KEY = "BMSX1zSa72mTb5TMKXzFIOa6fxoDAC427BWfgdBQPVRGTwWBvuSrEBqs3iS0KFXWFGk_zPXTmDMLW1ZkEPHCThM";

// ============================================================
//  ELEMENTOS DEL DOM
// ============================================================
const enableBtn = document.getElementById("enableBtn");
const copyBtn = document.getElementById("copyBtn");
const tokenBox = document.getElementById("tokenBox");
const tokenArea = document.getElementById("tokenArea");
const statusEl = document.getElementById("status");
const statusText = document.getElementById("statusText");
const installHint = document.getElementById("installHint");

let messaging = null;
let swRegistration = null;

// ============================================================
//  UTILIDADES DE ESTADO
// ============================================================
function setStatus(message, type) {
  statusText.textContent = message;
  statusEl.className = "status";
  if (type === "ok") statusEl.classList.add("status--ok");
  else if (type === "err") statusEl.classList.add("status--err");
  else statusEl.classList.add("status--idle");
}

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

// ============================================================
//  REGISTRO DEL SERVICE WORKER
// ============================================================
async function registerServiceWorkers() {
  if (!("serviceWorker" in navigator)) {
    setStatus("Tu navegador no soporta Service Workers.", "err");
    return false;
  }

  try {
    // SW general de la PWA (offline / instalación)
    await navigator.serviceWorker.register("service-worker.js");

    // SW específico de Firebase Messaging
    swRegistration = await navigator.serviceWorker.register(
      "firebase-messaging-sw.js"
    );

    return true;
  } catch (err) {
    console.error("[v0] Error registrando Service Worker:", err);
    setStatus("No se pudo registrar el Service Worker.", "err");
    return false;
  }
}

// ============================================================
//  INICIALIZAR FIREBASE
// ============================================================
function initFirebase() {
  try {
    firebase.initializeApp(firebaseConfig);
    messaging = firebase.messaging();

    // Mensajes recibidos con la app en primer plano
    messaging.onMessage((payload) => {
      console.log("[v0] Mensaje en primer plano:", payload);
      const title = (payload.notification && payload.notification.title) || "Notificación";
      const body = (payload.notification && payload.notification.body) || "";

      // Usar el Service Worker para mostrar la notificación.
      // new Notification() no funciona de forma fiable en móviles/PWA.
      if (Notification.permission === "granted" && swRegistration) {
        swRegistration.showNotification(title, {
          body,
          icon: "https://api.iconify.design/mdi:bell-ring.svg?color=%23ffffff&width=192&height=192",
          badge: "https://api.iconify.design/mdi:bell.svg?color=%23ffffff&width=96&height=96",
          tag: "msg-" + Date.now(),
          renotify: true,
          data: payload.data || {}
        });
      }
    });

    return true;
  } catch (err) {
    console.error("[v0] Error inicializando Firebase:", err);
    setStatus("Error al inicializar Firebase. Revisa tu configuración.", "err");
    return false;
  }
}

// ============================================================
//  SOLICITAR PERMISO Y OBTENER TOKEN
// ============================================================
async function enableNotifications() {
  enableBtn.disabled = true;
  setStatus("Solicitando permiso…", "idle");

  if (!("Notification" in window)) {
    setStatus("Este navegador no soporta notificaciones.", "err");
    enableBtn.disabled = false;
    return;
  }

  // iOS exige que la app esté instalada en pantalla de inicio
  if (isIOS() && !isStandalone()) {
    setStatus(
      "En iPhone debes instalar la app en la pantalla de inicio primero.",
      "err"
    );
    enableBtn.disabled = false;
    return;
  }

  try {
    const permission = await Notification.requestPermission();

    if (permission !== "granted") {
      setStatus("Permiso denegado. Actívalo en los ajustes del navegador.", "err");
      enableBtn.disabled = false;
      return;
    }

    setStatus("Obteniendo token FCM…", "idle");

    const token = await messaging.getToken({
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: swRegistration
    });

    if (token) {
      console.log("[v0] Token FCM obtenido:", token);
      tokenArea.value = token;
      tokenBox.classList.remove("hidden");
      setStatus("¡Notificaciones activadas correctamente!", "ok");
    } else {
      setStatus("No se obtuvo token. Revisa la clave VAPID.", "err");
    }
  } catch (err) {
    console.error("[v0] Error obteniendo token:", err);
    setStatus("Error obteniendo el token: " + err.message, "err");
  } finally {
    enableBtn.disabled = false;
  }
}

// ============================================================
//  COPIAR TOKEN
// ============================================================
async function copyToken() {
  const token = tokenArea.value;
  if (!token) return;

  try {
    await navigator.clipboard.writeText(token);
    copyBtn.textContent = "¡Copiado!";
    setTimeout(() => (copyBtn.textContent = "Copiar token"), 1500);
  } catch (err) {
    // Fallback para navegadores sin Clipboard API
    tokenArea.select();
    document.execCommand("copy");
    copyBtn.textContent = "¡Copiado!";
    setTimeout(() => (copyBtn.textContent = "Copiar token"), 1500);
  }
}

// ============================================================
//  INICIO
// ============================================================
async function init() {
  if (isIOS() && !isStandalone()) {
    installHint.textContent =
      "En iPhone: añade esta página a la pantalla de inicio para recibir notificaciones.";
  }

  const swOk = await registerServiceWorkers();
  if (!swOk) return;

  const fbOk = initFirebase();
  if (!fbOk) return;

  setStatus("Listo. Pulsa el botón para activar.", "idle");
}

enableBtn.addEventListener("click", enableNotifications);
copyBtn.addEventListener("click", copyToken);

window.addEventListener("load", init);
