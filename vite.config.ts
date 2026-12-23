import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    reactRouter(),
    tsconfigPaths(),
  ],
  optimizeDeps: {
    // Las rutas cargan estas dependencias de forma diferida; preoptimizarlas
    // evita un re-óptimizado en caliente y errores 504 "Outdated Optimize Dep"
    // al entrar por primera vez a /admin en desarrollo.
    include: [
      "@supabase/ssr",
      "libphonenumber-js",
      "libphonenumber-js/examples.mobile.json",
      "lucide-react",
      "qrcode",
    ],
  },
  server: {
    watch: {
      // El build de producción reemplaza esta carpeta; no debe reiniciar el dev server.
      ignored: ["**/build/**"],
    },
  },
});
