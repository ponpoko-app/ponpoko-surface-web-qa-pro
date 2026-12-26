import { describe, expect, test } from "bun:test";
import { extractLinks, probeHtml, resetFindingSeq, ruleFindings } from "../src/probe";

const page = `<!doctype html><html><head><title>orders</title></head><body>
<h1>คำสั่งซื้อ</h1>
<a href="/reports">รายงาน</a><a href="/orders#top">top</a><a href="https://other.test/x">outside</a>
<img src="/banner.svg" alt="banner"><img src="/missing-logo.png">
<form><input placeholder="search"><input><button>อนุมัติ</button><button>บันทึก</button></form>
<div id="dup"></div><div id="dup"></div>
</body></html>`;

function probe(html: string, viewportWidth = 1440) {
  return probeHtml(html, "https://shop.test/orders", { status: 200, ms: 120, bytes: html.length, viewportWidth });
}

describe("probe extraction", () => {
  test("reads title, controls, images and form shape", () => {
    const p = probe(page);
    expect(p.title).toBe("orders");
    expect(p.buttons.map((b) => b.text)).toEqual(["อนุมัติ", "บันทึก"]);
    expect(p.buttons[0].danger).toBe(true);
    expect(p.buttons[1].danger).toBe(false);
    expect(p.images).toHaveLength(2);
    expect(p.images[1].broken).toBe(true);
    expect(p.forms).toBe(1);
    expect(p.inputs).toBe(2);
    expect(p.labels).toBe(0);
    expect(p.duplicateIds).toEqual(["dup"]);
  });

  test("collects only same-origin links without fragments", () => {
    const links = extractLinks(page, "https://shop.test/orders");
    expect(links).toContain("https://shop.test/reports");
    expect(links).toContain("https://shop.test/orders");
    expect(links.some((l) => l.includes("other.test"))).toBe(false);
  });

  test("detects fixed widths wider than a mobile viewport", () => {
    const p = probeHtml('<h1>x</h1><div style="width:760px">t</div>', "https://shop.test/legacy", { status: 200, ms: 1, bytes: 10, viewportWidth: 390 });
    expect(p.fixedWidths.length).toBeGreaterThan(0);
    expect(p.missingViewportMeta).toBe(true);
  });
});

describe("finding rules", () => {
  test("reports real issues for the fixture page", () => {
    resetFindingSeq();
    const findings = ruleFindings(probe(page), "desktop", "pg1");
    const kinds = findings.map((f) => f.kind);
    expect(kinds).toContain("broken-image");
    expect(kinds).toContain("missing-alt");
    expect(kinds).toContain("unlabeled-input");
    expect(kinds).toContain("duplicate-id");
  });

  test("mobile overflow and slow responses raise severity", () => {
    resetFindingSeq();
    const p = probeHtml('<title>ok</title><h1>x</h1><div style="width:760px">t</div><meta name="viewport" content="width=device-width">', "https://shop.test/legacy", { status: 200, ms: 4200, bytes: 1_200_000, viewportWidth: 390 });
    const findings = ruleFindings(p, "mobile", "pg2");
    const kinds = findings.map((f) => f.kind);
    expect(kinds).toContain("fixed-width-overflow");
    expect(kinds).toContain("slow-page");
    expect(kinds).toContain("heavy-page");
    expect(findings.find((f) => f.kind === "fixed-width-overflow")?.severity).toBe("high");
  });

  test("clean page has no findings", () => {
    resetFindingSeq();
    const clean = '<title>ok</title><meta name="viewport" content="width=device-width"><h1>สวัสดี</h1><img src="/a.png" alt="a"><form><label>ชื่อ</label><input></form>';
    const findings = ruleFindings(probe(clean), "desktop", "pg3");
    expect(findings).toHaveLength(0);
  });
});
