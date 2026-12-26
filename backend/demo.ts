import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

let server: Server | null = null;
let baseUrl = "";
let bugMode = false;

const style = `
  *{box-sizing:border-box}body{margin:0;font-family:-apple-system,'Segoe UI',sans-serif;background:#f6f7fb;color:#1b2333}
  header{display:flex;align-items:center;gap:16px;padding:14px 22px;background:#fff;border-bottom:1px solid #e4e8f0}
  header .brand{font-weight:700;font-size:16px}nav a{color:#3b4a63;text-decoration:none;margin-right:14px;font-size:14px}
  nav a.active{color:#2563eb;font-weight:600}main{padding:22px;max-width:1180px}
  h1{font-size:22px;margin:0 0 16px}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}
  .card{background:#fff;border:1px solid #e4e8f0;border-radius:10px;padding:14px}
  .card b{display:block;font-size:24px;margin-top:6px}
  table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e4e8f0;border-radius:10px;overflow:hidden;margin-top:16px}
  th,td{padding:10px 12px;text-align:left;font-size:14px;border-bottom:1px solid #eef1f6}th{background:#f0f3f9;font-weight:600}
  .pill{display:inline-block;padding:2px 9px;border-radius:99px;font-size:12px;background:#e3f5ea;color:#146c3a}
  .pill.warn{background:#fdeeda;color:#8a4b06}.pill.bad{background:#fde4e4;color:#a12020}
  .btn{padding:8px 14px;border-radius:8px;border:1px solid #cbd5e6;background:#fff;font-size:14px;cursor:pointer}
  .btn.primary{background:#2563eb;border-color:#2563eb;color:#fff}.btn.danger{background:#dc2626;border-color:#dc2626;color:#fff}
  form{background:#fff;border:1px solid #e4e8f0;border-radius:10px;padding:16px;margin-top:16px;display:grid;gap:10px;max-width:460px}
  input,select{padding:9px 10px;border:1px solid #cbd5e6;border-radius:8px;font-size:14px}
  .bar{display:flex;height:120px;align-items:flex-end;gap:10px;margin-top:16px}
  .bar i{flex:1;background:#2563eb;border-radius:6px 6px 0 0;display:block}
`;

function shell(title: string, active: string, body: string, extraHead = ""): string {
  const nav = [
    ["/", "ภาพรวม"],
    ["/orders", "คำสั่งซื้อ"],
    ["/reports", "รายงาน"],
    ["/approvals", "รออนุมัติ"],
    ["/settings", "ตั้งค่า"],
  ]
    .map(([href, label]) => `<a href="${href}"${active === href ? ' class="active"' : ""}>${label}</a>`)
    .join("");
  return `<!doctype html><html lang="th"><head><meta charset="utf-8">${extraHead}<title>${title} — ร้านสวนคุณตา</title><style>${style}</style></head><body>
<header><span class="brand">ร้านสวนคุณตา · Backoffice</span><nav>${nav}</nav></header><main>${body}</main></body></html>`;
}

function viewportMeta(): string {
  return bugMode ? "" : '<meta name="viewport" content="width=device-width, initial-scale=1">';
}

const orders = [
  ["#10428", "สมชาย ใจดี", "ปุ๋ยกุหลาบ 2 ถุง", "1,240", "รออนุมัติ"],
  ["#10427", "มาลี ศรีสุข", "ดินปลูกอินทรีย์", "680", "จัดส่งแล้ว"],
  ["#10426", "ธนพล วงศ์", "เมล็ดผักสลัด", "310", "ชำระแล้ว"],
  ["#10425", "ปิยะพร แสง", "ชุดกระถาง 5 ใบ", "1,590", "คืนเงิน"],
  ["#10424", "อนุชา พงษ์", "ปุ๋ยคอก 1 กระสอบ", "420", "จัดส่งแล้ว"],
];

function ordersPage(): string {
  const rows = orders
    .map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]} ฿</td><td><span class="pill${r[4] === "รออนุมัติ" ? " warn" : r[4] === "คืนเงิน" ? " bad" : ""}">${r[4]}</span></td></tr>`)
    .join("");
  return shell(
    "คำสั่งซื้อ",
    "/orders",
    `<h1>คำสั่งซื้อ</h1>
<div><input id="q" placeholder="ค้นหาเลขออเดอร์หรือชื่อลูกค้า" oninput="filterRows(this.value)"> <button class="btn">กรอง</button></div>
<table><thead><tr><th>เลขออเดอร์</th><th>ลูกค้า</th><th>รายการ</th><th>ยอดรวม</th><th>สถานะ</th></tr></thead><tbody id="rows">${rows}</tbody></table>
<div style="margin-top:16px;display:flex;gap:10px"><button class="btn primary">อนุมัติคำสั่งซื้อที่เลือก</button><button class="btn danger">ลบคำสั่งซื้อ</button><button class="btn">ออกจากระบบ</button></div>
<script>function filterRows(v){var q=v.trim().toLowerCase();document.querySelectorAll('#rows tr').forEach(function(tr){tr.style.display=tr.textContent.toLowerCase().indexOf(q)>=0?'':'none';});}</script>`,
    viewportMeta(),
  );
}

function approvalsPage(): string {
  return shell(
    "รออนุมัติ",
    "/approvals",
    `<h1>รายการรออนุมัติ</h1>
<table><thead><tr><th>เลขออเดอร์</th><th>ลูกค้า</th><th>ยอด</th><th>การดำเนินการ</th></tr></thead><tbody>
<tr><td>#10428</td><td>สมชาย ใจดี</td><td>1,240 ฿</td><td><button class="btn primary">อนุมัติ</button> <button class="btn danger">ลบ</button></td></tr>
<tr><td>#10421</td><td>กิตติ ชัย</td><td>2,880 ฿</td><td><button class="btn primary">อนุมัติ</button> <button class="btn danger">ลบ</button></td></tr>
</tbody></table>
<div style="margin-top:16px"><button class="btn danger">คืนเงินทั้งหมด</button></div>`,
    viewportMeta(),
  );
}

function reportsPage(): string {
  const bars = [42, 68, 55, 88, 74, 96, 61]
    .map((h) => `<i style="height:${h}%"></i>`)
    .join("");
  const broken = bugMode ? '<img src="/missing-banner.png" style="width:320px">' : '<img src="/banner.svg" alt="ภาพประกอบรายงานยอดขาย" style="width:320px">';
  return shell(
    "รายงาน",
    "/reports",
    `<h1>รายงานยอดขายรายสัปดาห์</h1>
<div class="cards"><div class="card">ยอดขายสัปดาห์นี้<b>184,200 ฿</b></div><div class="card">คำสั่งซื้อ<b>412</b></div><div class="card">อัตราคืนสินค้า<b>2.4%</b></div></div>
<div class="bar">${bars}</div>
${broken}
<p>ข้อมูลอัปเดตล่าสุด วันนี้ 09:30 น.</p>`,
    viewportMeta(),
  );
}

function settingsPage(): string {
  const width = bugMode ? ' style="width:520px"' : "";
  return shell(
    "ตั้งค่า",
    "/settings",
    `<h1>ตั้งค่าร้าน</h1>
<form${width}>
<input placeholder="ชื่อร้าน"><input placeholder="อีเมลติดต่อ"><select><option>สกุลเงินหลัก: บาท</option><option>ดอลลาร์</option></select>
<button class="btn primary" type="button">บันทึกการตั้งค่า</button>
<button class="btn danger" type="button">ล้างข้อมูลทั้งหมด</button>
</form>`,
    viewportMeta(),
  );
}

function slowBody(): string {
  const rows = Array.from({ length: 420 }, (_, i) => `<tr><td>สาขา ${i + 1}</td><td>${(1200 + i * 37).toLocaleString()} ฿</td><td>${i % 7 === 0 ? "ต่ำกว่าเป้า" : "ตามเป้า"}</td></tr>`).join("");
  return `<h1>รายงานรวมทุกสาขา</h1><p>กำลังประมวลผลข้อมูล 1,200 สาขา</p><table><thead><tr><th>สาขา</th><th>ยอดขาย</th><th>สถานะ</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function legacyBody(): string {
  const broken = bugMode ? '<img src="/missing-logo.png"><img src="/missing-chart.png">' : "";
  const width = bugMode ? ' style="width:760px"' : "";
  return `<div${width}>ตารางราคาส่งแบบเก่า</div>${broken}<table><tr><td>สินค้า</td><td>ราคา</td></tr><tr><td>ปุ๋ย A</td><td>120</td></tr></table><input placeholder="ค้นหา"><form><input><input><button>ส่งฟอร์ม</button><button>ออกจากระบบ</button></form>`;
}

function homePage(): string {
  return shell(
    "ภาพรวม",
    "/",
    `<h1>ภาพรวมร้านวันนี้</h1>
<div class="cards"><div class="card">คำสั่งซื้อใหม่<b>38</b></div><div class="card">รออนุมัติ<b>2</b></div><div class="card">รายได้วันนี้<b>12,480 ฿</b></div></div>
<h2 style="font-size:17px;margin:22px 0 8px">งานที่ต้องทำต่อ</h2>
<table><thead><tr><th>เรื่อง</th><th>จำนวน</th><th>ลิงก์</th></tr></thead><tbody>
<tr><td>คำสั่งซื้อรออนุมัติ</td><td>2</td><td><a href="/approvals">ไปอนุมัติ</a></td></tr>
<tr><td>สินค้าใกล้หมด</td><td>5</td><td><a href="/orders">ดูรายการ</a></td></tr>
<tr><td>รายงานสัปดาห์</td><td>1</td><td><a href="/reports">เปิดรายงาน</a></td></tr>
</tbody></table>`,
    viewportMeta(),
  );
}

const bannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120"><rect width="320" height="120" rx="10" fill="#2563eb"/><text x="20" y="68" fill="#fff" font-family="sans-serif" font-size="20">รายงานยอดขาย</text></svg>`;

export async function ensureDemoServer(): Promise<string> {
  if (server && baseUrl) return baseUrl;
  server = createServer((req, res) => {
    const url = new URL(req.url || "/", "http://127.0.0.1");
    const path = url.pathname;
    const send = (status: number, type: string, body: string) => {
      res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
      res.end(body);
    };
    if (path === "/banner.svg") return send(200, "image/svg+xml", bannerSvg);
    if (path === "/slow-loader.css") return send(200, "text/css", ".loader{display:block;width:24px;height:24px}");
    if (path === "/slow") return send(200, "text/html; charset=utf-8", shell("หน้าช้า", "", slowBody(), viewportMeta()));
    if (path === "/legacy") return send(200, "text/html; charset=utf-8", shell("", "", legacyBody(), ""));
    if (path === "/orders") return send(200, "text/html; charset=utf-8", ordersPage());
    if (path === "/approvals") return send(200, "text/html; charset=utf-8", approvalsPage());
    if (path === "/reports") return send(200, "text/html; charset=utf-8", reportsPage());
    if (path === "/settings") return send(200, "text/html; charset=utf-8", settingsPage());
    if (path === "/") return send(200, "text/html; charset=utf-8", homePage());
    return send(404, "text/html; charset=utf-8", shell("ไม่พบหน้า", "", '<h1>ไม่พบหน้าที่ต้องการ (404)</h1><p><a href="/">กลับหน้าแรก</a></p>', viewportMeta()));
  });
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve));
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
  return baseUrl;
}

export function setBugMode(value: boolean): void {
  bugMode = value;
}

export function demoStatus(): { running: boolean; url: string; bugMode: boolean } {
  return { running: Boolean(server), url: baseUrl, bugMode };
}

const injectedRoutes: Record<string, { title: string; body: string; head?: string }> = {
  "/slow": { title: "หน้าช้า", body: '<h1>รายงานรวมทุกสาขา</h1><p>กำลังประมวลผลข้อมูล 1,200 สาขา</p>' },
  "/legacy": {
    title: "",
    body: '<div style="width:760px">ตารางราคาส่งแบบเก่า</div><table><tr><td>สินค้า</td><td>ราคา</td></tr><tr><td>ปุ๋ย A</td><td>120</td></tr></table><input placeholder="\u0e04\u0e49\u0e19\u0e2b\u0e32"><form><input><button>ส่งฟอร์ม</button></form>',
    head: "",
  },
};

export function injectedPage(path: string): string | null {
  const page = injectedRoutes[path];
  if (!page) return null;
  return shell(page.title || "หน้าเว็บ", "", page.body, page.head ?? "");
}
