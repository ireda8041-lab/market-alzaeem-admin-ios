const REQUIRED_VARS = ["DATABASE_URL", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET"];

const WARN_VARS = ["NEXT_PUBLIC_APP_URL", "FIREBASE_PROJECT_ID"];

let validated = false;

export function validateEnv(): { missing: string[]; warnings: string[] } {
  if (validated) return { missing: [], warnings: [] };
  validated = true;

  const missing = REQUIRED_VARS.filter((v) => !process.env[v]);
  const warnings = WARN_VARS.filter((v) => !process.env[v]);

  if (missing.length > 0) {
    console.warn(`[Env] Missing required variables: ${missing.join(", ")}`);
  }
  if (warnings.length > 0) {
    console.warn(`[Env] Missing optional variables: ${warnings.join(", ")}`);
  }

  return { missing, warnings };
}

export function isProductionReady(): boolean {
  const { missing } = validateEnv();
  return missing.length === 0;
}

if (typeof process !== "undefined" && process.env.NODE_ENV !== "test") {
  validateEnv();
}
