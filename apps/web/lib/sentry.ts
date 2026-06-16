let SentryModule: typeof import("@sentry/nextjs") | null = null;

async function getSentry() {
  if (SentryModule) return SentryModule;
  try {
    SentryModule = await import("@sentry/nextjs");
    return SentryModule;
  } catch {
    return null;
  }
}

export async function captureError(error: unknown, context?: Record<string, unknown>) {
  const s = await getSentry();
  if (s) {
    s.captureException(error, { extra: context });
  } else if (process.env.NODE_ENV === "production") {
    console.error("[PROD ERROR]", error, context);
  }
}

export async function setSentryUser(user: { id: string; email?: string; role?: string }) {
  const s = await getSentry();
  if (s?.setUser) {
    s.setUser({ id: user.id, email: user.email, role: user.role });
  }
}

export async function addSentryBreadcrumb(message: string, category?: string) {
  const s = await getSentry();
  if (s?.addBreadcrumb) {
    s.addBreadcrumb({ message, category, level: "info" });
  }
}
