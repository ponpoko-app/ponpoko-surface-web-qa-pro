import { dangerMatch, type ScenarioStep, type StepAction } from "./model";

let stepSeq = 0;

function makeStep(action: StepAction, target: string, value: string, label: string, danger = false): ScenarioStep {
  stepSeq += 1;
  return { id: `s${stepSeq}`, action, target, value, label, danger };
}

function splitClauses(text: string): string[] {
  return text
    .split(/\n|;|—|\.\s+|แล้ว|จากนั้น|->|=>/i)
    .flatMap((part) => part.split(/\s+(?=(?:คลิก|กดปุ่ม|กด\s|ตรวจ(?:สอบ)?(?:ว่า)?|เลื่อนหน้า|กรอง|ค้นหา|พิมพ์))/))
    .map((part) => part.replace(/^[\s\-*•]+/, "").trim())
    .filter((part) => part.length > 0);
}

function firstQuote(source: string): string {
  const match = source.match(/[“”"']([^“”"']+)[“”"']/);
  return match ? match[1].trim() : "";
}

export function resetStepSeq(): void {
  stepSeq = 0;
}

export function parseScenario(text: string): ScenarioStep[] {
  const clauses = splitClauses(text);
  const steps: ScenarioStep[] = [];
  for (const clause of clauses) {
    const lower = clause.toLowerCase();
    const quote = firstQuote(clause);
    if (/^(goto|open|เปิดหน้า|ไปที่|เข้าสู่หน้า)/.test(lower)) {
      const path = (clause.match(/(\/[a-z0-9\-_/]*|https?:\/\/\S+)/i) ?? [])[1] ?? quote;
      steps.push(makeStep("goto", path || "/", "", `เปิดหน้า ${path || "/"}`));
      continue;
    }
    if (/(กรอง|ค้นหา|filter|search|พิมพ์ค้น|พิมพ์กรอง)/.test(lower)) {
      const value = quote || clause.replace(/^.*?(เป็น|ด้วย|ใส่|with|=)\s*/i, "").trim() || clause;
      steps.push(makeStep("fill", "filter", value, `กรอง/ค้นหา: ${value}`));
      continue;
    }
    if (/(ส่งฟอร์ม|กรอกฟอร์ม|กรอกข้อมูล|ส่งข้อมูล|fill|submit)/.test(lower)) {
      const danger = dangerMatch(clause);
      steps.push(makeStep("fill", "form", quote || clause, `กรอกฟอร์ม: ${quote || clause}`, danger));
      steps.push(makeStep("click", "submit", "", "กดส่งฟอร์ม", danger));
      continue;
    }
    if (/^(ตรวจ(สอบ)?(ว่า)?|assert|expect|ต้องเห็น|เห็น)/.test(lower)) {
      const expected = quote || clause.replace(/^(ตรวจ(สอบ)?(ว่า)?(เห็น)?|assert|expect|ต้องเห็น|เห็น)\s*/i, "").trim() || clause;
      steps.push(makeStep("assert", "visible", expected, `ตรวจว่าเห็น: ${expected}`));
      continue;
    }
    if (dangerMatch(clause)) {
      const allowed = !/(ห้าม|ไม่ต้อง|do not|don't|not)/.test(lower);
      steps.push(makeStep("click", "danger", clause, `กดปุ่มเสี่ยง: ${clause}`, allowed));
      continue;
    }
    if (/(เลื่อน|scroll)/.test(lower)) {
      steps.push(makeStep("scroll", "page", "", "เลื่อนหน้าจนสุด"));
      continue;
    }
    if (/(รอ\s*\d|wait)/.test(lower)) {
      const ms = Number((clause.match(/(\d+)/) ?? [])[1] ?? 800);
      steps.push(makeStep("wait", "time", String(ms), `รอ ${ms} ms`));
      continue;
    }
    if (/(คลิก|เปิดแถว|เลือกแถว|click|press)/.test(lower)) {
      const row = /(แถว|row|รายการ)/.test(lower);
      if (row) {
        steps.push(makeStep("click", "row", "", "คลิกแถวรายการแรก"));
      } else {
        const target = quote || (clause.match(/คลิก\s*(.+)/) ?? [])[1] || clause;
        steps.push(makeStep("click", "button", target, `คลิกปุ่ม ${target}`));
      }
      continue;
    }
    const expected = quote || clause.replace(/^(ตรวจ(สอบ)?(ว่า)?(เห็น)?|assert|expect|ต้องเห็น|เห็น)\s*/i, "").trim() || clause;
    steps.push(makeStep("assert", "visible", expected, `ตรวจว่าเห็น: ${expected}`));
  }
  if (steps.length === 0) {
    steps.push(makeStep("assert", "visible", text.trim() || "หน้าโหลดได้", "ตรวจว่าโหลดได้"));
  }
  return steps;
}
