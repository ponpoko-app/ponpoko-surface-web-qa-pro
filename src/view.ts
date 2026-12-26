import { escapeHtml } from "@ponpoko-app/surface-sdk/ui";
import {
  PROFILE_STATUS_LABEL,
  SEVERITY_LABEL,
  SEVERITY_ORDER,
  formatBytes,
  formatDateTime,
  formatMs,
  profileStatus,
  relativeTime,
  viewportOf,
  type Finding,
  type Profile,
  type Run,
  type RunPage,
  type Severity,
} from "./model";

export { escapeHtml };

export const esc = escapeHtml;

export const ICONS = {
  play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="9" y1="5" x2="9" y2="19"/><line x1="15" y1="5" x2="15" y2="19"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21 3 21 9 15 9"/></svg>',
  save: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
  shield: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  zoom: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.7" y2="16.7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
};

export function severityBadge(severity: Severity): string {
  return `<span class="sev-pill sev-${severity}">${esc(SEVERITY_LABEL[severity])}</span>`;
}

export function statusLabel(status: RunPage["status"]): string {
  switch (status) {
    case "queued": return "รอคิว";
    case "running": return "กำลังทดสอบ";
    case "passed": return "ผ่าน";
    case "issues": return "พบบั๊ก";
    case "blocked": return "ถูกกันไว้";
    case "error": return "เชื่อมต่อไม่ได้";
  }
}

export function runStatusLabel(run: Run): string {
  switch (run.status) {
    case "running": return "กำลังรัน";
    case "paused": return "พักอยู่";
    case "completed": return "เสร็จสิ้น";
    case "stopped": return "หยุดกลางทาง";
    case "failed": return "ล้มเหลว";
  }
}

export function profileRow(profile: Profile, now: number, activeEnvId?: string | null): string {
  const status = profileStatus(profile, now);
  const cls = status === "active" ? "ok" : status === "expired" ? "warn" : "muted";
  return `<div class="pp-list-item qa-profile-row" data-profile-id="${esc(profile.id)}">
    <div class="qa-grow">
      <div class="qa-row-title">${esc(profile.name)}${profile.role ? ` <span class="qa-tag">${esc(profile.role)}</span>` : ""}</div>
      <div class="qa-sub">${status === "none" ? "ยังไม่ได้ล็อกอิน" : `ล็อกอิน${relativeTime(profile.lastLoginAt, now)} · ${status === "active" ? `เหลืออีก ${Math.max(0, Math.round(((profile.expiresAt ?? 0) - now) / 60000))} นาที` : `หมดอายุ${relativeTime(profile.expiresAt, now)}`}`}</div>
    </div>
    <span class="qa-state ${cls}">${esc(PROFILE_STATUS_LABEL[status])}</span>
    <button class="pp-button" type="button" data-action="profile-login" data-profile-id="${esc(profile.id)}" data-env-id="${esc(activeEnvId ?? "")}">${status === "active" ? "จัดการ session" : "เตรียมโปรไฟล์ล็อกอิน"}</button>
  </div>`;
}

export function findingRow(finding: Finding, expanded: boolean): string {
  return `<div class="qa-finding" data-finding-id="${esc(finding.id)}" data-sev="${finding.severity}"${finding.status === "ignored" ? ' data-ignored="true"' : ""}>
    <button class="qa-finding-head" type="button" data-action="toggle-finding" data-finding-id="${esc(finding.id)}" aria-expanded="${expanded}">
      ${severityBadge(finding.severity)}
      <span class="qa-grow qa-truncate" data-pp-tooltip="${esc(finding.title)}" title="${esc(finding.title)}">${esc(finding.title)}</span>
      <span class="qa-sub qa-nowrap">${esc(finding.viewport)}</span>
    </button>
    ${expanded ? `<div class="qa-finding-body">
      <p class="qa-finding-detail">${esc(finding.detail)}</p>
      <div class="qa-sub">${esc(finding.url)}</div>
      <pre class="qa-evidence">${esc(finding.evidence)}</pre>
      <div class="pp-row">
        <button class="pp-button" type="button" data-action="ignore-finding" data-finding-id="${esc(finding.id)}">${finding.status === "ignored" ? "เปิดอีกครั้ง" : "ไม่นับเป็นบั๊ก"}</button>
        <span class="qa-sub">${finding.status === "ignored" ? "ข้ามแล้ว ไม่คิดในคะแนน" : "นับในคะแนนสุขภาพ"}</span>
      </div>
    </div>` : ""}
  </div>`;
}

export function groupedFindings(findings: Finding[], expandedIds: Set<string>, showIgnored: boolean): string {
  const list = findings.filter((f) => showIgnored || f.status === "open");
  if (list.length === 0) {
    return `<div class="pp-empty"><p>ยังไม่พบบั๊กในหน้านี้</p><span class="qa-sub">รันการทดสอบเพื่อเก็บผล</span></div>`;
  }
  return SEVERITY_ORDER.map((sev) => {
    const items = list.filter((f) => f.severity === sev);
    if (items.length === 0) return "";
    return `<section class="qa-sev-group"><h4 class="qa-section-label">${esc(SEVERITY_LABEL[sev])} · ${items.length}</h4>${items.map((f) => findingRow(f, expandedIds.has(f.id))).join("")}</section>`;
  }).join("");
}

export interface SparkPoint {
  x: number;
  y: number;
  label: string;
}

export function lineChart(values: number[], opts: { width?: number; height?: number; min?: number; max?: number; unit?: string; labels?: string[] }): string {
  const width = opts.width ?? 620;
  const height = opts.height ?? 180;
  const pad = { l: 38, r: 14, t: 14, b: 26 };
  if (values.length === 0) return `<div class="pp-empty"><span class="qa-sub">ยังไม่มีข้อมูลให้วาดกราฟ</span></div>`;
  const min = opts.min ?? Math.min(...values, 0);
  const maxRaw = opts.max ?? Math.max(...values);
  const max = maxRaw === min ? min + 1 : maxRaw;
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const px = (i: number) => pad.l + (values.length === 1 ? innerW / 2 : (i / (values.length - 1)) * innerW);
  const py = (v: number) => pad.t + innerH - ((v - min) / (max - min)) * innerH;
  const points = values.map((v, i) => ({ x: px(i), y: py(v), v, label: opts.labels?.[i] ?? "" }));
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const area = `${path} L${points[points.length - 1].x.toFixed(1)} ${pad.t + innerH} L${points[0].x.toFixed(1)} ${pad.t + innerH} Z`;
  const gridVals = [min, (min + max) / 2, max];
  const grid = gridVals
    .map((v) => `<line x1="${pad.l}" x2="${width - pad.r}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" class="qa-grid-line"/><text x="${pad.l - 6}" y="${(py(v) + 4).toFixed(1)}" text-anchor="end" class="qa-axis">${Math.round(v)}${esc(opts.unit ?? "")}</text>`)
    .join("");
  const dots = points
    .map((p) => `<g><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" class="qa-dot"/><title>${esc(p.label)}: ${Math.round(p.v)}${esc(opts.unit ?? "")}</title></g>`)
    .join("");
  const ticks = points
    .filter((_, i) => values.length <= 8 || i % Math.ceil(values.length / 6) === 0 || i === values.length - 1)
    .map((p) => `<text x="${p.x.toFixed(1)}" y="${height - 8}" text-anchor="middle" class="qa-axis">${esc(p.label)}</text>`)
    .join("");
  return `<svg class="qa-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="กราฟเส้น">${grid}<path d="${area}" class="qa-area"/><path d="${path}" class="qa-line"/>${dots}${ticks}</svg>`;
}

export function pageRow(page: RunPage, selected: boolean, now: number): string {
  const spec = viewportOf(page.viewport);
  return `<button class="qa-page-row" type="button" data-action="select-page" data-page-id="${esc(page.id)}" data-status="${page.status}"${selected ? ' aria-current="true"' : ""}>
    <span class="qa-page-dot" data-status="${page.status}"></span>
    <span class="qa-grow">
      <span class="qa-row-title qa-truncate" data-pp-tooltip="${esc(page.path)} · ${esc(spec.label)}" title="${esc(page.path)} · ${esc(spec.label)}">${esc(page.path)}</span>
      <span class="qa-sub">${esc(spec.short)} · ${esc(statusLabel(page.status))}${page.httpStatus ? ` · ${page.httpStatus}` : ""}${page.loadMs ? ` · ${esc(formatMs(page.loadMs))}` : ""}${page.diffPercent !== null ? ` · ต่าง ${page.diffPercent}%` : ""}</span>
    </span>
    <span class="qa-sub qa-nowrap">${esc(relativeTime(page.snapshotAt, now))}</span>
  </button>`;
}

export function networkRow(req: { url: string; method: string; kind: string; status: number; ms: number; size: number }, index: number): string {
  const shortUrl = (() => {
    try {
      const u = new URL(req.url);
      return `${u.pathname}${u.search}`;
    } catch {
      return req.url;
    }
  })();
  return `<tr>
    <td class="qa-method">${esc(req.method)}</td>
    <td class="qa-num">${req.status || "—"}</td>
    <td>${esc(req.kind)}</td>
    <td class="qa-net-url"><span class="qa-truncate" data-pp-tooltip="${esc(req.url)}" title="${esc(req.url)}">${esc(shortUrl)}</span></td>
    <td class="qa-num">${esc(formatMs(req.ms))}</td>
    <td class="qa-num">${esc(formatBytes(req.size))}</td>
    <td><button class="pp-icon-button qa-icon-sm" type="button" data-action="copy-curl" data-net-index="${index}" aria-label="Copy as curl" data-pp-tooltip="Copy as curl">${ICONS.copy}</button></td>
  </tr>`;
}

export function timestamp(at: number | null): string {
  return formatDateTime(at);
}
