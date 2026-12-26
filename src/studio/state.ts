import type { LiveState } from "../api";
import type { Finding, Run, RunPage } from "../model";

export interface StudioState {
  data: LiveState | null;
  runId: string | null;
  pageId: string | null;
  viewerViewport: string;
  expanded: Set<string>;
  scope: "page" | "run";
  showIgnored: boolean;
  netFilter: string;
  viewports: Set<string>;
  selectedSiteId: string | null;
  activeEnvId: string | null;
  editingSiteId: string | null;
  envDraft: { id?: string; name: string; url: string }[];
  profileSiteId: string | null;
  pageHtml: Map<string, string>;
  scenarioId: string | null;
  followLast: boolean;
  busy: boolean;
}

export const studio: StudioState = {
  data: null,
  runId: null,
  pageId: null,
  viewerViewport: "desktop",
  expanded: new Set(),
  scope: "page",
  showIgnored: false,
  netFilter: "all",
  viewports: new Set(["desktop", "mobile"]),
  selectedSiteId: null,
  activeEnvId: null,
  editingSiteId: null,
  envDraft: [],
  profileSiteId: null,
  pageHtml: new Map(),
  scenarioId: null,
  followLast: true,
  busy: false,
};

export function $(id: string): HTMLElement | null {
  return document.getElementById(id);
}

export function field<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

export function currentRun(): Run | null {
  if (!studio.data || !studio.runId) return null;
  return studio.data.runs.find((r) => r.id === studio.runId) ?? null;
}

export function runPages(): RunPage[] {
  if (!studio.data || !studio.runId) return [];
  return studio.data.pages.filter((p) => p.runId === studio.runId);
}

export function runFindings(): Finding[] {
  if (!studio.data || !studio.runId) return [];
  return studio.data.findings.filter((f) => f.runId === studio.runId);
}

export function selectedPage(): RunPage | null {
  const pages = runPages();
  return pages.find((p) => p.id === studio.pageId) ?? pages[pages.length - 1] ?? null;
}

export function setNote(text: string): void {
  const el = $("run-note");
  if (el) el.textContent = text;
}
