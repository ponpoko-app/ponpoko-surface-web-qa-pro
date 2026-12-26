# Web QA Pro

Edit `index.html`, `surface.css`, and `main.ts` (plus cohesive modules) for the requested workflow.
`main.ts` calls `mountSurface(setup)` from `@ponpoko-app/surface-sdk`. It wires tooltips, the
`#host-banner` error surface, `data-pp-ready`, the Host client, theme binding, storage and
`pagehide` cleanup, and it never short-circuits on `window.parent === window`. `setup` receives
`{ host, storage, layout, showBanner, clearBanner, signal }`; `host` is `null` when the Host client cannot
be created (`stale_view` / `host_unavailable`) and `storage` then falls back to a local adapter.

- `build.mjs` bundles `main.ts`, copies `surface.css` automatically, and ships SDK `tokens` and `components` stylesheets (`sdk-tokens.css`, `sdk-components.css`). `mountSurface` binds the theme so `--pp-*` roles inherit the active Host palette and typography automatically. Other static files can be listed under `assets` in `build.mjs`.
- SDK primitives available out of the box: `.pp-shell`, `.pp-topbar`, `.pp-split`, `.pp-grid`, `.pp-stack`, `.pp-row`, `.pp-panel`, `.pp-card`, `.pp-list`, `.pp-list-item`, `.pp-stat`, `.pp-badge`, `.pp-chip`, `.pp-segmented`, `.pp-banner`, `.pp-toast`, `.pp-toast-stack`, `.pp-empty`, `.pp-table`, `dialog.pp-dialog`, `.pp-kbd`, `.pp-progress`, `.pp-skeleton`, `.pp-button`, `.pp-input`, `.pp-icon-button`, `.pp-num`.
- Keep the single navigation contribution in `surface.json`. Its icon is a PNG that ships in the bundle: write the file (for example `assets/icon.png`) and point at it with `"icon": "assets/icon.png"`. Leave `icon` out to use the Host's own default mark. An icon is at most 32 KB and 256×256 pixels, and a name, an SVG or a path outside the bundle is refused by both `check` and the Host install. To add Host AI later, declare `requires.ai`, copy the running Host schema from `@host/ai-contract.json` into source and add `ai-requests.json` with safe samples for your workflow.
- `package.json` already configures `"test": "bun test"`. Write real `*.test.ts` unit tests covering the core state, calculations, persistence, and edge cases.
- Run `bun install --frozen-lockfile --ignore-scripts` and `bun run build`.
  The SDK tarball under `vendor/` is part of the source. Keep it with `bun.lock`.
  Run `bun add` explicitly when adding dependencies. Local builds use Bun.
- Run `npx ponpoko-surface check dist` for the offline bundle check.
- Install `dist/` with `install_surface` (or `build_surface(install: true)`) and inspect the open surface.
  Include `dist/ponpoko-sdk-license.txt` when distributing the bundle.
  Keep `node_modules/` and `dist/` out of source control.

Cmd/Ctrl+K opens the Host surface switcher. Cmd/Ctrl+0 toggles Home and Studio. Cmd/Ctrl+1–9 selects a Host favorite.
Use Cmd/Ctrl+Alt+1–9 for local tabs. The desktop captures its reserved shortcuts
while a surface input has focus.

Use `host.call(namespace, operation, payload)` for the typed broker,
`host.onPalette`, `host.onDrop` and `host.onEvent` for pushes and
`host.workEvents(id, { signal })` for the work cursor. Use `createSurfaceStorage(host)`
from the SDK's `/storage` module (`get`, `set`, `remove`, `getJson`, `setJson`)
for small values that should follow the Host's backup and restore path. Keep the draft until the write succeeds.

SDK v1.7.0 helpers:
- `@ponpoko-app/surface-sdk`: `mountSurface`, `host.pickFolder()`, `host.pickFile()`, `host.saveFile()`, `runHostAi`, `parseAiJson`, `extractAiText`
- `@ponpoko-app/surface-sdk/ui`: `bindAppLayout`, `openDialog`, `confirmDialog`, `createToastManager`, `escapeHtml`, `errorMessage`
- `@ponpoko-app/surface-sdk/storage`: `createSurfaceStorage`, `createJsonStore`

- `mountSurface(setup, options?)` — startup, banner, ready state, theme, storage and cleanup.
- `createJsonStore(storage, key, { fallback, validate? })` from `@ponpoko-app/surface-sdk/storage` — serialized durable JSON (`load`, `save`, `update`, `clear`).
- `runHostAi(hostOrAi, request, { signal, pollMs, onStatus })`, `extractAiText(receipt)`, `parseAiJson(text)` — Host AI polling through `queued`/`running` to a terminal receipt.
- `getSurfaceDataDir`, `scanLocalFolder`, `safeWriteExport` from `@ponpoko-app/surface-sdk/backend` for bounded local folder reads and atomic exports.

## AI setup for this workflow

`ai-requests.json` holds editable fixtures for the offline build and setup
checks. Media values marked `scaffold_sample` stand in for user-selected inputs.
Build the actual request from the surface's current workflow and call this
helper after `host.ready()`. Each check uses the request's own input and output
capabilities.

```ts
import type { SurfaceClient } from "@ponpoko-app/surface-sdk";
import type { InferenceRequest } from "@ponpoko-app/surface-sdk/ai";
import { setStatus } from "@ponpoko-app/surface-sdk/ui";

async function checkAiSetup(host: Pick<SurfaceClient, "ai">, request: InferenceRequest, status: HTMLElement) {
  try {
    const checked = await host.ai.validate(request, true);
    const setup = checked.setup;
    if (setup?.status === "ready") {
      setStatus(status, "success", "AI setup is ready.");
      return true;
    }
    const io = request.io;
    const detail = setup?.status === "setup_required" ? setup.error.message : "Setup could not be confirmed.";
    setStatus(status, "error", `AI for ${io.inputs.join(" + ")} → ${io.outputs.join(" + ")}: ${detail}`);
  } catch (error) {
    setStatus(status, "error", error instanceof Error ? error.message : "AI setup check failed.");
  }
  return false;
}
```

The check uses the Host's cached model setup and makes no provider call. Start
inference from an explicit user action with its own budget and real input.
Keep ordinary controls usable while AI setup is incomplete. Edit or add
fixtures as the workflow changes. Host capability matching uses the actual
invocation, including an IO combination added after scaffolding.
