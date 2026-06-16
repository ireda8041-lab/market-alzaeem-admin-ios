import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

process.env.JWT_ACCESS_SECRET = "test_access_secret_do_not_use_in_production";
process.env.JWT_REFRESH_SECRET = "test_refresh_secret_do_not_use_in_production";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/market_alzaeem_test";
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
// NODE_ENV is set by vitest automatically

afterEach(() => {
  cleanup();
});

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => ({
    set: vi.fn(),
    get: vi.fn(() => undefined),
  })),
}));

vi.mock("next/script", () => ({
  default: ({ children, ...props }: Record<string, unknown>) => null,
}));

vi.mock("next/link", () => ({
  default: ({ children, href, ...props }: Record<string, unknown>) => {
    const React = require("react");
    return React.createElement("a", { href: String(href), ...props }, children);
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(() => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
  })),
  usePathname: vi.fn(() => "/"),
  useSearchParams: vi.fn(() => new URLSearchParams()),
  useParams: vi.fn(() => ({})),
}));
