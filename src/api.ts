import type { SurfaceClient } from "@ponpoko-app/surface-sdk";
import type { AppState, Checklist, Finding, ReportDoc, Run, RunPage, Scenario, Site, StepResult } from "./model";

export interface DemoStatus {
  running: boolean;
  url: string;
  bugMode: boolean;
}

export interface LiveState extends AppState {
  findings: Finding[];
  activeRunId: string | null;
  remoteSessions: { profileId: string; cookieCount: number; savedAt: number; valid: boolean }[];
  demo: DemoStatus;
  loadError: string | null;
}

export function createApi(host: SurfaceClient) {
  const call = <T>(method: string, params?: unknown): Promise<T> =>
    (host.backend as unknown as (m: string, p?: unknown) => Promise<T>)(method, params);
  return {
    load: () => call<LiveState>("state.load"),
    setSettings: (p: { safeMode?: boolean; bugMode?: boolean }) => call<LiveState>("settings.set", p),
    pageDetail: (pageId: string) => call<{ page: RunPage | null; html: string }>("page.detail", { pageId }),
    ensureDemo: () => call<{ url: string; status: DemoStatus }>("demo.ensure"),
    saveSite: (p: { id?: string; name: string; description: string; environments: { id?: string; name: string; url: string }[] }) => call<LiveState>("site.save", p),
    deleteSite: (siteId: string) => call<LiveState>("site.delete", { siteId }),
    saveProfile: (p: { id?: string; siteId: string; name: string; role?: string; environmentId?: string | null }) => call<LiveState>("profile.save", p),
    deleteProfile: (profileId: string) => call<LiveState>("profile.delete", { profileId }),
    openLogin: (profileId: string, url: string) => call<{ opened: boolean; targetUrl: string; note: string; state: LiveState }>("profile.login.open", { profileId, url }),
    markLogin: (profileId: string, action: "connected" | "cleared") => call<LiveState>("profile.login.mark", { profileId, action }),
    startRun: (p: { url: string; viewports: string[]; safeMode: boolean; mode: "site" | "demo" | "url"; siteId: string | null; label: string; onlyBrokenPaths?: string[] }) => call<{ run: Run; state: LiveState }>("run.start", p),
    pause: (runId: string) => call<{ ok: boolean }>("run.pause", { runId }),
    resume: (runId: string) => call<{ ok: boolean }>("run.resume", { runId }),
    stop: (runId: string) => call<{ ok: boolean }>("run.stop", { runId }),
    live: (runId?: string) => call<{ run: Run | null; pages: RunPage[]; findings: Finding[]; state: LiveState }>("run.live", { runId }),
    ignoreFinding: (findingId: string) => call<LiveState>("finding.ignore", { findingId }),
    parseScenario: (prompt: string, useAi: boolean) => call<{ scenario: Scenario; state: LiveState }>("scenario.parse", { prompt, useAi }),
    runScenario: (scenarioId: string, baseUrl: string, safeMode: boolean) => call<{ scenario: Scenario; results: StepResult[]; state: LiveState }>("scenario.run", { scenarioId, baseUrl, safeMode }),
    deleteScenario: (scenarioId: string) => call<LiveState>("scenario.delete", { scenarioId }),
    importChecklist: (name: string, text: string) => call<{ checklist: Checklist; state: LiveState }>("checklist.import", { name, text }),
    importChecklistFile: (path: string) => call<{ checklist: Checklist; state: LiveState }>("checklist.import.file", { path }),
    evaluateChecklist: (runId: string) => call<LiveState>("checklist.evaluate", { runId }),
    generateReport: (runId: string, format: "html" | "markdown" | "json") => call<{ report: ReportDoc; state: LiveState }>("report.generate", { runId, format }),
    summarize: (runId: string, style: "summary" | "triage" | "devMessage") => call<{ text: string; usedAi: boolean }>("qa.summarize", { runId, style }),
  };
}

export type Api = ReturnType<typeof createApi>;

export function siteUrl(site: Site | null, environmentId?: string | null): string {
  if (!site) return "";
  const env = site.environments.find((e) => e.id === environmentId) ?? site.environments[0];
  return env?.url ?? "";
}
