import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  publicDir: false,
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: {
    outDir: ["store", "ledger"].includes(mode) ? "output/" + mode : "output/portable",
    rollupOptions: { input: ["store", "ledger"].includes(mode) ? "examples/" + mode + ".html" : "examples/library.html" },
  },
}));
