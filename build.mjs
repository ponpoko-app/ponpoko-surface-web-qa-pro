import { buildSurface } from "@ponpoko-app/surface-sdk/build";

await buildSurface({
  backends: ["backend/backend.ts"],
  styles: ["tokens", "components"],
  pages: [
    { id: "studio", html: "pages/studio/index.html", entry: "pages/studio/main.ts" },
    { id: "history", html: "pages/history/index.html", entry: "pages/history/main.ts" },
    { id: "reports", html: "pages/reports/index.html", entry: "pages/reports/main.ts" },
  ],
});
