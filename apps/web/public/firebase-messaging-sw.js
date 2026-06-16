importScripts("https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyCbU3J1wmG2q8NIsgRGKHR_Bo5NCh5n09s",
  projectId: "market-alzaeem",
  messagingSenderId: "587340245074",
  appId: "1:587340245074:web:b12c935e43d9b56c093a4a",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage(function (payload) {
  console.log("[firebase-messaging-sw] Background message:", payload);
  const { title, body, ...rest } = payload.data || {};
  const notificationTitle = title || "إشعار جديد";
  const notificationOptions = {
    body: body || "",
    icon: "/icon.svg",
    badge: "/icon.svg",
    data: rest,
    vibrate: [200, 100, 200],
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener("notificationclick", function (event) {
  const urlToOpen = new URL("/dashboard/orders", self.location.origin);
  event.notification.close();
  event.waitUntil(clients.openWindow(urlToOpen.toString()));
});
