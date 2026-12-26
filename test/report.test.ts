import { describe, expect, test } from "bun:test";
import { buildHtmlReport, buildMarkdownReport } from "../src/report";
import type { Finding, Run, RunPage, Site } from "../src/model";

const run: Run = {
  id: "run_1",
  siteId: "site_1",
  url: "https://shop.test/",
  label: "ร้านสวนคุณตา · Staging",
  viewports: ["desktop", "mobile"],
  safeMode: true,
  mode: "site",
  status: "completed",
  startedAt: 1_700_000_000_000,
  finishedAt: 1_700_000_010_000,
  total: 2,
  done: 2,
  healthScore: 70,
  findingsCount: 2,
  error: null,
  blockedControls: 3,
};

const pages: RunPage[] = [
  {
    id: "pg_1",
    runId: "run_1",
    url: "https://shop.test/",
    path: "/",
    viewport: "desktop",
    status: "issues",
    httpStatus: 200,
    loadMs: 240,
    bytes: 4200,
    title: "ภาพรวม",
    html: "<h1>ภาพรวมร้าน</h1>",
    probe: null,
    network: [{ url: "https://shop.test/api/session", method: "GET", kind: "fetch", status: 200, ms: 40, size: 412 }],
    snapshotAt: 1_700_000_005_000,
    diffPercent: 12,
    diffBasePageId: "pg_0",
    error: null,
  },
];

const findings: Finding[] = [
  { id: "f1", runId: "run_1", pageId: "pg_1", url: "https://shop.test/", viewport: "mobile", severity: "high", kind: "fixed-width-overflow", title: "เนื้อหากว้างกว่าจอ 760px", detail: "พบความกว้างตายตัว", evidence: "760px", status: "open" },
  { id: "f2", runId: "run_1", pageId: "pg_1", url: "https://shop.test/", viewport: "desktop", severity: "low", kind: "missing-alt", title: "รูปไม่มี alt", detail: "alt หาย", evidence: "2 รูป", status: "open" },
];

const site: Site = { id: "site_1", name: "ร้านสวนคุณตา", description: "", environments: [{ id: "e1", name: "Staging", url: "https://shop.test/" }], createdAt: 1 };

describe("offline html report", () => {
  const html = buildHtmlReport({ run, pages, findings, site, regression: { newFindings: ["เนื้อหากว้างกว่าจอ 760px"], fixedFindings: [], scoreDelta: -12 } });

  test("is a standalone html document", () => {
    expect(html.startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain("</html>");
  });

  test("carries score, safe mode and blocked controls", () => {
    expect(html).toContain("70/100");
    expect(html).toContain("ปุ่มที่ Safe Mode กันไว้");
    expect(html).toContain("<b>3</b>");
  });

  test("embeds page visuals, network table and curl commands", () => {
    expect(html).toContain("<iframe");
    expect(html).toContain("ภาพรวมร้าน");
    expect(html).toContain("curl -X GET 'https://shop.test/api/session'");
    expect(html).toContain("เนื้อหากว้างกว่าจอ 760px");
  });

  test("escapes embedded page html so it cannot break the report", () => {
    const risky = buildHtmlReport({ run, pages: [{ ...pages[0], html: '<script>alert("x")</script>' }], findings: [], site, regression: { newFindings: [], fixedFindings: [], scoreDelta: null } });
    expect(risky).toContain("&lt;script&gt;");
  });
});

describe("markdown report", () => {
  const md = buildMarkdownReport({ run, pages, findings, site, regression: { newFindings: ["a"], fixedFindings: ["b"], scoreDelta: 5 } });

  test("has headers and page table", () => {
    expect(md).toContain("# QA Report — ร้านสวนคุณตา · Staging");
    expect(md).toContain("| / | desktop | issues | 200 |");
  });

  test("lists findings and fenced curl", () => {
    expect(md).toContain("### [สูง] เนื้อหากว้างกว่าจอ 760px");
    expect(md).toContain("```sh");
    expect(md).toContain("curl -X GET");
  });

  test("reports regression counts", () => {
    expect(md).toContain("- New: 1");
    expect(md).toContain("- Fixed: 1");
    expect(md).toContain("Score delta: +5");
  });
});
