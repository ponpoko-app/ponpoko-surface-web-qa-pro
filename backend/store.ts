import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { emptyState, type AppState, type Finding, type RunPage } from "../src/model";

export interface StoredState extends AppState {
  findings: Finding[];
  activeRunId: string | null;
  remoteSessions: { profileId: string; cookieCount: number; savedAt: number; valid: boolean }[];
}

export function freshState(): StoredState {
  return { ...emptyState(), findings: [], activeRunId: null, remoteSessions: [] };
}

export function dataDir(): string {
  return process.env.PONPOKO_DATA_DIR || join(process.cwd(), ".web-qa-data");
}

function statePath(): string {
  return join(dataDir(), "state.json");
}

function normalize(raw: Partial<StoredState> | null): StoredState {
  const base = freshState();
  if (!raw || typeof raw !== "object") return base;
  return {
    ...base,
    ...raw,
    settings: { ...base.settings, ...(raw.settings ?? {}) },
    sites: Array.isArray(raw.sites) ? raw.sites : [],
    profiles: Array.isArray(raw.profiles) ? raw.profiles : [],
    runs: Array.isArray(raw.runs) ? raw.runs : [],
    pages: Array.isArray(raw.pages) ? raw.pages : [],
    findings: Array.isArray(raw.findings) ? raw.findings : [],
    scenarios: Array.isArray(raw.scenarios) ? raw.scenarios : [],
    reports: Array.isArray(raw.reports) ? raw.reports : [],
    checklists: Array.isArray(raw.checklists) ? raw.checklists : [],
    remoteSessions: Array.isArray(raw.remoteSessions) ? raw.remoteSessions : [],
  };
}

let cache: StoredState | null = null;
export let loadError: string | null = null;

export async function loadState(): Promise<StoredState> {
  if (cache) return cache;
  try {
    const text = await readFile(statePath(), "utf8");
    cache = normalize(JSON.parse(text) as Partial<StoredState>);
    loadError = null;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      cache = freshState();
      loadError = null;
    } else {
      cache = freshState();
      loadError = `อ่านไฟล์ข้อมูลไม่สำเร็จ: ${code ?? "unknown"}`;
    }
  }
  return cache;
}

export async function saveState(mutate: (state: StoredState) => void): Promise<StoredState> {
  const state = await loadState();
  mutate(state);
  const file = statePath();
  await mkdir(dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(state), "utf8");
  await rename(temp, file);
  return state;
}

export function publicState(state: StoredState): StoredState {
  return { ...state, pages: state.pages.map(lightPage) };
}

export function lightPage(page: RunPage): RunPage {
  return page.probe ? { ...page, html: "", probe: { ...page.probe, text: page.probe.text.slice(0, 600), links: [] } } : { ...page, html: "" };
}

export async function pageHtml(pageId: string): Promise<{ html: string; url: string }> {
  const state = await loadState();
  const page = state.pages.find((p) => p.id === pageId);
  return { html: page?.html ?? "", url: page?.url ?? "" };
}

export function nextId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
