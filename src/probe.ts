import type { ControlInfo, Finding, FixedWidth, ImageInfo, PageProbe, Severity } from "./model";
import { dangerMatch, stripTags } from "./model";

interface RawAttrs {
  [key: string]: string;
}

function parseAttrs(source: string): RawAttrs {
  const attrs: RawAttrs = {};
  const pattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    const key = match[1].toLowerCase();
    attrs[key] = (match[2] ?? match[3] ?? match[4] ?? "").trim();
  }
  return attrs;
}

function collectTags(html: string, tag: string): { attrs: RawAttrs; inner: string }[] {
  const results: { attrs: RawAttrs; inner: string }[] = [];
  const open = new RegExp(`<${tag}\\b([^>]*)>`, "gi");
  const content = new RegExp(`<${tag}\\b([^>]*)>([\\s\\S]*?)<\\/${tag}>`, "gi");
  let match: RegExpExecArray | null;
  if (tag === "img" || tag === "input" || tag === "meta") {
    while ((match = open.exec(html))) results.push({ attrs: parseAttrs(match[1]), inner: "" });
    return results;
  }
  while ((match = content.exec(html))) results.push({ attrs: parseAttrs(match[1]), inner: match[2] });
  return results;
}

function normalizePath(raw: string): string {
  try {
    const url = new URL(raw);
    return url.pathname || "/";
  } catch {
    return raw || "/";
  }
}

export function extractLinks(html: string, baseUrl: string): string[] {
  const links = new Set<string>();
  const anchors = collectTags(html, "a");
  for (const anchor of anchors) {
    const href = anchor.attrs.href;
    if (!href || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("mailto:") || href.startsWith("tel:")) continue;
    try {
      const resolved = new URL(href, baseUrl);
      if (resolved.protocol !== "http:" && resolved.protocol !== "https:") continue;
      if (resolved.origin !== new URL(baseUrl).origin) continue;
      resolved.hash = "";
      links.add(resolved.toString());
    } catch {
      continue;
    }
  }
  return [...links];
}

export function probeHtml(html: string, url: string, opts: { status: number; ms: number; bytes: number; viewportWidth: number }): PageProbe {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : "";
  const buttons: ControlInfo[] = [];
  for (const button of collectTags(html, "button")) {
    const text = stripTags(button.inner) || button.attrs["aria-label"] || "";
    if (!text) continue;
    buttons.push({ text, danger: dangerMatch(text), masked: false });
  }
  for (const input of collectTags(html, "input")) {
    const type = (input.attrs.type || "text").toLowerCase();
    if (type !== "submit" && type !== "button") continue;
    const text = input.attrs.value || "";
    if (!text) continue;
    buttons.push({ text, danger: dangerMatch(text), masked: false });
  }
  const images: ImageInfo[] = collectTags(html, "img").map((img) => {
    const src = img.attrs.src || "";
    return { src, alt: img.attrs.alt || "", broken: !src || /missing|broken|placeholder-404/i.test(src) };
  });
  const forms = collectTags(html, "form").length;
  const inputs = collectTags(html, "input").length;
  const labels = collectTags(html, "label").length;
  const headings = collectTags(html, "h1").length + collectTags(html, "h2").length;
  const metas = collectTags(html, "meta");
  const missingViewportMeta = !metas.some((m) => (m.attrs.name || "").toLowerCase() === "viewport");
  const fixedWidths: FixedWidth[] = [];
  const stylePattern = /(?:min-)?width\s*:\s*(\d{3,4})px/gi;
  let styleMatch: RegExpExecArray | null;
  while ((styleMatch = stylePattern.exec(html))) {
    const value = Number(styleMatch[1]);
    if (value > opts.viewportWidth) {
      fixedWidths.push({ value, snippet: html.slice(Math.max(0, styleMatch.index - 30), styleMatch.index + 40).replace(/\s+/g, " ") });
    }
  }
  const idCounts = new Map<string, number>();
  const idPattern = /\sid\s*=\s*["']([^"']+)["']/gi;
  let idMatch: RegExpExecArray | null;
  while ((idMatch = idPattern.exec(html))) idCounts.set(idMatch[1], (idCounts.get(idMatch[1]) ?? 0) + 1);
  const duplicateIds = [...idCounts.entries()].filter(([, count]) => count > 1).map(([id]) => id);
  return {
    url,
    path: normalizePath(url),
    finalUrl: url,
    title,
    status: opts.status,
    ms: opts.ms,
    bytes: opts.bytes,
    text: stripTags(html).slice(0, 4000),
    buttons,
    images,
    forms,
    inputs,
    labels,
    links: extractLinks(html, url),
    headings,
    missingViewportMeta,
    fixedWidths,
    duplicateIds,
    error: null,
  };
}

interface FindingDraft {
  pageId: string;
  url: string;
  viewport: string;
  severity: Severity;
  kind: string;
  title: string;
  detail: string;
  evidence: string;
}

let findingSeq = 0;

function draft(page: PageProbe, viewport: string, severity: Severity, kind: string, title: string, detail: string, evidence: string, pageId: string): FindingDraft {
  return { pageId, url: page.url, viewport, severity, kind, title, detail, evidence };
}

export function ruleFindings(probe: PageProbe, viewport: string, pageId: string): Finding[] {
  const drafts: FindingDraft[] = [];
  if (probe.status >= 500) drafts.push(draft(probe, viewport, "critical", "http-5xx", `เซิร์ฟเวอร์ตอบ ${probe.status}`, "หน้าโหลดไม่สำเร็จ เซิร์ฟเวอร์ส่งข้อผิดพลาดกลับมา", `HTTP ${probe.status} · ${probe.path}`, pageId));
  else if (probe.status >= 400) drafts.push(draft(probe, viewport, "high", "http-4xx", `ไม่พบหน้า (${probe.status})`, "ลิงก์ที่พบชี้ไปยังหน้าที่ตอบ 404 หรือ 403", `HTTP ${probe.status} · ${probe.path}`, pageId));
  if (!probe.title) drafts.push(draft(probe, viewport, "medium", "missing-title", "ไม่มี <title>", "แท็บเบราว์เซอร์และผลค้นหาจะว่างเปล่า", probe.path, pageId));
  if (probe.headings === 0) drafts.push(draft(probe, viewport, "low", "no-heading", "ไม่มีหัวข้อหลัก", "ไม่พบ h1/h2 ทำให้โครงสร้างหน้าไม่ชัด", probe.path, pageId));
  if (probe.images.some((img) => img.broken)) {
    const broken = probe.images.filter((img) => img.broken);
    drafts.push(draft(probe, viewport, "high", "broken-image", `รูปเสีย ${broken.length} รูป`, "มีแท็กรูปที่ไม่มี src หรือชี้ไปยังไฟล์ที่ไม่มี", broken.map((i) => i.src || "(ไม่มี src)").join(", "), pageId));
  }
  if (probe.images.some((img) => img.src && !img.alt)) {
    drafts.push(draft(probe, viewport, "low", "missing-alt", "รูปไม่มี alt", "ผู้ใช้โปรแกรมอ่านหน้าจอไม่รู้ว่ารูปคืออะไร", `${probe.images.filter((i) => i.src && !i.alt).length} รูป`, pageId));
  }
  if (probe.inputs > 0 && probe.labels < probe.inputs) {
    drafts.push(draft(probe, viewport, "medium", "unlabeled-input", "ช่องกรอกไม่มี label", "ฟอร์มมีช่องกรอกที่ไม่มีป้ายกำกับ ทำให้เข้าใจยากและทดสอบอัตโนมัติไม่แม่น", `${probe.inputs} ช่อง กรอก / ${probe.labels} label`, pageId));
  }
  if (probe.duplicateIds.length > 0) drafts.push(draft(probe, viewport, "low", "duplicate-id", `id ซ้ำ ${probe.duplicateIds.length} ค่า`, "id ต้องไม่ซ้ำในหน้าเดียว ไม่งั้นปุ่มหรือฟิลด์จะอ้างผิดตัว", probe.duplicateIds.slice(0, 5).join(", "), pageId));
  if (probe.missingViewportMeta) drafts.push(draft(probe, viewport, "medium", "missing-viewport-meta", "ไม่มี meta viewport", "บนมือถือหน้าเว็บจะถูกย่อทั้งหน้าแทนการจัดเลย์เอาต์", "<meta name=\"viewport\"> ไม่พบ", pageId));
  if (viewport === "mobile" && probe.fixedWidths.length > 0) {
    drafts.push(draft(probe, viewport, "high", "fixed-width-overflow", `เนื้อหากว้างกว่าจอ ${probe.fixedWidths[0].value}px`, "พบความกว้างตายตัวเกินจอ 390px ทำให้ต้องเลื่อนแนวนอน", probe.fixedWidths.slice(0, 3).map((w) => `${w.value}px`).join(", "), pageId));
  }
  if (probe.ms > 2500) drafts.push(draft(probe, viewport, "medium", "slow-page", `โหลดช้า ${(probe.ms / 1000).toFixed(1)} วินาที`, "เกินเกณฑ์ 2.5 วินาทีที่ผู้ใช้เริ่มหนี", `${Math.round(probe.ms)} ms`, pageId));
  if (probe.bytes > 900_000) drafts.push(draft(probe, viewport, "low", "heavy-page", `หน้าใหญ่ ${(probe.bytes / 1024).toFixed(0)} KB`, "หน้าเดียวหนักเกิน 900 KB", `${probe.bytes} bytes`, pageId));
  return drafts.map((d) => ({ ...d, id: `f${++findingSeq}-${pageId}`, runId: "", status: "open" as const }));
}

export function resetFindingSeq(): void {
  findingSeq = 0;
}
