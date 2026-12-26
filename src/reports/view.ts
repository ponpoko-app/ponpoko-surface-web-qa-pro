import { SEVERITY_LABEL, activeFindings, formatBytes, formatDateTime, formatMs, sortFindings, type Checklist, type Finding, type ReportDoc, type Run, type RunPage } from "../model";
import { esc, severityBadge } from "../view";

export function runList(runs: Run[], selectedId: string | null): string {
  if (runs.length === 0) return `<div class="pp-empty"><p>ยังไม่มีรอบทดสอบ</p><span class="qa-sub">กลับไปหน้า Studio เพื่อรันรอบแรก</span></div>`;
  return runs
    .map((r) => `<button class="qa-nav-row${r.id === selectedId ? " is-on" : ""}" type="button" data-action="select-run" data-run-id="${esc(r.id)}"><span class="qa-grow"><span class="qa-row-title qa-truncate" data-pp-tooltip="${esc(r.label)}" title="${esc(r.label)}">${esc(r.label)}</span><span class="qa-sub">${esc(formatDateTime(r.startedAt))} · คะแนน ${r.healthScore ?? "—"} · ${r.findingsCount} บั๊ก</span></span></button>`)
    .join("");
}

export function reportHead(run: Run | null, pages: RunPage[], findings: Finding[]): string {
  if (!run) return `<div class="pp-empty"><p>เลือกรอบทางซ้ายเพื่อเริ่มออกรายงาน</p></div>`;
  const open = activeFindings(findings);
  const totalBytes = pages.reduce((sum, p) => sum + p.bytes, 0);
  return `<div class="qa-report-title">${esc(run.label)}</div>
    <div class="qa-sub">${esc(run.url)} · ${esc(formatDateTime(run.startedAt))} · Safe Mode ${run.safeMode ? "เปิด" : "ปิด"}</div>
    <div class="qa-kpi-row qa-kpi-inline">
      <div class="qa-kpi"><span class="pp-stat-label">คะแนนสุขภาพ</span><b class="pp-stat-value">${run.healthScore ?? "—"}<span class="pp-stat-sub">/100</span></b></div>
      <div class="qa-kpi"><span class="pp-stat-label">หน้า</span><b class="pp-stat-value">${pages.length}<span class="pp-stat-sub">หน้า</span></b></div>
      <div class="qa-kpi"><span class="pp-stat-label">บั๊กเปิด</span><b class="pp-stat-value">${open.length}<span class="pp-stat-sub">รายการ</span></b></div>
      <div class="qa-kpi"><span class="pp-stat-label">ขนาดรวม</span><b class="pp-stat-value">${esc(formatBytes(totalBytes))}</b></div>
    </div>`;
}

export function bugRows(findings: Finding[], pages: RunPage[]): string {
  const list = sortFindings(activeFindings(findings));
  if (list.length === 0) return `<div class="pp-empty"><span class="qa-sub">รอบนี้ไม่มีบั๊กที่ยังเปิด</span></div>`;
  const pageById = new Map(pages.map((p) => [p.id, p]));
  return list
    .map((f, i) => {
      const page = pageById.get(f.pageId);
      const priority = i === 0 ? "ต้องแก้ก่อน" : f.severity === "critical" || f.severity === "high" ? "ควรแก้รอบนี้" : "เก็บไว้คิวถัดไป";
      return `<div class="qa-bug-card" data-sev="${f.severity}">
        <div class="qa-row qa-wrap">${severityBadge(f.severity)}<span class="qa-row-title qa-grow">${esc(f.title)}</span><span class="qa-prio">${esc(priority)}</span></div>
        <p class="qa-bug-detail">${esc(f.detail)}</p>
        <div class="qa-sub">${esc(new URL(f.url).pathname)} @ ${esc(f.viewport)} · HTTP ${page?.httpStatus ?? "—"} · ${esc(formatMs(page?.loadMs ?? 0))}</div>
        <pre class="qa-evidence">${esc(f.evidence)}</pre>
      </div>`;
    })
    .join("");
}

export function checklistPanel(checklists: Checklist[], findings: Finding[]): string {
  if (checklists.length === 0) {
    return `<div class="pp-empty"><p>ยังไม่ได้แนบ checklist</p><span class="qa-sub">แนบ checklist หรือ spec เพื่อตรวจว่าแต่ละข้อมีบั๊กเกี่ยวข้องหรือไม่</span></div>`;
  }
  const open = activeFindings(findings);
  return checklists
    .map((list) => {
      const items = list.items
        .map((item) => {
          const hit = open.filter((f) => item.matchedFindingIds.includes(f.id));
          return `<li class="qa-check-item" data-state="${hit.length ? "issue" : "ok"}">
            <span class="qa-check-mark">${hit.length ? "!" : "✓"}</span>
            <div class="qa-grow"><div class="qa-row-title">${esc(item.text)}</div>${hit.length ? `<div class="qa-sub">เกี่ยวข้องกับบั๊ก: ${hit.map((h) => esc(h.title)).join(", ")}</div>` : `<div class="qa-sub">ไม่พบบั๊กที่เกี่ยวข้องในรอบนี้</div>`}</div>
          </li>`;
        })
        .join("");
      const failing = list.items.filter((i) => i.matchedFindingIds.length > 0).length;
      return `<div class="qa-checklist"><div class="qa-row"><b>${esc(list.name)}</b><span class="qa-sub">${list.items.length} ข้อ · ผ่าน ${list.items.length - failing} · มีประเด็น ${failing}</span></div><ul class="qa-check-list">${items}</ul></div>`;
    })
    .join("");
}

export function readinessCard(): string {
  return `<div class="qa-section-row"><h3 class="pp-section-header">ตรวจความพร้อมเผยแพร่</h3><span class="pp-badge">พร้อม</span></div>
    <div class="qa-ready-grid">
      <div><span class="qa-ready-mark">✓</span><div><b>dependency ภายนอกน้อยที่สุด</b><div class="qa-sub">frontend ใช้ SDK ที่มาพร้อม Ponpoko · backend รันในตัว ไม่ต้องลง Playwright หรือ Chrome เสริม</div></div></div>
      <div><span class="qa-ready-mark">✓</span><div><b>ไฟล์รายงานออฟไลน์</b><div class="qa-sub">HTML เดียวมีทั้งภาพหน้า ตาราง Network และคำสั่ง curl เปิดดูได้โดยไม่ต้องต่อเน็ต</div></div></div>
      <div><span class="qa-ready-mark">✓</span><div><b>ข้อมูลอยู่ในเครื่อง</b><div class="qa-sub">เก็บในโฟลเดอร์ข้อมูลของ surface ใน Ponpoko</div></div></div>
    </div>
    <div class="qa-row"><button class="pp-button" type="button" data-action="publish">เปิด Studio → Publish</button><span class="qa-sub">เผยแพร่ผ่าน Studio ใน Ponpoko</span></div>`;
}

export function reportHistory(reports: ReportDoc[]): string {
  if (reports.length === 0) return `<div class="pp-empty"><span class="qa-sub">ยังไม่มีไฟล์ที่ส่งออก — กด “ส่งออก HTML” ด้านบน</span></div>`;
  const formatLabel: Record<ReportDoc["format"], string> = { html: "HTML ออฟไลน์", markdown: "Markdown", json: "JSON" };
  return reports
    .map((doc) => `<div class="qa-report-row"><span class="qa-badge-format">${esc(formatLabel[doc.format])}</span><div class="qa-grow"><div class="qa-row-title qa-truncate" data-pp-tooltip="${esc(doc.filePath)}" title="${esc(doc.filePath)}">${esc(doc.title)}</div><div class="qa-sub">${esc(formatDateTime(doc.createdAt))} · ${esc(formatBytes(doc.bytes))} · ${esc(doc.filePath)}</div></div></div>`)
    .join("");
}

export function sideSummary(run: Run | null, pages: RunPage[], findings: Finding[], checklists: Checklist[]): string {
  if (!run) return `<div class="pp-empty"><span class="qa-sub">ยังไม่ได้เลือกรอบ</span></div>`;
  const open = sortFindings(activeFindings(findings));
  const counts = (["critical", "high", "medium", "low"] as const).map((s) => `<div class="qa-kv"><span>${esc(SEVERITY_LABEL[s])}</span><b class="qa-num">${open.filter((f) => f.severity === s).length}</b></div>`).join("");
  return `<div class="qa-section"><h3 class="pp-section-header">ตามความรุนแรง</h3>${counts}</div>
    <div class="qa-section"><h3 class="pp-section-header">หน้าในรอบ</h3>${pages.map((p) => `<div class="qa-kv"><span class="qa-truncate" data-pp-tooltip="${esc(p.path)}" title="${esc(p.path)}">${esc(p.path)}</span><b class="qa-num">${esc(formatMs(p.loadMs))}</b></div>`).join("") || '<span class="qa-sub">ไม่มีหน้า</span>'}</div>
    <div class="qa-section"><h3 class="pp-section-header">Coverage</h3><div class="qa-kv"><span>checklist ที่แนบ</span><b class="qa-num">${checklists.length}</b></div><div class="qa-kv"><span>จอที่ทดสอบ</span><b class="qa-num">${run.viewports.length}</b></div></div>`;
}
