import admin from "firebase-admin";

function getFirebaseAdmin() {
  if (admin.apps.length > 0) {
    return admin;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    console.warn("Firebase Admin SDK not configured. Notifications will be disabled.");
    return null;
  }

  admin.initializeApp({
    credential: admin.credential.cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });

  return admin;
}

export const firebaseAdmin = getFirebaseAdmin();

export async function sendPushNotification(
  tokens: string[],
  title: string,
  body: string,
  data?: Record<string, string>
) {
  if (!firebaseAdmin || tokens.length === 0) return;

  const message: admin.messaging.MulticastMessage = {
    tokens,
    data: {
      title,
      body,
      sound: "cash_register",
      priority: "high",
      ...data,
    },
    android: {
      priority: "high",
      notification: {
        sound: "cash_register",
        channelId: "orders",
        priority: "high" as const,
      },
    },
    apns: {
      payload: {
        aps: {
          sound: "cash_register.aiff",
          badge: 1,
          contentAvailable: true,
        },
      },
    },
  };

  try {
    const response = await firebaseAdmin.messaging().sendEachForMulticast(message);

    if (response.failureCount > 0) {
      const failedTokens: string[] = [];
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          failedTokens.push(tokens[idx]);
        }
      });

      if (failedTokens.length > 0) {
        const { prisma } = await import("./prisma");
        await prisma.fcmToken.deleteMany({
          where: { token: { in: failedTokens } },
        });
      }
    }
  } catch (error) {
    console.error("Error sending push notification:", error);
  }
}
