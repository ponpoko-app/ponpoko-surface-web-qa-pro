import { describe, expect, test } from "bun:test";
import { activeFindings, curlCommand, dangerMatch, healthScore, isValidUrl, normalizeUrl, profileStatus, sortFindings, tokenDiff, viewportOf, type Finding } from "../src/model";
import { parseScenario, resetStepSeq } from "../src/scenario";

function finding(severity: Finding["severity"], status: Finding["status"] = "open"): Finding {
  return { id: `${severity}-${Math.random()}`, runId: "r", pageId: "p", url: "https://example.com/a", viewport: "desktop", severity, kind: "k", title: "t", detail: "d", evidence: "e", status };
}

describe("health score", () => {
  test("perfect score when no findings", () => {
    expect(healthScore([])).toBe(100);
  });
  test("penalises by severity and never drops below zero", () => {
    expect(healthScore([finding("critical"), finding("high")])).toBe(63);
    expect(healthScore(Array.from({ length: 12 }, () => finding("critical")))).toBe(0);
  });
  test("ignored findings do not count", () => {
    expect(healthScore([finding("critical", "ignored"), finding("low")])).toBe(98);
    expect(activeFindings([finding("low"), finding("low", "ignored")])).toHaveLength(1);
  });
  test("sorts findings by severity", () => {
    const sorted = sortFindings([finding("low"), finding("critical"), finding("medium")]);
    expect(sorted.map((f) => f.severity)).toEqual(["critical", "medium", "low"]);
  });
});

describe("safe mode rules", () => {
  test("dangerous controls are recognised in Thai and English", () => {
    for (const label of ["ลบคำสั่งซื้อ", "อนุมัติ", "คืนเงิน", "ออกจากระบบ", "Delete item", "Approve payout"]) {
      expect(dangerMatch(label)).toBe(true);
    }
    expect(dangerMatch("บันทึกการตั้งค่า")).toBe(false);
    expect(dangerMatch("ดูรายละเอียด")).toBe(false);
  });
});

describe("profile session status", () => {
  const now = 1_000_000;
  test("no login is none", () => {
    expect(profileStatus({ lastLoginAt: null, expiresAt: null }, now)).toBe("none");
  });
  test("active until expiry", () => {
    expect(profileStatus({ lastLoginAt: now - 1000, expiresAt: now + 60_000 }, now)).toBe("active");
  });
  test("expired after expiry", () => {
    expect(profileStatus({ lastLoginAt: now - 90_000, expiresAt: now - 1000 }, now)).toBe("expired");
  });
});

describe("url and viewport helpers", () => {
  test("normalises bare hosts and localhost", () => {
    expect(normalizeUrl("example.com/app")).toBe("https://example.com/app");
    expect(normalizeUrl("localhost:3000")).toBe("http://localhost:3000");
    expect(normalizeUrl(" https://a.test ")).toBe("https://a.test");
  });
  test("rejects non-urls", () => {
    expect(isValidUrl("")).toBe(false);
    expect(isValidUrl("not a url")).toBe(false);
    expect(isValidUrl("example.com")).toBe(true);
  });
  test("viewport lookup falls back to desktop", () => {
    expect(viewportOf("mobile").width).toBe(390);
    expect(viewportOf("unknown").id).toBe("desktop");
  });
  test("curl command is copy ready", () => {
    const cmd = curlCommand({ url: "https://a.test/api/session?id=1", method: "get" });
    expect(cmd).toContain("curl -X GET");
    expect(cmd).toContain("https://a.test/api/session?id=1");
  });
});

describe("visual diff", () => {
  test("identical pages score zero percent", () => {
    expect(tokenDiff("<p>hello world</p>", "<p>hello world</p>")).toBe(0);
  });
  test("changed pages score above zero", () => {
    expect(tokenDiff("<p>hello world</p>", "<p>hello there world extra words</p>")).toBeGreaterThan(0);
  });
  test("both empty is zero", () => {
    expect(tokenDiff("", "")).toBe(0);
  });
});

describe("human scenario parsing", () => {
  test("turns thai prompt into ordered steps", () => {
    resetStepSeq();
    const steps = parseScenario("เปิดหน้า /orders แล้วกรองตารางด้วย \"รออนุมัติ\" คลิกแถวแรก ตรวจว่าเห็น อนุมัติ");
    const actions = steps.map((s) => s.action);
    expect(actions).toContain("goto");
    expect(actions).toContain("fill");
    expect(actions).toContain("click");
    expect(actions).toContain("assert");
    expect(steps[0].target).toBe("/orders");
    expect(steps[1].value).toBe("รออนุมัติ");
  });
  test("flags dangerous clauses for safe mode confirmation", () => {
    resetStepSeq();
    const steps = parseScenario("กดปุ่มลบคำสั่งซื้อ");
    expect(steps[0].danger).toBe(true);
    expect(steps[0].target).toBe("danger");
  });
  test("never returns zero steps", () => {
    expect(parseScenario("   ").length).toBeGreaterThan(0);
  });
});
