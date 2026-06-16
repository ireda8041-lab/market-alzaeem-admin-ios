"use client";
import { useEffect } from "react";

export default function FirebaseMessaging() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/firebase-messaging-sw.js").catch(() => {});

    if (Notification.permission === "granted") {
      loadFirebaseSdk();
    }
  }, []);

  function loadFirebaseSdk() {
    const script = document.createElement("script");
    script.src = "https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js";
    script.onload = () => {
      const msgScript = document.createElement("script");
      msgScript.src = "https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js";
      msgScript.onload = () => requestFcmToken();
      document.head.appendChild(msgScript);
    };
    document.head.appendChild(script);
  }

  async function requestFcmToken() {
    try {
      const fb = (window as any).firebase;
      if (!fb) return;

      const vapidKey = process.env.NEXT_PUBLIC_FCM_VAPID_KEY;
      if (!vapidKey) return;

      fb.initializeApp({
        apiKey: "AIzaSyCbU3J1wmG2q8NIsgRGKHR_Bo5NCh5n09s",
        projectId: "market-alzaeem",
        messagingSenderId: "587340245074",
        appId: "1:587340245074:web:b12c935e43d9b56c093a4a",
      });

      const messaging = fb.messaging();
      const currentToken = await messaging.getToken({ vapidKey });
      if (currentToken) {
        const savedToken = localStorage.getItem("fcm_token");
        if (savedToken !== currentToken) {
          const res = await fetch("/api/auth/fcm-token", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: currentToken, platform: "web", appType: "customer" }),
          });
          if (res.ok) localStorage.setItem("fcm_token", currentToken);
        }
      }
    } catch (e) {
      console.warn("FCM token error:", e);
    }
  }

  return null;
}
