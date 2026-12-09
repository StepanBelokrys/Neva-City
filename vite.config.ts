import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/Neva-City/",
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1600 },
});
