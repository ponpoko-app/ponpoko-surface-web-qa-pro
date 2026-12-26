export type Severity = "critical" | "high" | "medium" | "low";

export const SEVERITY_ORDER: Severity[] = ["critical", "high", "medium", "low"];

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "วิกฤต",
  high: "สูง",
  medium: "กลาง",
  low: "ต่ำ",
};

export const SEVERITY_PENALTY: Record<Severity, number> = {
  critical: 25,
  high: 12,
  medium: 6,
  low: 2,
};

export interface ViewportSpec {
  id: string;
  label: string;
  short: string;
  width: number;
  height: number;
}

export const VIEWPORTS: ViewportSpec[] = [
  { id: "desktop", label: "Desktop 1440×900", short: "Desktop", width: 1440, height: 900 },
  { id: "laptop", label: "Laptop 1280×800", short: "Laptop", width: 1280, height: 800 },
  { id: "mobile", label: "Mobile 390×844", short: "Mobile", width: 390, height: 844 },
];

export function viewportOf(id: string): ViewportSpec {
  return VIEWPORTS.find((v) => v.id === id) ?? VIEWPORTS[0];
}

export interface Environment {
  id: string;
  name: string;
  url: string;
}

export interface Site {
  id: string;
  name: string;
  description: string;
  environments: Environment[];
  createdAt: number;
}

export interface Profile {
  id: string;
  siteId: string;
  name: string;
  role: string;
  environmentId: string | null;
  lastLoginAt: number | null;
  expiresAt: number | null;
  note: string;
}

export type ProfileStatus = "none" | "active" | "expired";

export const PROFILE_STATUS_LABEL: Record<ProfileStatus, string> = {
  none: "ยังไม่ล็อกอิน",
  active: "ใช้งานได้",
  expired: "หมดอายุ",
};

export const SESSION_HOURS = 8;

export function profileStatus(profile: Pick<Profile, "lastLoginAt" | "expiresAt">, now: number): ProfileStatus {
  if (!profile.lastLoginAt || !profile.expiresAt) return "none";
  return profile.expiresAt > now ? "active" : "expired";
}

export interface NetRequest {
  url: string;
  method: string;
  kind: string;
  status: number;
  ms: number;
  size: number;
}

export interface ControlInfo {
  text: string;
  danger: boolean;
  masked: boolean;
}

export interface ImageInfo {
  src: string;
  alt: string;
  broken: boolean;
}

export interface FixedWidth {
  value: number;
  snippet: string;
}

export interface PageProbe {
  url: string;
  path: string;
  finalUrl: string;
  title: string;
  status: number;
  ms: number;
  bytes: number;
  text: string;
  buttons: ControlInfo[];
  images: ImageInfo[];
  forms: number;
  inputs: number;
  labels: number;
  links: string[];
  headings: number;
  missingViewportMeta: boolean;
  fixedWidths: FixedWidth[];
  duplicateIds: string[];
  error: string | null;
}

export interface Finding {
  id: string;
  runId: string;
  pageId: string;
  url: string;
  viewport: string;
  severity: Severity;
  kind: string;
  title: string;
  detail: string;
  evidence: string;
  status: "open" | "ignored";
}

export type PageStatus = "queued" | "running" | "passed" | "issues" | "blocked" | "error";

export interface RunPage {
  id: string;
  runId: string;
  url: string;
  path: string;
  viewport: string;
  status: PageStatus;
  httpStatus: number;
  loadMs: number;
  bytes: number;
  title: string;
  html: string;
  probe: PageProbe | null;
  network: NetRequest[];
  snapshotAt: number;
  diffPercent: number | null;
  diffBasePageId: string | null;
  error: string | null;
}

export type RunStatus = "running" | "paused" | "completed" | "stopped" | "failed";

export interface Run {
  id: string;
  siteId: string | null;
  url: string;
  label: string;
  viewports: string[];
  safeMode: boolean;
  mode: "site" | "demo" | "url";
  status: RunStatus;
  startedAt: number;
  finishedAt: number | null;
  total: number;
  done: number;
  healthScore: number | null;
  findingsCount: number;
  error: string | null;
  blockedControls: number;
}

export type StepAction = "goto" | "click" | "fill" | "wait" | "assert" | "scroll";

export interface ScenarioStep {
  id: string;
  action: StepAction;
  target: string;
  value: string;
  label: string;
  danger: boolean;
}

export interface StepResult {
  stepId: string;
  status: "passed" | "failed" | "blocked";
  detail: string;
  at: number;
}

export interface Scenario {
  id: string;
  name: string;
  prompt: string;
  steps: ScenarioStep[];
  source: "seed" | "ai" | "rules";
  createdAt: number;
  lastRunId: string | null;
  lastResults: StepResult[];
}

export interface ReportDoc {
  id: string;
  runId: string;
  title: string;
  format: "html" | "markdown" | "json";
  filePath: string;
  bytes: number;
  createdAt: number;
}

export interface ChecklistItem {
  id: string;
  text: string;
  matchedFindingIds: string[];
}

export interface Checklist {
  id: string;
  name: string;
  items: ChecklistItem[];
  createdAt: number;
}

export interface AppState {
  sites: Site[];
  profiles: Profile[];
  runs: Run[];
  pages: RunPage[];
  scenarios: Scenario[];
  reports: ReportDoc[];
  checklists: Checklist[];
  settings: { safeMode: boolean; bugMode: boolean };
}

export function emptyState(): AppState {
  return {
    sites: [],
    profiles: [],
    runs: [],
    pages: [],
    scenarios: [],
    reports: [],
    checklists: [],
    settings: { safeMode: true, bugMode: false },
  };
}

export function healthScore(findings: Pick<Finding, "severity" | "status">[]): number {
  let penalty = 0;
  for (const f of findings) {
    if (f.status === "ignored") continue;
    penalty += SEVERITY_PENALTY[f.severity] ?? 2;
  }
  return Math.max(0, Math.min(100, 100 - penalty));
}

export function activeFindings<T extends Pick<Finding, "status">>(findings: T[]): T[] {
  return findings.filter((f) => f.status === "open");
}

export function sortFindings<T extends Pick<Finding, "severity">>(list: T[]): T[] {
  return [...list].sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
}

export function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(html: string): string[] {
  const body = stripTags(html).toLowerCase();
  return body ? body.split(/\s+/).filter(Boolean) : [];
}

export function tokenDiff(prevHtml: string, nextHtml: string): number {
  const a = tokenize(prevHtml);
  const b = tokenize(nextHtml);
  if (a.length === 0 && b.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const token of a) counts.set(token, (counts.get(token) ?? 0) + 1);
  let common = 0;
  for (const token of b) {
    const left = counts.get(token) ?? 0;
    if (left > 0) {
      common += 1;
      counts.set(token, left - 1);
    }
  }
  const similarity = (2 * common) / (a.length + b.length);
  return Math.round(Math.max(0, 1 - similarity) * 100);
}

const DANGER_WORDS = [
  "ลบ",
  "ล้างข้อมูล",
  "อนุมัติ",
  "คืนเงิน",
  "ส่งข้อมูลจริง",
  "ยืนยันการโอน",
  "ออกจากระบบ",
  "delete",
  "remove",
  "approve",
  "refund",
  "logout",
  "sign out",
  "reset",
  "payout",
  "charge",
];

export function dangerMatch(text: string): boolean {
  const lower = text.toLowerCase();
  return DANGER_WORDS.some((word) => lower.includes(word));
}

export function curlCommand(req: Pick<NetRequest, "url" | "method">): string {
  return `curl -X ${req.method.toUpperCase()} '${req.url.replace(/'/g, "'")}' -H 'Accept: */*'`;
}

export function formatMs(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function relativeTime(at: number | null, now: number): string {
  if (!at) return "ยังไม่มี";
  const diff = Math.max(0, now - at);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "เมื่อสักครู่";
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ชั่วโมงที่แล้ว`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} วันที่แล้ว`;
  return new Date(at).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(at: number | null): string {
  if (!at) return "—";
  return new Date(at).toLocaleString("th-TH", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(localhost|127\.0\.0\.1)/i.test(trimmed)) return `http://${trimmed}`;
  return `https://${trimmed}`;
}

export function isValidUrl(raw: string): boolean {
  try {
    const url = new URL(normalizeUrl(raw));
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function summarizeFindings(findings: Finding[]): string {
  const open = activeFindings(findings);
  if (open.length === 0) return "ไม่พบบั๊กในรอบนี้ค่ะ";
  const counts = SEVERITY_ORDER.map((s) => `${SEVERITY_LABEL[s]} ${open.filter((f) => f.severity === s).length}`).join(" · ");
  const top = sortFindings(open)[0];
  return `พบ ${open.length} รายการ (${counts}) — หนักที่สุด: ${top.title}`;
}
