import { initSurfaceTooltips } from "@ponpoko-app/surface-sdk/ui";
import type { Api } from "../api";
import {
  activeFindings,
  formatDateTime,
  formatMs,
  profileStatus,
  viewportOf,
  VIEWPORTS,
} from "../model";
import { esc, groupedFindings, networkRow, pageRow, profileRow } from "../view";
import { $, currentRun, field, runFindings, runPages, selectedPage, setNote, studio } from "./state";

let api: Api | null = null;

export function bindApi(next: Api): void {
  api = next;
}

export function renderTopbar(): void {
  const safe = field<HTMLInputElement>("safe-mode");
  if (safe && studio.data) safe.checked = studio.data.settings.safeMode;
  const hint = $("topbar-state");
  if (hint && studio.data) hint.textContent = studio.data.settings.bugMode ? "โหมดตัวอย่าง: มีบั๊กจำลอง" : "";
}

export function renderSidebar(): void {
  const body = $("sidebar-body");
  const data = studio.data;
  if (!body || !data) return;
  if (data.sites.length === 0) {
    body.innerHTML = `<div class="pp-empty"><p>ยังไม่มีเว็บที่บันทึก</p><span class="qa-sub">วางลิงก์แล้วกด “บันทึกเว็บนี้” เพื่อเก็บหลายสภาพแวดล้อมและโปรไฟล์</span><button class="pp-button" type="button" data-open="dialog-site">เพิ่มเว็บแรก</button></div>`;
    return;
  }
  const now = Date.now();
  body.innerHTML = data.sites
    .map((site) => {
      const selected = site.id === studio.selectedSiteId;
      const profiles = data.profiles.filter((p) => p.siteId === site.id);
      const active = profiles.filter((p) => profileStatus(p, now) === "active").length;
      const envs = site.environments
        .map((env) => `<button class="qa-env-chip${studio.activeEnvId === env.id && selected ? " is-on" : ""}" type="button" data-action="pick-env" data-site-id="${esc(site.id)}" data-env-id="${esc(env.id)}" data-pp-tooltip="${esc(env.url)}" title="${esc(env.url)}">${esc(env.name)}</button>`)
        .join("");
      return `<div class="qa-site${selected ? " is-on" : ""}" data-site-id="${esc(site.id)}">
        <button class="qa-site-head" type="button" data-action="select-site" data-site-id="${esc(site.id)}">
          <span class="qa-grow"><span class="qa-row-title qa-truncate" data-pp-tooltip="${esc(site.name)}" title="${esc(site.name)}">${esc(site.name)}</span>
          <span class="qa-sub">${site.environments.length} สภาพแวดล้อม · ${profiles.length} โปรไฟล์${active ? ` · ใช้ได้ ${active}` : ""}</span></span>
        </button>
        <div class="qa-env-chips">${envs}<button class="qa-env-chip qa-env-add" type="button" data-action="edit-site" data-site-id="${esc(site.id)}">แก้ไข</button></div>
        <button class="qa-link-btn" type="button" data-action="open-profiles" data-site-id="${esc(site.id)}">โปรไฟล์ล็อกอิน ${profiles.length ? `(${profiles.length})` : ""}</button>
      </div>`;
    })
    .join("");
}

export function renderPills(): void {
  const pills = $("viewport-pills");
  if (!pills) return;
  pills.innerHTML = VIEWPORTS.map(
    (v) => `<button class="qa-pill${studio.viewports.has(v.id) ? " is-on" : ""}" type="button" role="switch" aria-checked="${studio.viewports.has(v.id)}" data-action="toggle-viewport" data-viewport="${v.id}">${esc(v.short)} <span class="qa-pill-size">${v.width}×${v.height}</span></button>`,
  ).join("");
}

export function renderRunControls(): void {
  const run = currentRun();
  const running = run?.status === "running";
  const paused = run?.status === "paused";
  const pause = field<HTMLButtonElement>("btn-pause");
  const resume = field<HTMLButtonElement>("btn-resume");
  const stop = field<HTMLButtonElement>("btn-stop");
  const rerun = field<HTMLButtonElement>("btn-rerun-failed");
  if (pause) pause.hidden = !running;
  if (resume) resume.hidden = !paused;
  if (stop) stop.hidden = !(running || paused);
  if (rerun) {
    const finished = run?.status === "completed" || run?.status === "stopped";
    const brokenPaths = [...new Set(runPages().filter((p) => p.status === "issues" || p.status === "error").map((p) => p.path))];
    rerun.hidden = !(finished && brokenPaths.length > 0);
    rerun.dataset.paths = JSON.stringify(brokenPaths);
  }
  const summary = $("run-summary");
  if (!summary) return;
  if (!run) {
    summary.textContent = "ยังไม่ได้รัน";
    return;
  }
  const label = run.status === "running" ? "กำลังรัน" : run.status === "paused" ? "พักอยู่" : run.status === "completed" ? "เสร็จสิ้น" : run.status === "stopped" ? "หยุดกลางทาง" : "ล้มเหลว";
  summary.textContent = `${label} · ${run.done}/${run.total} หน้า`;
}

export function renderProgress(): void {
  const list = $("progress-list");
  if (!list) return;
  const run = currentRun();
  if (!run) {
    list.innerHTML = `<div class="pp-empty"><p>ยังไม่มีการรัน</p><span class="qa-sub">วางลิงก์ด้านบนแล้วกด “ทดสอบทันที” หรือ “ลองโหมดตัวอย่าง”</span></div>`;
    return;
  }
  const pages = runPages();
  const now = Date.now();
  const rows = pages.map((p) => pageRow(p, p.id === selectedPage()?.id, now)).join("");
  const queued = Math.max(0, run.total - pages.length);
  const pending = run.status === "running" || run.status === "paused"
    ? Array.from({ length: queued }, () => `<div class="qa-page-row qa-queued"><span class="qa-page-dot" data-status="queued"></span><span class="qa-grow"><span class="qa-sub">รอคิวทดสอบ…</span></span></div>`).join("")
    : "";
  list.innerHTML = rows + pending;
}

export function renderViewerTabs(): void {
  const tabs = $("viewer-tabs");
  if (!tabs) return;
  const run = currentRun();
  const vps = run?.viewports ?? [...studio.viewports];
  const active = selectedPage()?.viewport ?? studio.viewerViewport;
  tabs.innerHTML = vps
    .map((id) => `<button type="button" role="tab" class="qa-tab${id === active ? " is-on" : ""}" aria-selected="${id === active}" data-action="viewer-tab" data-viewport="${id}">${esc(viewportOf(id).short)}</button>`)
    .join("");
}

async function ensureHtml(pageId: string): Promise<string> {
  const cached = studio.pageHtml.get(pageId);
  if (cached !== undefined) return cached;
  if (!api) return "";
  try {
    const detail = await api.pageDetail(pageId);
    studio.pageHtml.set(pageId, detail.html || "");
    return detail.html || "";
  } catch {
    return "";
  }
}

export async function renderViewer(): Promise<void> {
  const frame = $("viewer-frame");
  if (!frame) return;
  const page = selectedPage();
  if (!page) {
    frame.innerHTML = `<div class="pp-empty"><p>ยังไม่มีภาพหน้าจอ</p><span class="qa-sub">เริ่มการทดสอบเพื่อดูภาพหน้าเว็บแต่ละหน้า</span></div>`;
    return;
  }
  const spec = viewportOf(page.viewport);
  const head = `<div class="qa-viewer-meta"><span class="qa-truncate" data-pp-tooltip="${esc(page.url)}" title="${esc(page.url)}">${esc(page.path)}</span><span class="qa-sub qa-nowrap">${esc(spec.label)} · HTTP ${page.httpStatus || "—"} · ${esc(formatMs(page.loadMs))}</span></div>`;
  if (page.status === "running") {
    frame.innerHTML = `${head}<div class="qa-loader-wrap"><img src="/__ponpoko/ponpoko-loading.svg" alt="" width="48" height="48"><span class="qa-sub">กำลังทดสอบ ${esc(page.path)}</span></div>`;
    return;
  }
  if (page.status === "error") {
    frame.innerHTML = `${head}<div class="pp-banner" data-tone="error">${esc(page.error ?? "โหลดหน้าไม่สำเร็จ")}</div>`;
    return;
  }
  const html = await ensureHtml(page.id);
  if (frame.dataset.pageId === page.id && frame.dataset.rendered === String(page.snapshotAt)) return;
  frame.dataset.pageId = page.id;
  frame.dataset.rendered = String(page.snapshotAt);
  const scale = spec.width > 900 ? 0.5 : 0.74;
  frame.innerHTML = `${head}
    <div class="qa-shot">
      <iframe class="qa-shot-frame" title="ภาพ ${esc(page.path)}" sandbox srcdoc="${esc(html)}" style="width:${spec.width}px;height:${spec.height * 2}px;transform:scale(${scale})"></iframe>
    </div>
    <div class="qa-shot-foot"><span class="qa-sub">ภาพล่าสุด ${esc(formatDateTime(page.snapshotAt))}</span>${page.probe ? `<span class="qa-sub">${esc(page.probe.title || "(ไม่มี title)")} · ${page.bytes} bytes</span>` : ""}</div>`;
}

export function renderBugs(): void {
  const panel = $("bugs-panel");
  const count = $("bug-count");
  if (!panel) return;
  const findings = runFindings();
  const open = activeFindings(findings);
  if (count) count.textContent = `${open.length}/${findings.length}`;
  const page = selectedPage();
  const scoped = page ? findings.filter((f) => f.pageId === page.id) : [];
  const switcher = `<div class="qa-bug-scope"><button class="qa-chip${studio.scope === "page" ? " is-on" : ""}" type="button" data-action="bug-scope" data-scope="page">หน้านี้ (${activeFindings(scoped).length})</button><button class="qa-chip${studio.scope === "run" ? " is-on" : ""}" type="button" data-action="bug-scope" data-scope="run">ทั้งรอบ (${open.length})</button></div>`;
  panel.innerHTML = (findings.length > 0 ? switcher : "") + groupedFindings(studio.scope === "page" ? scoped : findings, studio.expanded, studio.showIgnored);
}

export function renderNetwork(): void {
  const panel = $("network-panel");
  if (!panel) return;
  const page = selectedPage();
  if (!page) {
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีข้อมูล Network</span></div>`;
    return;
  }
  const list = page.network.filter((r) => studio.netFilter === "all" || r.kind === studio.netFilter);
  if (list.length === 0) {
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">ไม่มีรายการที่ตรงกับตัวกรอง</span></div>`;
    return;
  }
  panel.innerHTML = `<table class="qa-net-table"><thead><tr><th>Method</th><th>Status</th><th>Kind</th><th>URL</th><th>เวลา</th><th>ขนาด</th><th></th></tr></thead><tbody>${list.map((r, i) => networkRow(r, i)).join("")}</tbody></table>`;
}

export async function renderDiff(): Promise<void> {
  const panel = $("diff-panel");
  const badge = $("diff-badge");
  if (!panel) return;
  const page = selectedPage();
  if (!page) {
    if (badge) badge.textContent = "";
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีภาพให้เทียบ</span></div>`;
    return;
  }
  if (page.diffPercent === null || !page.diffBasePageId) {
    if (badge) badge.textContent = "ยังไม่มีรอบก่อนหน้า";
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">รอบนี้เป็นภาพแรกของ ${esc(page.path)} — รันซ้ำเพื่อเทียบกับรอบก่อน</span></div>`;
    return;
  }
  if (badge) badge.textContent = `ต่าง ${page.diffPercent}%`;
  const before = await ensureHtml(page.diffBasePageId);
  const after = await ensureHtml(page.id);
  const shot = (html: string, title: string) => `<figure class="qa-diff-shot"><figcaption class="qa-sub">${esc(title)}</figcaption><div class="qa-diff-clip"><iframe title="${esc(title)}" sandbox srcdoc="${esc(html)}"></iframe></div></figure>`;
  panel.innerHTML = `<div class="qa-diff-grid">${shot(before, "รอบก่อน")}${shot(after, "รอบนี้")}</div>
    <div class="qa-diff-slider"><label for="diff-range" class="qa-sub">สไลเดอร์เทียบซ้อนทับ — ต่าง ${page.diffPercent}%</label><input id="diff-range" type="range" min="0" max="100" value="50" aria-label="สไลเดอร์เทียบภาพ">
    <div class="qa-diff-overlay"><iframe title="รอบก่อน" sandbox srcdoc="${esc(before)}" class="qa-diff-base"></iframe><div class="qa-diff-top" style="width:50%"><iframe title="รอบนี้" sandbox srcdoc="${esc(after)}" class="qa-diff-base"></iframe></div><div class="qa-diff-handle" style="left:50%"></div></div></div>`;
  const range = field<HTMLInputElement>("diff-range");
  if (range) {
    range.oninput = () => {
      const top = panel.querySelector<HTMLElement>(".qa-diff-top");
      const handle = panel.querySelector<HTMLElement>(".qa-diff-handle");
      if (top) top.style.width = `${range.value}%`;
      if (handle) handle.style.left = `${range.value}%`;
    };
  }
}

export function renderScenario(): void {
  const card = $("scenario-card");
  const runBtn = field<HTMLButtonElement>("btn-scenario-run");
  const hint = $("scenario-hint");
  if (!card) return;
  const scenario = studio.data?.scenarios.find((s) => s.id === studio.scenarioId) ?? studio.data?.scenarios[0] ?? null;
  if (!scenario) {
    card.innerHTML = `<div class="pp-empty"><span class="qa-sub">พิมพ์โจทย์ภาษาคนด้านบน ระบบจะแปลงเป็นขั้นตอนให้ตรวจก่อนรัน</span></div>`;
    if (runBtn) runBtn.hidden = true;
    if (hint) hint.textContent = "";
    return;
  }
  studio.scenarioId = scenario.id;
  if (runBtn) runBtn.hidden = false;
  if (hint) hint.textContent = scenario.source === "ai" ? "AI แปลงให้" : "แปลงด้วยกฎในเครื่อง";
  const results = new Map(scenario.lastResults.map((r) => [r.stepId, r]));
  card.innerHTML = `<div class="qa-scenario-steps">${scenario.steps
    .map((step, i) => {
      const res = results.get(step.id);
      const state = res ? res.status : "pending";
      return `<div class="qa-step" data-state="${state}"><span class="qa-step-no">${i + 1}</span><div class="qa-grow"><div class="qa-row-title">${esc(step.label)}${step.danger ? ' <span class="sev-pill sev-high">ต้องยืนยัน</span>' : ""}</div>${res ? `<div class="qa-sub">${esc(res.detail)}</div>` : `<div class="qa-sub">${esc(step.action)} ${esc(step.target)}${step.value ? ` · ${esc(step.value.slice(0, 60))}` : ""}</div>`}</div></div>`;
    })
    .join("")}</div>`;
}

export function renderStatusbar(): void {
  const data = studio.data;
  if (!data) return;
  const runs = $("status-runs");
  const sites = $("status-sites");
  if (runs) runs.textContent = `${data.runs.length} รอบทดสอบ`;
  if (sites) sites.textContent = `${data.sites.length} เว็บ · ${data.profiles.length} โปรไฟล์`;
}

export function renderAll(): void {
  if (!studio.data) return;
  renderTopbar();
  renderSidebar();
  renderPills();
  renderRunControls();
  renderProgress();
  renderViewerTabs();
  renderBugs();
  renderNetwork();
  renderStatusbar();
  renderScenario();
  void renderViewer();
  void renderDiff();
  initSurfaceTooltips({ root: document });
}

export function renderProfileList(): void {
  const list = $("profile-list");
  const data = studio.data;
  if (!list || !data) return;
  const site = data.sites.find((s) => s.id === studio.profileSiteId);
  if (!site) {
    list.innerHTML = `<div class="pp-empty"><span class="qa-sub">บันทึกเว็บก่อน แล้วจึงเพิ่มโปรไฟล์</span></div>`;
    return;
  }
  const profiles = data.profiles.filter((p) => p.siteId === site.id);
  if (profiles.length === 0) {
    list.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีโปรไฟล์ของเว็บนี้ เพิ่มชื่อโปรไฟล์ด้านบนได้เลย</span></div>`;
    return;
  }
  const now = Date.now();
  const rows = profiles.map((p) => profileRow(p, now, studio.activeEnvId)).join("");
  const actions = profiles
    .map((p) => {
      const active = profileStatus(p, now) === "active";
      const status = profileStatus(p, now);
      return `<div class="qa-profile-extra" data-profile-id="${esc(p.id)}">
        ${status === "none" ? `<button class="pp-button" type="button" data-action="profile-connected" data-profile-id="${esc(p.id)}">ล็อกอินเสร็จแล้ว</button>` : active ? `<button class="pp-button" type="button" data-action="profile-clear" data-profile-id="${esc(p.id)}">ล้าง session</button>` : `<button class="pp-button" type="button" data-action="profile-connected" data-profile-id="${esc(p.id)}">ล็อกอินใหม่</button>`}
        <button class="pp-button" type="button" data-action="profile-delete" data-profile-id="${esc(p.id)}">ลบโปรไฟล์</button>
      </div>`;
    })
    .join("");
  list.innerHTML = rows + `<div class="qa-profile-extras">${actions}</div>`;
  initSurfaceTooltips({ root: document });
}

export function renderEnvList(): void {
  const list = $("env-list");
  if (!list) return;
  if (studio.envDraft.length === 0) {
    list.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีสภาพแวดล้อม กด “เพิ่มสภาพแวดล้อม” เพื่อใส่ Local / Staging / Prod</span></div>`;
    return;
  }
  list.innerHTML = studio.envDraft
    .map((env, index) => `<div class="qa-env-row" data-env-index="${index}">
      <input class="pp-input qa-env-name" data-env-field="name" value="${esc(env.name)}" placeholder="ชื่อ เช่น Staging" aria-label="ชื่อสภาพแวดล้อม">
      <input class="pp-input qa-grow" data-env-field="url" value="${esc(env.url)}" placeholder="https://staging.example.com" aria-label="URL สภาพแวดล้อม">
      <button class="pp-icon-button" type="button" data-action="remove-env" data-env-index="${index}" aria-label="ลบสภาพแวดล้อม" data-pp-tooltip="ลบสภาพแวดล้อม">✕</button>
    </div>`)
    .join("");
}

export function readEnvDraft(): void {
  document.querySelectorAll<HTMLElement>("#env-list .qa-env-row").forEach((row, index) => {
    const draft = studio.envDraft[index];
    if (!draft) return;
    draft.name = row.querySelector<HTMLInputElement>('[data-env-field="name"]')?.value ?? draft.name;
    draft.url = row.querySelector<HTMLInputElement>('[data-env-field="url"]')?.value ?? draft.url;
  });
}

export { setNote };
