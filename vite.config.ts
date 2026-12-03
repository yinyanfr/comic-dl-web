import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [reactRouter()],
  // Include the UI dependencies before the first browser request. Discovering
  // them during hydration invalidates the React entry modules on a cold cache.
  optimizeDeps: {
    include: ["@mantine/core", "@mantine/hooks"],
  },
});
