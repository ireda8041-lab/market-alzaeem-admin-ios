import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./jest.setup.ts"],
    include: [
      "src/__tests__/**/*.test.{ts,tsx}",
      "__tests__/**/*.test.{ts,tsx}",
      "app/**/__tests__/**/*.test.{ts,tsx}",
    ],
    exclude: [
      "src/__tests__/api/routes.test.ts",
      "node_modules",
      ".next",
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html", "lcov"],
      include: [
        "lib/**/*.ts",
        "app/api/**/route.ts",
        "app/**/*.tsx",
      ],
      exclude: [
        "node_modules",
        ".next",
      "src/__tests__/api",
      "__tests__",
    ],
    thresholds: {
        lines: 60,
        functions: 60,
        branches: 50,
        statements: 60,
      },
    },
    testTimeout: 30000,
    hookTimeout: 30000,
    env: {
      NODE_ENV: "test",
      JWT_ACCESS_SECRET: "test_access_secret_do_not_use_in_production",
      JWT_REFRESH_SECRET: "test_refresh_secret_do_not_use_in_production",
      DATABASE_URL: "postgresql://test:test@localhost:5432/market_alzaeem_test",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
      UPLOAD_PROVIDER: "local",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
    },
  },
});
