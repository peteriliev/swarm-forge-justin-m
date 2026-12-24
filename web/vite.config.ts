import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: process.env.VITEST ? [] : [reactRouter()],
  test: {
    environment: "node",
    include: ["tests/domain/**/*.test.ts"],
  },
});
