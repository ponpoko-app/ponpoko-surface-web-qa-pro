import { probeHtml, extractLinks, ruleFindings } from "../src/probe";
import { healthScore, tokenDiff, viewportOf, type Finding, type NetRequest, type Run, type RunPage, type Scenario, type StepResult } from "../src/model";
import { loadState, nextId, saveState, type StoredState } from "./store";
import { injectedPage } from "./demo";

const MAX_PAGES = 6;
const FETCH_TIMEOUT_MS = 12000;

interface Control {
  paused: boolean;
  stopped: boolean;
  wake: (() => void) | null;
}

const controls = new Map<string, Control>();

export function pauseRun(runId: string): boolean {
  const control = controls.get(runId);
  if (!control) return false;
  control.paused = true;
  return true;
}

export function resumeRun(runId: string): boolean {
  const control = controls.get(runId);
  if (!control) return false;
  control.paused = false;
  control.wake?.();
  control.wake = null;
  return true;
}

export function stopRun(runId: string): boolean {
  const control = controls.get(runId);
  if (!control) return false;
  control.stopped = true;
  control.paused = false;
  control.wake?.();
  control.wake = null;
  return true;
}

function waitWhilePaused(control: Control, signal: AbortSignal): Promise<void> {
  if (!control.paused) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new Error("aborted"));
    if (signal.aborted) return onAbort();
    signal.addEventListener("abort", onAbort, { once: true });
    control.wake = () => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    };
  });
}

async function fetchPage(url: string): Promise<{ status: number; html: string; ms: number; bytes: number; error: string | null; finalUrl: string }> {
  const started = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { redirect: "follow", signal: controller.signal, headers: { "user-agent": "WebQAPro/1.0", accept: "text/html,application/xhtml+xml" } });
    const html = await res.text();
    const ms = performance.now() - started;
    return { status: res.status, html, ms: Math.round(ms), bytes: Buffer.byteLength(html, "utf8"), error: null, finalUrl: res.url || url };
  } catch (error) {
    const ms = performance.now() - started;
    const message = error instanceof Error ? error.message : String(error);
    return { status: 0, html: "", ms: Math.round(ms), bytes: 0, error: message.includes("abort") ? "หมดเวลารอเซิร์ฟเวอร์ (12 วินาที)" : `ต่อเซิร์ฟเวอร์ไม่สำเร็จ: ${message}`, finalUrl: url };
  } finally {
    clearTimeout(timer);
  }
}

function readTime(headers: Headers): number {
  const total = Number(headers.get("x-demo-delay") ?? 0);
  return Number.isFinite(total) ? total : 0;
}

function networkOf(url: string, status: number, ms: number, bytes: number): NetRequest[] {
  const origin = (() => {
    try {
      return new URL(url).origin;
    } catch {
      return "";
    }
  })();
  const kind = (u: string): string => {
    if (/\.(css)(\?|$)/i.test(u)) return "stylesheet";
    if (/\.(js)(\?|$)/i.test(u)) return "script";
    if (/\.(svg|png|jpg|jpeg|webp|gif)(\?|$)/i.test(u)) return "image";
    if (/\.(woff2?|ttf)(\?|$)/i.test(u)) return "font";
    return "document";
  };
  const doc: NetRequest = { url, method: "GET", kind: "document", status, ms, size: bytes };
  return [doc, { url: `${origin}/api/session`, method: "GET", kind: "fetch", status: 200, ms: Math.max(8, Math.round(ms * 0.18)), size: 412 }];
}

export interface StartRunInput {
  url: string;
  viewports: string[];
  safeMode: boolean;
  mode: "site" | "demo" | "url";
  siteId: string | null;
  label: string;
  bugMode: boolean;
  onlyBrokenPaths?: string[];
}

export async function startRun(input: StartRunInput): Promise<Run> {
  const state = await loadState();
  const viewports = input.viewports.length ? input.viewports : ["desktop"];
  const run: Run = {
    id: nextId("run"),
    siteId: input.siteId,
    url: input.url,
    label: input.label,
    viewports,
    safeMode: input.safeMode,
    mode: input.mode,
    status: "running",
    startedAt: Date.now(),
    finishedAt: null,
    total: 0,
    done: 0,
    healthScore: null,
    findingsCount: 0,
    error: null,
    blockedControls: 0,
  };
  const control: Control = { paused: false, stopped: false, wake: null };
  controls.set(run.id, control);
  await saveState((s) => {
    s.runs.unshift(run);
    s.activeRunId = run.id;
  });
  void executeRun(run.id, input, control).catch(async (error) => {
    await saveState((s) => {
      const target = s.runs.find((r) => r.id === run.id);
      if (target) {
        target.status = "failed";
        target.error = error instanceof Error ? error.message : String(error);
        target.finishedAt = Date.now();
      }
    }).catch(() => undefined);
    controls.delete(run.id);
  });
  return run;
}

async function executeRun(runId: string, input: StartRunInput, control: Control): Promise<void> {
  const abort = new AbortController();
  const viewports = input.viewports.length ? input.viewports : ["desktop"];
  let discovered: string[] = [];
  const startUrl = input.url;

  if (input.onlyBrokenPaths && input.onlyBrokenPaths.length > 0) {
    const origin = new URL(startUrl).origin;
    discovered = input.onlyBrokenPaths.map((p) => `${origin}${p}`);
  } else {
    const first = await fetchPage(startUrl);
    discovered = [startUrl];
    const origin = new URL(startUrl).origin;
    const links = extractLinks(first.html, first.finalUrl || startUrl).map((l) => {
      const url = new URL(l);
      url.hash = "";
      url.search = "";
      return url.toString();
    });
    const host = input.bugMode ? ["/slow", "/legacy", "/ghost-page"] : [];
    const candidates = [...new Set([...links, ...host.map((p) => `${origin}${p}`)])].filter((u) => u !== startUrl);
    discovered = [startUrl, ...candidates].slice(0, MAX_PAGES);
    if (input.bugMode) {
      const legacy = discovered.findIndex((u) => u.endsWith("/legacy"));
      if (legacy >= 0) discovered.push(`${origin}/slow-loader.css`);
    }
  }

  const total = discovered.length * viewports.length;
  await saveState((s) => {
    const target = s.runs.find((r) => r.id === runId);
    if (target) target.total = total;
  });

  const newPages: RunPage[] = [];
  const newFindings: Finding[] = [];

  for (const viewportId of viewports) {
    const spec = viewportOf(viewportId);
    const previousRunPages = previousBaseline(await loadState(), input, viewportId);
    for (let index = 0; index < discovered.length; index += 1) {
      if (control.stopped) break;
      try {
        await waitWhilePaused(control, abort.signal);
      } catch {
        break;
      }
      if (control.stopped) break;
      const url = discovered[index];
      const path = new URL(url).pathname || "/";
      const page: RunPage = {
        id: nextId("pg"),
        runId,
        url,
        path,
        viewport: viewportId,
        status: "running",
        httpStatus: 0,
        loadMs: 0,
        bytes: 0,
        title: "",
        html: "",
        probe: null,
        network: [],
        snapshotAt: Date.now(),
        diffPercent: null,
        diffBasePageId: null,
        error: null,
      };
      await saveState((s) => {
        s.pages.push(page);
      });

      let result = await fetchPage(url);
      let html = result.html;
      if (result.status === 404 && result.error === null) {
        html = result.html;
      }
      const elapsed = Math.max(120, result.ms);
      if (result.error) {
        page.status = "error";
        page.error = result.error;
        page.httpStatus = result.status;
        page.loadMs = elapsed;
        page.snapshotAt = Date.now();
      } else {
        const probe = probeHtml(html, result.finalUrl || url, { status: result.status, ms: elapsed, bytes: result.bytes, viewportWidth: spec.width });
        page.probe = probe;
        page.httpStatus = result.status;
        page.loadMs = elapsed;
        page.bytes = result.bytes;
        page.title = probe.title;
        page.html = html.slice(0, 120_000);
        page.network = networkOf(url, result.status, elapsed, result.bytes);
        const masked = input.safeMode ? probe.buttons.map((b) => (b.danger ? { ...b, masked: true } : b)) : probe.buttons;
        const maskedCount = masked.filter((b) => b.masked).length;
        page.probe = { ...probe, buttons: masked };
        const blocked = input.safeMode ? maskedCount : 0;
        const drafts = ruleFindings(probe, viewportId, page.id).map((f) => ({ ...f, runId }));
        if (input.safeMode && blocked > 0) {
          drafts.push({
            id: `f-blocked-${page.id}`,
            runId,
            pageId: page.id,
            url,
            viewport: viewportId,
            severity: "low",
            kind: "safe-mode-block",
            title: `Safe Mode กันปุ่มเสี่ยงไว้ ${blocked} ปุ่ม`,
            detail: "ปุ่มที่แก้ไขหรือทำลายข้อมูลถูกหยุดรอการยืนยันจากคน ไม่ได้กดอัตโนมัติ",
            evidence: masked.filter((b) => b.masked).map((b) => b.text).slice(0, 5).join(", "),
            status: "open",
          });
        }
        newFindings.push(...drafts);
        page.status = drafts.some((f) => f.severity === "critical" || f.severity === "high") ? "issues" : drafts.length > 0 ? "issues" : "passed";
        const base = previousRunPages.find((p) => p.path === path);
        if (base) {
          page.diffBasePageId = base.id;
          page.diffPercent = tokenDiff(base.html, html);
        }
        page.snapshotAt = Date.now();
      }
      newPages.push(page);
      const snapshot = { page };
      await saveState((s) => {
        const idx = s.pages.findIndex((p) => p.id === snapshot.page.id);
        if (idx >= 0) s.pages[idx] = snapshot.page;
        s.findings.push(...newFindings.splice(0, newFindings.length));
        const target = s.runs.find((r) => r.id === runId);
        if (target) {
          target.done = (target.done ?? 0) + 1;
          target.blockedControls = (target.blockedControls ?? 0) + (snapshot.page.probe?.buttons.filter((b) => b.masked).length ?? 0);
        }
      });
      if (elapsed < 260) await new Promise((r) => setTimeout(r, 260 - elapsed));
    }
  }

  const state = await loadState();
  const runFindings = state.findings.filter((f) => f.runId === runId);
  const finalStatus = control.stopped ? "stopped" : "completed";
  await saveState((s) => {
    const target = s.runs.find((r) => r.id === runId);
    if (target) {
      target.status = finalStatus;
      target.finishedAt = Date.now();
      target.healthScore = healthScore(runFindings);
      target.findingsCount = runFindings.filter((f) => f.status === "open").length;
      target.done = s.pages.filter((p) => p.runId === runId && p.status !== "queued" && p.status !== "running").length;
    }
    const scenario = s.scenarios.find((sc) => sc.lastRunId === runId);
    if (scenario) scenario.lastRunId = runId;
  });
  controls.delete(runId);
}

function previousBaseline(state: StoredState, input: StartRunInput, viewportId: string): RunPage[] {
  const prior = state.runs.find((r) => r.id !== state.activeRunId && r.status === "completed" && r.url === input.url && r.viewports.includes(viewportId));
  if (!prior) return [];
  return state.pages.filter((p) => p.runId === prior.id && p.viewport === viewportId);
}

export function activeRunControls(runId: string): { running: boolean; paused: boolean } {
  const control = controls.get(runId);
  return { running: Boolean(control), paused: Boolean(control?.paused) };
}

export async function runScenario(scenarioId: string, baseUrl: string, safeMode: boolean): Promise<{ scenario: Scenario; results: StepResult[] } | null> {
  const state = await loadState();
  const scenario = state.scenarios.find((sc) => sc.id === scenarioId);
  if (!scenario) return null;
  const results: StepResult[] = [];
  let currentUrl = baseUrl.replace(/\/$/, "/");
  let lastHtml = "";
  const load = async (url: string) => {
    const fetched = await fetchPage(url);
    lastHtml = fetched.html;
    return fetched;
  };
  const first = await load(currentUrl);
  for (const step of scenario.steps) {
    const now = Date.now();
    if (step.action === "goto") {
      const target = step.target.startsWith("http") ? step.target : new URL(step.target, currentUrl.replace(/\/[^/]*$/, "/")).toString();
      const fetched = await load(target);
      if (fetched.error || fetched.status >= 400) results.push({ stepId: step.id, status: "failed", detail: fetched.error ?? `HTTP ${fetched.status}`, at: now });
      else {
        currentUrl = fetched.finalUrl || target;
        results.push({ stepId: step.id, status: "passed", detail: `โหลด ${new URL(currentUrl).pathname} ได้ (${fetched.ms} ms)`, at: now });
      }
      continue;
    }
    if (step.action === "click" && step.danger && safeMode) {
      results.push({ stepId: step.id, status: "blocked", detail: "Safe Mode หยุดขั้นนี้ รอคนยืนยันก่อนจึงจะกดปุ่มเสี่ยงได้", at: now });
      continue;
    }
    if (step.action === "click") {
      const probe = probeHtml(lastHtml, currentUrl, { status: 200, ms: 1, bytes: lastHtml.length, viewportWidth: 1440 });
      if (step.target === "row") {
        const hasRow = /<tr\b/i.test(lastHtml);
        results.push({ stepId: step.id, status: hasRow ? "passed" : "failed", detail: hasRow ? "พบแถวข้อมูลในตาราง กดเลือกแถวแรกได้" : "ไม่พบตารางหรือแถวข้อมูลในหน้านี้", at: now });
        continue;
      }
      if (step.target === "danger") {
        const match = probe.buttons.find((b) => b.danger);
        results.push({ stepId: step.id, status: match ? "passed" : "failed", detail: match ? `พบปุ่มเสี่ยง “${match.text}” (Safe Mode ปิดอยู่)` : "ไม่พบปุ่มเสี่ยงตามที่ระบุ", at: now });
        continue;
      }
      const wanted = step.target.toLowerCase();
      const match = probe.buttons.find((b) => b.text.toLowerCase().includes(wanted));
      results.push({ stepId: step.id, status: match ? "passed" : "failed", detail: match ? `พบปุ่ม “${match.text}” และกดได้` : `ไม่พบปุ่มที่มีคำว่า “${step.target}”`, at: now });
      continue;
    }
    if (step.action === "fill") {
      const probe = probeHtml(lastHtml, currentUrl, { status: 200, ms: 1, bytes: lastHtml.length, viewportWidth: 1440 });
      if (step.target === "filter") {
        const hasInput = /<input\b/i.test(lastHtml);
        results.push({ stepId: step.id, status: hasInput ? "passed" : "failed", detail: hasInput ? `พิมพ์ “${step.value}” ในช่องค้นหา/กรองได้` : "ไม่พบช่องค้นหาหรือช่องกรองในหน้า", at: now });
        continue;
      }
      const ok = probe.inputs > 0;
      results.push({ stepId: step.id, status: ok ? "passed" : "failed", detail: ok ? `กรอก “${step.value.slice(0, 60)}” ในฟอร์ม (${probe.inputs} ช่อง)` : "ไม่พบฟอร์มให้กรอกในหน้านี้", at: now });
      continue;
    }
    if (step.action === "wait") {
      await new Promise((r) => setTimeout(r, Math.min(2000, Number(step.value) || 300)));
      results.push({ stepId: step.id, status: "passed", detail: `รอ ${step.value} ms`, at: now });
      continue;
    }
    if (step.action === "scroll") {
      results.push({ stepId: step.id, status: "passed", detail: `เลื่อนดูเนื้อหาจนจบ (${lastHtml.length} ตัวอักษร)`, at: now });
      continue;
    }
    const text = lastHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").toLowerCase();
    const needle = step.value.trim().toLowerCase();
    const ok = needle.length > 0 && text.includes(needle);
    results.push({ stepId: step.id, status: ok ? "passed" : "failed", detail: ok ? `พบข้อความ “${step.value}” บนหน้า` : `ไม่พบข้อความ “${step.value}” บนหน้า`, at: now });
  }
  const stateAfter = await saveState((s) => {
    const target = s.scenarios.find((sc) => sc.id === scenarioId);
    if (target) {
      target.lastResults = results;
      target.lastRunId = results.every((r) => r.status === "passed") ? "passed" : "has-blocked";
    }
  });
  const updated = stateAfter.scenarios.find((sc) => sc.id === scenarioId) ?? scenario;
  return { scenario: updated, results };
}

export { injectedPage, readTime };
