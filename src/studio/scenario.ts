import { errorMessage } from "@ponpoko-app/surface-sdk/ui";
import { isValidUrl } from "../model";
import { field, setNote, studio } from "./state";
import { renderScenario } from "./render";
import type { Api } from "../api";

interface Ctx {
  api: Api;
  toast: { show: (message: string, options?: { tone?: "info" | "success" | "error" | "warning" }) => () => void };
}

let ctx: Ctx | null = null;

export function bindScenario(next: Ctx): void {
  ctx = next;
}

export function promptText(): string {
  return field<HTMLTextAreaElement>("scenario-prompt")?.value.trim() ?? "";
}

export async function parseScenario(useAi: boolean): Promise<void> {
  if (!ctx) return;
  const prompt = promptText();
  if (!prompt) {
    ctx.toast.show("พิมพ์โจทย์ก่อนนะครับ", { tone: "warning" });
    return;
  }
  try {
    const res = await ctx.api.parseScenario(prompt, useAi);
    studio.data = res.state;
    studio.scenarioId = res.scenario.id;
    renderScenario();
    setNote(`แปลงโจทย์เป็น ${res.scenario.steps.length} ขั้นตอนแล้ว ตรวจแล้วกด “รันขั้นตอน”`);
  } catch (error) {
    ctx.toast.show(`แปลงโจทย์ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}

export async function runCurrentScenario(baseUrl: string): Promise<void> {
  if (!ctx) return;
  const scenario = studio.data?.scenarios.find((s) => s.id === studio.scenarioId) ?? studio.data?.scenarios[0];
  if (!scenario) return;
  let base = baseUrl;
  if (!isValidUrl(base)) {
    const demo = await ctx.api.ensureDemo().catch(() => null);
    if (demo) base = demo.url + "/";
  }
  if (!isValidUrl(base)) {
    ctx.toast.show("ต้องมี URL หรือเปิดโหมดตัวอย่างก่อนรันขั้นตอน", { tone: "warning" });
    return;
  }
  try {
    const safeMode = field<HTMLInputElement>("safe-mode")?.checked ?? true;
    const res = await ctx.api.runScenario(scenario.id, base, safeMode);
    studio.data = res.state;
    renderScenario();
    const passed = res.results.filter((r) => r.status === "passed").length;
    const blocked = res.results.filter((r) => r.status === "blocked").length;
    setNote(`รันขั้นตอนแล้ว: ผ่าน ${passed}/${res.results.length}${blocked ? ` · Safe Mode หยุดไว้ ${blocked} ขั้น` : ""}`);
  } catch (error) {
    ctx.toast.show(`รันขั้นตอนไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}
