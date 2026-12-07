import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/21-22-1-2/",
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;

          if (id.includes("react") || id.includes("react-dom")) {
            return "react-vendor";
          }

          if (id.includes("@supabase") || id.includes("@verdent")) {
            return "data-vendor";
          }

          if (id.includes("@google/generative-ai")) {
            return "ai-vendor";
          }

          if (id.includes("lucide-react")) {
            return "icon-vendor";
          }

          return "vendor";
        },
      },
    },
  },
});
