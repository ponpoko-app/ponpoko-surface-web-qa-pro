import { SEVERITY_LABEL, curlCommand, formatBytes, formatDateTime, formatMs, type Finding, type Run, type RunPage, type Site } from "./model";

function esc(value: unknown): string {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export interface ReportInput {
  run: Run;
  pages: RunPage[];
  findings: Finding[];
  site: Site | null;
  regression: { newFindings: string[]; fixedFindings: string[]; scoreDelta: number | null };
}

export function buildMarkdownReport(input: ReportInput): string {
  const { run, pages, findings, site, regression } = input;
  const lines: string[] = [];
  lines.push(`# QA Report — ${run.label}`);
  lines.push("");
  lines.push(`- URL: ${run.url}`);
  lines.push(`- Environment: ${site?.name ?? "-"}`);
  lines.push(`- Started: ${formatDateTime(run.startedAt)}`);
  lines.push(`- Viewports: ${run.viewports.join(", ")}`);
  lines.push(`- Safe Mode: ${run.safeMode ? "on" : "off"}`);
  lines.push(`- Health score: ${run.healthScore ?? "-"}/100`);
  lines.push(`- Pages: ${pages.length} · Findings: ${findings.filter((f) => f.status === "open").length}`);
  lines.push("");
  lines.push("## Regression");
  lines.push(`- New: ${regression.newFindings.length}`);
  lines.push(`- Fixed: ${regression.fixedFindings.length}`);
  lines.push(`- Score delta: ${regression.scoreDelta === null ? "-" : `${regression.scoreDelta > 0 ? "+" : ""}${regression.scoreDelta}`}`);
  lines.push("");
  lines.push("## Pages");
  lines.push("| Page | Viewport | Status | HTTP | Load | Diff |");
  lines.push("| --- | --- | --- | --- | --- | --- |");
  for (const page of pages) {
    lines.push(`| ${page.path} | ${page.viewport} | ${page.status} | ${page.httpStatus} | ${formatMs(page.loadMs)} | ${page.diffPercent === null ? "-" : `${page.diffPercent}%`} |`);
  }
  lines.push("");
  lines.push("## Findings");
  if (findings.length === 0) lines.push("No findings.");
  for (const f of findings) {
    lines.push(`### [${SEVERITY_LABEL[f.severity]}] ${f.title}`);
    lines.push(`- Page: ${new URL(f.url).pathname} @ ${f.viewport}`);
    lines.push(`- Detail: ${f.detail}`);
    lines.push(`- Evidence: ${f.evidence}`);
    lines.push("");
  }
  lines.push("## Network");
  for (const page of pages) {
    for (const req of page.network) {
      lines.push(`- ${req.method} ${req.status} ${req.url} (${formatMs(req.ms)}, ${formatBytes(req.size)})`);
      lines.push(`  \`\`\`sh\n  ${curlCommand(req)}\n  \`\`\``);
    }
  }
  return lines.join("\n");
}

export function buildHtmlReport(input: ReportInput): string {
  const { run, pages, findings, site, regression } = input;
  const open = findings.filter((f) => f.status === "open");
  const pageRows = pages
    .map((p) => `<tr><td>${esc(p.path)}</td><td>${esc(p.viewport)}</td><td>${esc(p.status)}</td><td>${p.httpStatus}</td><td>${esc(formatMs(p.loadMs))}</td><td>${p.diffPercent === null ? "-" : `${p.diffPercent}%`}</td><td>${esc(p.title || "-")}</td></tr>`)
    .join("");
  const findingCards = findings
    .map((f) => `<article class="finding sev-${f.severity}"><h3><span class="sev">${esc(SEVERITY_LABEL[f.severity])}</span> ${esc(f.title)}</h3><p>${esc(f.detail)}</p><p class="meta">${esc(new URL(f.url).pathname)} @ ${esc(f.viewport)} · ${esc(f.kind)}</p><pre>${esc(f.evidence)}</pre></article>`)
    .join("");
  const netRows = pages
    .flatMap((p) => p.network.map((r) => `<tr><td>${esc(p.path)}</td><td>${esc(r.method)}</td><td>${r.status}</td><td>${esc(r.kind)}</td><td>${esc(r.url)}</td><td>${esc(formatMs(r.ms))}</td><td>${esc(formatBytes(r.size))}</td></tr><tr class="curl"><td colspan="7"><code>${esc(curlCommand(r))}</code></td></tr>`))
    .join("");
  const previews = pages
    .map((p) => `<section class="preview"><h3>${esc(p.path)} · ${esc(p.viewport)}</h3><p class="meta">${esc(p.title || "(ไม่มี title)")} · ${p.httpStatus} · ${esc(formatMs(p.loadMs))}</p><iframe title="${esc(p.path)}" sandbox="allow-same-origin" srcdoc="${esc(p.html || "<p>ไม่มีภาพหน้า</p>")}"></iframe></section>`)
    .join("");
  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>QA Report — ${esc(run.label)}</title>
<style>
:root{color-scheme:light dark}body{font-family:-apple-system,'Segoe UI',"Noto Sans Thai",sans-serif;margin:0;padding:28px;background:#f7f8fb;color:#1b2333;line-height:1.65}
main{max-width:1080px;margin:0 auto}h1{margin:0 0 4px;font-size:26px}h2{margin:30px 0 10px;font-size:18px;border-bottom:2px solid #2563eb;padding-bottom:6px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:18px 0}.kpi{background:#fff;border:1px solid #e1e6ef;border-radius:10px;padding:12px 14px}.kpi b{display:block;font-size:24px;font-variant-numeric:tabular-nums}
.kpi span{font-size:12px;color:#5b6a83}table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e1e6ef;font-size:13px}th,td{padding:8px 10px;text-align:left;border-bottom:1px solid #eef1f6}th{background:#f0f3f9}
tr.curl td{background:#f4f6fb;font-size:12px}code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;white-space:pre-wrap;word-break:break-all}
.finding{background:#fff;border:1px solid #e1e6ef;border-left:4px solid #9aa7bd;border-radius:8px;padding:10px 14px;margin-bottom:10px}.finding.sev-critical{border-left-color:#b91c1c}.finding.sev-high{border-left-color:#d97706}.finding.sev-medium{border-left-color:#2563eb}
.sev{font-size:11px;padding:2px 8px;border-radius:99px;background:#eef2f9;margin-right:6px}.meta{font-size:12px;color:#5b6a83;margin:2px 0}
.previews{display:grid;gap:14px}.preview{border:1px solid #e1e6ef;border-radius:10px;padding:10px;background:#fff}.preview iframe{width:100%;height:320px;border:1px solid #e5e9f0;border-radius:6px;background:#fff}
footer{margin-top:30px;font-size:12px;color:#5b6a83}
@media (prefers-color-scheme:dark){body{background:#10141c;color:#e6ebf4}.kpi,.finding,.preview,table{background:#171d28;border-color:#2a3342}th{background:#1d2535}tr.curl td{background:#141b26}.meta,.kpi span{color:#9aa7bd}}
</style></head><body><main>
<h1>QA Report — ${esc(run.label)}</h1>
<p class="meta">${esc(run.url)} · ${esc(site?.name ?? "-")} · ${esc(formatDateTime(run.startedAt))} · Safe Mode ${run.safeMode ? "เปิด" : "ปิด"}</p>
<div class="kpis">
<div class="kpi"><span>คะแนนสุขภาพ</span><b>${run.healthScore ?? "-"}/100</b></div>
<div class="kpi"><span>หน้าที่ทดสอบ</span><b>${pages.length}</b></div>
<div class="kpi"><span>บั๊กที่ยังเปิด</span><b>${open.length}</b></div>
<div class="kpi"><span>บั๊กใหม่ / แก้หาย</span><b>${regression.newFindings.length} / ${regression.fixedFindings.length}</b></div>
<div class="kpi"><span>ปุ่มที่ Safe Mode กันไว้</span><b>${run.blockedControls}</b></div>
</div>
<h2>หน้าเว็บที่ทดสอบ</h2><table><thead><tr><th>หน้า</th><th>จอ</th><th>สถานะ</th><th>HTTP</th><th>เวลาโหลด</th><th>ภาพต่าง</th><th>Title</th></tr></thead><tbody>${pageRows}</tbody></table>
<h2>บั๊กทั้งหมด</h2>${findingCards || "<p>ไม่พบบั๊กในรอบนี้</p>"}
<h2>Network และ curl</h2><table><thead><tr><th>หน้า</th><th>Method</th><th>Status</th><th>ชนิด</th><th>URL</th><th>เวลา</th><th>ขนาด</th></tr></thead><tbody>${netRows}</tbody></table>
<h2>ภาพหน้าเว็บ (offline)</h2><div class="previews">${previews}</div>
<footer>สร้างโดย Web QA Pro · ${esc(formatDateTime(Date.now()))} · ไฟล์นี้เปิดดูได้แบบออฟไลน์</footer>
</main></body></html>`;
}
