import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
        // Keep Vite dev/HMR pointed at the TypeScript source files when JS mirrors
        // also exist in src for distribution or tooling compatibility.
        extensions: [".tsx", ".ts", ".jsx", ".js", ".mjs", ".json"],
    },
    server: {
        port: 3000,
    },
    preview: {
        port: 4173,
    },
});
