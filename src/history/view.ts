import { SEVERITY_LABEL, activeFindings, formatDateTime, formatMs, sortFindings, type Finding, type Run, type RunPage } from "../model";
import { esc, lineChart, severityBadge } from "../view";

function stageHtml(pageId: string, html: string, viewport: string): string {
  const width = viewport === "mobile" ? 390 : 1100;
  const scale = viewport === "mobile" ? 0.42 : 0.44;
  return `<div class="qa-run-shot"><iframe title="${esc(pageId)}" sandbox srcdoc="${esc(html)}" style="width:${width}px;height:${Math.round(width * 1.1)}px;transform:scale(${scale})"></iframe></div>`;
}

export function stageChart(pages: RunPage[]): string {
  const items = pages
    .map((p) => {
      const findings = (p.probe ? p.probe.buttons.length : 0) + (p.status === "error" ? 1 : 0);
      return `<div class="qa-stage" data-status="${p.status}"><div class="qa-stage-head"><span class="qa-truncate" data-pp-tooltip="${esc(p.path)}" title="${esc(p.path)}">${esc(p.path)}</span><span class="qa-sub qa-nowrap">${esc(p.viewport)}</span></div>${p.status === "running" ? '<div class="qa-loader-wrap"><img src="/__ponpoko/ponpoko-loading.svg" alt="" width="36" height="36"></div>' : p.status === "error" ? `<div class="pp-banner" data-tone="error">${esc(p.error ?? "โหลดไม่สำเร็จ")}</div>` : `<div class="qa-stage-shot" data-preview-page="${esc(p.id)}" data-viewport="${esc(p.viewport)}"></div>`}<div class="qa-stage-foot"><span class="pp-badge">${esc(p.status)}</span><span class="qa-sub">HTTP ${p.httpStatus || "—"} · ${esc(formatMs(p.loadMs))}</span></div></div>`;
    })
    .join("");
  return items || `<div class="pp-empty"><span class="qa-sub">รอบนี้ยังไม่มีหน้า</span></div>`;
}

export function findingsList(findings: Finding[]): string {
  const list = sortFindings(activeFindings(findings));
  if (list.length === 0) return `<div class="pp-empty"><span class="qa-sub">รอบนี้ไม่พบบั๊กที่ยังเปิด</span></div>`;
  return list
    .map((f) => `<div class="qa-finding-row" data-sev="${f.severity}">${severityBadge(f.severity)}<div class="qa-grow"><div class="qa-row-title">${esc(f.title)}</div><div class="qa-sub">${esc(new URL(f.url).pathname)} @ ${esc(f.viewport)} · ${esc(SEVERITY_LABEL[f.severity])}</div></div></div>`)
    .join("");
}

export interface RunSummary {
  run: Run;
  avgLoad: number;
  pages: RunPage[];
}

export function runKpis(runs: Run[], pages: RunPage[], findings: Finding[]): string {
  const latest = runs[0] ?? null;
  if (!latest) {
    return `<div class="pp-empty"><p>ยังไม่มีประวัติการทดสอบ</p><span class="qa-sub">กลับไปหน้า Studio เพื่อเริ่มรอบแรก</span></div>`;
  }
  const samples = runs.slice(0, 8).reverse();
  const scoreValues = samples.map((r) => r.healthScore ?? 0);
  const loadValues = samples.map((r) => Math.round(pages.filter((p) => p.runId === r.id).reduce((sum, p) => sum + p.loadMs, 0) / Math.max(1, pages.filter((p) => p.runId === r.id).length)));
  const labels = samples.map((r) => new Date(r.startedAt).toLocaleDateString("th-TH", { day: "numeric", month: "short" }));
  return `<div class="qa-kpi"><span class="pp-stat-label">คะแนนล่าสุด</span><b class="pp-stat-value">${latest.healthScore ?? "—"}<span class="pp-stat-sub">/100</span></b><span class="qa-sub">${esc(latest.label)} · ${esc(formatDateTime(latest.startedAt))}</span></div>
  <div class="qa-kpi"><span class="pp-stat-label">หน้าในรอบล่าสุด</span><b class="pp-stat-value">${pages.filter((p) => p.runId === latest.id).length}<span class="pp-stat-sub">หน้า</span></b><span class="qa-sub">${esc(latest.viewports.join(", "))}</span></div>
  <div class="qa-kpi"><span class="pp-stat-label">บั๊กที่ยังเปิด</span><b class="pp-stat-value">${activeFindings(findings.filter((f) => f.runId === latest.id)).length}<span class="pp-stat-sub">รายการ</span></b><span class="qa-sub">Safe Mode กันไว้ ${latest.blockedControls} ปุ่ม</span></div>
  <div class="qa-kpi"><span class="pp-stat-label">เวลาโหลดเฉลี่ย</span><b class="pp-stat-value">${esc(formatMs(loadValues[loadValues.length - 1] ?? 0))}</b><span class="qa-sub">จาก ${samples.length} รอบล่าสุด</span></div>
  <div class="qa-chart-block"><div id="score-chart" data-values="${esc(JSON.stringify(scoreValues))}" data-labels="${esc(JSON.stringify(labels))}"></div></div>
  <div class="qa-chart-block"><div id="load-chart" data-values="${esc(JSON.stringify(loadValues))}" data-labels="${esc(JSON.stringify(labels))}"></div></div>`;
}

export function renderScoreChart(el: HTMLElement, values: number[], labels: string[]): void {
  el.innerHTML = lineChart(values, { min: 0, max: 100, labels, unit: "" });
}

export function renderLoadChart(el: HTMLElement, values: number[], labels: string[]): void {
  el.innerHTML = lineChart(values, { min: 0, labels, unit: "ms" });
}

export function regressionBand(regression: { newFindings: string[]; fixedFindings: string[]; scoreDelta: number | null }, run: Run | null): string {
  if (!run) return "";
  const delta = regression.scoreDelta;
  const tone = delta === null ? "info" : delta < 0 ? "error" : delta > 0 ? "success" : "info";
  const deltaText = delta === null ? "ยังไม่มีรอบก่อนหน้าให้เทียบ" : delta < 0 ? `คะแนนลดลง ${Math.abs(delta)}` : delta > 0 ? `คะแนนเพิ่มขึ้น ${delta}` : "คะแนนเท่าเดิม";
  return `<div class="qa-regression" data-tone="${tone}">
    <div><span class="qa-reg-label">${delta === null ? "Regression" : delta < 0 ? "ถอยหลัง" : delta > 0 ? "ดีขึ้น" : "ทรงตัว"}</span><b>${esc(deltaText)}</b></div>
    <div class="qa-reg-item"><span class="pp-badge">พังเพิ่มใหม่</span><b class="qa-num">${regression.newFindings.length}</b></div>
    <div class="qa-reg-item"><span class="pp-badge">แก้หายแล้ว</span><b class="qa-num">${regression.fixedFindings.length}</b></div>
    ${regression.newFindings.slice(0, 2).map((t) => `<span class="qa-reg-chip">+ ${esc(t)}</span>`).join("")}
  </div>`;
}

export function runTableRows(runs: Run[], selectedId: string | null): string {
  if (runs.length === 0) return "";
  return `<table class="qa-history-table"><thead><tr><th>เวลา</th><th>เว็บ</th><th>จอ</th><th>หน้า</th><th>คะแนน</th><th>บั๊ก</th><th>สถานะ</th></tr></thead><tbody>${runs
    .map((r) => `<tr data-action="select-run" data-run-id="${esc(r.id)}"${r.id === selectedId ? ' class="is-on"' : ""}><td class="qa-num">${esc(formatDateTime(r.startedAt))}</td><td><span class="qa-truncate" data-pp-tooltip="${esc(r.label)}" title="${esc(r.label)}">${esc(r.label)}</span></td><td>${esc(r.viewports.join(", "))}</td><td class="qa-num">${r.done}/${r.total}</td><td class="qa-num"><b>${r.healthScore ?? "—"}</b></td><td class="qa-num">${r.findingsCount}</td><td><span class="pp-badge">${esc(r.status)}</span></td></tr>`)
    .join("")}</tbody></table>`;
}

export { stageHtml };
