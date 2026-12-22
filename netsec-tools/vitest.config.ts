// Kept apart from vite.config.ts, so the tests run in plain Node without the Cloudflare plugin.
import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["tests/**/*.test.ts"] } });
