import { copyToClipboard, errorMessage, initSurfaceTooltips, openDialog } from "@ponpoko-app/surface-sdk/ui";
import type { Api, LiveState } from "../api";
import { curlCommand, formatDateTime, isValidUrl, normalizeUrl, profileStatus, viewportOf } from "../model";
import { esc } from "../view";
import { $, currentRun, field, runPages, selectedPage, setNote, studio } from "./state";
import { readEnvDraft, renderAll, renderEnvList, renderPills, renderProfileList, renderRunControls } from "./render";

export interface Deps {
  api: Api;
  toast: { show: (message: string, options?: { tone?: "info" | "success" | "error" | "warning" }) => () => void };
  ensurePolling: () => void;
}

let deps: Deps | null = null;
let pollTimer: number | null = null;

export function bindDeps(next: Deps): void {
  deps = next;
}

export function currentUrl(): string {
  return normalizeUrl(field<HTMLInputElement>("url-input")?.value ?? "");
}

export function setShowIgnored(value: boolean): void {
  studio.showIgnored = value;
  renderAll();
}

export function setNetFilter(value: string): void {
  studio.netFilter = value;
}

export function addEnvRow(): void {
  readEnvDraft();
  studio.envDraft.push({ name: "", url: "" });
  renderEnvList();
}

export function suggestSiteName(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    return host || url;
  } catch {
    return "";
  }
}

export function openSiteDialog(siteId: string | null, seedUrl = ""): void {
  const dialog = field<HTMLDialogElement>("dialog-site");
  if (!dialog) return;
  if (dialog.open) {
    dialog.close();
    return;
  }
  const site = studio.data?.sites?.find((s) => s.id === siteId) ?? null;
  studio.editingSiteId = site?.id ?? null;
  studio.profileSiteId = site?.id ?? null;
  const nameField = field<HTMLInputElement>("site-name");
  const descField = field<HTMLInputElement>("site-desc");
  if (nameField) nameField.value = site?.name ?? suggestSiteName(seedUrl);
  if (descField) descField.value = site?.description ?? "";
  studio.envDraft = site ? site.environments.map((e) => ({ ...e })) : [{ name: "Staging", url: seedUrl }];
  renderEnvList();
  renderProfileList();
  openDialog(dialog);
  if (!site && nameField) nameField.select();
}

export async function openProfiles(siteId: string | null): Promise<void> {
  const dialog = field<HTMLDialogElement>("dialog-profile");
  if (!dialog || !deps) return;
  const site = studio.data?.sites?.find((s) => s.id === siteId) ?? null;
  if (!site) {
    deps.toast.show("บันทึกเว็บนี้ก่อน แล้วค่อยเพิ่มโปรไฟล์ล็อกอิน", { tone: "info" });
    return;
  }
  studio.profileSiteId = site.id;
  const title = $("profile-site-name");
  if (title) title.textContent = site.name;
  const note = $("login-note");
  if (note) note.textContent = "";
  renderProfileList();
  openDialog(dialog);
}

export function ensurePolling(): void {
  if (pollTimer !== null || !deps) return;
  pollTimer = window.setInterval(async () => {
    if (!deps) return;
    const run = currentRun();
    if (!run || (run.status !== "running" && run.status !== "paused")) {
      stopPolling();
      return;
    }
    try {
      const live = await deps.api.live(run.id);
      studio.data = live.state;
      const latest = live.pages.find((p) => p.status === "running") ?? live.pages[live.pages.length - 1];
      if (latest && (!studio.pageId || studio.followLast)) studio.pageId = latest.id;
      if (live.run && live.run.status !== "running" && live.run.status !== "paused") {
        setNote(live.run.status === "stopped" ? "หยุดการรันแล้ว ผลที่เก็บได้ยังอยู่ครบ" : `รันเสร็จสิ้น ${live.run.done}/${live.run.total} หน้า · คะแนนสุขภาพ ${live.run.healthScore ?? "-"}/100`);
        studio.followLast = false;
        stopPolling();
      }
      renderAll();
    } catch (error) {
      setNote(`อัปเดตสถานะไม่สำเร็จ: ${errorMessage(error)}`);
    }
  }, 900);
}

export function stopPolling(): void {
  if (pollTimer !== null) window.clearInterval(pollTimer);
  pollTimer = null;
}

export async function startRun(opts: { url?: string; mode?: "demo" | "url"; onlyBrokenPaths?: string[] }): Promise<void> {
  if (studio.busy || !deps) return;
  const url = opts.url ?? currentUrl();
  if (!isValidUrl(url)) {
    deps.toast.show("ลิงก์ยังไม่ถูกต้อง ลองวางลิงก์แบบ https://... หรือกด ลองโหมดตัวอย่าง", { tone: "warning" });
    setNote("ลิงก์ยังไม่ถูกต้อง");
    return;
  }
  if (studio.viewports.size === 0) {
    deps.toast.show("เลือกอย่างน้อยหนึ่งขนาดจอ", { tone: "warning" });
    return;
  }
  studio.busy = true;
  const runBtn = field<HTMLButtonElement>("btn-run");
  if (runBtn) runBtn.disabled = true;
  try {
    const safeMode = field<HTMLInputElement>("safe-mode")?.checked ?? true;
    const site = studio.data?.sites?.find((s) => s.environments?.some((e) => normalizeUrl(e.url) === url)) ?? null;
    const env = site?.environments.find((e) => normalizeUrl(e.url) === url);
    const label = site ? `${site.name} · ${env?.name ?? ""}` : opts.mode === "demo" ? "โหมดตัวอย่างในเครื่อง" : new URL(url).host;
    const res = await deps.api.startRun({
      url,
      viewports: [...studio.viewports],
      safeMode,
      mode: opts.mode ?? "url",
      siteId: site?.id ?? null,
      label,
      onlyBrokenPaths: opts.onlyBrokenPaths,
    });
    studio.data = res.state;
    studio.runId = res.run.id;
    studio.pageId = null;
    studio.pageHtml.clear();
    studio.followLast = true;
    setNote(`เริ่มรันแล้ว · ${res.run.total} หน้า (${res.run.viewports.map((v) => viewportOf(v).short).join(", ")}) · Safe Mode ${safeMode ? "เปิด" : "ปิด"}`);
    renderAll();
    deps.ensurePolling();
  } catch (error) {
    deps.toast.show(`เริ่มรันไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
    setNote(`เริ่มรันไม่สำเร็จ: ${errorMessage(error)}`);
  } finally {
    studio.busy = false;
    if (runBtn) runBtn.disabled = false;
  }
}

export async function handleAction(action: string, el: HTMLElement): Promise<void> {
  if (!deps) return;
  switch (action) {
    case "toggle-viewport": {
      const vp = el.dataset.viewport as string;
      if (studio.viewports.has(vp)) studio.viewports.delete(vp);
      else studio.viewports.add(vp);
      renderPills();
      initSurfaceTooltips({ root: document });
      return;
    }
    case "select-page": {
      studio.pageId = el.dataset.pageId ?? null;
      studio.followLast = false;
      renderAll();
      return;
    }
    case "viewer-tab": {
      const vp = el.dataset.viewport as string;
      studio.viewerViewport = vp;
      const pages = runPages();
      const path = selectedPage()?.path;
      const match = pages.find((p) => p.viewport === vp && p.path === path) ?? [...pages].reverse().find((p) => p.viewport === vp);
      if (match) studio.pageId = match.id;
      studio.followLast = false;
      renderAll();
      return;
    }
    case "toggle-finding": {
      const id = el.dataset.findingId as string;
      if (studio.expanded.has(id)) studio.expanded.delete(id);
      else studio.expanded.add(id);
      renderAll();
      return;
    }
    case "bug-scope": {
      studio.scope = el.dataset.scope === "page" ? "page" : "run";
      renderAll();
      return;
    }
    case "ignore-finding": {
      try {
        studio.data = await deps.api.ignoreFinding(el.dataset.findingId as string);
        renderAll();
      } catch (error) {
        deps.toast.show(`อัปเดตบั๊กไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
    case "copy-curl": {
      const page = selectedPage();
      const filtered = page ? page.network.filter((r) => studio.netFilter === "all" || r.kind === studio.netFilter) : [];
      const req = filtered[Number(el.dataset.netIndex ?? -1)];
      if (!req) return;
      const ok = await copyToClipboard(curlCommand(req));
      deps.toast.show(ok ? "คัดลอก curl แล้ว" : "คัดลอกไม่สำเร็จ", { tone: ok ? "success" : "error" });
      return;
    }
    case "select-site": {
      const site = studio.data?.sites?.find((s) => s.id === el.dataset.siteId) ?? null;
      studio.selectedSiteId = site?.id ?? null;
      const env = site?.environments[0] ?? null;
      studio.activeEnvId = env?.id ?? null;
      const input = field<HTMLInputElement>("url-input");
      if (input && env) input.value = env.url;
      renderAll();
      setNote(site ? `เลือกเว็บ ${site.name} · ${env?.name ?? ""} ${env?.url ?? ""}` : "");
      return;
    }
    case "pick-env": {
      studio.selectedSiteId = el.dataset.siteId ?? null;
      studio.activeEnvId = el.dataset.envId ?? null;
      const env = studio.data?.sites?.find((s) => s.id === studio.selectedSiteId)?.environments?.find((e) => e.id === studio.activeEnvId);
      const input = field<HTMLInputElement>("url-input");
      if (input && env) input.value = env.url;
      renderAll();
      return;
    }
    case "edit-site":
      openSiteDialog(el.dataset.siteId ?? null);
      return;
    case "open-profiles":
      void openProfiles(el.dataset.siteId ?? studio.selectedSiteId);
      return;
    case "remove-env":
      readEnvDraft();
      studio.envDraft.splice(Number(el.dataset.envIndex), 1);
      renderEnvList();
      return;
    case "profile-login": {
      const profileId = el.dataset.profileId as string;
      const profile = studio.data?.profiles.find((p) => p.id === profileId);
      const owner = studio.data?.sites?.find((s) => s.id === profile?.siteId);
      const envId = el.dataset.envId || studio.activeEnvId;
      const url = owner?.environments.find((e) => e.id === envId)?.url ?? owner?.environments[0]?.url ?? currentUrl();
      const note = $("login-note");
      try {
        const res = await deps.api.openLogin(profileId, url);
        studio.data = res.state;
        renderProfileList();
        if (note) note.textContent = res.opened ? `เตรียมโฟลเดอร์โปรไฟล์สำหรับ ${url} แล้ว — เปิดลิงก์นั้นในเบราว์เซอร์ของคุณ ล็อกอินเอง แล้วกลับมากด “ล็อกอินเสร็จแล้ว” (แอปเก็บเฉพาะสถานะเซสชัน ไม่เก็บรหัสผ่าน)` : `เตรียมโฟลเดอร์โปรไฟล์ไม่ได้ — เปิด ${url} ในเบราว์เซอร์เองแล้วกด “ล็อกอินเสร็จแล้ว”`;
      } catch (error) {
        if (note) note.textContent = `เปิดหน้าต่างล็อกอินไม่สำเร็จ: ${errorMessage(error)}`;
      }
      return;
    }
    case "profile-connected": {
      try {
        studio.data = await deps.api.markLogin(el.dataset.profileId as string, "connected");
        renderProfileList();
        renderAll();
        const note = $("login-note");
        if (note) note.textContent = "บันทึก session ของโปรไฟล์นี้แล้ว ใช้ได้ 8 ชั่วโมง";
      } catch (error) {
        deps.toast.show(`บันทึก session ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
    case "profile-clear": {
      try {
        studio.data = await deps.api.markLogin(el.dataset.profileId as string, "cleared");
        renderProfileList();
        renderAll();
        const note = $("login-note");
        if (note) note.textContent = "ล้าง session ของโปรไฟล์นี้แล้ว";
      } catch (error) {
        deps.toast.show(`ล้าง session ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
    case "profile-delete": {
      try {
        studio.data = await deps.api.deleteProfile(el.dataset.profileId as string);
        renderProfileList();
        renderAll();
      } catch (error) {
        deps.toast.show(`ลบโปรไฟล์ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
  }
}

export async function reloadFromBackend(): Promise<boolean> {
  if (!deps) return false;
  try {
    studio.data = await deps.api.load();
    if (!studio.runId && studio.data.activeRunId) studio.runId = studio.data.activeRunId;
    if (!studio.runId && studio.data.runs[0]) studio.runId = studio.data.runs[0].id;
    const pages = runPages();
    if (!studio.pageId && pages.length) studio.pageId = pages[pages.length - 1].id;
    if (!studio.selectedSiteId && studio.data.sites[0]) {
      studio.selectedSiteId = studio.data.sites[0].id;
      studio.activeEnvId = studio.data.sites[0].environments[0]?.id ?? null;
      const input = field<HTMLInputElement>("url-input");
      if (input && !input.value) input.value = studio.data.sites[0].environments[0]?.url ?? "";
    }
    renderAll();
    const run = currentRun();
    if (run && (run.status === "running" || run.status === "paused")) ensurePolling();
    if (run) {
      const label = run.status === "completed" ? "รันเสร็จสิ้น" : run.status === "paused" ? "พักอยู่ที่" : run.status === "stopped" ? "หยุดกลางทางที่" : run.status === "failed" ? "ล้มเหลว" : "กำลังรัน";
      setNote(`${label} ${run.done}/${run.total} หน้า${run.healthScore !== null ? ` · คะแนนสุขภาพ ${run.healthScore}/100` : ""}`);
    }
    return true;
  } catch (error) {
    setNote(`โหลดข้อมูลจาก backend ไม่สำเร็จ: ${errorMessage(error)}`);
    const list = $("progress-list");
    if (list) list.innerHTML = `<div class="pp-banner" data-tone="error">เชื่อมต่อ backend ไม่ได้ — ${esc(errorMessage(error))} <button class="pp-button" type="button" data-pp-backend-refresh>ลองอีกครั้ง</button></div>`;
    return false;
  }
}

export async function quickSaveSite(url: string): Promise<void> {
  if (!deps) return;
  const normalized = normalizeUrl(url);
  if (!normalized) {
    deps.toast.show("วางลิงก์ก่อนนะครับ แล้วค่อยกดบันทึกเว็บ", { tone: "warning" });
    openSiteDialog(null, url);
    return;
  }
  const existing = studio.data?.sites?.find((s) => s.environments?.some((e) => e.url === normalized));
  if (existing) {
    openSiteDialog(existing.id, normalized);
    return;
  }
  const name = suggestSiteName(normalized) || "เว็บใหม่";
  try {
    studio.data = await deps.api.saveSite({ name, description: "", environments: [{ name: "Staging", url: normalized }] });
    const saved = studio.data.sites.find((s) => s.name === name) ?? studio.data.sites[0];
    if (saved) {
      studio.selectedSiteId = saved.id;
      studio.activeEnvId = saved.environments[0]?.id ?? null;
      studio.profileSiteId = saved.id;
    }
    renderAll();
    renderProfileList();
    const save = $("status-save");
    if (save) save.textContent = `บันทึกล่าสุด ${formatDateTime(Date.now())}`;
    deps.toast.show(`บันทึกเว็บ ${name} แล้ว — ตั้งชื่อหรือเพิ่มสภาพแวดล้อมต่อได้`, { tone: "success" });
    openSiteDialog(saved?.id ?? null, normalized);
  } catch (error) {
    deps.toast.show(`บันทึกเว็บไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}

export async function saveSiteFromDialog(): Promise<void> {
  if (!deps) return;
  readEnvDraft();
  const name = field<HTMLInputElement>("site-name")?.value.trim() ?? "";
  const desc = field<HTMLInputElement>("site-desc")?.value.trim() ?? "";
  const envs = studio.envDraft.filter((e) => e.name.trim() && e.url.trim()).map((e) => ({ id: e.id, name: e.name.trim(), url: normalizeUrl(e.url) }));
  if (!name) {
    deps.toast.show("ใส่ชื่อเว็บด้วยครับ", { tone: "warning" });
    return;
  }
  if (envs.length === 0) {
    deps.toast.show("เพิ่มสภาพแวดล้อมอย่างน้อยหนึ่งรายการพร้อม URL", { tone: "warning" });
    return;
  }
  try {
    studio.data = await deps.api.saveSite({ id: studio.editingSiteId ?? undefined, name, description: desc, environments: envs });
    const saved = studio.data.sites.find((s) => s.name === name) ?? studio.data.sites[0];
    studio.selectedSiteId = saved?.id ?? studio.selectedSiteId;
    studio.activeEnvId = saved?.environments[0]?.id ?? studio.activeEnvId;
    studio.profileSiteId = saved?.id ?? studio.profileSiteId;
    const input = field<HTMLInputElement>("url-input");
    if (input && saved?.environments[0]) input.value = saved.environments[0].url;
    field<HTMLDialogElement>("dialog-site")?.close();
    renderAll();
    renderProfileList();
    const save = $("status-save");
    if (save) save.textContent = `บันทึกล่าสุด ${formatDateTime(Date.now())}`;
    deps.toast.show(`บันทึกเว็บ ${name} แล้ว`, { tone: "success" });
  } catch (error) {
    deps.toast.show(`บันทึกเว็บไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}

export async function addProfileFromDialog(): Promise<void> {
  if (!deps || !studio.profileSiteId) return;
  const nameField = field<HTMLInputElement>("profile-name");
  const roleField = field<HTMLInputElement>("profile-role");
  const name = nameField?.value.trim() ?? "";
  if (!name) {
    deps.toast.show("ใส่ชื่อโปรไฟล์ก่อน", { tone: "warning" });
    return;
  }
  try {
    studio.data = await deps.api.saveProfile({ siteId: studio.profileSiteId, name, role: roleField?.value.trim() ?? "", environmentId: studio.activeEnvId });
    if (nameField) nameField.value = "";
    if (roleField) roleField.value = "";
    renderProfileList();
    renderAll();
  } catch (error) {
    deps.toast.show(`เพิ่มโปรไฟล์ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}

export async function togglePauseResume(kind: "pause" | "resume" | "stop"): Promise<void> {
  if (!deps) return;
  const run = currentRun();
  if (!run) return;
  try {
    if (kind === "pause") {
      await deps.api.pause(run.id);
      setNote("กำลังพักการรัน… หน้าปัจจุบันจะจบแล้วหยุดรอที่หน้าถัดไป");
    } else if (kind === "resume") {
      await deps.api.resume(run.id);
      setNote("ทำต่อแล้ว");
    } else {
      await deps.api.stop(run.id);
      setNote("สั่งหยุดแล้ว ผลที่เก็บได้ยังอยู่");
    }
    renderRunControls();
  } catch (error) {
    setNote(`${kind === "pause" ? "พัก" : kind === "resume" ? "ทำต่อ" : "หยุด"}ไม่สำเร็จ: ${errorMessage(error)}`);
  }
}

export function rerunFailed(): void {
  const run = currentRun();
  const btn = field<HTMLButtonElement>("btn-rerun-failed");
  if (!run || !btn) return;
  let paths: string[] = [];
  try {
    paths = JSON.parse(btn.dataset.paths ?? "[]") as string[];
  } catch {
    paths = [];
  }
  if (paths.length === 0) return;
  void startRun({ url: run.url, mode: run.mode, onlyBrokenPaths: paths });
}

export async function toggleSafeMode(checked: boolean): Promise<void> {
  if (!deps) return;
  try {
    studio.data = await deps.api.setSettings({ safeMode: checked });
    setNote(checked ? "Safe Mode เปิดอยู่ — ปุ่มลบ/อนุมัติ/คืนเงิน/ส่งข้อมูล/ออกจากระบบจะถูกหยุดรอการยืนยัน" : "Safe Mode ปิดอยู่ — ระวัง: ขั้นตอนที่แก้ไขข้อมูลจะไม่ถูกหยุด");
    renderAll();
  } catch (error) {
    deps.toast.show(`บันทึกค่า Safe Mode ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
    renderAll();
  }
}

export async function startDemo(): Promise<void> {
  if (!deps) return;
  try {
    const demo = await deps.api.ensureDemo();
    const input = field<HTMLInputElement>("url-input");
    if (input) input.value = demo.url + "/";
    setNote(`โหมดตัวอย่างพร้อมที่ ${demo.url} — เว็บจำลองหลายหน้าสำหรับทดสอบโดยไม่ต้องมีเว็บจริง`);
    await startRun({ url: demo.url + "/", mode: "demo" });
  } catch (error) {
    setNote(`เปิดโหมดตัวอย่างไม่สำเร็จ: ${errorMessage(error)}`);
    const list = $("progress-list");
    if (list) list.innerHTML = `<div class="pp-banner" data-tone="error">เชื่อมต่อ backend ไม่ได้ — ${esc(errorMessage(error))} <button class="pp-button" type="button" data-pp-backend-refresh>ลองอีกครั้ง</button></div>`;
    deps.toast.show(`เปิดโหมดตัวอย่างไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}

export type { LiveState, profileStatus };
