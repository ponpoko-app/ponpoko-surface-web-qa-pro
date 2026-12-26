import { cp, rm } from "node:fs/promises";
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

// surface-sdk 1.8.0 writes to dist/, while current Ponpoko verifies .ponpoko-build/.
await rm(".ponpoko-build", { recursive: true, force: true });
await cp("dist", ".ponpoko-build", { recursive: true, verbatimSymlinks: true });
