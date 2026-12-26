// @bun
// node_modules/@ponpoko-app/surface-sdk/host-ai.backend.mjs
import { readFile } from "fs/promises";

// node_modules/@ponpoko-app/surface-sdk/host-ai.mjs
var SCHEMA = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "ponpoko.host.ai.v1", "contract_version": 1, "title": "Ponpoko Host AI API", "description": "Provider-neutral inference through registered surface identity. Validation and setup inspection never call a model.", "$defs": { "ModelIo": { "type": "object", "properties": { "inputs": { "type": "array", "minItems": 1, "maxItems": 16, "uniqueItems": true, "items": { "type": "string", "minLength": 1, "maxLength": 32, "pattern": "^[a-z0-9_-]+$" } }, "outputs": { "type": "array", "minItems": 1, "maxItems": 16, "uniqueItems": true, "items": { "type": "string", "minLength": 1, "maxLength": 32, "pattern": "^[a-z0-9_-]+$" } } }, "required": ["inputs", "outputs"], "additionalProperties": false }, "InputPart": { "type": "object", "properties": { "type": { "type": "string", "minLength": 1, "maxLength": 32, "pattern": "^[a-z0-9_-]+$" }, "text": { "type": ["string", "null"] }, "role": { "enum": ["user", "assistant", "system", null] }, "url": { "type": ["string", "null"] }, "data_base64": { "type": ["string", "null"] }, "mime_type": { "type": ["string", "null"] }, "name": { "type": ["string", "null"] }, "value": {} }, "required": ["type"], "additionalProperties": false, "anyOf": [{ "required": ["text"], "properties": { "text": { "type": "string" } } }, { "required": ["url"], "properties": { "url": { "type": "string" } } }, { "required": ["data_base64"], "properties": { "data_base64": { "type": "string" } } }, { "required": ["value"], "properties": { "value": { "not": { "type": "null" } } } }], "allOf": [{ "if": { "properties": { "type": { "const": "text" } } }, "then": { "required": ["text"], "properties": { "text": { "type": "string" } } } }] }, "InferenceOptions": { "type": "object", "properties": { "temperature": { "type": "number" }, "max_tokens": { "type": "number" }, "count": { "type": "number" }, "dimensions": { "type": "number" }, "top_n": { "type": "number" }, "seed": { "type": "number" }, "speed": { "type": "number" }, "duration": { "type": "number" }, "voice": { "type": "string" }, "format": { "type": "string" }, "size": { "type": "string" }, "query": { "type": "string" }, "language": { "type": "string" }, "aspect_ratio": { "type": "string" }, "tools": { "type": "array", "items": { "type": "object" } } }, "required": [], "additionalProperties": false }, "InferenceRequest": { "type": "object", "properties": { "request_id": { "type": "string", "minLength": 1, "maxBytes": 128 }, "io": { "$ref": "#/$defs/ModelIo" }, "input": { "type": "array", "minItems": 1, "maxItems": 256, "items": { "$ref": "#/$defs/InputPart" } }, "options": { "$ref": "#/$defs/InferenceOptions" }, "stream": { "type": "boolean" }, "budget": { "type": "object", "properties": { "seconds": { "type": "integer", "minimum": 1, "maximum": 600 }, "output_bytes": { "type": "integer", "minimum": 1, "maximum": 33554432 } }, "required": ["seconds", "output_bytes"], "additionalProperties": false } }, "required": ["request_id", "io", "input", "budget"], "additionalProperties": false }, "AiEnvelope": { "type": "object", "properties": { "operation": { "enum": ["contract", "validate", "invoke", "invoke_lookup", "invoke_status", "invoke_events", "invoke_stop", "invoke_job_status", "invoke_job_cancel", "slots", "usage"] }, "contract_version": { "const": 1 }, "input": { "$ref": "#/$defs/InferenceRequest" }, "request_id": { "type": "string", "minLength": 1, "maxBytes": 128 }, "after": { "type": "integer", "minimum": 0, "maximum": 9007199254740991 }, "check_setup": { "type": "boolean" } }, "required": ["operation", "contract_version"], "additionalProperties": false, "allOf": [{ "if": { "properties": { "operation": { "enum": ["invoke", "validate"] } } }, "then": { "required": ["input"] } }, { "if": { "properties": { "operation": { "enum": ["invoke_lookup", "invoke_status", "invoke_events", "invoke_stop", "invoke_job_status", "invoke_job_cancel"] } } }, "then": { "required": ["request_id"] } }] }, "OutputPart": { "type": "object", "properties": { "type": { "type": "string" }, "text": { "type": ["string", "null"] }, "url": { "type": ["string", "null"] }, "data_base64": { "type": ["string", "null"] }, "mime_type": { "type": ["string", "null"] }, "value": {}, "index": { "type": ["integer", "null"] } }, "required": ["type"], "additionalProperties": true }, "InferenceResult": { "type": "object", "properties": { "output": { "type": "array", "items": { "$ref": "#/$defs/OutputPart" } }, "usage": {}, "job": { "type": "object", "properties": { "id": { "type": "string" }, "status": { "type": "string" }, "progress": {}, "error": {} }, "required": ["id", "status"], "additionalProperties": false } }, "required": ["output"], "additionalProperties": false } }, "$ref": "#/$defs/AiEnvelope", "examples": [{ "operation": "invoke", "contract_version": 1, "input": { "request_id": "example-lantern", "io": { "inputs": ["text"], "outputs": ["image"] }, "input": [{ "type": "text", "text": "A paper lantern" }], "budget": { "seconds": 120, "output_bytes": 1048576 } } }] };
var CONTRACT = { "version": 1, "schema_sha256": "d7f73a2bf923779ce0612ba2ed918503843a31fc96a8bdd2b2725f9bcda758cd" };
function validateSchema(root, schema, value, path = "$") {
  const fail = (message) => {
    throw Object.assign(new Error(`${path}: ${message}`), { code: "invalid_input", path });
  };
  if (schema.$ref)
    return validateSchema(root, root.$defs[schema.$ref.split("/").at(-1)], value, path);
  const matches = (candidate) => {
    try {
      validateSchema(root, candidate, value, path);
      return true;
    } catch {
      return false;
    }
  };
  if (schema.anyOf && !schema.anyOf.some(matches))
    fail("does not match an allowed shape");
  if (schema.not && matches(schema.not))
    fail("has a disallowed value");
  for (const child of schema.allOf || [])
    validateSchema(root, child, value, path);
  if (schema.if && matches(schema.if) && schema.then)
    validateSchema(root, schema.then, value, path);
  if ("const" in schema && value !== schema.const)
    fail(`must equal ${JSON.stringify(schema.const)}`);
  if (schema.enum && !schema.enum.includes(value))
    fail(`must be one of ${JSON.stringify(schema.enum)}`);
  const kind = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
  const types = Array.isArray(schema.type) ? schema.type : schema.type ? [schema.type] : [];
  if (types.length && !types.includes(kind) && !(kind === "number" && types.includes("integer") && Number.isSafeInteger(value)))
    fail(`must be ${types.join(" or ")}`);
  if (typeof value === "number") {
    if (!Number.isFinite(value))
      fail("must be finite");
    if (schema.minimum !== undefined && value < schema.minimum)
      fail(`must be at least ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum)
      fail(`must be at most ${schema.maximum}`);
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && Array.from(value).length < schema.minLength)
      fail("is too short");
    if (schema.maxLength !== undefined && Array.from(value).length > schema.maxLength)
      fail("is too long");
    if (schema.maxBytes !== undefined && new TextEncoder().encode(value).length > schema.maxBytes)
      fail("exceeds its byte bound");
    if (schema.pattern && !new RegExp(schema.pattern).test(value))
      fail("has an invalid format");
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems)
      fail("has too few items");
    if (schema.maxItems !== undefined && value.length > schema.maxItems)
      fail("has too many items");
    if (schema.uniqueItems && new Set(value.map((item) => JSON.stringify(item))).size !== value.length)
      fail("must have unique items");
    if (schema.items)
      value.forEach((item, index) => validateSchema(root, schema.items, item, `${path}[${index}]`));
  } else if (value && typeof value === "object") {
    for (const key of schema.required || [])
      if (!Object.hasOwn(value, key))
        fail(`missing ${key}`);
    for (const key of Object.keys(value)) {
      if (Object.hasOwn(schema.properties || {}, key))
        validateSchema(root, schema.properties[key], value[key], `${path}.${key}`);
      else if (schema.additionalProperties === false)
        fail(`unexpected field ${key}`);
    }
  }
  return value;
}
var TOKENS_PER_MEDIA = 1500;
var DEFAULT_RESERVED_OUTPUT = 8192;
var HARD_INPUT_BYTES = 12 * 1024 * 1024;
var UTF8 = new TextEncoder;
function positiveInt(value) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}
function clampRatio(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 && value < 1 ? value : fallback;
}
function supportsIo(offered, required) {
  if (!offered || !required || !Array.isArray(offered.inputs) || !Array.isArray(offered.outputs))
    return false;
  return required.inputs.every((item) => offered.inputs.includes(item)) && required.outputs.every((item) => offered.outputs.includes(item));
}
function phaseRank(slotPhase, requested) {
  const normalized = slotPhase ?? null;
  if (requested) {
    if (normalized === requested)
      return 0;
    if (normalized === null)
      return 1;
    return 2;
  }
  return normalized === null ? 0 : 1;
}
function ioSize(io) {
  return (io?.inputs?.length ?? 0) + (io?.outputs?.length ?? 0);
}
function computeBudget(source, maxContext, maxBytes, maxOutput, options = {}) {
  const triggerRatio = clampRatio(options.trigger_ratio, 0.75);
  const targetRatio = Math.min(clampRatio(options.target_ratio, 0.5), triggerRatio);
  const resolvedOutput = positiveInt(options.max_output_tokens) ?? maxOutput;
  let safeInput = null;
  let triggerTokens = null;
  let targetTokens = null;
  if (maxContext !== null) {
    const reserved = Math.min(resolvedOutput ?? DEFAULT_RESERVED_OUTPUT, Math.floor(maxContext / 4));
    safeInput = Math.max(1024, maxContext - reserved);
    triggerTokens = Math.max(1024, Math.floor(safeInput * triggerRatio));
    targetTokens = Math.max(512, Math.floor(safeInput * targetRatio));
  }
  const triggerBytes = maxBytes !== null ? Math.max(4096, Math.floor(maxBytes * triggerRatio)) : null;
  const targetBytes = maxBytes !== null ? Math.max(2048, Math.floor(maxBytes * targetRatio)) : null;
  return {
    source,
    max_context_tokens: maxContext,
    max_input_bytes: maxBytes,
    max_output_tokens: resolvedOutput,
    safe_input_tokens: safeInput,
    trigger_tokens: triggerTokens,
    target_tokens: targetTokens,
    trigger_bytes: triggerBytes,
    target_bytes: targetBytes
  };
}
function resolveContextBudget(slots, io, options = {}) {
  const localMatches = (slots?.local ?? []).filter((slot) => supportsIo(slot?.io, io)).sort((a, b) => ioSize(a.io) - ioSize(b.io) || String(a.provider_id).localeCompare(String(b.provider_id)));
  if (localMatches.length > 0) {
    const chosen = localMatches[0];
    return computeBudget("local", positiveInt(chosen.context_length), null, null, options);
  }
  const phase = options.phase ?? null;
  const cloudMatches = (slots?.cloud ?? []).filter((slot) => slot?.enabled && slot?.status === "active" && supportsIo(slot?.io, io) && (!phase || !slot.phase || slot.phase === phase)).sort((a, b) => phaseRank(a.phase, phase) - phaseRank(b.phase, phase) || ioSize(a.io) - ioSize(b.io) || (a.position ?? 0) - (b.position ?? 0) || String(a.slot_id).localeCompare(String(b.slot_id)));
  if (cloudMatches.length > 0) {
    const chosen = cloudMatches[0];
    return computeBudget("cloud", positiveInt(chosen.context_length), positiveInt(chosen.max_input_bytes), positiveInt(chosen.max_output_tokens), options);
  }
  return computeBudget("none", null, null, null, options);
}
function estimateTextTokens(text) {
  if (!text)
    return 0;
  const bytes = UTF8.encode(text);
  let ascii = 0;
  let nonAscii = 0;
  for (let i = 0;i < bytes.length; i += 1) {
    if (bytes[i] < 128)
      ascii += 1;
    else
      nonAscii += 1;
  }
  return Math.ceil(ascii / 4) + Math.ceil(nonAscii / 2);
}
function utf8ByteLength(text) {
  return text ? UTF8.encode(text).length : 0;
}
function sliceHeadBytes(text, maxBytes) {
  if (!text || utf8ByteLength(text) <= maxBytes)
    return text ?? "";
  let used = 0;
  let out = "";
  for (const ch of text) {
    const size = utf8ByteLength(ch);
    if (used + size > maxBytes)
      break;
    used += size;
    out += ch;
  }
  return out;
}
function sliceTailBytes(text, maxBytes) {
  if (!text || utf8ByteLength(text) <= maxBytes)
    return text ?? "";
  const chars = Array.from(text);
  let used = 0;
  let start = chars.length;
  for (let i = chars.length - 1;i >= 0; i -= 1) {
    const size = utf8ByteLength(chars[i]);
    if (used + size > maxBytes)
      break;
    used += size;
    start = i;
  }
  return chars.slice(start).join("");
}
function trimPartText(text, cap) {
  const totalBytes = utf8ByteLength(text);
  if (totalBytes <= cap)
    return text;
  const head = sliceHeadBytes(text, Math.floor(cap * 2 / 3));
  const tail = sliceTailBytes(text, Math.floor(cap / 4));
  return `${head}

[Compacted from ${totalBytes} bytes to fit the model context budget.]

${tail}`;
}
function estimateInputTokens(input, options = {}) {
  const overheadBytes = positiveInt(options.overhead_bytes) ?? 0;
  const overheadTokens = positiveInt(options.overhead_tokens) ?? Math.ceil(overheadBytes / 3);
  let tokens = overheadTokens;
  let bytes = overheadBytes;
  let images = 0;
  for (const part of Array.isArray(input) ? input : []) {
    if (!part || typeof part !== "object")
      continue;
    tokens += 8;
    bytes += 48;
    if (typeof part.text === "string") {
      tokens += estimateTextTokens(part.text);
      bytes += utf8ByteLength(part.text);
    }
    if (part.type !== "text" && (typeof part.data_base64 === "string" || typeof part.url === "string")) {
      tokens += TOKENS_PER_MEDIA;
      images += 1;
      if (typeof part.data_base64 === "string")
        bytes += part.data_base64.length;
      if (typeof part.url === "string")
        bytes += utf8ByteLength(part.url);
    }
    if (part.value !== undefined && part.value !== null) {
      const encoded = JSON.stringify(part.value);
      tokens += estimateTextTokens(encoded);
      bytes += utf8ByteLength(encoded);
    }
  }
  const lastTokens = positiveInt(options.last_input_tokens);
  const lastBytes = positiveInt(options.last_sent_bytes);
  if (lastTokens !== null && lastBytes !== null) {
    if (bytes >= lastBytes) {
      tokens = Math.max(tokens, lastTokens + Math.ceil((bytes - lastBytes) / 3));
    } else {
      tokens = Math.max(tokens, Math.floor(lastTokens * bytes / lastBytes));
    }
  }
  return { tokens, bytes, images };
}
function summarizeOmitted(omitted, maxBytes, header) {
  let out = `${header || "[Compacted earlier conversation context]"} (${omitted.length} earlier entries summarized)
`;
  const firstUser = omitted.find((part) => part.type === "text" && (part.role ?? "user") === "user" && typeof part.text === "string" && part.text.trim());
  if (firstUser) {
    out += `
Initial request:
${sliceHeadBytes(firstUser.text.trim(), 1200)}
`;
  }
  const notes = [];
  for (const part of omitted) {
    const role = part.role ?? "user";
    if (part.type === "text" && typeof part.text === "string") {
      const compact = part.text.replace(/\s+/g, " ").trim();
      if (compact)
        notes.push(`- ${role}: ${sliceHeadBytes(compact, 240)}`);
    } else {
      notes.push(`- ${role}: [omitted ${part.type} attachment: ${part.name || part.type}]`);
    }
  }
  if (notes.length > 0) {
    out += `
Key earlier turns:
`;
    for (const line of notes.slice(-12))
      out += `${line}
`;
  }
  if (utf8ByteLength(out) > maxBytes) {
    return `${sliceHeadBytes(out, Math.max(256, maxBytes - 80))}
[Summary trimmed to fit model context budget.]`;
  }
  return out;
}
function compactAtLevel(input, level, budget, options) {
  const preserveSystem = options.preserve_system !== false;
  const systemParts = [];
  const bodyParts = [];
  for (const part of input) {
    if (preserveSystem && part?.role === "system")
      systemParts.push(part);
    else
      bodyParts.push(part);
  }
  const defaultKeep = [6, 4, 2, 1, 1][Math.min(level, 4)];
  const keepRecent = positiveInt(options.keep_recent) !== null ? Math.min(options.keep_recent, defaultKeep) : defaultKeep;
  const baseSummaryCap = [16000, 1e4, 6000, 3500, 2000][Math.min(level, 4)];
  const summaryCap = budget.target_tokens ? Math.min(baseSummaryCap, Math.max(1500, Math.floor(budget.target_tokens * 2 / 3))) : baseSummaryCap;
  const partCap = [32000, 16000, 8000, 4000, 2000][Math.min(level, 4)];
  const systemCap = [Infinity, Infinity, 24000, 12000, 6000][Math.min(level, 4)];
  const next = [];
  for (const sys of systemParts) {
    if (typeof sys.text === "string" && utf8ByteLength(sys.text) > systemCap) {
      next.push({ ...sys, text: trimPartText(sys.text, systemCap) });
    } else {
      next.push({ ...sys });
    }
  }
  let omittedParts = 0;
  let kept = bodyParts;
  if (bodyParts.length > keepRecent) {
    const split = bodyParts.length - keepRecent;
    omittedParts = split;
    next.push({ type: "text", role: "user", text: summarizeOmitted(bodyParts.slice(0, split), summaryCap, options.summary_header) });
    kept = bodyParts.slice(split);
  }
  const dropMedia = level >= 2;
  let droppedMedia = 0;
  for (const part of kept) {
    if (part.type !== "text" && dropMedia) {
      droppedMedia += 1;
      continue;
    }
    if (level >= 1 && typeof part.text === "string" && utf8ByteLength(part.text) > partCap) {
      next.push({ ...part, text: trimPartText(part.text, partCap) });
    } else {
      next.push({ ...part });
    }
  }
  if (droppedMedia > 0) {
    next.push({ type: "text", role: "user", text: `[Compaction note: ${droppedMedia} media attachment(s) omitted to fit the model context budget.]` });
  }
  return { input: next, omittedParts: omittedParts + droppedMedia };
}
function compactInputParts(input, budget = {}, options = {}) {
  const parts = Array.isArray(input) ? input : [];
  const normalized = budget && typeof budget === "object" && (budget.trigger_tokens !== undefined || budget.target_tokens !== undefined) ? budget : computeBudget("custom", positiveInt(budget?.max_context_tokens), positiveInt(budget?.max_input_bytes), positiveInt(budget?.max_output_tokens), options);
  const initial = estimateInputTokens(parts, options);
  const overTrigger = initial.bytes > HARD_INPUT_BYTES || normalized.trigger_tokens !== null && initial.tokens >= normalized.trigger_tokens || normalized.trigger_bytes !== null && initial.bytes >= normalized.trigger_bytes;
  const explicitLevel = typeof options.level === "number" && Number.isInteger(options.level) ? Math.max(0, Math.min(4, options.level)) : null;
  if (!options.force && explicitLevel === null && !overTrigger) {
    return { input: parts.map((part) => ({ ...part })), compacted: false, omitted_parts: 0, estimated_tokens: initial.tokens, estimated_bytes: initial.bytes, level: 0 };
  }
  const levels = explicitLevel !== null ? [explicitLevel] : [0, 1, 2, 3, 4];
  let best = { input: parts.map((part) => ({ ...part })), omittedParts: 0 };
  let bestEst = initial;
  let usedLevel = levels[0];
  for (const level of levels) {
    const candidate = compactAtLevel(parts, level, normalized, options);
    const est = estimateInputTokens(candidate.input, options);
    best = candidate;
    bestEst = est;
    usedLevel = level;
    const underTarget = est.bytes <= HARD_INPUT_BYTES && (normalized.target_tokens === null || est.tokens <= normalized.target_tokens) && (normalized.target_bytes === null || est.bytes <= normalized.target_bytes);
    if (underTarget)
      break;
  }
  const compacted = best.omittedParts > 0 || bestEst.bytes < initial.bytes || bestEst.tokens < initial.tokens;
  return {
    input: best.input,
    compacted,
    omitted_parts: best.omittedParts,
    estimated_tokens: bestEst.tokens,
    estimated_bytes: bestEst.bytes,
    level: usedLevel
  };
}
function uncertainAiOperation(operation) {
  return ["invoke", "invoke_stop", "invoke_job_cancel"].includes(operation);
}

class AiRequestError extends Error {
  constructor({ code, message, io }, request_id) {
    super(message);
    this.name = "AiRequestError";
    Object.assign(this, { code, io, request_id });
  }
}
function createHostAi(transport) {
  async function request(operation, payload = {}, options) {
    const envelope = { ...payload, operation, contract_version: CONTRACT.version };
    const requestId = envelope.input?.request_id ?? envelope.request_id;
    try {
      validateSchema(SCHEMA, SCHEMA, envelope);
    } catch (error) {
      throw new AiRequestError(error, requestId);
    }
    if (envelope.input?.input.some((part) => part.type === "text" && typeof part.text !== "string"))
      throw new AiRequestError({ message: "Text input requires text.", code: "invalid_input" }, requestId);
    let answer;
    try {
      answer = await transport(envelope, options);
    } catch (error) {
      if (error && typeof error === "object") {
        error.request_id ??= envelope.input?.request_id ?? envelope.request_id;
      }
      throw error;
    }
    if (answer?.ok === false)
      throw new AiRequestError({ code: "ai_unavailable", ...answer.error, message: answer.error?.message || "Host AI request failed." }, requestId);
    return answer?.ok === true ? answer.result : answer;
  }
  return Object.freeze({
    contractVersion: CONTRACT.version,
    contract: (options) => request("contract", {}, options),
    invoke: (input, options) => request("invoke", { input }, options),
    validate: (input, checkSetup = false, options) => request("validate", { input, check_setup: checkSetup }, options),
    lookup: (request_id, options) => request("invoke_lookup", { request_id }, options),
    status: (request_id, options) => request("invoke_status", { request_id }, options),
    events: (request_id, after = 0, options) => request("invoke_events", { request_id, after }, options),
    stop: (request_id, options) => request("invoke_stop", { request_id }, options),
    jobStatus: (request_id, options) => request("invoke_job_status", { request_id }, options),
    jobCancel: (request_id, options) => request("invoke_job_cancel", { request_id }, options),
    slots: (options) => request("slots", {}, options),
    usage: (options) => request("usage", {}, options),
    contextBudget: async (io, options = {}) => {
      const slots = await request("slots", {}, options);
      return resolveContextBudget(slots, io, options);
    },
    compactInput: async (input, io, options = {}) => {
      const slots = await request("slots", {}, options);
      const budget = resolveContextBudget(slots, io, options);
      return compactInputParts(input, budget, options);
    }
  });
}

// node_modules/@ponpoko-app/surface-sdk/host-ai.backend.mjs
function createBackendAi({ control = process.env.PONPOKO_HOST_CONTROL, surfaceId = process.env.PONPOKO_SURFACE_ID } = {}) {
  let confirmed = "";
  async function transport(payload, { signal } = {}) {
    const cancelled = () => Object.assign(new Error("The request was cancelled."), { code: "aborted" });
    if (signal?.aborted)
      throw cancelled();
    if (!control || !surfaceId)
      throw Object.assign(new Error("The Host AI backend environment is missing."), { code: "host_unavailable" });
    const endpoint = JSON.parse(await readFile(control, "utf8"));
    const url = new URL(endpoint.url);
    if (endpoint.protocol !== 1 || url.protocol !== "http:" || !["127.0.0.1", "localhost"].includes(url.hostname) || url.username || url.password || url.search || url.hash || typeof endpoint.token !== "string" || !endpoint.token)
      throw Object.assign(new Error("Invalid Host control endpoint."), { code: "invalid_input" });
    async function send(extra) {
      if (signal?.aborted)
        throw cancelled();
      const timeout = AbortSignal.timeout(65000);
      const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
      function unconfirmed() {
        if (uncertainAiOperation(extra.operation))
          return Object.assign(new Error("The Host response was not confirmed. Inspect the original request ID before retrying."), { code: "unknown_outcome" });
        return signal?.aborted ? cancelled() : Object.assign(new Error("The Host response was not confirmed."), { code: "host_unavailable" });
      }
      let response;
      try {
        response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${endpoint.token}` }, body: JSON.stringify({ protocol: 1, verb: "runtime", surface_id: surfaceId, extra }), signal: requestSignal });
      } catch {
        throw unconfirmed();
      }
      let answer;
      try {
        answer = await response.json();
      } catch {
        throw unconfirmed();
      }
      if (!response.ok || answer.ok !== true) {
        const message = typeof answer.error === "string" ? answer.error : answer.error?.message ?? answer.message ?? "Host AI request failed.";
        const prefix = message.split(":")[0];
        throw Object.assign(new Error(message), { code: answer.error?.code ?? (/^[a-z_]+$/.test(prefix) ? prefix : "host_unavailable") });
      }
      return answer.snapshot;
    }
    if (payload.operation !== "contract" && confirmed !== endpoint.token) {
      const descriptor = await send({ operation: "contract" });
      if (descriptor.version !== CONTRACT.version || descriptor.schema_sha256 !== CONTRACT.schema_sha256)
        throw Object.assign(new Error("This surface needs the running Host AI contract assets."), { code: "ai_contract_mismatch" });
      confirmed = endpoint.token;
    }
    return send(payload);
  }
  return createHostAi(transport);
}
// node_modules/@ponpoko-app/surface-sdk/backend-server.mjs
import { createInterface } from "readline";
var PARSE_ERROR = -32700;
var INVALID_REQUEST = -32600;
var METHOD_NOT_FOUND = -32601;
var INTERNAL_ERROR = -32603;
var REQUEST_CANCELLED = -32800;
function cancelledError() {
  return Object.assign(new Error("The request was cancelled."), { code: "aborted" });
}
function errorBody(error, signal) {
  if (signal?.aborted)
    return { code: REQUEST_CANCELLED, message: "Request cancelled." };
  const message = typeof error?.message === "string" && error.message ? error.message : "Internal error";
  if (Number.isInteger(error?.code))
    return { code: error.code, message };
  const body = { code: INTERNAL_ERROR, message };
  if (typeof error?.code === "string")
    body.data = { code: error.code };
  return body;
}
function createBackendServer(handlers = {}, options = {}) {
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const inflight = new Map;
  const pending = new Set;
  let closed = false;
  let draining = null;
  let resolveDone;
  const done = new Promise((resolve) => {
    resolveDone = resolve;
  });
  function send(message) {
    if (typeof output?.write !== "function")
      return Promise.resolve();
    const text = `${JSON.stringify(message)}
`;
    if (output.write.length < 2) {
      output.write(text);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (!settled) {
          settled = true;
          resolve();
        }
      };
      try {
        output.write(text, finish);
      } catch {
        finish();
      }
    });
  }
  function notify(method, params) {
    if (typeof method !== "string" || !method)
      throw new TypeError("notify(method, params) requires a method name.");
    return send(params === undefined ? { jsonrpc: "2.0", method } : { jsonrpc: "2.0", method, params });
  }
  async function dispatch(line) {
    const text = line.trim();
    if (!text)
      return;
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      await send({ jsonrpc: "2.0", id: null, error: { code: PARSE_ERROR, message: "Parse error" } });
      return;
    }
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      await send({ jsonrpc: "2.0", id: null, error: { code: INVALID_REQUEST, message: "Invalid Request" } });
      return;
    }
    const id = message.id ?? null;
    const notification = message.id === undefined || message.id === null;
    const method = message.method;
    if (typeof method !== "string" || !method) {
      if (!notification)
        await send({ jsonrpc: "2.0", id, error: { code: INVALID_REQUEST, message: "Invalid Request" } });
      return;
    }
    if (method === "$/cancelRequest") {
      const controller = inflight.get(message.params?.id);
      if (controller)
        controller.abort(cancelledError());
      return;
    }
    const handler = handlers[method];
    if (typeof handler !== "function") {
      if (!notification)
        await send({ jsonrpc: "2.0", id, error: { code: METHOD_NOT_FOUND, message: `Unknown method: ${method}` } });
      return;
    }
    const controller = new AbortController;
    if (!notification)
      inflight.set(id, controller);
    const ctx = { id, method, signal: controller.signal, notify };
    const task = (async () => {
      try {
        const result = await handler(message.params ?? {}, ctx);
        if (!notification)
          await send({ jsonrpc: "2.0", id, result: result === undefined ? null : result });
      } catch (error) {
        if (!notification)
          await send({ jsonrpc: "2.0", id, error: errorBody(error, controller.signal) });
      } finally {
        if (!notification)
          inflight.delete(id);
      }
    })();
    pending.add(task);
    task.then(() => pending.delete(task), () => pending.delete(task));
  }
  function drain() {
    if (draining)
      return draining;
    closed = true;
    draining = (async () => {
      while (pending.size > 0)
        await Promise.allSettled([...pending]);
      resolveDone();
      return done;
    })();
    return draining;
  }
  async function close() {
    closed = true;
    for (const controller of inflight.values())
      controller.abort(cancelledError());
    reader.close();
    return drain();
  }
  const reader = createInterface({ input, crlfDelay: Infinity, terminal: false });
  reader.on("line", (line) => {
    dispatch(line);
  });
  reader.on("close", () => {
    drain();
  });
  return {
    notify,
    close,
    done,
    get closed() {
      return closed;
    },
    get inflight() {
      return inflight.size;
    }
  };
}
// node_modules/@ponpoko-app/surface-sdk/wait.mjs
function delay(duration, signal) {
  if (signal.aborted)
    return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(finish, duration);
    function finish() {
      clearTimeout(timer);
      signal.removeEventListener("abort", finish);
      resolve();
    }
    signal.addEventListener("abort", finish, { once: true });
  });
}

// node_modules/@ponpoko-app/surface-sdk/backend-ai.mjs
var IDLE = new AbortController().signal;
function fail(code, message, details = {}) {
  return Object.assign(new Error(message), details, { code });
}
async function resolveBudget(ai, io, settings, signal) {
  if (typeof ai.contextBudget === "function")
    return ai.contextBudget(io, { ...settings, signal });
  if (typeof ai.slots !== "function")
    return {};
  return resolveContextBudget(await ai.slots({ signal }), io, settings);
}
async function runBackendAi(ai, request, options = {}) {
  if (!ai || typeof ai.invoke !== "function")
    throw fail("invalid_input", "runBackendAi requires a Host AI client.");
  const requestId = request?.request_id;
  if (typeof requestId !== "string" || !requestId)
    throw fail("invalid_input", "runBackendAi requires a request_id.");
  const { signal, pollMs = 250, compact = false, compactOptions = {}, onStatus } = options;
  const aborted = () => fail("aborted", "The request was cancelled.");
  const timedOut = () => fail("timeout", "The request exceeded its time budget.");
  if (signal?.aborted)
    throw aborted();
  const seconds = request.budget?.seconds;
  const deadline = typeof seconds === "number" && seconds > 0 ? Date.now() + seconds * 1000 : null;
  const check = () => {
    if (signal?.aborted)
      throw aborted();
    if (deadline !== null && Date.now() >= deadline)
      throw timedOut();
  };
  const compactSettings = compact === true ? {} : compact && typeof compact === "object" ? compact : null;
  let started = false;
  let finished = false;
  try {
    let input = request.input;
    if (compactSettings) {
      const settings = { ...compactOptions, ...compactSettings };
      const budget = await resolveBudget(ai, request.io, settings, signal);
      const compaction = compactInputParts(input, budget, settings);
      input = compaction.input;
      onStatus?.({ phase: "compacted", compaction });
    }
    check();
    started = true;
    let receipt = await ai.invoke({ ...request, input }, { signal });
    onStatus?.({ phase: "invoked", receipt });
    while (receipt?.found !== false && (receipt?.status === "running" || receipt?.status === "queued")) {
      check();
      await delay(pollMs, signal ?? IDLE);
      check();
      receipt = await ai.status(requestId, { signal });
      onStatus?.({ phase: "polled", receipt });
    }
    finished = true;
    return receipt;
  } catch (error) {
    if (started && !finished) {
      try {
        await ai.stop(requestId);
      } catch {}
    }
    throw error;
  }
}
// node_modules/@ponpoko-app/surface-sdk/ai-helpers.mjs
var IDLE2 = new AbortController().signal;
function extractAiText(receipt) {
  const output = receipt?.output ?? receipt?.result?.output ?? receipt?.result;
  if (typeof output === "string")
    return output;
  if (!output || typeof output !== "object")
    return "";
  if (typeof output.text === "string")
    return output.text;
  const parts = Array.isArray(output.parts) ? output.parts : Array.isArray(output) ? output : [];
  let text = "";
  for (const part of parts) {
    if (typeof part === "string") {
      text += part;
      continue;
    }
    if (!part || typeof part !== "object")
      continue;
    if (typeof part.type === "string" && part.type !== "text")
      continue;
    if (typeof part.text === "string")
      text += part.text;
  }
  return text;
}
// node_modules/@ponpoko-app/surface-sdk/backend-fs.mjs
import { lstat, mkdir, readdir, readFile as readFile2, rename, stat, unlink, writeFile } from "fs/promises";
import { randomUUID } from "crypto";
import { basename, extname, isAbsolute, join, relative, resolve, sep } from "path";
function fail2(code, message, details = {}) {
  return Object.assign(new Error(message), details, { code });
}
async function getSurfaceDataDir(fallbackDir) {
  const configured = process.env.PONPOKO_DATA_DIR?.trim();
  const base = configured || (typeof fallbackDir === "string" ? fallbackDir.trim() : "");
  if (!base)
    throw fail2("invalid_folder", "No surface data directory is configured.");
  const dir = resolve(base);
  await mkdir(dir, { recursive: true });
  return dir;
}
async function safeWriteExport(dirPath, filename, content, options = {}) {
  const { overwrite = true } = options;
  if (typeof dirPath !== "string" || !dirPath.trim())
    throw fail2("invalid_folder", "A folder path is required.");
  const dir = resolve(dirPath);
  let info;
  try {
    info = await stat(dir);
  } catch {
    throw fail2("invalid_folder", `The folder does not exist: ${dirPath}`);
  }
  if (!info.isDirectory())
    throw fail2("invalid_folder", `Not a folder: ${dirPath}`);
  if (typeof filename !== "string" || !filename.trim())
    throw fail2("invalid_filename", "A filename is required.");
  if (/[\/\\\u0000-\u001f\u007f]/.test(filename) || filename.includes("..")) {
    throw fail2("invalid_filename", "The filename must be a plain name inside the folder.");
  }
  const target = join(dir, filename);
  const rel = relative(dir, target);
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) {
    throw fail2("invalid_filename", "The filename must stay inside the folder.");
  }
  const data = typeof content === "string" ? content : String(content ?? "");
  if (!overwrite) {
    try {
      await writeFile(target, data, { encoding: "utf8", flag: "wx" });
    } catch (error) {
      if (error?.code === "EEXIST")
        throw fail2("file_exists", `The file already exists: ${filename}`);
      throw error;
    }
    return { path: target, bytes: Buffer.byteLength(data, "utf8"), filename };
  }
  const temp = join(dir, `.pp-export-${randomUUID()}.tmp`);
  await writeFile(temp, data, "utf8");
  try {
    await rename(temp, target);
  } catch (error) {
    await unlink(temp).catch(() => {});
    throw error;
  }
  return { path: target, bytes: Buffer.byteLength(data, "utf8"), filename };
}
var TEXT_ATTACHMENT_EXTS = new Set([
  ".txt",
  ".md",
  ".csv",
  ".json",
  ".ts",
  ".tsx",
  ".js",
  ".mjs",
  ".cjs",
  ".py",
  ".rs",
  ".html",
  ".css",
  ".xml",
  ".yaml",
  ".yml",
  ".toml",
  ".log"
]);
var IMAGE_ATTACHMENT_MIMES = new Map([
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"]
]);
// backend/store.ts
import { mkdir as mkdir2, readFile as readFile3, rename as rename2, writeFile as writeFile2 } from "fs/promises";
import { dirname, join as join2 } from "path";

// src/model.ts
var SEVERITY_ORDER = ["critical", "high", "medium", "low"];
var SEVERITY_LABEL = {
  critical: "\u0E27\u0E34\u0E01\u0E24\u0E15",
  high: "\u0E2A\u0E39\u0E07",
  medium: "\u0E01\u0E25\u0E32\u0E07",
  low: "\u0E15\u0E48\u0E33"
};
var SEVERITY_PENALTY = {
  critical: 25,
  high: 12,
  medium: 6,
  low: 2
};
var IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
var VIEWPORTS = [
  { id: "desktop", label: "Desktop 1440\xD7900", short: "Desktop", width: 1440, height: 900, deviceName: "Desktop", dpr: 1, mobile: false },
  { id: "laptop", label: "Laptop 1280\xD7800", short: "Laptop", width: 1280, height: 800, deviceName: "Laptop", dpr: 1, mobile: false },
  {
    id: "mobile",
    label: "iPhone 15 (390\xD7844 \xB7 DPR 3)",
    short: "iPhone 15",
    width: 390,
    height: 844,
    deviceName: "iPhone 15",
    dpr: 3,
    mobile: true,
    platform: "iOS",
    userAgent: IPHONE_UA
  }
];
function viewportOf(id) {
  return VIEWPORTS.find((v) => v.id === id) ?? VIEWPORTS[0];
}
function emptyState() {
  return {
    sites: [],
    profiles: [],
    runs: [],
    pages: [],
    scenarios: [],
    reports: [],
    checklists: [],
    settings: { safeMode: true }
  };
}
function healthScore(findings) {
  let penalty = 0;
  for (const f of findings) {
    if (f.status === "ignored")
      continue;
    penalty += SEVERITY_PENALTY[f.severity] ?? 2;
  }
  return Math.max(0, Math.min(100, 100 - penalty));
}
function activeFindings(findings) {
  return findings.filter((f) => f.status === "open");
}
function sortFindings(list) {
  return [...list].sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));
}
function stripTags(html) {
  return html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
}
var DANGER_WORDS = [
  "\u0E25\u0E1A",
  "\u0E25\u0E49\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25",
  "\u0E2D\u0E19\u0E38\u0E21\u0E31\u0E15\u0E34",
  "\u0E04\u0E37\u0E19\u0E40\u0E07\u0E34\u0E19",
  "\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E08\u0E23\u0E34\u0E07",
  "\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E32\u0E23\u0E42\u0E2D\u0E19",
  "\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E23\u0E30\u0E1A\u0E1A",
  "delete",
  "remove",
  "approve",
  "refund",
  "logout",
  "sign out",
  "reset",
  "payout",
  "charge"
];
function dangerMatch(text) {
  const lower = text.toLowerCase();
  return DANGER_WORDS.some((word) => lower.includes(word));
}
function shellQuote(value) {
  return `'${value.replace(/'/g, "'\\''")}'`;
}
function curlCommand(req) {
  const parts = [`curl -X ${req.method.toUpperCase()} ${shellQuote(req.url)}`];
  const headers = Object.entries(req.requestHeaders ?? {}).filter(([key]) => {
    const lower = key.toLowerCase();
    return !lower.startsWith(":") && lower !== "content-length" && lower !== "host" && lower !== "connection";
  });
  if (headers.length === 0)
    parts.push("-H 'Accept: */*'");
  for (const [key, value] of headers.slice(0, 12))
    parts.push(`-H ${shellQuote(`${key}: ${value}`)}`);
  if (req.postData)
    parts.push(`--data-raw ${shellQuote(req.postData.slice(0, 2000))}`);
  return parts.join(" ");
}
function formatMs(ms) {
  if (!Number.isFinite(ms) || ms < 0)
    return "\u2014";
  if (ms < 1000)
    return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0)
    return "0 B";
  if (bytes < 1024)
    return `${bytes} B`;
  if (bytes < 1024 * 1024)
    return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
function formatDateTime(at) {
  if (!at)
    return "\u2014";
  return new Date(at).toLocaleString("th-TH", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}
function summarizeFindings(findings) {
  const open = activeFindings(findings);
  if (open.length === 0)
    return "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1A\u0E31\u0E4A\u0E01\u0E43\u0E19\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49\u0E04\u0E48\u0E30";
  const counts = SEVERITY_ORDER.map((s) => `${SEVERITY_LABEL[s]} ${open.filter((f) => f.severity === s).length}`).join(" \xB7 ");
  const top = sortFindings(open)[0];
  return `\u0E1E\u0E1A ${open.length} \u0E23\u0E32\u0E22\u0E01\u0E32\u0E23 (${counts}) \u2014 \u0E2B\u0E19\u0E31\u0E01\u0E17\u0E35\u0E48\u0E2A\u0E38\u0E14: ${top.title}`;
}

// backend/store.ts
function freshState() {
  return { ...emptyState(), findings: [], activeRunId: null, remoteSessions: [] };
}
function dataDir() {
  return process.env.PONPOKO_DATA_DIR || join2(process.cwd(), ".web-qa-data");
}
function statePath() {
  return join2(dataDir(), "state.json");
}
function normalize(raw) {
  const base = freshState();
  if (!raw || typeof raw !== "object")
    return base;
  return {
    ...base,
    ...raw,
    settings: { ...base.settings, ...raw.settings ?? {} },
    sites: Array.isArray(raw.sites) ? raw.sites : [],
    profiles: Array.isArray(raw.profiles) ? raw.profiles : [],
    runs: Array.isArray(raw.runs) ? raw.runs : [],
    pages: Array.isArray(raw.pages) ? raw.pages : [],
    findings: Array.isArray(raw.findings) ? raw.findings : [],
    scenarios: Array.isArray(raw.scenarios) ? raw.scenarios : [],
    reports: Array.isArray(raw.reports) ? raw.reports : [],
    checklists: Array.isArray(raw.checklists) ? raw.checklists : [],
    remoteSessions: Array.isArray(raw.remoteSessions) ? raw.remoteSessions : []
  };
}
var cache = null;
var loadError = null;
async function loadState() {
  if (cache)
    return cache;
  try {
    const text = await readFile3(statePath(), "utf8");
    cache = normalize(JSON.parse(text));
    loadError = null;
  } catch (error) {
    const code = error.code;
    if (code === "ENOENT") {
      cache = freshState();
      loadError = null;
    } else {
      cache = freshState();
      loadError = `\u0E2D\u0E48\u0E32\u0E19\u0E44\u0E1F\u0E25\u0E4C\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08: ${code ?? "unknown"}`;
    }
  }
  return cache;
}
async function saveState(mutate) {
  const state = await loadState();
  mutate(state);
  const file = statePath();
  await mkdir2(dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile2(temp, JSON.stringify(state), "utf8");
  await rename2(temp, file);
  return state;
}
function lightPage(page) {
  return page.probe ? { ...page, html: "", probe: { ...page.probe, text: page.probe.text.slice(0, 600), links: [] } } : { ...page, html: "" };
}
function nextId(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

// src/probe.ts
var findingSeq = 0;
function draft(page, viewport, severity, kind, title, detail, evidence, pageId) {
  return { pageId, url: page.url, viewport, severity, kind, title, detail, evidence };
}
function ruleFindings(probe, viewport, pageId) {
  const drafts = [];
  if (probe.status >= 500)
    drafts.push(draft(probe, viewport, "critical", "http-5xx", `\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E15\u0E2D\u0E1A ${probe.status}`, "\u0E2B\u0E19\u0E49\u0E32\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E1C\u0E34\u0E14\u0E1E\u0E25\u0E32\u0E14\u0E01\u0E25\u0E31\u0E1A\u0E21\u0E32", `HTTP ${probe.status} \xB7 ${probe.path}`, pageId));
  else if (probe.status >= 400)
    drafts.push(draft(probe, viewport, "high", "http-4xx", `\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E2B\u0E19\u0E49\u0E32 (${probe.status})`, "\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E17\u0E35\u0E48\u0E1E\u0E1A\u0E0A\u0E35\u0E49\u0E44\u0E1B\u0E22\u0E31\u0E07\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E15\u0E2D\u0E1A 404 \u0E2B\u0E23\u0E37\u0E2D 403", `HTTP ${probe.status} \xB7 ${probe.path}`, pageId));
  if (!probe.title)
    drafts.push(draft(probe, viewport, "medium", "missing-title", "\u0E44\u0E21\u0E48\u0E21\u0E35 <title>", "\u0E41\u0E17\u0E47\u0E1A\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E41\u0E25\u0E30\u0E1C\u0E25\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E08\u0E30\u0E27\u0E48\u0E32\u0E07\u0E40\u0E1B\u0E25\u0E48\u0E32", probe.path, pageId));
  if (probe.headings === 0)
    drafts.push(draft(probe, viewport, "low", "no-heading", "\u0E44\u0E21\u0E48\u0E21\u0E35\u0E2B\u0E31\u0E27\u0E02\u0E49\u0E2D\u0E2B\u0E25\u0E31\u0E01", "\u0E44\u0E21\u0E48\u0E1E\u0E1A h1/h2 \u0E17\u0E33\u0E43\u0E2B\u0E49\u0E42\u0E04\u0E23\u0E07\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E2B\u0E19\u0E49\u0E32\u0E44\u0E21\u0E48\u0E0A\u0E31\u0E14", probe.path, pageId));
  if (probe.images.some((img) => img.broken)) {
    const broken = probe.images.filter((img) => img.broken);
    drafts.push(draft(probe, viewport, "high", "broken-image", `\u0E23\u0E39\u0E1B\u0E40\u0E2A\u0E35\u0E22 ${broken.length} \u0E23\u0E39\u0E1B`, "\u0E21\u0E35\u0E41\u0E17\u0E47\u0E01\u0E23\u0E39\u0E1B\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E21\u0E35 src \u0E2B\u0E23\u0E37\u0E2D\u0E0A\u0E35\u0E49\u0E44\u0E1B\u0E22\u0E31\u0E07\u0E44\u0E1F\u0E25\u0E4C\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E21\u0E35", broken.map((i) => i.src || "(\u0E44\u0E21\u0E48\u0E21\u0E35 src)").join(", "), pageId));
  }
  if (probe.images.some((img) => img.src && !img.alt)) {
    drafts.push(draft(probe, viewport, "low", "missing-alt", "\u0E23\u0E39\u0E1B\u0E44\u0E21\u0E48\u0E21\u0E35 alt", "\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E42\u0E1B\u0E23\u0E41\u0E01\u0E23\u0E21\u0E2D\u0E48\u0E32\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E08\u0E2D\u0E44\u0E21\u0E48\u0E23\u0E39\u0E49\u0E27\u0E48\u0E32\u0E23\u0E39\u0E1B\u0E04\u0E37\u0E2D\u0E2D\u0E30\u0E44\u0E23", `${probe.images.filter((i) => i.src && !i.alt).length} \u0E23\u0E39\u0E1B`, pageId));
  }
  if (probe.inputs > 0 && probe.labels < probe.inputs) {
    drafts.push(draft(probe, viewport, "medium", "unlabeled-input", "\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E01\u0E44\u0E21\u0E48\u0E21\u0E35 label", "\u0E1F\u0E2D\u0E23\u0E4C\u0E21\u0E21\u0E35\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E01\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E21\u0E35\u0E1B\u0E49\u0E32\u0E22\u0E01\u0E33\u0E01\u0E31\u0E1A \u0E17\u0E33\u0E43\u0E2B\u0E49\u0E40\u0E02\u0E49\u0E32\u0E43\u0E08\u0E22\u0E32\u0E01\u0E41\u0E25\u0E30\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E44\u0E21\u0E48\u0E41\u0E21\u0E48\u0E19", `${probe.inputs} \u0E0A\u0E48\u0E2D\u0E07 \u0E01\u0E23\u0E2D\u0E01 / ${probe.labels} label`, pageId));
  }
  if (probe.duplicateIds.length > 0)
    drafts.push(draft(probe, viewport, "low", "duplicate-id", `id \u0E0B\u0E49\u0E33 ${probe.duplicateIds.length} \u0E04\u0E48\u0E32`, "id \u0E15\u0E49\u0E2D\u0E07\u0E44\u0E21\u0E48\u0E0B\u0E49\u0E33\u0E43\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E14\u0E35\u0E22\u0E27 \u0E44\u0E21\u0E48\u0E07\u0E31\u0E49\u0E19\u0E1B\u0E38\u0E48\u0E21\u0E2B\u0E23\u0E37\u0E2D\u0E1F\u0E34\u0E25\u0E14\u0E4C\u0E08\u0E30\u0E2D\u0E49\u0E32\u0E07\u0E1C\u0E34\u0E14\u0E15\u0E31\u0E27", probe.duplicateIds.slice(0, 5).join(", "), pageId));
  if (probe.missingViewportMeta)
    drafts.push(draft(probe, viewport, "medium", "missing-viewport-meta", "\u0E44\u0E21\u0E48\u0E21\u0E35 meta viewport", "\u0E1A\u0E19\u0E21\u0E37\u0E2D\u0E16\u0E37\u0E2D\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E27\u0E47\u0E1A\u0E08\u0E30\u0E16\u0E39\u0E01\u0E22\u0E48\u0E2D\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E17\u0E19\u0E01\u0E32\u0E23\u0E08\u0E31\u0E14\u0E40\u0E25\u0E22\u0E4C\u0E40\u0E2D\u0E32\u0E15\u0E4C", '<meta name="viewport"> \u0E44\u0E21\u0E48\u0E1E\u0E1A', pageId));
  if (probe.blank) {
    drafts.push(draft(probe, viewport, "critical", "blank-screen", "\u0E2B\u0E19\u0E49\u0E32\u0E08\u0E2D\u0E02\u0E32\u0E27", "\u0E40\u0E23\u0E19\u0E40\u0E14\u0E2D\u0E23\u0E4C\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E41\u0E25\u0E49\u0E27\u0E41\u0E15\u0E48\u0E44\u0E21\u0E48\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21 \u0E1B\u0E38\u0E48\u0E21 \u0E2B\u0E23\u0E37\u0E2D\u0E23\u0E39\u0E1B\u0E40\u0E25\u0E22", `${probe.path} \xB7 HTTP ${probe.status}`, pageId));
  }
  if ((probe.overflow ?? 0) > 8 && !probe.fixedWidths?.length) {
    drafts.push(draft(probe, viewport, "high", "horizontal-overflow", `\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E41\u0E19\u0E27\u0E19\u0E2D\u0E19\u0E40\u0E01\u0E34\u0E19\u0E08\u0E2D ${probe.overflow}px`, "\u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E01\u0E27\u0E49\u0E32\u0E07\u0E01\u0E27\u0E48\u0E32\u0E04\u0E27\u0E32\u0E21\u0E01\u0E27\u0E49\u0E32\u0E07\u0E08\u0E2D\u0E17\u0E35\u0E48\u0E40\u0E23\u0E19\u0E40\u0E14\u0E2D\u0E23\u0E4C\u0E08\u0E23\u0E34\u0E07 \u0E17\u0E33\u0E43\u0E2B\u0E49\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E41\u0E19\u0E27\u0E19\u0E2D\u0E19", `scrollWidth ${probe.scrollWidth} > viewport ${probe.viewportWidth ?? "?"} \xB7 ${probe.path}`, pageId));
  }
  const isMobile = viewport === "mobile";
  const vw = probe.viewportWidth ?? probe.scrollWidth ?? 390;
  if (isMobile && probe.fixedWidths.length > 0) {
    drafts.push(draft(probe, viewport, "high", "fixed-width-overflow", `\u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E01\u0E27\u0E49\u0E32\u0E07\u0E01\u0E27\u0E48\u0E32\u0E08\u0E2D ${probe.fixedWidths[0].value}px`, `\u0E1E\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E01\u0E27\u0E49\u0E32\u0E07\u0E15\u0E32\u0E22\u0E15\u0E31\u0E27\u0E40\u0E01\u0E34\u0E19\u0E08\u0E2D ${vw}px \u0E17\u0E33\u0E43\u0E2B\u0E49\u0E15\u0E49\u0E2D\u0E07\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E41\u0E19\u0E27\u0E19\u0E2D\u0E19`, probe.fixedWidths.slice(0, 3).map((w) => `${w.value}px`).join(", "), pageId));
  }
  if (isMobile && (probe.tapTargets?.length ?? 0) > 0) {
    const targets = probe.tapTargets ?? [];
    const smallest = [...targets].sort((a, b) => Math.min(a.w, a.h) - Math.min(b.w, b.h))[0];
    drafts.push(draft(probe, viewport, "medium", "tap-target-small", `\u0E40\u0E1B\u0E49\u0E32\u0E2A\u0E31\u0E21\u0E1C\u0E31\u0E2A\u0E40\u0E25\u0E47\u0E01\u0E01\u0E27\u0E48\u0E32 44px ${targets.length} \u0E08\u0E38\u0E14`, "\u0E1A\u0E19\u0E21\u0E37\u0E2D\u0E16\u0E37\u0E2D\u0E1B\u0E38\u0E48\u0E21\u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E17\u0E35\u0E48\u0E40\u0E15\u0E35\u0E49\u0E22/\u0E41\u0E04\u0E1A\u0E01\u0E27\u0E48\u0E32 44\xD744px \u0E01\u0E14\u0E1E\u0E25\u0E32\u0E14\u0E07\u0E48\u0E32\u0E22", `\u0E40\u0E25\u0E47\u0E01\u0E2A\u0E38\u0E14 ${smallest.w}\xD7${smallest.h}px \xB7 ${targets.slice(0, 3).map((t) => `${t.label || "?"} ${t.w}\xD7${t.h}`).join(", ")}`, pageId));
  }
  if (isMobile && (probe.smallInputFonts?.length ?? 0) > 0) {
    const fonts = probe.smallInputFonts ?? [];
    drafts.push(draft(probe, viewport, "medium", "ios-input-zoom", `\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E01\u0E15\u0E31\u0E27\u0E2D\u0E31\u0E01\u0E29\u0E23\u0E40\u0E25\u0E47\u0E01\u0E01\u0E27\u0E48\u0E32 16px ${fonts.length} \u0E0A\u0E48\u0E2D\u0E07`, "iOS Safari \u0E08\u0E30\u0E0B\u0E39\u0E21\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E02\u0E49\u0E32\u0E40\u0E21\u0E37\u0E48\u0E2D\u0E41\u0E15\u0E30\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E01\u0E17\u0E35\u0E48 font-size \u0E15\u0E48\u0E33\u0E01\u0E27\u0E48\u0E32 16px \u0E17\u0E33\u0E43\u0E2B\u0E49\u0E40\u0E25\u0E22\u0E4C\u0E40\u0E2D\u0E32\u0E15\u0E4C\u0E01\u0E23\u0E30\u0E42\u0E14\u0E14", `\u0E40\u0E25\u0E47\u0E01\u0E2A\u0E38\u0E14 ${fonts[0].size}px \xB7 ${fonts.slice(0, 3).map((f) => `${f.label} ${f.size}px`).join(", ")}`, pageId));
  }
  if (isMobile && (probe.fixedOverlays?.length ?? 0) > 0) {
    const overlays = probe.fixedOverlays ?? [];
    drafts.push(draft(probe, viewport, "medium", "fixed-overlay-cut", `\u0E41\u0E16\u0E1A\u0E15\u0E34\u0E14\u0E02\u0E2D\u0E1A\u0E25\u0E49\u0E19\u0E08\u0E2D ${overlays.length} \u0E08\u0E38\u0E14`, "\u0E2D\u0E07\u0E04\u0E4C\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A position: fixed/sticky \u0E22\u0E37\u0E48\u0E19\u0E2D\u0E2D\u0E01\u0E19\u0E2D\u0E01\u0E08\u0E2D \u0E17\u0E33\u0E43\u0E2B\u0E49\u0E1B\u0E38\u0E48\u0E21\u0E2B\u0E23\u0E37\u0E2D\u0E41\u0E16\u0E1A\u0E25\u0E48\u0E32\u0E07\u0E16\u0E39\u0E01\u0E15\u0E31\u0E14\u0E2B\u0E32\u0E22", overlays.slice(0, 3).map((o) => `${o.snippet} \u0E25\u0E49\u0E19 ${o.overflowPx}px`).join(", "), pageId));
  }
  if (probe.ms > 2500)
    drafts.push(draft(probe, viewport, "medium", "slow-page", `\u0E42\u0E2B\u0E25\u0E14\u0E0A\u0E49\u0E32 ${(probe.ms / 1000).toFixed(1)} \u0E27\u0E34\u0E19\u0E32\u0E17\u0E35`, "\u0E40\u0E01\u0E34\u0E19\u0E40\u0E01\u0E13\u0E11\u0E4C 2.5 \u0E27\u0E34\u0E19\u0E32\u0E17\u0E35\u0E17\u0E35\u0E48\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E40\u0E23\u0E34\u0E48\u0E21\u0E2B\u0E19\u0E35", `${Math.round(probe.ms)} ms`, pageId));
  if (probe.bytes > 900000)
    drafts.push(draft(probe, viewport, "low", "heavy-page", `\u0E2B\u0E19\u0E49\u0E32\u0E43\u0E2B\u0E0D\u0E48 ${(probe.bytes / 1024).toFixed(0)} KB`, "\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E14\u0E35\u0E22\u0E27\u0E2B\u0E19\u0E31\u0E01\u0E40\u0E01\u0E34\u0E19 900 KB", `${probe.bytes} bytes`, pageId));
  return drafts.map((d) => ({ ...d, id: `f${++findingSeq}-${pageId}`, runId: "", status: "open" }));
}

// src/findings.ts
var SLOW_API_MS = 800;
function pathOf(url, pagePath) {
  try {
    return new URL(url).pathname || pagePath;
  } catch {
    return pagePath;
  }
}
function networkFindingSeeds(requests, pagePath) {
  const seeds = [];
  const api = requests.filter((r) => r.kind === "fetch" || r.kind === "xhr" || r.kind === "document-api");
  for (const req of api) {
    if (req.status >= 500) {
      seeds.push({
        severity: "critical",
        kind: "api-5xx",
        title: `API \u0E15\u0E2D\u0E1A ${req.status} \u2014 ${pathOf(req.url, pagePath)}`,
        detail: installText(req),
        evidence: `${req.method} ${req.url} \xB7 ${req.status} \xB7 ${req.ms} ms`
      });
    } else if (req.status >= 400) {
      seeds.push({
        severity: "high",
        kind: "api-4xx",
        title: `API \u0E15\u0E2D\u0E1A ${req.status} \u2014 ${pathOf(req.url, pagePath)}`,
        detail: installText(req),
        evidence: `${req.method} ${req.url} \xB7 ${req.status} \xB7 ${req.ms} ms`
      });
    } else if (req.failed) {
      seeds.push({
        severity: "high",
        kind: "api-failed",
        title: `API \u0E40\u0E23\u0E35\u0E22\u0E01\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u2014 ${pathOf(req.url, pagePath)}`,
        detail: `\u0E04\u0E33\u0E02\u0E2D\u0E16\u0E39\u0E01\u0E15\u0E31\u0E14\u0E01\u0E25\u0E32\u0E07\u0E17\u0E32\u0E07: ${req.failed}`,
        evidence: `${req.method} ${req.url} \xB7 ${req.failed}`
      });
    }
    if (req.ms > SLOW_API_MS && !req.failed) {
      seeds.push({
        severity: "medium",
        kind: "api-slow",
        title: `API \u0E0A\u0E49\u0E32 ${req.ms} ms \u2014 ${pathOf(req.url, pagePath)}`,
        detail: `\u0E40\u0E01\u0E34\u0E19\u0E40\u0E01\u0E13\u0E11\u0E4C ${SLOW_API_MS} ms \u0E17\u0E35\u0E48\u0E1C\u0E39\u0E49\u0E43\u0E0A\u0E49\u0E40\u0E23\u0E34\u0E48\u0E21\u0E23\u0E39\u0E49\u0E2A\u0E36\u0E01\u0E27\u0E48\u0E32\u0E04\u0E49\u0E32\u0E07`,
        evidence: `${req.method} ${req.url} \xB7 ${req.ms} ms`
      });
    }
  }
  if (api.length === 0) {
    const docs = requests.filter((r) => r.kind === "document");
    for (const doc of docs) {
      if (doc.status >= 500) {
        seeds.push({ severity: "critical", kind: "api-5xx", title: `\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E15\u0E2D\u0E1A ${doc.status}`, detail: "\u0E2B\u0E19\u0E49\u0E32\u0E42\u0E2B\u0E25\u0E14\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08", evidence: `${doc.method} ${doc.url} \xB7 ${doc.status}` });
      }
    }
  }
  const duplicates = duplicateRequests(api);
  for (const dup of duplicates) {
    seeds.push({
      severity: "low",
      kind: "api-duplicate",
      title: `API \u0E40\u0E23\u0E35\u0E22\u0E01\u0E0B\u0E49\u0E33 ${dup.count} \u0E04\u0E23\u0E31\u0E49\u0E07 \u2014 ${pathOf(dup.url, pagePath)}`,
      detail: "\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E14\u0E35\u0E22\u0E27\u0E01\u0E31\u0E19\u0E22\u0E34\u0E07\u0E04\u0E33\u0E02\u0E2D\u0E40\u0E14\u0E34\u0E21\u0E0B\u0E49\u0E33\u0E14\u0E49\u0E27\u0E22\u0E27\u0E34\u0E18\u0E35\u0E41\u0E25\u0E30\u0E1E\u0E32\u0E23\u0E32\u0E21\u0E34\u0E40\u0E15\u0E2D\u0E23\u0E4C\u0E40\u0E14\u0E35\u0E22\u0E27\u0E01\u0E31\u0E19 \u0E2D\u0E32\u0E08\u0E40\u0E2A\u0E35\u0E22 bandwidth \u0E2B\u0E23\u0E37\u0E2D\u0E17\u0E33\u0E43\u0E2B\u0E49\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E44\u0E21\u0E48\u0E15\u0E23\u0E07\u0E01\u0E31\u0E19",
      evidence: `${dup.method} ${dup.url} \xD7 ${dup.count}`
    });
  }
  return seeds;
}
function installText(req) {
  if (req.status >= 500)
    return "\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E2A\u0E48\u0E07\u0E02\u0E49\u0E2D\u0E1C\u0E34\u0E14\u0E1E\u0E25\u0E32\u0E14\u0E01\u0E25\u0E31\u0E1A\u0E21\u0E32\u0E17\u0E35\u0E48 API \u0E19\u0E35\u0E49";
  if (req.status === 401 || req.status === 403)
    return "\u0E2A\u0E34\u0E17\u0E18\u0E34\u0E4C\u0E44\u0E21\u0E48\u0E1E\u0E2D\u0E2B\u0E23\u0E37\u0E2D\u0E40\u0E0B\u0E2A\u0E0A\u0E31\u0E19\u0E2B\u0E21\u0E14\u0E2D\u0E32\u0E22\u0E38 \u0E2B\u0E19\u0E49\u0E32\u0E2D\u0E32\u0E08\u0E41\u0E2A\u0E14\u0E07\u0E1C\u0E25\u0E27\u0E48\u0E32\u0E07";
  if (req.status === 404)
    return "\u0E44\u0E21\u0E48\u0E1E\u0E1A endpoint \u0E19\u0E35\u0E49 \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E17\u0E35\u0E48\u0E2B\u0E19\u0E49\u0E32\u0E23\u0E2D\u0E08\u0E30\u0E44\u0E21\u0E48\u0E41\u0E2A\u0E14\u0E07";
  return `API \u0E15\u0E2D\u0E1A\u0E2A\u0E16\u0E32\u0E19\u0E30 ${req.status}`;
}
function duplicateRequests(requests) {
  const counts = new Map;
  for (const req of requests) {
    if (!req.url)
      continue;
    const key = `${req.method.toUpperCase()} ${req.url}`;
    const entry = counts.get(key);
    if (entry)
      entry.count += 1;
    else
      counts.set(key, { url: req.url, method: req.method.toUpperCase(), count: 1 });
  }
  return [...counts.values()].filter((e) => e.count > 1);
}
function consoleFindingSeeds(consoleErrors, pageErrors) {
  const seeds = [];
  const all = [...pageErrors.map((t) => ({ text: t, kind: "page-exception" })), ...consoleErrors.map((t) => ({ text: t, kind: "console-error" }))];
  if (all.length === 0)
    return seeds;
  const first = all[0];
  seeds.push({
    severity: "high",
    kind: first.kind,
    title: first.kind === "page-exception" ? "\u0E40\u0E01\u0E34\u0E14 uncaught exception \u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32" : "Console \u0E21\u0E35 error",
    detail: first.kind === "page-exception" ? "JavaScript \u0E17\u0E33\u0E07\u0E32\u0E19\u0E41\u0E25\u0E49\u0E27 throw \u0E02\u0E49\u0E2D\u0E1C\u0E34\u0E14\u0E1E\u0E25\u0E32\u0E14\u0E17\u0E35\u0E48\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E14\u0E31\u0E01\u0E44\u0E27\u0E49" : "\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E27\u0E47\u0E1A\u0E40\u0E02\u0E35\u0E22\u0E19 error \u0E25\u0E07 console \u0E23\u0E30\u0E2B\u0E27\u0E48\u0E32\u0E07\u0E40\u0E23\u0E19\u0E40\u0E14\u0E2D\u0E23\u0E4C",
    evidence: all.slice(0, 4).map((e) => e.text.slice(0, 160)).join(" | ")
  });
  return seeds;
}
function stuckFindings(ms, indicators) {
  if (indicators.length === 0)
    return [];
  return [
    {
      severity: "high",
      kind: "stuck-loading",
      title: `loading \u0E04\u0E49\u0E32\u0E07 ${(ms / 1000).toFixed(1)} \u0E27\u0E34\u0E19\u0E32\u0E17\u0E35`,
      detail: "\u0E2B\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E41\u0E25\u0E49\u0E27 \u0E2B\u0E19\u0E49\u0E32\u0E22\u0E31\u0E07\u0E41\u0E2A\u0E14\u0E07\u0E15\u0E31\u0E27 loading/spinner \u0E2D\u0E22\u0E39\u0E48 \u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E19\u0E48\u0E32\u0E08\u0E30\u0E21\u0E32\u0E0A\u0E49\u0E32\u0E40\u0E01\u0E34\u0E19\u0E2B\u0E23\u0E37\u0E2D\u0E04\u0E49\u0E32\u0E07",
      evidence: indicators.slice(0, 4).join(", ")
    }
  ];
}
function toFindings(seeds, page, runId, prefix) {
  return seeds.map((seed, i) => ({
    id: `f${prefix}-${i}-${page.id}`,
    runId,
    pageId: page.id,
    url: page.url,
    viewport: page.viewport,
    severity: seed.severity,
    kind: seed.kind,
    title: seed.title,
    detail: seed.detail,
    evidence: seed.evidence,
    status: "open"
  }));
}

// backend/chromium.ts
import { spawn, spawnSync } from "child_process";
import { existsSync } from "fs";
import { mkdir as mkdir3, mkdtemp, rm } from "fs/promises";
import { tmpdir } from "os";
import { join as join3 } from "path";

// backend/cdp.ts
class CdpConnection {
  socket;
  nextId = 1;
  pending = new Map;
  listeners = new Map;
  closed = false;
  closeHandlers = [];
  constructor(socket) {
    this.socket = socket;
    socket.addEventListener("message", (event) => this.onMessage(event));
    socket.addEventListener("close", () => this.handleClose());
    socket.addEventListener("error", () => {
      if (socket.readyState === WebSocket.CLOSED)
        this.handleClose();
    });
  }
  static async connect(url, timeoutMs = 15000) {
    const socket = new WebSocket(url);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("\u0E15\u0E48\u0E2D CDP WebSocket \u0E44\u0E21\u0E48\u0E17\u0E31\u0E19\u0E40\u0E27\u0E25\u0E32")), timeoutMs);
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      socket.addEventListener("open", done, { once: true });
      socket.addEventListener("error", () => {
        clearTimeout(timer);
        reject(new Error("\u0E15\u0E48\u0E2D CDP WebSocket \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49"));
      }, { once: true });
    });
    return new CdpConnection(socket);
  }
  get isOpen() {
    return !this.closed && this.socket.readyState === WebSocket.OPEN;
  }
  get state() {
    return this.socket.readyState;
  }
  on(method, handler) {
    const set = this.listeners.get(method) ?? new Set;
    set.add(handler);
    this.listeners.set(method, set);
    return () => set.delete(handler);
  }
  onClose(handler) {
    this.closeHandlers.push(handler);
  }
  send(method, params = {}, sessionId, timeoutMs = 30000) {
    if (!this.isOpen)
      return Promise.reject(new Error("CDP connection is closed"));
    const id = this.nextId;
    this.nextId += 1;
    const payload = { id, method, params };
    if (sessionId)
      payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP ${method} \u0E2B\u0E21\u0E14\u0E40\u0E27\u0E25\u0E32`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      try {
        this.socket.send(JSON.stringify(payload));
      } catch (error) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }
  onMessage(event) {
    let message;
    try {
      message = JSON.parse(typeof event.data === "string" ? event.data : String(event.data));
    } catch {
      return;
    }
    if (typeof message.id === "number") {
      const pending = this.pending.get(message.id);
      if (!pending)
        return;
      this.pending.delete(message.id);
      clearTimeout(pending.timer);
      if (message.error)
        pending.reject(new Error(message.error.message ?? "CDP error"));
      else
        pending.resolve(message.result ?? {});
      return;
    }
    if (message.method) {
      const set = this.listeners.get(message.method);
      if (set) {
        for (const handler of set) {
          try {
            handler(message.params ?? {}, message.sessionId);
          } catch {}
        }
      }
    }
  }
  closeHandlersRun() {
    this.handleClose();
  }
  handleClose() {
    if (this.closed)
      return;
    this.closed = true;
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(new Error("CDP connection closed"));
    }
    this.pending.clear();
    for (const handler of this.closeHandlers.splice(0)) {
      try {
        handler();
      } catch {}
    }
  }
  close() {
    if (this.closed)
      return;
    this.closed = true;
    try {
      this.socket.close();
    } catch {}
  }
}

// backend/chromium.ts
function candidatePaths() {
  const platform = process.platform;
  const list = [];
  const push = (path, name) => list.push({ path, name });
  if (platform === "darwin") {
    push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "Google Chrome");
    push("/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary", "Chrome Canary");
    push("/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", "Brave");
    push("/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge", "Microsoft Edge");
    push("/Applications/Chromium.app/Contents/MacOS/Chromium", "Chromium");
  } else if (platform === "win32") {
    const roots = [process.env["PROGRAMFILES"], process.env["PROGRAMFILES(X86)"], process.env["LOCALAPPDATA"]].filter(Boolean);
    for (const root of roots) {
      push(join3(root, "Google", "Chrome", "Application", "chrome.exe"), "Google Chrome");
      push(join3(root, "BraveSoftware", "Brave-Browser", "Application", "brave.exe"), "Brave");
      push(join3(root, "Microsoft", "Edge", "Application", "msedge.exe"), "Microsoft Edge");
      push(join3(root, "Chromium", "Application", "chrome.exe"), "Chromium");
    }
  } else {
    push("/usr/bin/google-chrome", "Google Chrome");
    push("/usr/bin/google-chrome-stable", "Google Chrome");
    push("/usr/bin/brave-browser", "Brave");
    push("/usr/bin/microsoft-edge", "Microsoft Edge");
    push("/usr/bin/chromium", "Chromium");
    push("/usr/bin/chromium-browser", "Chromium");
    push("/snap/bin/chromium", "Chromium");
  }
  return list;
}
var cached;
function findChromium() {
  if (cached !== undefined)
    return cached;
  const override = process.env.WEBQA_CHROMIUM_PATH;
  if (override && existsSync(override)) {
    cached = { path: override, name: "Chromium (override)" };
    return cached;
  }
  cached = candidatePaths().find((candidate) => existsSync(candidate.path)) ?? null;
  return cached;
}
var BROWSER_MISSING_MESSAGE = "\u0E44\u0E21\u0E48\u0E1E\u0E1A Chrome/Chromium/Edge/Brave \u2014 \u0E15\u0E34\u0E14\u0E15\u0E31\u0E49\u0E07\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E01\u0E48\u0E2D\u0E19\u0E17\u0E14\u0E2A\u0E2D\u0E1A";
function browserEngineInfo() {
  const found = findChromium();
  return found ? { engine: "cdp", name: found.name, path: found.path } : { engine: "missing", name: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C", path: null };
}
function requireBrowserEngine() {
  const found = findChromium();
  if (!found)
    throw new Error(BROWSER_MISSING_MESSAGE);
  return found;
}
var liveSessions = new Set;
function killAllBrowsers() {
  for (const session of [...liveSessions]) {
    session.close();
  }
  liveSessions.clear();
}
async function launchChromium(options) {
  const found = requireBrowserEngine();
  const headless = options.headless !== false;
  const userDataDir = options.userDataDir ?? await mkdtemp(join3(tmpdir(), "webqa-chrome-"));
  await mkdir3(userDataDir, { recursive: true });
  const args = [
    `--user-data-dir=${userDataDir}`,
    "--remote-debugging-port=0",
    "--no-first-run",
    "--no-default-browser-check",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--mute-audio",
    "--hide-scrollbars",
    "--disable-extensions",
    "--disable-sync",
    "--disable-translate",
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-breakpad",
    "--disable-features=Translate,MediaRouter,OptimizationHints"
  ];
  if (process.platform === "darwin")
    args.push("--use-mock-keychain");
  if (process.platform === "linux")
    args.push("--password-store=basic");
  if (headless)
    args.push("--headless=new", "--disable-gpu", "--use-gl=swiftshader", "--enable-unsafe-swiftshader");
  args.push(options.startUrl || "about:blank");
  const child = spawn(found.path, args, { stdio: ["ignore", "pipe", "pipe"], detached: process.platform !== "win32", windowsHide: true });
  const wsUrl = await readDebuggerUrl(child, options.timeoutMs ?? 20000).catch(async (error) => {
    try {
      child.kill("SIGKILL");
    } catch {}
    throw error;
  });
  let conn;
  try {
    conn = await CdpConnection.connect(wsUrl);
  } catch (error) {
    try {
      child.kill("SIGKILL");
    } catch {}
    throw error;
  }
  let closing = null;
  const session = {
    conn,
    process: child,
    userDataDir,
    close: () => {
      if (closing)
        return closing;
      closing = (async () => {
        liveSessions.delete(session);
        try {
          await conn.send("Browser.close", {}, undefined, 2500);
        } catch {}
        conn.close();
        await waitForExit(child, 2500);
        if (child.exitCode === null && !child.killed) {
          try {
            child.kill("SIGKILL");
          } catch {}
        }
        killProcessTree(child);
        if (!options.userDataDir) {
          await rm(userDataDir, { recursive: true, force: true }).catch(() => {
            return;
          });
        }
      })();
      return closing;
    }
  };
  liveSessions.add(session);
  conn.onClose(() => {
    liveSessions.delete(session);
    if (child.exitCode === null)
      killProcessTree(child);
  });
  child.once("exit", () => {
    liveSessions.delete(session);
    conn.close();
  });
  return session;
}
function killProcessTree(child) {
  if (process.platform === "win32") {
    if (!child.pid)
      return;
    try {
      spawnSync("taskkill", ["/F", "/T", "/PID", String(child.pid)], { windowsHide: true, stdio: "ignore" });
    } catch {}
    return;
  }
  if (child.pid && process.platform !== "win32") {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {}
  }
  try {
    if (child.exitCode === null)
      child.kill("SIGTERM");
  } catch {}
  if (child.pid && process.platform !== "win32") {
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {}
  }
  try {
    if (child.exitCode === null)
      child.kill("SIGKILL");
  } catch {}
}
function waitForExit(child, ms) {
  if (child.exitCode !== null)
    return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(), ms);
    child.once("exit", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}
function readDebuggerUrl(child, timeoutMs) {
  return new Promise((resolve, reject) => {
    let buffer = "";
    let settled = false;
    const finish = (error, url = "") => {
      if (settled)
        return;
      settled = true;
      clearTimeout(timer);
      if (error)
        reject(error);
      else
        resolve(url);
    };
    const timer = setTimeout(() => finish(new Error("\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A\u0E20\u0E32\u0E22\u0E43\u0E19\u0E40\u0E27\u0E25\u0E32\u0E17\u0E35\u0E48\u0E01\u0E33\u0E2B\u0E19\u0E14")), timeoutMs);
    const onData = (chunk) => {
      buffer += chunk.toString("utf8");
      const match = buffer.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match)
        finish(null, match[1]);
      if (buffer.length > 20000)
        buffer = buffer.slice(-8000);
    };
    child.stderr?.on("data", onData);
    child.stdout?.on("data", onData);
    child.once("exit", (code) => finish(new Error(`\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E1B\u0E34\u0E14\u0E15\u0E31\u0E27\u0E40\u0E2D\u0E07\u0E01\u0E48\u0E2D\u0E19\u0E1E\u0E23\u0E49\u0E2D\u0E21\u0E43\u0E0A\u0E49\u0E07\u0E32\u0E19 (code ${code ?? "?"})`)));
    child.once("error", (error) => finish(new Error(`\u0E40\u0E1B\u0E34\u0E14\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08: ${error.message}`)));
  });
}
function browserSessionCount() {
  return liveSessions.size;
}
for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"]) {
  process.on(signal, () => {
    killAllBrowsers();
  });
}
process.on("beforeExit", () => {
  killAllBrowsers();
});
process.on("exit", () => {
  for (const session of liveSessions) {
    const pid = session.process.pid;
    if (!pid)
      continue;
    try {
      if (process.platform !== "win32")
        process.kill(-pid, "SIGKILL");
    } catch {}
    try {
      process.kill(pid, "SIGKILL");
    } catch {}
  }
  liveSessions.clear();
});

// backend/browser-runner.ts
import { writeFile as writeFile3, mkdir as mkdir4, readFile as readFile4 } from "fs/promises";
import { dirname as dirname2 } from "path";

// src/png.ts
import { deflateSync, inflateSync } from "zlib";
var SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
function readU32(bytes, offset) {
  return (bytes[offset] << 24 | bytes[offset + 1] << 16 | bytes[offset + 2] << 8 | bytes[offset + 3]) >>> 0;
}
var CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0;n < 256; n += 1) {
    let c = n;
    for (let k = 0;k < 8; k += 1)
      c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc)
    return a;
  if (pb <= pc)
    return b;
  return c;
}
function decodePng(bytes) {
  for (let i = 0;i < SIGNATURE.length; i += 1) {
    if (bytes[i] !== SIGNATURE[i])
      throw new Error("not a png");
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  let interlace = 0;
  let palette = new Uint8Array(0);
  const idat = [];
  while (offset + 8 <= bytes.length) {
    const length = readU32(bytes, offset);
    const type = String.fromCharCode(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);
    const start = offset + 8;
    const chunk = bytes.subarray(start, start + length);
    if (type === "IHDR") {
      width = readU32(chunk, 0);
      height = readU32(chunk, 4);
      bitDepth = chunk[8];
      colorType = chunk[9];
      interlace = chunk[12];
    } else if (type === "PLTE") {
      palette = chunk;
    } else if (type === "IDAT") {
      idat.push(chunk);
    } else if (type === "IEND") {
      break;
    }
    offset = start + length + 4;
  }
  if (colorType === 3) {
    const raw = inflateSync(concat(idat));
    return expandPalette(raw, width, height, bitDepth, palette);
  }
  if (bitDepth !== 8 || interlace !== 0)
    throw new Error(`unsupported png (depth ${bitDepth}, interlace ${interlace})`);
  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 4 ? 2 : colorType === 6 ? 4 : 0;
  if (channels === 0)
    throw new Error(`unsupported png colour type ${colorType}`);
  const raw = inflateSync(concat(idat));
  const stride = width * channels;
  const pixels = new Uint8Array(stride * height);
  let src = 0;
  for (let y = 0;y < height; y += 1) {
    const filter = raw[src];
    src += 1;
    const rowStart = y * stride;
    const prevStart = rowStart - stride;
    for (let x = 0;x < stride; x += 1) {
      const value = raw[src + x];
      const left = x >= channels ? pixels[rowStart + x - channels] : 0;
      const up = y > 0 ? pixels[prevStart + x] : 0;
      const upLeft = y > 0 && x >= channels ? pixels[prevStart + x - channels] : 0;
      let out = value;
      if (filter === 1)
        out = value + left & 255;
      else if (filter === 2)
        out = value + up & 255;
      else if (filter === 3)
        out = value + (left + up >> 1) & 255;
      else if (filter === 4)
        out = value + paeth(left, up, upLeft) & 255;
      pixels[rowStart + x] = out;
    }
    src += stride;
  }
  const data = new Uint8Array(width * height * 4);
  for (let i = 0;i < width * height; i += 1) {
    const base = i * channels;
    if (channels === 4) {
      data[i * 4] = pixels[base];
      data[i * 4 + 1] = pixels[base + 1];
      data[i * 4 + 2] = pixels[base + 2];
      data[i * 4 + 3] = pixels[base + 3];
    } else if (channels === 3) {
      data[i * 4] = pixels[base];
      data[i * 4 + 1] = pixels[base + 1];
      data[i * 4 + 2] = pixels[base + 2];
      data[i * 4 + 3] = 255;
    } else if (channels === 2) {
      data[i * 4] = pixels[base];
      data[i * 4 + 1] = pixels[base];
      data[i * 4 + 2] = pixels[base];
      data[i * 4 + 3] = pixels[base + 1];
    } else {
      data[i * 4] = pixels[base];
      data[i * 4 + 1] = pixels[base];
      data[i * 4 + 2] = pixels[base];
      data[i * 4 + 3] = 255;
    }
  }
  return { width, height, data };
}
function expandPalette(raw, width, height, bitDepth, palette) {
  const data = new Uint8Array(width * height * 4);
  const perByte = 8 / bitDepth;
  const stride = Math.ceil(width / perByte);
  let src = 0;
  for (let y = 0;y < height; y += 1) {
    const filter = raw[src];
    src += 1;
    const row = raw.subarray(src, src + stride);
    src += stride;
    if (filter !== 0)
      throw new Error("palette png with filtering is unsupported");
    for (let x = 0;x < width; x += 1) {
      const byte = row[Math.floor(x / perByte)];
      const shift = 8 - bitDepth * (x % perByte + 1);
      const index = byte >> shift & (1 << bitDepth) - 1;
      const p = index * 3;
      const o = (y * width + x) * 4;
      data[o] = palette[p] ?? 0;
      data[o + 1] = palette[p + 1] ?? 0;
      data[o + 2] = palette[p + 2] ?? 0;
      data[o + 3] = 255;
    }
  }
  return { width, height, data };
}
function concat(parts) {
  let total = 0;
  for (const part of parts)
    total += part.length;
  const joined = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    joined.set(part, at);
    at += part.length;
  }
  return joined;
}
function pixelDiffers(a, b, index) {
  const o = index * 4;
  const dr = Math.abs(a[o] - b[o]);
  const dg = Math.abs(a[o + 1] - b[o + 1]);
  const db = Math.abs(a[o + 2] - b[o + 2]);
  const da = Math.abs(a[o + 3] - b[o + 3]);
  return dr + dg + db + da > 24;
}
function diffPng(previous, current, threshold = 0) {
  const a = decodePng(previous);
  const b = decodePng(current);
  const width = Math.min(a.width, b.width);
  const height = Math.min(a.height, b.height);
  const total = Math.max(a.width * a.height, b.width * b.height);
  if (total === 0)
    return { percent: 0, changed: 0, total: 0, width, height };
  let changed = 0;
  for (let y = 0;y < height; y += 1) {
    const rowA = y * a.width;
    const rowB = y * b.width;
    for (let x = 0;x < width; x += 1) {
      const ia = rowA + x;
      const ib = rowB + x;
      const differs = threshold > 0 ? Math.abs(a.data[ia * 4] - b.data[ib * 4]) + Math.abs(a.data[ia * 4 + 1] - b.data[ib * 4 + 1]) + Math.abs(a.data[ia * 4 + 2] - b.data[ib * 4 + 2]) > threshold : pixelDiffers(a.data, b.data, ia);
      if (differs)
        changed += 1;
    }
  }
  const missing = total - width * height;
  const percent = Math.min(100, Math.round((changed + missing) / total * 1000) / 10);
  return { percent, changed, total, width, height };
}

// backend/browser-runner.ts
var INTERACTIVE_EXPRESSION = `(() => {
  const sel = "a[href], button, [role=button], [role=tab], [role=menuitem], input:not([type=hidden]), select, textarea";
  const nodes = Array.from(document.querySelectorAll(sel));
  const out = [];
  const seen = new Set();
  for (const el of nodes) {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || parseFloat(style.opacity || "1") === 0) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 6 || rect.height < 6) continue;
    const tag = el.tagName.toLowerCase();
    const role = (el.getAttribute("role") || "").trim().toLowerCase();
    const inputType = tag === "input" ? (el.getAttribute("type") || "text").toLowerCase() : "";
    const text = (el.innerText || el.textContent || el.getAttribute("aria-label") || el.getAttribute("title") || el.value || "").replace(/\\s+/g, " ").trim().slice(0, 80);
    const placeholder = (el.getAttribute("placeholder") || "").trim().slice(0, 60);
    const href = tag === "a" ? (el.href || "") : "";
    if (!text && !placeholder && !href && tag !== "input" && tag !== "textarea" && tag !== "select") continue;
    if (href.startsWith("javascript:") || href.startsWith("mailto:") || href.startsWith("tel:")) continue;
    const disabled = Boolean(el.disabled || el.getAttribute("aria-disabled") === "true");
    const sig = tag + ":" + (href || text || placeholder || inputType).toLowerCase().slice(0, 60);
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push({
      index: out.length + 1,
      tag,
      role,
      inputType,
      text,
      placeholder,
      href,
      disabled,
      x: Math.round(rect.x + rect.width / 2),
      y: Math.round(rect.y + rect.height / 2),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      signature: sig,
    });
    if (out.length >= 40) break;
  }
  return out;
})()`;
function probeExpression(deviceWidth) {
  const device = Number.isFinite(deviceWidth) && deviceWidth > 0 ? Math.round(deviceWidth) : 0;
  return `(() => {
  const deviceWidth = ${device};
  const q = (sel) => Array.from(document.querySelectorAll(sel));
  const textOf = (el) => (el.innerText || el.textContent || "").replace(/\\s+/g, " ").trim();
  const buttons = q("button, input[type=submit], input[type=button], [role=button], a[role=button]").map((el) => ({
    text: textOf(el) || el.getAttribute("aria-label") || el.value || "",
    aria: el.getAttribute("aria-label") || "",
  })).filter((b) => b.text);
  const images = q("img").map((img) => ({
    src: img.currentSrc || img.getAttribute("src") || "",
    alt: img.getAttribute("alt") || "",
    broken: img.complete && img.naturalWidth === 0,
  }));
  const inputs = q("input:not([type=hidden]), select, textarea");
  const labels = q("label");
  const headings = q("h1, h2");
  const ids = q("[id]").map((el) => el.id).filter(Boolean);
  const counts = new Map();
  for (const id of ids) counts.set(id, (counts.get(id) || 0) + 1);
  const duplicateIds = Array.from(counts.entries()).filter(([, n]) => n > 1).map(([id]) => id);
  const metaViewport = q("meta[name=viewport]").length > 0;
  const layoutWidth = window.innerWidth;
  const vw = deviceWidth > 0 ? Math.min(layoutWidth, deviceWidth) : layoutWidth;
  const doc = document.documentElement;
  const scrollWidth = Math.max(doc.scrollWidth, document.body ? document.body.scrollWidth : 0);
  const overflow = Math.max(0, scrollWidth - vw);
  const fixedWidths = [];
  for (const el of q("*")) {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const w = el.getBoundingClientRect().width;
    if (w > vw + 8 && el.children.length === 0) {
      fixedWidths.push({ value: Math.round(w), snippet: (el.tagName + "." + (el.className || "")).slice(0, 60) });
      if (fixedWidths.length >= 5) break;
    }
  }
  const tapTargets = [];
  for (const el of q("a[href], button, input:not([type=hidden]), select, textarea, [role=button], [onclick]")) {
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.pointerEvents === "none") continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (rect.width < 44 || rect.height < 44) {
      tapTargets.push({ w: Math.round(rect.width), h: Math.round(rect.height), label: (textOf(el) || el.getAttribute("aria-label") || el.tagName).slice(0, 40) });
      if (tapTargets.length >= 8) break;
    }
  }
  const smallInputFonts = [];
  for (const el of q("input:not([type=hidden]), select, textarea")) {
    const fs = parseFloat(window.getComputedStyle(el).fontSize) || 0;
    if (fs > 0 && fs < 16) {
      smallInputFonts.push({ size: Math.round(fs * 10) / 10, label: (el.getAttribute("name") || el.getAttribute("placeholder") || el.id || el.tagName).slice(0, 40) });
      if (smallInputFonts.length >= 6) break;
    }
  }
  const fixedOverlays = [];
  for (const el of q("body *")) {
    const style = window.getComputedStyle(el);
    if (style.position !== "fixed" && style.position !== "sticky") continue;
    if (style.display === "none" || style.visibility === "hidden") continue;
    const rect = el.getBoundingClientRect();
    if (rect.height === 0 || rect.width === 0) continue;
    if (rect.bottom > window.innerHeight || rect.right > vw + 4) {
      fixedOverlays.push({ snippet: (el.tagName + "." + (el.className || "")).slice(0, 50), h: Math.round(rect.height), overflowPx: Math.max(0, Math.round(rect.bottom - window.innerHeight)) });
      if (fixedOverlays.length >= 4) break;
    }
  }
  const visualViewportWidth = Math.round(window.visualViewport ? window.visualViewport.width : vw);
  const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100;
  const metaViewportContent = (q("meta[name=viewport]")[0] || { getAttribute: () => "" }).getAttribute("content") || "";
  const bodyText = (document.body ? document.body.innerText : "").replace(/\\s+/g, " ").trim();
  const links = q("a[href]").map((el) => el.href).filter((h) => h && !h.startsWith("#") && !h.startsWith("javascript:"));
  return {
    title: document.title || "",
    url: location.href,
    text: bodyText.slice(0, 6000),
    textLength: bodyText.length,
    buttons,
    images,
    forms: q("form").length,
    inputs: inputs.length,
    labels: labels.length,
    headings: headings.length,
    links,
    missingViewportMeta: !metaViewport,
    metaViewportContent,
    scrollWidth,
    viewportWidth: vw,
    visualViewportWidth,
    dpr,
    overflow,
    fixedWidths,
    tapTargets,
    smallInputFonts,
    fixedOverlays,
    duplicateIds,
    layoutWidth,
    readyState: document.readyState,
    html: document.documentElement.outerHTML,
    bytes: document.documentElement.outerHTML.length,
  };
})()`;
}
function kindOf(resourceType, url) {
  const type = resourceType.toLowerCase();
  if (type === "document")
    return "document";
  if (type === "stylesheet")
    return "stylesheet";
  if (type === "script")
    return "script";
  if (type === "image")
    return "image";
  if (type === "font")
    return "font";
  if (type === "xhr" || type === "fetch")
    return "fetch";
  if (/\.(css)(\?|$)/i.test(url))
    return "stylesheet";
  if (/\.(js)(\?|$)/i.test(url))
    return "script";
  if (/\.(svg|png|jpe?g|webp|gif|ico)(\?|$)/i.test(url))
    return "image";
  return type || "other";
}

class BrowserPageRunner {
  session;
  conn;
  targetId;
  sessionId;
  viewportWidth = 1280;
  constructor(session, targetId, sessionId) {
    this.session = session;
    this.conn = session.conn;
    this.targetId = targetId;
    this.sessionId = sessionId;
  }
  static async create(userDataDir) {
    const session = await launchChromium({ headless: true, userDataDir: userDataDir ?? undefined });
    const { targetId } = await session.conn.send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await session.conn.send("Target.attachToTarget", { targetId, flatten: true });
    return new BrowserPageRunner(session, targetId, sessionId);
  }
  get browserSession() {
    return this.session;
  }
  send(method, params = {}, timeoutMs = 30000) {
    return this.conn.send(method, params, this.sessionId, timeoutMs);
  }
  async prepare(mode) {
    await this.send("Page.enable");
    await this.send("Runtime.enable");
    await this.send("Network.enable");
    await this.send("Network.setCacheDisabled", { cacheDisabled: true });
    if (mode === "page") {
      await this.send("Page.addScriptToEvaluateOnNewDocument", {
        source: `window.__webqaStart = performance.now();`
      });
    }
  }
  async setViewport(width, height, mobile, device) {
    this.viewportWidth = width;
    const dpr = device?.dpr ?? (mobile ? 3 : 1);
    await this.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: dpr,
      mobile,
      screenWidth: width,
      screenHeight: height,
      screenOrientation: { type: "portraitPrimary", angle: 0 }
    });
    if (mobile) {
      await this.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      if (device?.userAgent)
        await this.send("Emulation.setUserAgentOverride", { userAgent: device.userAgent, platform: device.platform ?? "iOS", acceptLanguage: "th-TH,th;q=0.9,en;q=0.8" });
    } else {
      await this.send("Emulation.setTouchEmulationEnabled", { enabled: false });
      await this.send("Emulation.setUserAgentOverride", { userAgent: "" });
    }
  }
  async applyViewport(spec) {
    await this.setViewport(spec.width, spec.height, Boolean(spec.mobile), {
      dpr: spec.dpr,
      userAgent: spec.userAgent,
      platform: spec.platform
    });
  }
  async navigate(url, options) {
    const timeoutMs = options.timeoutMs ?? 30000;
    const settleMs = options.settleMs ?? 250;
    const net = new Map;
    const pending = new Set;
    let lastNetActivity = performance.now();
    const consoleErrors = [];
    const pageErrors = [];
    let documentStatus = 0;
    let statusSeen = false;
    const unsubs = [];
    unsubs.push(this.conn.on("Network.requestWillBeSent", (params, session) => {
      if (session !== this.sessionId)
        return;
      const request = params.request;
      if (!request)
        return;
      const requestId = String(params.requestId);
      const type = String(params.type ?? "").toLowerCase();
      if (type !== "websocket" && type !== "eventsource") {
        pending.add(requestId);
        lastNetActivity = performance.now();
      }
      net.set(requestId, {
        id: String(params.requestId),
        url: request.url,
        method: request.method,
        kind: kindOf(String(params.type ?? ""), request.url),
        status: 0,
        startedAt: performance.now(),
        finishedAt: 0,
        size: 0,
        requestHeaders: request.headers ?? {},
        postData: request.postData ?? "",
        failed: null
      });
    }), this.conn.on("Network.responseReceived", (params, session) => {
      if (session !== this.sessionId)
        return;
      const entry = net.get(String(params.requestId));
      const response = params.response;
      if (!entry || !response)
        return;
      entry.status = Number(response.status ?? 0);
      entry.kind = kindOf(String(params.type ?? entry.kind), entry.url);
      entry.finishedAt = performance.now();
      if (entry.kind === "document" && String(params.type ?? "").toLowerCase() === "document" && !statusSeen && response.status) {
        documentStatus = response.status;
        statusSeen = true;
      }
    }), this.conn.on("Network.loadingFinished", (params, session) => {
      if (session !== this.sessionId)
        return;
      const requestId = String(params.requestId);
      pending.delete(requestId);
      lastNetActivity = performance.now();
      const entry = net.get(requestId);
      if (entry) {
        entry.size = Number(params.encodedDataLength ?? entry.size);
        entry.finishedAt = performance.now();
      }
    }), this.conn.on("Network.loadingFailed", (params, session) => {
      if (session !== this.sessionId)
        return;
      const requestId = String(params.requestId);
      pending.delete(requestId);
      lastNetActivity = performance.now();
      const entry = net.get(requestId);
      if (entry) {
        entry.failed = String(params.errorText ?? "failed");
        if (!entry.finishedAt)
          entry.finishedAt = performance.now();
      }
    }), this.conn.on("Runtime.consoleAPICalled", (params, session) => {
      if (session !== this.sessionId)
        return;
      if (String(params.type) !== "error" && String(params.type) !== "assert")
        return;
      const args = params.args ?? [];
      const text = args.map((a) => a.value !== undefined ? String(a.value) : a.description ?? "").join(" ").trim();
      if (text)
        consoleErrors.push(text.slice(0, 400));
    }), this.conn.on("Runtime.exceptionThrown", (params, session) => {
      if (session !== this.sessionId)
        return;
      const details = params.exceptionDetails;
      const text = details?.exception?.description ?? details?.text ?? "uncaught exception";
      pageErrors.push(text.split(`
`)[0].slice(0, 400));
    }));
    let loadResolve = null;
    const loaded = new Promise((resolve) => {
      loadResolve = resolve;
    });
    unsubs.push(this.conn.on("Page.loadEventFired", (_params, session) => {
      if (session !== this.sessionId)
        return;
      loadResolve?.();
    }));
    let error = null;
    const started = performance.now();
    try {
      await this.send("Page.navigate", { url }, timeoutMs);
      await Promise.race([loaded, new Promise((resolve) => setTimeout(resolve, timeoutMs))]);
      await waitForNetworkIdle(pending, () => lastNetActivity, 400, 5000, Math.min(timeoutMs, 30000));
      if (settleMs > 0)
        await new Promise((resolve) => setTimeout(resolve, settleMs));
      const ready = await this.send("Runtime.evaluate", { expression: "document.readyState + '|' + location.href", returnByValue: true });
      const readyValue = String(ready.result?.value ?? "");
      if (!statusSeen) {
        const href = readyValue.split("|")[1] ?? url;
        error = href.startsWith("chrome-error://") ? "\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E27\u0E47\u0E1A\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 (\u0E40\u0E0A\u0E37\u0E48\u0E2D\u0E21\u0E15\u0E48\u0E2D\u0E40\u0E0B\u0E34\u0E23\u0E4C\u0E1F\u0E40\u0E27\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08)" : null;
      }
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught);
    }
    const elapsed = Math.max(1, Math.round(performance.now() - started));
    let evaluation = null;
    try {
      const raw = await this.send("Runtime.evaluate", { expression: probeExpression(this.viewportWidth), returnByValue: true, awaitPromise: true });
      const value = raw.result?.value;
      if (value && typeof value === "object")
        evaluation = value;
    } catch {
      evaluation = null;
    }
    for (const off of unsubs.splice(0))
      off();
    if (error && !evaluation) {
      return {
        status: documentStatus,
        finalUrl: url,
        title: "",
        loadMs: elapsed,
        bytes: 0,
        html: "",
        probe: emptyProbe(url, documentStatus || 0, elapsed, error),
        network: [],
        consoleErrors,
        pageErrors,
        screenshot: null,
        error
      };
    }
    let screenshot = null;
    if (options.capturePng !== false) {
      try {
        const shot = await this.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, 20000);
        const data = shot.data;
        if (data)
          screenshot = new Uint8Array(Buffer.from(data, "base64"));
      } catch {
        screenshot = null;
      }
    }
    const probe = probeFromEvaluation(evaluation, url, documentStatus, elapsed, null, this.viewportWidth);
    const network = [...net.values()].map((entry) => ({
      url: entry.url,
      method: entry.method,
      kind: entry.kind,
      status: entry.status,
      ms: Math.max(0, Math.round((entry.finishedAt || performance.now()) - entry.startedAt)),
      size: Math.round(entry.size),
      requestHeaders: entry.requestHeaders,
      postData: entry.postData,
      failed: entry.failed
    })).filter((entry) => entry.url && !entry.url.startsWith("data:"));
    return {
      status: probe.status,
      finalUrl: probe.finalUrl,
      title: probe.title,
      loadMs: elapsed,
      bytes: probe.bytes,
      html: evaluation?.html ?? "",
      probe,
      network,
      consoleErrors,
      pageErrors,
      screenshot,
      error
    };
  }
  async evaluate(expression) {
    try {
      const raw = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      const result = raw.result;
      if (result && result.value !== undefined)
        return result.value;
      return null;
    } catch {
      return null;
    }
  }
  async clickSelector(selector) {
    return this.clickWhere(selector);
  }
  async clickWhere(selector) {
    const box = await this.boundingBox(selector);
    if (box) {
      await this.mouseClick(box.x + box.width / 2, box.y + box.height / 2);
      return true;
    }
    return false;
  }
  async boundingBox(selector) {
    const expr = `(() => { const els = Array.from(document.querySelectorAll(${JSON.stringify(selector)})); const el = els.find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) || els[0]; if (!el) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, text: (el.innerText || el.value || el.getAttribute("aria-label") || "").trim().slice(0, 80) }; })()`;
    return this.evaluate(expr);
  }
  async mouseClick(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none" });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  }
  async typeInto(selector, value) {
    const box = await this.boundingBox(selector);
    if (!box)
      return false;
    await this.mouseClick(box.x + box.width / 2, box.y + box.height / 2);
    await this.evaluate(`(() => { const el = document.activeElement; if (el && "select" in el) { el.textContent = ""; } })()`);
    await this.send("Input.insertText", { text: value });
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", key: "End", code: "End" });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", key: "End", code: "End" });
    return true;
  }
  async key(key) {
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key });
  }
  async scrollBy(dy) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 10, y: 10, deltaX: 0, deltaY: dy });
  }
  async capturePng() {
    try {
      const shot = await this.send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, 20000);
      const data = shot.data;
      return data ? new Uint8Array(Buffer.from(data, "base64")) : null;
    } catch {
      return null;
    }
  }
  async inspectInteractive() {
    const raw = await this.evaluate(INTERACTIVE_EXPRESSION);
    if (!Array.isArray(raw))
      return [];
    return raw.map((item) => ({
      ...item,
      danger: dangerMatch(`${item.text} ${item.placeholder}`)
    }));
  }
  async performInteractiveAction(action) {
    const net = new Map;
    const pending = new Set;
    let lastNetActivity = performance.now();
    const consoleErrors = [];
    const pageErrors = [];
    let documentStatus = 200;
    const unsubs = [];
    unsubs.push(this.conn.on("Network.requestWillBeSent", (params, session) => {
      if (session !== this.sessionId)
        return;
      const request = params.request;
      if (!request)
        return;
      const requestId = String(params.requestId);
      const type = String(params.type ?? "").toLowerCase();
      if (type !== "websocket" && type !== "eventsource") {
        pending.add(requestId);
        lastNetActivity = performance.now();
      }
      net.set(requestId, {
        id: requestId,
        url: request.url,
        method: request.method,
        kind: kindOf(String(params.type ?? ""), request.url),
        status: 0,
        startedAt: performance.now(),
        finishedAt: 0,
        size: 0,
        requestHeaders: request.headers ?? {},
        postData: request.postData ?? "",
        failed: null
      });
    }), this.conn.on("Network.responseReceived", (params, session) => {
      if (session !== this.sessionId)
        return;
      const entry = net.get(String(params.requestId));
      const response = params.response;
      if (!entry || !response)
        return;
      entry.status = Number(response.status ?? 0);
      entry.kind = kindOf(String(params.type ?? entry.kind), entry.url);
      entry.finishedAt = performance.now();
      if (entry.kind === "document" && response.status)
        documentStatus = response.status;
    }), this.conn.on("Network.loadingFinished", (params, session) => {
      if (session !== this.sessionId)
        return;
      const requestId = String(params.requestId);
      pending.delete(requestId);
      lastNetActivity = performance.now();
      const entry = net.get(requestId);
      if (entry) {
        entry.size = Number(params.encodedDataLength ?? entry.size);
        entry.finishedAt = performance.now();
      }
    }), this.conn.on("Network.loadingFailed", (params, session) => {
      if (session !== this.sessionId)
        return;
      const requestId = String(params.requestId);
      pending.delete(requestId);
      lastNetActivity = performance.now();
      const entry = net.get(requestId);
      if (entry) {
        entry.failed = String(params.errorText ?? "failed");
        if (!entry.finishedAt)
          entry.finishedAt = performance.now();
      }
    }), this.conn.on("Runtime.consoleAPICalled", (params, session) => {
      if (session !== this.sessionId)
        return;
      if (String(params.type) !== "error" && String(params.type) !== "assert")
        return;
      const args = params.args ?? [];
      const text = args.map((a) => a.value !== undefined ? String(a.value) : a.description ?? "").join(" ").trim();
      if (text)
        consoleErrors.push(text.slice(0, 400));
    }), this.conn.on("Runtime.exceptionThrown", (params, session) => {
      if (session !== this.sessionId)
        return;
      const details = params.exceptionDetails;
      const text = details?.exception?.description ?? details?.text ?? "uncaught exception";
      pageErrors.push(text.split(`
`)[0].slice(0, 400));
    }));
    const started = performance.now();
    let error = null;
    try {
      if (action.type === "click" && action.element) {
        const pt = await this.scrollElementIntoView(action.element);
        if (!pt)
          error = `\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E38\u0E48\u0E21 "${action.element.text || action.element.tag}" \u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32`;
        else
          await this.mouseClick(pt.x, pt.y);
      } else if (action.type === "fill" && action.element) {
        const ok = await this.fillElement(action.element, action.value ?? "QA Test");
        if (!ok)
          error = `\u0E01\u0E23\u0E2D\u0E01\u0E0A\u0E48\u0E2D\u0E07 "${action.element.placeholder || action.element.text || "input"}" \u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08`;
      } else if (action.type === "scroll") {
        await this.scrollBy(700);
      } else if (action.type === "back") {
        await this.evaluate("window.history.back()");
      }
      await waitForNetworkIdle(pending, () => lastNetActivity, 350, 3500, 6000);
      await new Promise((r) => setTimeout(r, action.settleMs ?? 350));
    } catch (caught) {
      error = caught instanceof Error ? caught.message : String(caught);
    }
    const elapsed = Math.max(1, Math.round(performance.now() - started));
    let evaluation = null;
    try {
      const raw = await this.send("Runtime.evaluate", { expression: probeExpression(this.viewportWidth), returnByValue: true, awaitPromise: true });
      const value = raw.result?.value;
      if (value && typeof value === "object")
        evaluation = value;
    } catch {
      evaluation = null;
    }
    for (const off of unsubs.splice(0))
      off();
    const screenshot = await this.capturePng();
    const currentUrl = evaluation?.url || "";
    const probe = probeFromEvaluation(evaluation, currentUrl, documentStatus, elapsed, error, this.viewportWidth);
    const network = [...net.values()].map((entry) => ({
      url: entry.url,
      method: entry.method,
      kind: entry.kind,
      status: entry.status,
      ms: Math.max(0, Math.round((entry.finishedAt || performance.now()) - entry.startedAt)),
      size: Math.round(entry.size),
      requestHeaders: entry.requestHeaders,
      postData: entry.postData,
      failed: entry.failed
    })).filter((entry) => entry.url && !entry.url.startsWith("data:"));
    return {
      status: probe.status,
      finalUrl: probe.finalUrl,
      title: probe.title,
      loadMs: elapsed,
      bytes: probe.bytes,
      html: evaluation?.html ?? "",
      probe,
      network,
      consoleErrors,
      pageErrors,
      screenshot,
      error
    };
  }
  async scrollElementIntoView(target) {
    return this.evaluate(`(() => {
      const sel = "a[href], button, [role=button], [role=tab], [role=menuitem], input:not([type=hidden]), select, textarea";
      const nodes = Array.from(document.querySelectorAll(sel));
      const wanted = ${JSON.stringify(target.signature)};
      let match = null;
      for (const el of nodes) {
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 6 || rect.height < 6) continue;
        const tag = el.tagName.toLowerCase();
        const inputType = tag === "input" ? (el.getAttribute("type") || "text").toLowerCase() : "";
        const text = (el.innerText || el.textContent || el.getAttribute("aria-label") || el.getAttribute("title") || el.value || "").replace(/\\s+/g, " ").trim().slice(0, 80);
        const placeholder = (el.getAttribute("placeholder") || "").trim().slice(0, 60);
        const href = tag === "a" ? (el.href || "") : "";
        const sig = tag + ":" + (href || text || placeholder || inputType).toLowerCase().slice(0, 60);
        if (sig === wanted) { match = el; break; }
      }
      if (!match) return null;
      match.scrollIntoView({ block: "center", inline: "center" });
      const r = match.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      return { x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) };
    })()`);
  }
  async fillElement(target, value) {
    const pt = await this.scrollElementIntoView(target);
    if (!pt)
      return false;
    await this.mouseClick(pt.x, pt.y);
    const updated = await this.evaluate(`(() => {
      const el = document.activeElement;
      if (!el || !("value" in el)) return false;
      const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      if (setter) setter.call(el, ${JSON.stringify(value)});
      else el.value = ${JSON.stringify(value)};
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    })()`);
    if (!updated) {
      await this.send("Input.insertText", { text: value });
    }
    return true;
  }
  async close() {
    await this.session.close();
  }
}
async function waitForNetworkIdle(pending, lastActivity, quietMs, maxMs, hardCapMs) {
  const start = performance.now();
  const cap = Math.min(maxMs, hardCapMs);
  while (performance.now() - start < cap) {
    const now = performance.now();
    const quiet = pending.size === 0 && now - lastActivity() >= quietMs;
    if (quiet)
      return;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}
function emptyProbe(url, status, ms, error) {
  let path = "/";
  try {
    path = new URL(url).pathname || "/";
  } catch {}
  return {
    url,
    path,
    finalUrl: url,
    title: "",
    status,
    ms,
    bytes: 0,
    text: "",
    buttons: [],
    images: [],
    forms: 0,
    inputs: 0,
    labels: 0,
    links: [],
    headings: 0,
    missingViewportMeta: false,
    fixedWidths: [],
    duplicateIds: [],
    error,
    overflow: 0,
    scrollWidth: 0,
    blank: false,
    tapTargets: [],
    smallInputFonts: [],
    fixedOverlays: []
  };
}
function probeFromEvaluation(evaluation, url, status, ms, error = null, deviceWidth) {
  if (!evaluation)
    return emptyProbe(url, status, ms, error ?? "\u0E2D\u0E48\u0E32\u0E19 DOM \u0E08\u0E32\u0E01\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08");
  const deviceViewport = deviceWidth && deviceWidth > 0 ? deviceWidth : evaluation.viewportWidth;
  const deviceOverflow = Math.max(0, evaluation.scrollWidth - deviceViewport);
  const finalUrl = evaluation.url || url;
  let path = "/";
  try {
    path = new URL(finalUrl).pathname || "/";
  } catch {}
  const buttons = evaluation.buttons.map((b) => ({ text: b.text, danger: dangerMatch(b.text), masked: false }));
  const origin = (() => {
    try {
      return new URL(finalUrl).origin;
    } catch {
      return "";
    }
  })();
  const links = evaluation.links.filter((href) => {
    try {
      return new URL(href).origin === origin;
    } catch {
      return false;
    }
  });
  return {
    url,
    path,
    finalUrl,
    title: evaluation.title,
    status,
    ms,
    bytes: evaluation.bytes,
    text: (evaluation.text || stripTags(evaluation.html || "")).slice(0, 4000),
    buttons,
    images: evaluation.images,
    forms: evaluation.forms,
    inputs: evaluation.inputs,
    labels: evaluation.labels,
    links,
    headings: evaluation.headings,
    missingViewportMeta: evaluation.missingViewportMeta,
    fixedWidths: evaluation.fixedWidths,
    duplicateIds: evaluation.duplicateIds,
    error,
    overflow: deviceOverflow,
    scrollWidth: evaluation.scrollWidth,
    viewportWidth: deviceViewport,
    layoutViewportWidth: evaluation.layoutWidth ?? evaluation.viewportWidth,
    visualViewportWidth: evaluation.visualViewportWidth,
    dpr: evaluation.dpr,
    metaViewportContent: evaluation.metaViewportContent,
    tapTargets: evaluation.tapTargets,
    smallInputFonts: evaluation.smallInputFonts,
    fixedOverlays: evaluation.fixedOverlays,
    blank: (evaluation.textLength ?? 0) < 12 && evaluation.images.length === 0 && evaluation.buttons.length === 0
  };
}
async function savePng(path, bytes) {
  await mkdir4(dirname2(path), { recursive: true });
  await writeFile3(path, bytes);
}
async function readPng(path) {
  try {
    return new Uint8Array(await readFile4(path));
  } catch {
    return null;
  }
}

// backend/ai-explorer.ts
var SKIP_TRIVIAL_WORDS = [
  "dismiss",
  "close banner",
  "cookie",
  "install",
  "accept cookies",
  "privacy policy",
  "terms of service"
];
var PRIORITY_CTA_WORDS = [
  "play",
  "start",
  "begin",
  "continue",
  "next",
  "go",
  "open",
  "create",
  "new",
  "add",
  "explore",
  "search",
  "menu",
  "dashboard",
  "score",
  "round",
  "\u0E40\u0E23\u0E34\u0E48\u0E21",
  "\u0E40\u0E25\u0E48\u0E19",
  "\u0E16\u0E31\u0E14\u0E44\u0E1B",
  "\u0E40\u0E1B\u0E34\u0E14",
  "\u0E2A\u0E23\u0E49\u0E32\u0E07",
  "\u0E40\u0E1E\u0E34\u0E48\u0E21",
  "\u0E04\u0E49\u0E19\u0E2B\u0E32"
];
function isTrivialChrome(label) {
  const lower = label.toLowerCase();
  return SKIP_TRIVIAL_WORDS.some((w) => lower.includes(w));
}
function ctaPriority(el) {
  const lower = `${el.text} ${el.placeholder}`.toLowerCase();
  if (el.disabled)
    return -100;
  if (isTrivialChrome(lower))
    return -20;
  let score = 0;
  if (el.tag === "a" && el.href)
    score += 25;
  if (el.role === "tab" || el.role === "menuitem")
    score += 20;
  if (el.tag === "input" || el.tag === "textarea")
    score += 18;
  if (PRIORITY_CTA_WORDS.some((w) => lower.includes(w)))
    score += 30;
  if (el.text.length >= 2 && el.text.length <= 28)
    score += 5;
  return score;
}
function sanitizeSeverity(raw) {
  if (raw === "critical" || raw === "high" || raw === "medium" || raw === "low")
    return raw;
  return "medium";
}
function sameOriginUrl(raw, origin) {
  if (!raw)
    return null;
  try {
    const resolved = new URL(raw, origin);
    if (resolved.origin !== origin)
      return null;
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:")
      return null;
    return resolved.toString();
  } catch {
    return null;
  }
}
function formatElementLine(el, tried) {
  const tags = [];
  if (el.danger)
    tags.push("DANGER");
  if (el.disabled)
    tags.push("DISABLED");
  if (tried.has(el.signature))
    tags.push("TRIED");
  const label = el.text || el.placeholder || el.href || el.tag;
  const extra = el.href ? ` href=${el.href}` : el.inputType ? ` type=${el.inputType}` : "";
  return `[${el.index}] <${el.tag}${el.role ? ` role=${el.role}` : ""}${extra}> "${label.slice(0, 60)}"${tags.length ? ` (${tags.join(",")})` : ""}`;
}
function buildExplorePrompt(ctx) {
  const controls = ctx.elements.slice(0, 35).map((el) => formatElementLine(el, ctx.triedSignatures)).join(`
`);
  const history = ctx.history.map((h) => `- \u0E02\u0E31\u0E49\u0E19 ${h.step}: ${h.actionLabel} @ ${h.url} (${h.changed ? "\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E1B\u0E25\u0E35\u0E48\u0E22\u0E19" : "\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E14\u0E34\u0E21"}${h.errors.length ? `, error: ${h.errors.slice(0, 2).join("; ")}` : ""})`).join(`
`);
  const errors = [
    ...ctx.consoleErrors.slice(0, 4).map((e) => `console: ${e}`),
    ...ctx.pageErrors.slice(0, 4).map((e) => `exception: ${e}`),
    ...ctx.failedRequests.slice(0, 4).map((e) => `network: ${e}`)
  ];
  return [
    "\u0E04\u0E38\u0E13\u0E04\u0E37\u0E2D Senior QA Engineer \u0E17\u0E35\u0E48\u0E01\u0E33\u0E25\u0E31\u0E07\u0E44\u0E25\u0E48\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E40\u0E27\u0E47\u0E1A\u0E41\u0E2D\u0E1B\u0E08\u0E23\u0E34\u0E07\u0E41\u0E1A\u0E1A\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34 (Exploratory QA) \u0E17\u0E35\u0E25\u0E30\u0E02\u0E31\u0E49\u0E19",
    `\u0E40\u0E1B\u0E49\u0E32\u0E2B\u0E21\u0E32\u0E22: \u0E2A\u0E33\u0E23\u0E27\u0E08 flow \u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E02\u0E2D\u0E07\u0E40\u0E27\u0E47\u0E1A (\u0E01\u0E14\u0E1B\u0E38\u0E48\u0E21, \u0E2A\u0E25\u0E31\u0E1A\u0E41\u0E17\u0E47\u0E1A, \u0E01\u0E23\u0E2D\u0E01\u0E1F\u0E2D\u0E23\u0E4C\u0E21, \u0E40\u0E02\u0E49\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E22\u0E48\u0E2D\u0E22) \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E2B\u0E32\u0E1A\u0E31\u0E4A\u0E01\u0E1F\u0E31\u0E07\u0E01\u0E4C\u0E0A\u0E31\u0E19 UI/UX \u0E41\u0E25\u0E30\u0E2B\u0E19\u0E49\u0E32\u0E1E\u0E31\u0E07 \u2014 \u0E2B\u0E49\u0E32\u0E21\u0E2B\u0E22\u0E38\u0E14\u0E41\u0E04\u0E48\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01\u0E16\u0E49\u0E32\u0E22\u0E31\u0E07\u0E21\u0E35\u0E1B\u0E38\u0E48\u0E21\u0E2B\u0E23\u0E37\u0E2D flow \u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E40\u0E04\u0E22\u0E25\u0E2D\u0E07`,
    `\u0E02\u0E49\u0E2D\u0E1A\u0E31\u0E07\u0E04\u0E31\u0E1A:`,
    `- \u0E15\u0E2D\u0E1A\u0E40\u0E1B\u0E47\u0E19 JSON object \u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19 \u0E2B\u0E49\u0E32\u0E21\u0E21\u0E35\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E2D\u0E37\u0E48\u0E19\u0E19\u0E2D\u0E01 JSON`,
    `- Safe Mode: ${ctx.safeMode ? "\u0E40\u0E1B\u0E34\u0E14 (\u0E2B\u0E49\u0E32\u0E21\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E1B\u0E38\u0E48\u0E21\u0E17\u0E35\u0E48\u0E21\u0E35\u0E1B\u0E49\u0E32\u0E22 DANGER \u0E40\u0E0A\u0E48\u0E19 \u0E25\u0E1A/\u0E08\u0E48\u0E32\u0E22\u0E40\u0E07\u0E34\u0E19/\u0E2D\u0E2D\u0E01\u0E08\u0E32\u0E01\u0E23\u0E30\u0E1A\u0E1A)" : "\u0E1B\u0E34\u0E14"}`,
    `- \u0E2B\u0E49\u0E32\u0E21\u0E2D\u0E2D\u0E01\u0E19\u0E2D\u0E01 origin: ${ctx.origin}`,
    `- \u0E2B\u0E25\u0E35\u0E01\u0E40\u0E25\u0E35\u0E48\u0E22\u0E07\u0E01\u0E32\u0E23\u0E01\u0E14\u0E0B\u0E49\u0E33\u0E1B\u0E38\u0E48\u0E21\u0E17\u0E35\u0E48\u0E21\u0E35\u0E1B\u0E49\u0E32\u0E22 TRIED \u0E2B\u0E23\u0E37\u0E2D\u0E1B\u0E38\u0E48\u0E21\u0E1B\u0E34\u0E14 banner/install \u0E16\u0E49\u0E32\u0E22\u0E31\u0E07\u0E21\u0E35 flow \u0E2B\u0E25\u0E31\u0E01\u0E43\u0E2B\u0E49\u0E25\u0E2D\u0E07`,
    `- \u0E02\u0E31\u0E49\u0E19\u0E1B\u0E31\u0E08\u0E08\u0E38\u0E1A\u0E31\u0E19: ${ctx.stepNumber}/${ctx.maxSteps}`,
    "",
    `URL \u0E1B\u0E31\u0E08\u0E08\u0E38\u0E1A\u0E31\u0E19: ${ctx.currentUrl}`,
    `Title: ${ctx.title || "(\u0E44\u0E21\u0E48\u0E21\u0E35)"}`,
    `\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32 (\u0E22\u0E48\u0E2D): ${ctx.probe.text.slice(0, 1400)}`,
    "",
    `\u0E2D\u0E07\u0E04\u0E4C\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E42\u0E15\u0E49\u0E15\u0E2D\u0E1A\u0E44\u0E14\u0E49\u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32:`,
    controls || "(\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E38\u0E48\u0E21\u0E2B\u0E23\u0E37\u0E2D\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E17\u0E35\u0E48\u0E21\u0E2D\u0E07\u0E40\u0E2B\u0E47\u0E19\u0E44\u0E14\u0E49)",
    "",
    `\u0E1B\u0E23\u0E30\u0E27\u0E31\u0E15\u0E34\u0E01\u0E32\u0E23\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32:`,
    history || "(\u0E40\u0E1E\u0E34\u0E48\u0E07\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01)",
    "",
    `\u0E02\u0E49\u0E2D\u0E1C\u0E34\u0E14\u0E1E\u0E25\u0E32\u0E14\u0E17\u0E35\u0E48\u0E08\u0E31\u0E1A\u0E44\u0E14\u0E49\u0E43\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49:`,
    errors.length ? errors.join(`
`) : "(\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1E\u0E1A console/network error)",
    "",
    `\u0E23\u0E39\u0E1B\u0E41\u0E1A\u0E1A JSON \u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E15\u0E2D\u0E1A:`,
    `{`,
    `  "observation": "\u0E2A\u0E23\u0E38\u0E1B\u0E2A\u0E31\u0E49\u0E19\u0E46 \u0E20\u0E32\u0E29\u0E32\u0E44\u0E17\u0E22 1-2 \u0E1B\u0E23\u0E30\u0E42\u0E22\u0E04\u0E27\u0E48\u0E32\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49\u0E04\u0E37\u0E2D\u0E2D\u0E30\u0E44\u0E23\u0E41\u0E25\u0E30\u0E40\u0E1E\u0E34\u0E48\u0E07\u0E40\u0E01\u0E34\u0E14\u0E2D\u0E30\u0E44\u0E23\u0E02\u0E36\u0E49\u0E19",`,
    `  "findings": [{"severity":"critical|high|medium|low","kind":"ai-functional|ai-ui|ai-ux","title":"\u0E0A\u0E37\u0E48\u0E2D\u0E1A\u0E31\u0E4A\u0E01\u0E2A\u0E31\u0E49\u0E19\u0E46","detail":"\u0E23\u0E32\u0E22\u0E25\u0E30\u0E40\u0E2D\u0E35\u0E22\u0E14","evidence":"\u0E2B\u0E25\u0E31\u0E01\u0E10\u0E32\u0E19\u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32"}],`,
    `  "next_action": {"type":"click|fill|goto|scroll|back|done","target_index":1,"value":"\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A fill","url":"\u0E25\u0E34\u0E07\u0E01\u0E4C\u0E43\u0E19 origin \u0E40\u0E14\u0E35\u0E22\u0E27\u0E01\u0E31\u0E19\u0E2A\u0E33\u0E2B\u0E23\u0E31\u0E1A goto","reason":"\u0E40\u0E2B\u0E15\u0E38\u0E1C\u0E25\u0E20\u0E32\u0E29\u0E32\u0E44\u0E17\u0E22\u0E17\u0E35\u0E48\u0E08\u0E30\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E02\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49"}`,
    `}`
  ].join(`
`);
}
function parseJsonObject(raw) {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end <= start)
    return null;
  try {
    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
function pickHeuristicAction(ctx) {
  const untested = ctx.elements.filter((el) => {
    if (el.disabled)
      return false;
    if (ctx.safeMode && el.danger)
      return false;
    if (ctx.triedSignatures.has(el.signature))
      return false;
    if (el.tag === "a" && el.href) {
      const same = sameOriginUrl(el.href, ctx.origin);
      if (!same || ctx.visitedUrls.has(same))
        return false;
    }
    return true;
  });
  untested.sort((a, b) => ctaPriority(b) - ctaPriority(a));
  const best = untested[0];
  if (best && ctaPriority(best) > -10) {
    if (best.tag === "a" && best.href) {
      const same = sameOriginUrl(best.href, ctx.origin);
      if (same) {
        return {
          observation: `\u0E1E\u0E1A\u0E25\u0E34\u0E07\u0E01\u0E4C "${best.text || same}" \u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E23\u0E27\u0E08`,
          findings: [],
          nextAction: {
            type: "goto",
            targetIndex: best.index,
            targetLabel: best.text || new URL(same).pathname,
            url: same,
            reason: `\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32 "${best.text || new URL(same).pathname}" \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E15\u0E23\u0E27\u0E08\u0E01\u0E32\u0E23\u0E17\u0E33\u0E07\u0E32\u0E19`
          },
          usedAi: false
        };
      }
    }
    if (best.tag === "input" || best.tag === "textarea") {
      const value = best.inputType === "email" ? "qa-test@example.com" : best.inputType === "number" ? "18" : "QA Test";
      const label = best.placeholder || best.text || "\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25";
      return {
        observation: `\u0E1E\u0E1A\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E01 "${label}" \u0E01\u0E33\u0E25\u0E31\u0E07\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E01\u0E32\u0E23\u0E01\u0E23\u0E2D\u0E01\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25`,
        findings: [],
        nextAction: {
          type: "fill",
          targetIndex: best.index,
          targetLabel: label,
          value,
          reason: `\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E01\u0E23\u0E2D\u0E01 "${value}" \u0E43\u0E19\u0E0A\u0E48\u0E2D\u0E07 "${label}"`
        },
        usedAi: false
      };
    }
    const label = best.text || best.placeholder || best.tag;
    return {
      observation: `\u0E1E\u0E1A\u0E1B\u0E38\u0E48\u0E21 "${label}" \u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E17\u0E14\u0E2A\u0E2D\u0E1A`,
      findings: [],
      nextAction: {
        type: "click",
        targetIndex: best.index,
        targetLabel: label,
        reason: `\u0E04\u0E25\u0E34\u0E01\u0E1B\u0E38\u0E48\u0E21 "${label}" \u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E15\u0E23\u0E27\u0E08\u0E01\u0E32\u0E23\u0E15\u0E2D\u0E1A\u0E2A\u0E19\u0E2D\u0E07\u0E02\u0E2D\u0E07\u0E2B\u0E19\u0E49\u0E32`
      },
      usedAi: false
    };
  }
  if (!ctx.hasScrolled && ctx.probe.text.length > 400) {
    return {
      observation: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E25\u0E07\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E15\u0E23\u0E27\u0E08\u0E2D\u0E07\u0E04\u0E4C\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A\u0E14\u0E49\u0E32\u0E19\u0E25\u0E48\u0E32\u0E07",
      findings: [],
      nextAction: { type: "scroll", reason: "\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E25\u0E07\u0E14\u0E39\u0E40\u0E19\u0E37\u0E49\u0E2D\u0E2B\u0E32\u0E41\u0E25\u0E30\u0E1B\u0E38\u0E48\u0E21\u0E40\u0E1E\u0E34\u0E48\u0E21\u0E40\u0E15\u0E34\u0E21" },
      usedAi: false
    };
  }
  return {
    observation: "\u0E2A\u0E33\u0E23\u0E27\u0E08\u0E2D\u0E07\u0E04\u0E4C\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A\u0E2B\u0E25\u0E31\u0E01\u0E17\u0E35\u0E48\u0E1B\u0E25\u0E2D\u0E14\u0E20\u0E31\u0E22\u0E04\u0E23\u0E1A\u0E41\u0E25\u0E49\u0E27",
    findings: [],
    nextAction: { type: "done", reason: "\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E2D\u0E07\u0E04\u0E4C\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A\u0E2B\u0E25\u0E31\u0E01\u0E04\u0E23\u0E1A\u0E41\u0E25\u0E49\u0E27" },
    usedAi: false
  };
}
async function decideNextQaStep(ai, ctx) {
  if (!ai) {
    return { ...pickHeuristicAction(ctx), aiError: "\u0E44\u0E21\u0E48\u0E21\u0E35 Host AI client" };
  }
  try {
    const receipt = await runBackendAi(ai, {
      request_id: `qa-explore-${Date.now()}-${ctx.stepNumber}`,
      io: { inputs: ["text"], outputs: ["text"] },
      input: [{ type: "text", text: buildExplorePrompt(ctx) }],
      budget: { seconds: 45, output_bytes: 32768 }
    });
    const raw = extractAiText(receipt).trim();
    const parsed = parseJsonObject(raw);
    if (!parsed) {
      return { ...pickHeuristicAction(ctx), aiError: "AI \u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A\u0E44\u0E21\u0E48\u0E40\u0E1B\u0E47\u0E19 JSON" };
    }
    const observation = typeof parsed.observation === "string" && parsed.observation.trim() ? parsed.observation.trim().slice(0, 320) : `\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E2B\u0E19\u0E49\u0E32 ${ctx.title || ctx.currentUrl} \u0E41\u0E25\u0E49\u0E27`;
    const rawFindings = Array.isArray(parsed.findings) ? parsed.findings : [];
    const findings = rawFindings.filter((item) => Boolean(item && typeof item === "object")).slice(0, 5).map((item) => ({
      severity: sanitizeSeverity(item.severity),
      kind: typeof item.kind === "string" && item.kind.trim() ? item.kind.trim().slice(0, 40) : "ai-functional",
      title: typeof item.title === "string" ? item.title.trim().slice(0, 140) : "",
      detail: typeof item.detail === "string" ? item.detail.trim().slice(0, 400) : "",
      evidence: typeof item.evidence === "string" ? item.evidence.trim().slice(0, 260) : ctx.currentUrl
    })).filter((f) => f.title.length >= 3);
    const rawNext = parsed.next_action && typeof parsed.next_action === "object" ? parsed.next_action : {};
    const type = typeof rawNext.type === "string" ? rawNext.type.trim().toLowerCase() : "done";
    const reason = typeof rawNext.reason === "string" && rawNext.reason.trim() ? rawNext.reason.trim().slice(0, 200) : "\u0E14\u0E33\u0E40\u0E19\u0E34\u0E19\u0E01\u0E32\u0E23\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E02\u0E31\u0E49\u0E19\u0E16\u0E31\u0E14\u0E44\u0E1B";
    if (type === "click" || type === "fill") {
      const idx = Number(rawNext.target_index);
      const target = ctx.elements.find((el) => el.index === idx);
      if (target && !target.disabled && !ctx.triedSignatures.has(target.signature)) {
        const label = target.text || target.placeholder || target.href || target.tag;
        const value = type === "fill" ? typeof rawNext.value === "string" && rawNext.value.trim() ? rawNext.value.trim().slice(0, 120) : "QA Test" : undefined;
        return {
          observation,
          findings,
          nextAction: { type, targetIndex: target.index, targetLabel: label, value, reason },
          usedAi: true
        };
      }
      const fallback = pickHeuristicAction(ctx);
      return { observation, findings, nextAction: fallback.nextAction, usedAi: true };
    }
    if (type === "goto") {
      const targetUrl = sameOriginUrl(typeof rawNext.url === "string" ? rawNext.url : undefined, ctx.origin);
      if (targetUrl && !ctx.visitedUrls.has(targetUrl)) {
        return {
          observation,
          findings,
          nextAction: { type: "goto", url: targetUrl, targetLabel: new URL(targetUrl).pathname, reason },
          usedAi: true
        };
      }
      const fallback = pickHeuristicAction(ctx);
      return { observation, findings, nextAction: fallback.nextAction, usedAi: true };
    }
    if (type === "scroll" && !ctx.hasScrolled) {
      return { observation, findings, nextAction: { type: "scroll", reason }, usedAi: true };
    }
    if (type === "back" && ctx.history.length > 0) {
      return { observation, findings, nextAction: { type: "back", reason }, usedAi: true };
    }
    if (ctx.stepNumber <= 2) {
      const fallback = pickHeuristicAction(ctx);
      if (fallback.nextAction.type !== "done") {
        return { observation, findings, nextAction: fallback.nextAction, usedAi: true };
      }
    }
    return { observation, findings, nextAction: { type: "done", reason }, usedAi: true };
  } catch (error) {
    const fallback = pickHeuristicAction(ctx);
    return {
      ...fallback,
      aiError: error instanceof Error ? error.message : String(error)
    };
  }
}
function aiDraftsToFindings(drafts, page, runId, existingTitles) {
  const out = [];
  for (let i = 0;i < drafts.length; i += 1) {
    const d = drafts[i];
    const key = `${page.viewport}|${d.title.toLowerCase()}`;
    if (existingTitles.has(key))
      continue;
    existingTitles.add(key);
    out.push({
      id: `f-ai-${page.id}-${i}`,
      runId,
      pageId: page.id,
      url: page.url,
      viewport: page.viewport,
      severity: d.severity,
      kind: d.kind,
      title: `[AI] ${d.title}`,
      detail: d.detail || d.title,
      evidence: d.evidence || page.url,
      status: "open"
    });
  }
  return out;
}

// backend/runner.ts
import { existsSync as existsSync2 } from "fs";
import { rm as rm2 } from "fs/promises";
import { join as join5 } from "path";
var MAX_EXPLORE_STEPS = 24;
var MAX_MOBILE_REPLAY = 2;
var SETTLE_MS = 350;
var STUCK_MS = 2500;
var controls = new Map;
function pauseRun(runId) {
  const control = controls.get(runId);
  if (!control)
    return false;
  control.paused = true;
  const runner = control.runner;
  control.runner = null;
  if (runner)
    runner.close().catch(() => {
      return;
    });
  return true;
}
function resumeRun(runId) {
  const control = controls.get(runId);
  if (!control)
    return false;
  control.paused = false;
  control.wake?.();
  control.wake = null;
  return true;
}
function stopRun(runId) {
  const control = controls.get(runId);
  if (!control)
    return false;
  control.stopped = true;
  control.paused = false;
  control.wake?.();
  control.wake = null;
  const runner = control.runner;
  control.runner = null;
  if (runner)
    runner.close().catch(() => {
      return;
    });
  return true;
}
function stopAllRuns() {
  for (const control of controls.values()) {
    control.stopped = true;
    control.paused = false;
    control.wake?.();
    control.wake = null;
    if (control.runner)
      control.runner.close().catch(() => {
        return;
      });
    control.runner = null;
  }
}
async function deleteRunArtifacts(runId) {
  stopRun(runId);
  await rm2(screenshotDir(runId), { recursive: true, force: true }).catch(() => {
    return;
  });
}
function waitWhilePaused(control, signal) {
  if (!control.paused)
    return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onAbort = () => reject(new Error("aborted"));
    if (signal.aborted)
      return onAbort();
    signal.addEventListener("abort", onAbort, { once: true });
    control.wake = () => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    };
  });
}

class BrowserLostError extends Error {
}
function browserOpenFailure(error) {
  if (!findChromium())
    return BROWSER_MISSING_MESSAGE;
  const message = error instanceof Error ? error.message : String(error);
  if (/lock|profile|in use|already running/i.test(message))
    return `\u0E40\u0E1B\u0E34\u0E14\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49 (profile \u0E16\u0E39\u0E01 lock): ${message}`;
  return `\u0E40\u0E1B\u0E34\u0E14\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08: ${message}`;
}
async function failRun(runId, message) {
  await saveState((s) => {
    const target = s.runs.find((r) => r.id === runId);
    if (!target)
      return;
    target.status = "failed";
    target.error = message;
    target.finishedAt = Date.now();
    target.engine = "cdp";
  });
}
async function startRun(input) {
  const browser = requireBrowserEngine();
  const viewports = input.viewports.length ? input.viewports : ["desktop"];
  const run = {
    id: nextId("run"),
    siteId: input.siteId,
    url: input.url,
    label: input.label,
    viewports,
    safeMode: input.safeMode,
    mode: input.mode,
    status: "running",
    startedAt: Date.now(),
    finishedAt: null,
    total: viewports.length,
    done: 0,
    healthScore: null,
    findingsCount: 0,
    error: null,
    blockedControls: 0,
    engine: "cdp",
    engineName: browser.name,
    aiSteps: 0,
    aiStatus: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01\u0E40\u0E1E\u0E37\u0E48\u0E2D\u0E40\u0E23\u0E34\u0E48\u0E21 AI Scan\u2026"
  };
  const control = { paused: false, stopped: false, wake: null, runner: null };
  controls.set(run.id, control);
  await saveState((s) => {
    s.runs.unshift(run);
    s.activeRunId = run.id;
  });
  executeRun(run.id, input, control).catch(async (error) => {
    await saveState((s) => {
      const target = s.runs.find((r) => r.id === run.id);
      if (target) {
        target.status = "failed";
        target.error = error instanceof Error ? error.message : String(error);
        target.finishedAt = Date.now();
      }
    }).catch(() => {
      return;
    });
    await closeControl(control);
    controls.delete(run.id);
  });
  return run;
}
async function closeControl(control) {
  const runner = control.runner;
  control.runner = null;
  if (runner)
    await runner.close().catch(() => {
      return;
    });
}
function screenshotDir(runId) {
  const base = process.env.PONPOKO_DATA_DIR || join5(process.cwd(), ".web-qa-data");
  return join5(base, "screenshots", runId);
}
function pathOfUrl(url) {
  try {
    return new URL(url).pathname || "/";
  } catch {
    return "/";
  }
}
function domSignature(result) {
  const head = result.probe.text.slice(0, 300);
  const buttons = result.probe.buttons.map((b) => b.text).slice(0, 12).join("|");
  return `${result.finalUrl}::${result.title}::${head}::${buttons}`;
}
async function buildPageRecord(opts) {
  const { runId, viewportId, shotIndex, shotsDir, result, runner, safeMode, previousRunPages, actionLabel, aiObservation, aiDriven } = opts;
  const url = result.finalUrl || result.probe.url;
  const path = pathOfUrl(url);
  const page = {
    id: nextId("pg"),
    runId,
    url,
    path,
    viewport: viewportId,
    status: "running",
    httpStatus: result.status,
    loadMs: result.loadMs,
    bytes: result.bytes,
    title: result.title,
    html: result.html.slice(0, 160000),
    probe: result.probe,
    network: result.network,
    snapshotAt: Date.now(),
    diffPercent: null,
    diffBasePageId: null,
    error: null,
    screenshotPath: null,
    baseScreenshotPath: null,
    engine: "cdp",
    consoleErrors: result.consoleErrors.slice(0, 10),
    pageErrors: result.pageErrors.slice(0, 10),
    stuck: false,
    actionLabel,
    aiObservation,
    aiDriven
  };
  const drafts = [];
  if (result.error && result.probe.buttons.length === 0 && result.bytes === 0) {
    page.status = "error";
    page.error = result.error;
    return { page, drafts };
  }
  let pngPath = null;
  if (result.screenshot) {
    pngPath = join5(shotsDir, `${viewportId}-${shotIndex}.png`);
    await savePng(pngPath, result.screenshot).catch(() => {
      pngPath = null;
    });
    page.screenshotPath = pngPath;
  }
  const findings = ruleFindings(result.probe, viewportId, page.id).map((f) => ({ ...f, runId }));
  drafts.push(...findings);
  drafts.push(...toFindings(networkFindingSeeds(result.network, path), page, runId, "net"));
  drafts.push(...toFindings(consoleFindingSeeds(result.consoleErrors, result.pageErrors), page, runId, "con"));
  const indicators = await stuckIndicator(runner);
  if (indicators.length > 0) {
    page.stuck = true;
    drafts.push(...toFindings(stuckFindings(STUCK_MS, indicators), page, runId, "stk"));
  }
  if (safeMode) {
    const masked = result.probe.buttons.map((b) => b.danger ? { ...b, masked: true } : b);
    page.probe = { ...result.probe, buttons: masked };
    const blocked = masked.filter((b) => b.masked);
    if (blocked.length > 0) {
      drafts.push({
        id: `f-blocked-${page.id}`,
        runId,
        pageId: page.id,
        url,
        viewport: viewportId,
        severity: "low",
        kind: "safe-mode-block",
        title: `Safe Mode \u0E01\u0E31\u0E19\u0E1B\u0E38\u0E48\u0E21\u0E40\u0E2A\u0E35\u0E48\u0E22\u0E07\u0E44\u0E27\u0E49 ${blocked.length} \u0E1B\u0E38\u0E48\u0E21`,
        detail: "\u0E1B\u0E38\u0E48\u0E21\u0E17\u0E35\u0E48\u0E41\u0E01\u0E49\u0E44\u0E02\u0E2B\u0E23\u0E37\u0E2D\u0E17\u0E33\u0E25\u0E32\u0E22\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E16\u0E39\u0E01\u0E2B\u0E22\u0E38\u0E14\u0E23\u0E2D\u0E01\u0E32\u0E23\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E08\u0E32\u0E01\u0E04\u0E19 \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E01\u0E14\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34",
        evidence: blocked.map((b) => b.text).slice(0, 5).join(", "),
        status: "open"
      });
    }
  }
  const base = previousRunPages.find((p) => p.path === path && (p.actionLabel ?? "") === (actionLabel ?? "")) ?? previousRunPages.find((p) => p.path === path);
  if (base?.screenshotPath && pngPath && result.screenshot) {
    const previousPng = await readPng(base.screenshotPath);
    if (previousPng) {
      try {
        page.diffPercent = diffPng(previousPng, result.screenshot).percent;
        page.diffBasePageId = base.id;
        page.baseScreenshotPath = base.screenshotPath;
      } catch {
        page.diffPercent = null;
      }
    }
  }
  page.status = drafts.length > 0 ? "issues" : "passed";
  page.snapshotAt = Date.now();
  return { page, drafts };
}
async function persistStep(runId, page, drafts, patch) {
  await saveState((s) => {
    const idx = s.pages.findIndex((p) => p.id === page.id);
    if (idx >= 0)
      s.pages[idx] = page;
    else
      s.pages.push(page);
    if (drafts.length > 0)
      s.findings.push(...drafts);
    const target = s.runs.find((r) => r.id === runId);
    if (target) {
      target.done = s.pages.filter((p) => p.runId === runId && p.status !== "queued" && p.status !== "running").length;
      if (patch?.total !== undefined)
        target.total = Math.max(patch.total, target.done);
      else
        target.total = Math.max(target.total, target.done);
      if (patch?.aiSteps !== undefined)
        target.aiSteps = patch.aiSteps;
      if (patch?.aiStatus !== undefined)
        target.aiStatus = patch.aiStatus;
      target.blockedControls = (target.blockedControls ?? 0) + (page.probe?.buttons.filter((b) => b.masked).length ?? 0);
    }
  });
}
async function updateRunStatus(runId, patch) {
  await saveState((s) => {
    const target = s.runs.find((r) => r.id === runId);
    if (!target)
      return;
    if (patch.total !== undefined)
      target.total = Math.max(patch.total, target.done);
    if (patch.aiSteps !== undefined)
      target.aiSteps = patch.aiSteps;
    if (patch.aiStatus !== undefined)
      target.aiStatus = patch.aiStatus;
  });
}
async function executeRun(runId, input, control) {
  const abort = new AbortController;
  const viewports = input.viewports.length ? input.viewports : ["desktop"];
  const origin = new URL(input.url).origin;
  if (!findChromium()) {
    await failRun(runId, BROWSER_MISSING_MESSAGE);
    await closeControl(control);
    controls.delete(runId);
    return;
  }
  let runner = null;
  let sessionDir = null;
  try {
    const profile = input.profileId ? (await loadState()).profiles.find((p) => p.id === input.profileId) : null;
    sessionDir = profile?.sessionDir && existsSync2(profile.sessionDir) ? profile.sessionDir : null;
    runner = await BrowserPageRunner.create(sessionDir);
    control.runner = runner;
    await runner.prepare("page");
  } catch (error) {
    await failRun(runId, browserOpenFailure(error));
    await closeControl(control);
    controls.delete(runId);
    return;
  }
  const shots = screenshotDir(runId);
  try {
    if (input.onlyBrokenPaths && input.onlyBrokenPaths.length > 0) {
      await runFixedPathsCdp(runId, input, control, runner, sessionDir, viewports, shots, origin, abort.signal);
    } else {
      await runAiExploratoryCdp(runId, input, control, runner, sessionDir, viewports, shots, origin, abort.signal);
    }
  } catch (error) {
    await closeControl(control);
    await failRun(runId, error instanceof Error ? error.message : String(error));
    controls.delete(runId);
    return;
  }
  await closeControl(control);
  const state = await loadState();
  const runFindings = state.findings.filter((f) => f.runId === runId);
  const finalStatus = control.stopped ? "stopped" : "completed";
  await saveState((s) => {
    const target = s.runs.find((r) => r.id === runId);
    if (target) {
      target.status = finalStatus;
      target.finishedAt = Date.now();
      target.healthScore = healthScore(runFindings);
      target.findingsCount = runFindings.filter((f) => f.status === "open").length;
      target.done = s.pages.filter((p) => p.runId === runId && p.status !== "queued" && p.status !== "running").length;
      target.total = Math.max(target.total, target.done);
    }
  });
  controls.delete(runId);
}
async function ensureRunner(control, current, sessionDir, viewportId) {
  if (current)
    return current;
  try {
    const next = await BrowserPageRunner.create(sessionDir);
    control.runner = next;
    await next.prepare("page");
    await next.applyViewport(viewportOf(viewportId));
    return next;
  } catch (error) {
    throw new BrowserLostError(browserOpenFailure(error));
  }
}
async function runAiExploratoryCdp(runId, input, control, initialRunner, sessionDir, viewports, shots, origin, signal) {
  let runner = initialRunner;
  const primaryViewport = viewports[0];
  const primarySpec = viewportOf(primaryViewport);
  const primaryPrev = previousBaseline(await loadState(), input, primaryViewport);
  await runner.applyViewport(primarySpec);
  await updateRunStatus(runId, { total: MAX_EXPLORE_STEPS + Math.max(0, viewports.length - 1), aiStatus: `\u0E01\u0E33\u0E25\u0E31\u0E07\u0E42\u0E2B\u0E25\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01 (${primarySpec.short})\u2026` });
  let currentResult = await runner.navigate(input.url, { settleMs: SETTLE_MS });
  const visitedUrls = new Set([currentResult.finalUrl || input.url]);
  const discoveredUrls = [currentResult.finalUrl || input.url];
  const triedSignatures = new Set;
  const existingAiTitles = new Set;
  const history = [];
  const replayable = [];
  let hasScrolled = false;
  let aiSteps = 0;
  let usedAiAny = false;
  let lastAiError = null;
  let shotIndex = 0;
  let currentRecord = await buildPageRecord({
    runId,
    viewportId: primaryViewport,
    shotIndex: shotIndex++,
    shotsDir: shots,
    result: currentResult,
    runner,
    safeMode: input.safeMode,
    previousRunPages: primaryPrev,
    actionLabel: `\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01 ${pathOfUrl(currentResult.finalUrl || input.url)}`
  });
  await persistStep(runId, currentRecord.page, currentRecord.drafts, {
    total: MAX_EXPLORE_STEPS + Math.max(0, viewports.length - 1),
    aiStatus: "AI \u0E01\u0E33\u0E25\u0E31\u0E07\u0E2A\u0E41\u0E01\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E41\u0E23\u0E01\u0E41\u0E25\u0E30\u0E27\u0E32\u0E07\u0E41\u0E1C\u0E19\u0E08\u0E38\u0E14\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u2026"
  });
  if (currentRecord.page.status !== "error") {
    for (let step = 1;step < MAX_EXPLORE_STEPS; step += 1) {
      if (control.stopped)
        break;
      try {
        await waitWhilePaused(control, signal);
      } catch {
        break;
      }
      if (control.stopped)
        break;
      runner = await ensureRunner(control, runner, sessionDir, primaryViewport);
      const elements = await runner.inspectInteractive();
      const failedReqs = currentResult.network.filter((n) => n.status >= 400 || Boolean(n.failed)).map((n) => `${n.method} ${pathOfUrl(n.url)} (${n.status || n.failed})`);
      await updateRunStatus(runId, {
        aiSteps,
        aiStatus: `AI \u0E01\u0E33\u0E25\u0E31\u0E07\u0E27\u0E34\u0E40\u0E04\u0E23\u0E32\u0E30\u0E2B\u0E4C\u0E02\u0E31\u0E49\u0E19\u0E17\u0E35\u0E48 ${step} (${elements.length} \u0E2D\u0E07\u0E04\u0E4C\u0E1B\u0E23\u0E30\u0E01\u0E2D\u0E1A)\u2026`
      });
      const decision = await decideNextQaStep(input.ai, {
        origin,
        currentUrl: currentResult.finalUrl || input.url,
        title: currentResult.title,
        probe: currentResult.probe,
        elements,
        triedSignatures,
        visitedUrls,
        history,
        safeMode: input.safeMode,
        stepNumber: step,
        maxSteps: MAX_EXPLORE_STEPS - 1,
        consoleErrors: currentResult.consoleErrors,
        pageErrors: currentResult.pageErrors,
        failedRequests: failedReqs,
        hasScrolled
      });
      if (decision.usedAi) {
        usedAiAny = true;
        aiSteps += 1;
      } else if (decision.aiError) {
        lastAiError = decision.aiError;
      }
      const aiFindings = aiDraftsToFindings(decision.findings, currentRecord.page, runId, existingAiTitles);
      currentRecord.page.aiObservation = decision.observation;
      if (decision.usedAi)
        currentRecord.page.aiDriven = true;
      if (aiFindings.length > 0)
        currentRecord.page.status = "issues";
      await persistStep(runId, currentRecord.page, aiFindings, { aiSteps });
      const next = decision.nextAction;
      if (next.type === "done") {
        await updateRunStatus(runId, { aiSteps, aiStatus: usedAiAny ? `AI \u0E2A\u0E33\u0E23\u0E27\u0E08\u0E04\u0E23\u0E1A\u0E41\u0E25\u0E49\u0E27 (${aiSteps} \u0E02\u0E31\u0E49\u0E19)` : "\u0E2A\u0E33\u0E23\u0E27\u0E08\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E04\u0E23\u0E1A\u0E41\u0E25\u0E49\u0E27" });
        break;
      }
      const targetEl = next.targetIndex ? elements.find((el) => el.index === next.targetIndex) : undefined;
      if (targetEl)
        triedSignatures.add(targetEl.signature);
      if (input.safeMode && targetEl?.danger && (next.type === "click" || next.type === "fill")) {
        const blockedFinding = {
          id: `f-safe-ai-${currentRecord.page.id}-${step}`,
          runId,
          pageId: currentRecord.page.id,
          url: currentRecord.page.url,
          viewport: primaryViewport,
          severity: "low",
          kind: "safe-mode-block",
          title: `Safe Mode \u0E01\u0E31\u0E19\u0E44\u0E21\u0E48\u0E43\u0E2B\u0E49\u0E01\u0E14 "${targetEl.text || targetEl.tag}"`,
          detail: "AI/\u0E15\u0E31\u0E27\u0E2A\u0E33\u0E23\u0E27\u0E08\u0E1E\u0E1A\u0E1B\u0E38\u0E48\u0E21\u0E17\u0E35\u0E48\u0E2D\u0E32\u0E08\u0E41\u0E01\u0E49\u0E44\u0E02\u0E2B\u0E23\u0E37\u0E2D\u0E17\u0E33\u0E25\u0E32\u0E22\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25 \u0E08\u0E36\u0E07\u0E02\u0E49\u0E32\u0E21\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E15\u0E32\u0E21 Safe Mode",
          evidence: targetEl.signature,
          status: "open"
        };
        await persistStep(runId, currentRecord.page, [blockedFinding], {
          aiSteps,
          aiStatus: `Safe Mode \u0E02\u0E49\u0E32\u0E21\u0E1B\u0E38\u0E48\u0E21\u0E40\u0E2A\u0E35\u0E48\u0E22\u0E07 "${targetEl.text || targetEl.tag}"`
        });
        history.push({
          step,
          url: currentResult.finalUrl || input.url,
          actionLabel: `\u0E02\u0E49\u0E32\u0E21\u0E1B\u0E38\u0E48\u0E21\u0E40\u0E2A\u0E35\u0E48\u0E22\u0E07 "${targetEl.text || targetEl.tag}"`,
          changed: false,
          errors: ["blocked by Safe Mode"]
        });
        continue;
      }
      const beforeSig = domSignature(currentResult);
      let actionLabel = next.reason;
      let nextResult;
      if (next.type === "goto" && next.url) {
        actionLabel = `\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32 ${next.targetLabel || pathOfUrl(next.url)}`;
        await updateRunStatus(runId, { aiSteps, aiStatus: `${decision.usedAi ? "AI " : ""}${actionLabel}\u2026` });
        nextResult = await runner.navigate(next.url, { settleMs: SETTLE_MS });
      } else if (next.type === "click" && targetEl) {
        const lbl = targetEl.text || targetEl.placeholder || targetEl.tag;
        actionLabel = `\u0E04\u0E25\u0E34\u0E01 "${lbl}"`;
        await updateRunStatus(runId, { aiSteps, aiStatus: `${decision.usedAi ? "AI " : ""}${actionLabel}\u2026` });
        nextResult = await runner.performInteractiveAction({ type: "click", element: targetEl, settleMs: SETTLE_MS });
      } else if (next.type === "fill" && targetEl) {
        const lbl = targetEl.placeholder || targetEl.text || "\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E01";
        actionLabel = `\u0E01\u0E23\u0E2D\u0E01 "${lbl}"`;
        await updateRunStatus(runId, { aiSteps, aiStatus: `${decision.usedAi ? "AI " : ""}${actionLabel}\u2026` });
        nextResult = await runner.performInteractiveAction({ type: "fill", element: targetEl, value: next.value ?? "QA Test", settleMs: SETTLE_MS });
      } else if (next.type === "scroll") {
        hasScrolled = true;
        actionLabel = "\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E25\u0E07\u0E15\u0E23\u0E27\u0E08\u0E2A\u0E48\u0E27\u0E19\u0E25\u0E48\u0E32\u0E07";
        await updateRunStatus(runId, { aiSteps, aiStatus: `${decision.usedAi ? "AI " : ""}${actionLabel}\u2026` });
        nextResult = await runner.performInteractiveAction({ type: "scroll", settleMs: SETTLE_MS });
      } else if (next.type === "back") {
        actionLabel = "\u0E22\u0E49\u0E2D\u0E19\u0E01\u0E25\u0E31\u0E1A\u0E2B\u0E19\u0E49\u0E32\u0E01\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32";
        await updateRunStatus(runId, { aiSteps, aiStatus: `${decision.usedAi ? "AI " : ""}${actionLabel}\u2026` });
        nextResult = await runner.performInteractiveAction({ type: "back", settleMs: SETTLE_MS });
      } else {
        break;
      }
      const landedUrl = nextResult.finalUrl || input.url;
      if (landedUrl && !landedUrl.startsWith(origin)) {
        nextResult = await runner.navigate(input.url, { settleMs: SETTLE_MS });
      }
      const afterSig = domSignature(nextResult);
      const changed = afterSig !== beforeSig;
      if (landedUrl.startsWith(origin) && !visitedUrls.has(landedUrl)) {
        visitedUrls.add(landedUrl);
        if (discoveredUrls.length < MAX_PAGES)
          discoveredUrls.push(landedUrl);
      }
      if (changed && targetEl && (next.type === "click" || next.type === "fill") && replayable.length < MAX_MOBILE_REPLAY) {
        replayable.push({ type: next.type, element: targetEl, value: next.value, label: actionLabel });
      }
      const stepErrors = [
        ...nextResult.consoleErrors.slice(0, 2),
        ...nextResult.pageErrors.slice(0, 2),
        ...nextResult.network.filter((n) => n.status >= 400).slice(0, 2).map((n) => `HTTP ${n.status} ${pathOfUrl(n.url)}`)
      ];
      history.push({ step, url: nextResult.finalUrl || input.url, actionLabel, changed, errors: stepErrors });
      currentResult = nextResult;
      currentRecord = await buildPageRecord({
        runId,
        viewportId: primaryViewport,
        shotIndex: shotIndex++,
        shotsDir: shots,
        result: currentResult,
        runner,
        safeMode: input.safeMode,
        previousRunPages: primaryPrev,
        actionLabel,
        aiObservation: next.reason,
        aiDriven: decision.usedAi
      });
      await persistStep(runId, currentRecord.page, currentRecord.drafts, { aiSteps });
    }
  }
  for (const viewportId of viewports.slice(1)) {
    if (control.stopped)
      break;
    const spec = viewportOf(viewportId);
    const prev = previousBaseline(await loadState(), input, viewportId);
    let vpShot = 0;
    for (const url of discoveredUrls) {
      if (control.stopped)
        break;
      try {
        await waitWhilePaused(control, signal);
      } catch {
        break;
      }
      if (control.stopped)
        break;
      runner = await ensureRunner(control, runner, sessionDir, viewportId);
      await runner.applyViewport(spec);
      await updateRunStatus(runId, { aiStatus: `\u0E01\u0E33\u0E25\u0E31\u0E07\u0E15\u0E23\u0E27\u0E08 ${spec.short}: ${pathOfUrl(url)}\u2026` });
      const navResult = await runner.navigate(url, { settleMs: SETTLE_MS });
      const rec = await buildPageRecord({
        runId,
        viewportId,
        shotIndex: vpShot++,
        shotsDir: shots,
        result: navResult,
        runner,
        safeMode: input.safeMode,
        previousRunPages: prev,
        actionLabel: `\u0E15\u0E23\u0E27\u0E08 ${spec.short} ${pathOfUrl(url)}`
      });
      await persistStep(runId, rec.page, rec.drafts);
      if (discoveredUrls.length === 1 && replayable.length > 0 && rec.page.status !== "error") {
        for (const rep of replayable) {
          if (control.stopped)
            break;
          await updateRunStatus(runId, { aiStatus: `\u0E15\u0E23\u0E27\u0E08 ${spec.short}: ${rep.label}\u2026` });
          const repResult = await runner.performInteractiveAction({
            type: rep.type,
            element: rep.element,
            value: rep.value,
            settleMs: SETTLE_MS
          });
          const repRec = await buildPageRecord({
            runId,
            viewportId,
            shotIndex: vpShot++,
            shotsDir: shots,
            result: repResult,
            runner,
            safeMode: input.safeMode,
            previousRunPages: prev,
            actionLabel: `${rep.label} (${spec.short})`,
            aiDriven: usedAiAny
          });
          await persistStep(runId, repRec.page, repRec.drafts);
        }
      }
    }
  }
  const summaryNote = usedAiAny ? `AI \u0E2A\u0E33\u0E23\u0E27\u0E08\u0E41\u0E25\u0E30\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E44\u0E1B ${aiSteps} \u0E02\u0E31\u0E49\u0E19` : lastAiError ? `\u0E2A\u0E33\u0E23\u0E27\u0E08\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E04\u0E23\u0E1A\u0E41\u0E25\u0E49\u0E27 (AI \u0E44\u0E21\u0E48\u0E1E\u0E23\u0E49\u0E2D\u0E21: ${lastAiError.slice(0, 80)})` : "\u0E2A\u0E33\u0E23\u0E27\u0E08\u0E2D\u0E31\u0E15\u0E42\u0E19\u0E21\u0E31\u0E15\u0E34\u0E04\u0E23\u0E1A\u0E41\u0E25\u0E49\u0E27";
  await updateRunStatus(runId, { aiSteps, aiStatus: summaryNote });
}
async function runFixedPathsCdp(runId, input, control, initialRunner, sessionDir, viewports, shots, origin, signal) {
  let runner = initialRunner;
  const urls = (input.onlyBrokenPaths ?? []).map((p) => p.startsWith("http") ? p : `${origin}${p}`);
  await updateRunStatus(runId, { total: urls.length * viewports.length, aiStatus: "\u0E01\u0E33\u0E25\u0E31\u0E07\u0E23\u0E31\u0E19\u0E0B\u0E49\u0E33\u0E40\u0E09\u0E1E\u0E32\u0E30\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E1E\u0E31\u0E07\u2026" });
  for (const viewportId of viewports) {
    const spec = viewportOf(viewportId);
    const prev = previousBaseline(await loadState(), input, viewportId);
    for (let index = 0;index < urls.length; index += 1) {
      if (control.stopped)
        break;
      try {
        await waitWhilePaused(control, signal);
      } catch {
        break;
      }
      if (control.stopped)
        break;
      runner = await ensureRunner(control, runner, sessionDir, viewportId);
      await runner.applyViewport(spec);
      const result = await runner.navigate(urls[index], { settleMs: SETTLE_MS });
      const rec = await buildPageRecord({
        runId,
        viewportId,
        shotIndex: index,
        shotsDir: shots,
        result,
        runner,
        safeMode: input.safeMode,
        previousRunPages: prev,
        actionLabel: `\u0E23\u0E31\u0E19\u0E0B\u0E49\u0E33 ${pathOfUrl(urls[index])}`
      });
      await persistStep(runId, rec.page, rec.drafts);
    }
  }
}
async function stuckIndicator(runner) {
  const value = await runner.evaluate(`(() => {
    const found = [];
    const nodes = document.querySelectorAll("[class*=spinner], [class*=loading], [class*=loader], [aria-busy=true], [role=progressbar], .skeleton");
    for (const el of nodes) {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (style.display === "none" || style.visibility === "hidden" || rect.width === 0 || rect.height === 0) continue;
      const label = (el.getAttribute("class") || el.tagName || "").toString().slice(0, 40);
      if (found.length < 4) found.push(label);
    }
    return found;
  })()`);
  return Array.isArray(value) ? value : [];
}
function previousBaseline(state, input, viewportId) {
  const prior = state.runs.find((r) => r.id !== state.activeRunId && r.status === "completed" && r.url === input.url && r.viewports.includes(viewportId) && r.engine === "cdp");
  if (!prior)
    return [];
  return state.pages.filter((p) => p.runId === prior.id && p.viewport === viewportId);
}
async function runScenario(scenarioId, baseUrl, safeMode) {
  const state = await loadState();
  const scenario = state.scenarios.find((sc) => sc.id === scenarioId);
  if (!scenario)
    return null;
  requireBrowserEngine();
  let browserResult = [];
  try {
    browserResult = await runScenarioOnBrowser(scenario, baseUrl, safeMode);
  } catch (error) {
    throw new Error(`\u0E23\u0E31\u0E19\u0E2A\u0E40\u0E15\u0E47\u0E1B\u0E1A\u0E19\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08: ${error instanceof Error ? error.message : String(error)}`);
  }
  const saved = await saveState((s) => {
    const target = s.scenarios.find((sc) => sc.id === scenarioId);
    if (target) {
      target.lastResults = browserResult;
      target.lastRunId = browserResult.every((r) => r.status === "passed") ? "passed" : "has-blocked";
    }
  });
  return { scenario: saved.scenarios.find((sc) => sc.id === scenarioId) ?? scenario, results: browserResult };
}
async function runScenarioOnBrowser(scenario, baseUrl, safeMode) {
  const runner = await BrowserPageRunner.create();
  try {
    await runner.prepare("interactive");
    await runner.setViewport(1280, 900, false);
    const startNav = await runner.navigate(baseUrl, { capturePng: false, settleMs: 350 });
    let currentUrl = startNav.finalUrl || baseUrl;
    const results = [];
    for (const step of scenario.steps) {
      const now = Date.now();
      if (step.action === "goto") {
        const target = step.target.startsWith("http") ? step.target : new URL(step.target, currentUrl.replace(/\/[^/]*$/, "/")).toString();
        const nav = await runner.navigate(target, { capturePng: false, settleMs: 350 });
        if (nav.error || nav.status >= 400)
          results.push({ stepId: step.id, status: "failed", detail: nav.error ?? `HTTP ${nav.status}`, at: now });
        else {
          currentUrl = nav.finalUrl || target;
          results.push({ stepId: step.id, status: "passed", detail: `\u0E42\u0E2B\u0E25\u0E14 ${new URL(currentUrl).pathname} \u0E44\u0E14\u0E49 (${nav.loadMs} ms)`, at: now });
        }
        continue;
      }
      if (step.action === "click" && step.danger && safeMode) {
        results.push({ stepId: step.id, status: "blocked", detail: "Safe Mode \u0E2B\u0E22\u0E38\u0E14\u0E02\u0E31\u0E49\u0E19\u0E19\u0E35\u0E49 \u0E23\u0E2D\u0E04\u0E19\u0E22\u0E37\u0E19\u0E22\u0E31\u0E19\u0E01\u0E48\u0E2D\u0E19\u0E08\u0E36\u0E07\u0E08\u0E30\u0E01\u0E14\u0E1B\u0E38\u0E48\u0E21\u0E40\u0E2A\u0E35\u0E48\u0E22\u0E07\u0E44\u0E14\u0E49", at: now });
        continue;
      }
      if (step.action === "click") {
        const clicked = await clickStep(runner, step.target);
        results.push({ stepId: step.id, status: clicked.ok ? "passed" : "failed", detail: clicked.detail, at: now });
        continue;
      }
      if (step.action === "fill") {
        const filled = await fillStep(runner, step.target, step.value);
        results.push({ stepId: step.id, status: filled.ok ? "passed" : "failed", detail: filled.detail, at: now });
        continue;
      }
      if (step.action === "wait") {
        await new Promise((r) => setTimeout(r, Math.min(3000, Number(step.value) || 300)));
        results.push({ stepId: step.id, status: "passed", detail: `\u0E23\u0E2D ${step.value} ms`, at: now });
        continue;
      }
      if (step.action === "scroll") {
        await runner.scrollBy(1400);
        await new Promise((r) => setTimeout(r, 120));
        const y = await runner.evaluate("Math.round(window.scrollY)");
        results.push({ stepId: step.id, status: "passed", detail: `\u0E40\u0E25\u0E37\u0E48\u0E2D\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E44\u0E1B\u0E17\u0E35\u0E48 ${y ?? 0}px`, at: now });
        continue;
      }
      const text = await runner.evaluate("(document.body ? document.body.innerText : '').toLowerCase()") ?? "";
      const needle = step.value.trim().toLowerCase();
      const ok = needle.length > 0 && text.includes(needle);
      results.push({ stepId: step.id, status: ok ? "passed" : "failed", detail: ok ? `\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21 \u201C${step.value}\u201D \u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32` : `\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21 \u201C${step.value}\u201D \u0E1A\u0E19\u0E2B\u0E19\u0E49\u0E32`, at: now });
    }
    return results;
  } finally {
    await runner.close().catch(() => {
      return;
    });
  }
}
async function clickStep(runner, target) {
  if (target === "row") {
    const box = await runner.boundingBox("tbody tr");
    if (!box)
      return { ok: false, detail: "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E41\u0E16\u0E27\u0E02\u0E49\u0E2D\u0E21\u0E39\u0E25\u0E43\u0E19\u0E15\u0E32\u0E23\u0E32\u0E07" };
    await runner.mouseClick(box.x + Math.min(40, box.width / 2), box.y + box.height / 2);
    await new Promise((r) => setTimeout(r, 150));
    return { ok: true, detail: "\u0E04\u0E25\u0E34\u0E01\u0E41\u0E16\u0E27\u0E41\u0E23\u0E01\u0E43\u0E19\u0E15\u0E32\u0E23\u0E32\u0E07\u0E41\u0E25\u0E49\u0E27" };
  }
  const selector = target === "danger" ? "button.danger, .btn.danger" : "button, [role=button], a.btn, input[type=submit]";
  const wanted = target === "danger" ? "" : target.toLowerCase();
  const match = await runner.evaluate(`(() => {
    const els = Array.from(document.querySelectorAll(${JSON.stringify(selector)}));
    const wanted = ${JSON.stringify(wanted)};
    const el = els.find((e) => { const r = e.getBoundingClientRect(); if (r.width === 0 || r.height === 0) return false; const label = ((e.innerText || e.value || e.getAttribute("aria-label") || "") + "").toLowerCase(); return wanted ? label.includes(wanted) : true; });
    if (!el) return null;
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, text: ((el.innerText || el.value || "") + "").trim().slice(0, 60) };
  })()`);
  if (!match)
    return { ok: false, detail: wanted ? `\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E38\u0E48\u0E21\u0E17\u0E35\u0E48\u0E21\u0E35\u0E04\u0E33\u0E27\u0E48\u0E32 \u201C${target}\u201D` : "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1B\u0E38\u0E48\u0E21\u0E40\u0E2A\u0E35\u0E48\u0E22\u0E07\u0E15\u0E32\u0E21\u0E17\u0E35\u0E48\u0E23\u0E30\u0E1A\u0E38" };
  await runner.mouseClick(match.x + match.width / 2, match.y + match.height / 2);
  await new Promise((r) => setTimeout(r, 150));
  return { ok: true, detail: `\u0E04\u0E25\u0E34\u0E01\u0E1B\u0E38\u0E48\u0E21 \u201C${match.text || target}\u201D \u0E41\u0E25\u0E49\u0E27` };
}
async function fillStep(runner, target, value) {
  const selector = target === "filter" ? "input[type=search], input[placeholder*='\u0E04\u0E49\u0E19\u0E2B\u0E32'], input[placeholder*='\u0E01\u0E23\u0E2D\u0E07'], input#q, input[type=text]" : "input:not([type=hidden]):not([type=submit]):not([type=button]), textarea";
  const box = await runner.boundingBox(selector);
  if (!box)
    return { ok: false, detail: target === "filter" ? "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E0A\u0E48\u0E2D\u0E07\u0E04\u0E49\u0E19\u0E2B\u0E32\u0E2B\u0E23\u0E37\u0E2D\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E07\u0E43\u0E19\u0E2B\u0E19\u0E49\u0E32" : "\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1F\u0E2D\u0E23\u0E4C\u0E21\u0E43\u0E2B\u0E49\u0E01\u0E23\u0E2D\u0E01\u0E43\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E19\u0E35\u0E49" };
  await runner.typeInto(selector, value);
  await new Promise((r) => setTimeout(r, 120));
  return { ok: true, detail: target === "filter" ? `\u0E1E\u0E34\u0E21\u0E1E\u0E4C \u201C${value}\u201D \u0E43\u0E19\u0E0A\u0E48\u0E2D\u0E07\u0E01\u0E23\u0E2D\u0E07\u0E41\u0E25\u0E49\u0E27` : `\u0E01\u0E23\u0E2D\u0E01 \u201C${value.slice(0, 60)}\u201D \u0E43\u0E19\u0E1F\u0E2D\u0E23\u0E4C\u0E21\u0E41\u0E25\u0E49\u0E27` };
}

// src/scenario-ai.ts
var ALLOWED = ["goto", "fill", "click", "wait", "scroll", "assert"];
function parseScenarioAiSteps(raw, seed = Date.now()) {
  const match = raw.match(/\[[\s\S]*\]/);
  if (!match)
    throw new Error("AI \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19 JSON \u2014 \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07");
  let parsed;
  try {
    parsed = JSON.parse(match[0]);
  } catch {
    throw new Error("\u0E2D\u0E48\u0E32\u0E19\u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19\u0E08\u0E32\u0E01\u0E04\u0E33\u0E15\u0E2D\u0E1A AI \u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08 \u2014 \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07");
  }
  if (!Array.isArray(parsed))
    throw new Error("AI \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E15\u0E2D\u0E1A\u0E01\u0E25\u0E31\u0E1A\u0E40\u0E1B\u0E47\u0E19\u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19 JSON \u2014 \u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48\u0E2D\u0E35\u0E01\u0E04\u0E23\u0E31\u0E49\u0E07");
  const steps = parsed.filter((item) => Boolean(item && typeof item === "object")).filter((item) => typeof item.action === "string" && ALLOWED.includes(item.action)).map((item, i) => ({
    id: `ai${seed}${i}`,
    action: item.action,
    target: typeof item.target === "string" ? item.target : "",
    value: typeof item.value === "string" ? item.value : "",
    label: typeof item.label === "string" && item.label.trim() ? item.label : `${item.action} ${typeof item.target === "string" ? item.target : ""}`,
    danger: Boolean(item.danger)
  }));
  if (steps.length === 0)
    throw new Error("AI \u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E43\u0E2B\u0E49\u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19\u0E17\u0E35\u0E48\u0E43\u0E0A\u0E49\u0E44\u0E14\u0E49 \u2014 \u0E25\u0E2D\u0E07\u0E1B\u0E23\u0E31\u0E1A\u0E42\u0E08\u0E17\u0E22\u0E4C\u0E41\u0E25\u0E49\u0E27\u0E25\u0E2D\u0E07\u0E43\u0E2B\u0E21\u0E48");
  return steps;
}

// src/report.ts
function esc(value) {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function engineLabel(run) {
  if (run.engine === "cdp")
    return `Real Chromium CDP (${run.engineName || "Chromium"})`;
  return "\u0E44\u0E21\u0E48\u0E17\u0E23\u0E32\u0E1A (\u0E40\u0E2D\u0E19\u0E08\u0E34\u0E19\u0E02\u0E2D\u0E07\u0E23\u0E31\u0E19\u0E19\u0E35\u0E49\u0E40\u0E25\u0E34\u0E01\u0E43\u0E0A\u0E49\u0E41\u0E25\u0E49\u0E27)";
}
function buildMarkdownReport(input) {
  const { run, pages, findings, site, regression } = input;
  const lines = [];
  lines.push(`# QA Report \u2014 ${run.label}`);
  lines.push("");
  lines.push(`- URL: ${run.url}`);
  lines.push(`- Environment: ${site?.name ?? "-"}`);
  lines.push(`- Started: ${formatDateTime(run.startedAt)}`);
  lines.push(`- Viewports: ${run.viewports.join(", ")}`);
  lines.push(`- Safe Mode: ${run.safeMode ? "on" : "off"}`);
  lines.push(`- Engine: ${engineLabel(run)}`);
  lines.push(`- Health score: ${run.healthScore ?? "-"}/100`);
  lines.push(`- Pages: ${pages.length} \xB7 Findings: ${findings.filter((f) => f.status === "open").length}`);
  const consoleLines = pages.flatMap((p) => (p.consoleErrors ?? []).map((c) => `- ${p.path} @${p.viewport}: ${c}`));
  if (consoleLines.length > 0) {
    lines.push("");
    lines.push("## Console errors");
    lines.push(...consoleLines);
  }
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
  if (findings.length === 0)
    lines.push("No findings.");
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
      lines.push(`  \`\`\`sh
  ${curlCommand(req)}
  \`\`\``);
    }
  }
  return lines.join(`
`);
}
function buildHtmlReport(input) {
  const { run, pages, findings, site, regression } = input;
  const open = findings.filter((f) => f.status === "open");
  const pageRows = pages.map((p) => `<tr><td>${esc(p.path)}</td><td>${esc(p.viewport)}</td><td>${esc(p.status)}</td><td>${p.httpStatus}</td><td>${esc(formatMs(p.loadMs))}</td><td>${p.diffPercent === null ? "-" : `${p.diffPercent}%`}</td><td>${esc(p.title || "-")}</td></tr>`).join("");
  const findingCards = findings.map((f) => `<article class="finding sev-${f.severity}"><h3><span class="sev">${esc(SEVERITY_LABEL[f.severity])}</span> ${esc(f.title)}</h3><p>${esc(f.detail)}</p><p class="meta">${esc(new URL(f.url).pathname)} @ ${esc(f.viewport)} \xB7 ${esc(f.kind)}</p><pre>${esc(f.evidence)}</pre></article>`).join("");
  const netRows = pages.flatMap((p) => p.network.map((r) => `<tr><td>${esc(p.path)}</td><td>${esc(r.method)}</td><td>${r.status}</td><td>${esc(r.kind)}</td><td>${esc(r.url)}</td><td>${esc(formatMs(r.ms))}</td><td>${esc(formatBytes(r.size))}</td></tr><tr class="curl"><td colspan="7"><code>${esc(curlCommand(r))}</code></td></tr>`)).join("");
  const previews = pages.map((p) => `<section class="preview"><h3>${esc(p.path)} \xB7 ${esc(p.viewport)}</h3><p class="meta">${esc(p.title || "(\u0E44\u0E21\u0E48\u0E21\u0E35 title)")} \xB7 ${p.httpStatus} \xB7 ${esc(formatMs(p.loadMs))}</p><iframe title="${esc(p.path)}" sandbox="allow-same-origin" srcdoc="${esc(p.html || "<p>\u0E44\u0E21\u0E48\u0E21\u0E35\u0E20\u0E32\u0E1E\u0E2B\u0E19\u0E49\u0E32</p>")}"></iframe></section>`).join("");
  return `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>QA Report \u2014 ${esc(run.label)}</title>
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
<h1>QA Report \u2014 ${esc(run.label)}</h1>
<p class="meta">${esc(run.url)} \xB7 ${esc(site?.name ?? "-")} \xB7 ${esc(formatDateTime(run.startedAt))} \xB7 Safe Mode ${run.safeMode ? "\u0E40\u0E1B\u0E34\u0E14" : "\u0E1B\u0E34\u0E14"} \xB7 \u0E40\u0E2D\u0E19\u0E08\u0E34\u0E19: <b>${esc(engineLabel(run))}</b></p>
<div class="kpis">
<div class="kpi"><span>\u0E04\u0E30\u0E41\u0E19\u0E19\u0E2A\u0E38\u0E02\u0E20\u0E32\u0E1E</span><b>${run.healthScore ?? "-"}/100</b></div>
<div class="kpi"><span>\u0E2B\u0E19\u0E49\u0E32\u0E17\u0E35\u0E48\u0E17\u0E14\u0E2A\u0E2D\u0E1A</span><b>${pages.length}</b></div>
<div class="kpi"><span>\u0E1A\u0E31\u0E4A\u0E01\u0E17\u0E35\u0E48\u0E22\u0E31\u0E07\u0E40\u0E1B\u0E34\u0E14</span><b>${open.length}</b></div>
<div class="kpi"><span>\u0E1A\u0E31\u0E4A\u0E01\u0E43\u0E2B\u0E21\u0E48 / \u0E41\u0E01\u0E49\u0E2B\u0E32\u0E22</span><b>${regression.newFindings.length} / ${regression.fixedFindings.length}</b></div>
<div class="kpi"><span>\u0E1B\u0E38\u0E48\u0E21\u0E17\u0E35\u0E48 Safe Mode \u0E01\u0E31\u0E19\u0E44\u0E27\u0E49</span><b>${run.blockedControls}</b></div>
</div>
<h2>\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E27\u0E47\u0E1A\u0E17\u0E35\u0E48\u0E17\u0E14\u0E2A\u0E2D\u0E1A</h2><table><thead><tr><th>\u0E2B\u0E19\u0E49\u0E32</th><th>\u0E08\u0E2D</th><th>\u0E2A\u0E16\u0E32\u0E19\u0E30</th><th>HTTP</th><th>\u0E40\u0E27\u0E25\u0E32\u0E42\u0E2B\u0E25\u0E14</th><th>\u0E20\u0E32\u0E1E\u0E15\u0E48\u0E32\u0E07</th><th>Title</th></tr></thead><tbody>${pageRows}</tbody></table>
<h2>\u0E1A\u0E31\u0E4A\u0E01\u0E17\u0E31\u0E49\u0E07\u0E2B\u0E21\u0E14</h2>${findingCards || "<p>\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E1A\u0E31\u0E4A\u0E01\u0E43\u0E19\u0E23\u0E2D\u0E1A\u0E19\u0E35\u0E49</p>"}
<h2>Network \u0E41\u0E25\u0E30 curl</h2><table><thead><tr><th>\u0E2B\u0E19\u0E49\u0E32</th><th>Method</th><th>Status</th><th>\u0E0A\u0E19\u0E34\u0E14</th><th>URL</th><th>\u0E40\u0E27\u0E25\u0E32</th><th>\u0E02\u0E19\u0E32\u0E14</th></tr></thead><tbody>${netRows}</tbody></table>
<h2>\u0E20\u0E32\u0E1E\u0E2B\u0E19\u0E49\u0E32\u0E40\u0E27\u0E47\u0E1A (offline)</h2><div class="previews">${previews}</div>
<footer>\u0E2A\u0E23\u0E49\u0E32\u0E07\u0E42\u0E14\u0E22 Web QA Pro \xB7 ${esc(formatDateTime(Date.now()))} \xB7 \u0E44\u0E1F\u0E25\u0E4C\u0E19\u0E35\u0E49\u0E40\u0E1B\u0E34\u0E14\u0E14\u0E39\u0E44\u0E14\u0E49\u0E41\u0E1A\u0E1A\u0E2D\u0E2D\u0E1F\u0E44\u0E25\u0E19\u0E4C</footer>
</main></body></html>`;
}

// backend/backend.ts
import { tmpdir as tmpdir3 } from "os";

// backend/profile-session.ts
import { copyFile, mkdtemp as mkdtemp2, rm as rm3 } from "fs/promises";
import { existsSync as existsSync3 } from "fs";
import { tmpdir as tmpdir2 } from "os";
import { join as join6 } from "path";
var COOKIE_FILES = [
  "Default/Network/Cookies",
  "Default/Cookies",
  "Network/Cookies",
  "Cookies"
];
async function readProfileCookies(profileDir) {
  const candidates = COOKIE_FILES.map((rel) => join6(profileDir, rel)).filter((path) => existsSync3(path));
  if (candidates.length === 0)
    return { count: 0, hosts: [] };
  const sqlite = await import("bun:sqlite").catch(() => null);
  if (!sqlite)
    return { count: 0, hosts: [] };
  const scratch = await mkdtemp2(join6(tmpdir2(), "webqa-cookie-"));
  try {
    for (const file of candidates) {
      const copy = join6(scratch, `cookies-${candidates.indexOf(file)}.sqlite`);
      await copyFile(file, copy);
      try {
        const db = new sqlite.Database(copy, { readonly: true });
        const rows = db.query("select host_key, name, expires_utc from cookies").all();
        db.close();
        const nowSeconds = Date.now() / 1000;
        const live = rows.filter((row) => {
          if (!row.expires_utc)
            return true;
          const expires = row.expires_utc / 1e6 - 11644473600;
          return expires > nowSeconds;
        });
        if (live.length > 0) {
          const hosts = [...new Set(live.map((r) => r.host_key.replace(/^\./, "")))].slice(0, 6);
          return { count: live.length, hosts };
        }
      } catch {
        continue;
      }
    }
    return { count: 0, hosts: [] };
  } finally {
    await rm3(scratch, { recursive: true, force: true }).catch(() => {
      return;
    });
  }
}

// backend/backend.ts
import { mkdir as mkdir5, readFile as readFile5, stat as stat2 } from "fs/promises";
import { basename as basename2, join as join7 } from "path";
function lightView(state) {
  return {
    ...state,
    pages: state.pages.map(lightPage),
    engine: browserEngineInfo(),
    loadError
  };
}
function findRunFindings(state, runId) {
  return state.findings.filter((f) => f.runId === runId);
}
function regressionBetween(state, runId) {
  const run = state.runs.find((r) => r.id === runId);
  if (!run)
    return { newFindings: [], fixedFindings: [], scoreDelta: null };
  const others = state.runs.filter((r) => r.url === run.url && r.status === "completed" && r.id !== runId).sort((a, b) => b.startedAt - a.startedAt);
  const prior = others.find((r) => r.startedAt < run.startedAt) ?? null;
  const mine = findRunFindings(state, runId);
  const previous = prior ? findRunFindings(state, prior.id) : [];
  const signature = (f) => `${f.kind}|${new URL(f.url).pathname}|${f.viewport}`;
  const mineSigs = new Map(mine.map((f) => [signature(f), f]));
  const prevSigs = new Map(previous.map((f) => [signature(f), f]));
  const newFindings = [...mineSigs.entries()].filter(([sig]) => !prevSigs.has(sig)).map(([, f]) => f.title);
  const fixedFindings = [...prevSigs.entries()].filter(([sig]) => !mineSigs.has(sig)).map(([, f]) => f.title);
  return {
    newFindings,
    fixedFindings,
    scoreDelta: prior && run.healthScore !== null && prior.healthScore !== null ? run.healthScore - prior.healthScore : null
  };
}
var ai = createBackendAi();
createBackendServer({
  "app.status": async () => {
    const state = await loadState();
    return { ok: true, runs: state.runs.length, dataDir: await getSurfaceDataDir() };
  },
  "state.load": async () => {
    const state = await loadState();
    return lightView(state);
  },
  "page.detail": async (params) => {
    const { pageId, shot } = params;
    const state = await loadState();
    const page = state.pages.find((p) => p.id === pageId);
    if (!page)
      return { page: null, html: "", image: null };
    let image = null;
    if (shot) {
      const file = shot === "base" ? page.baseScreenshotPath : page.screenshotPath;
      if (file) {
        const bytes = await readPng(file);
        if (bytes)
          image = `data:image/png;base64,${Buffer.from(bytes).toString("base64")}`;
      }
    }
    return { page, html: page.html, image };
  },
  "settings.set": async (params) => {
    const { safeMode } = params;
    const state = await saveState((s) => {
      if (typeof safeMode === "boolean")
        s.settings.safeMode = safeMode;
    });
    return lightView(state);
  },
  "site.save": async (params) => {
    const { id, name, description, environments } = params;
    const state = await saveState((s) => {
      const envs = (environments ?? []).filter((e) => e.name.trim() && e.url.trim()).map((e) => ({ id: e.id || nextId("env"), name: e.name.trim(), url: e.url.trim() }));
      if (id) {
        const existing = s.sites.find((site) => site.id === id);
        if (existing) {
          existing.name = name.trim() || existing.name;
          existing.description = description ?? existing.description;
          existing.environments = envs;
          return;
        }
      }
      s.sites.unshift({ id: nextId("site"), name: name.trim() || "\u0E40\u0E27\u0E47\u0E1A\u0E43\u0E2B\u0E21\u0E48", description: description ?? "", environments: envs, createdAt: Date.now() });
    });
    return lightView(state);
  },
  "site.delete": async (params) => {
    const { siteId } = params;
    const state = await saveState((s) => {
      s.sites = s.sites.filter((site) => site.id !== siteId);
      s.profiles = s.profiles.filter((p) => p.siteId !== siteId);
    });
    return lightView(state);
  },
  "profile.save": async (params) => {
    const { id, siteId, name, role, environmentId } = params;
    const state = await saveState((s) => {
      if (id) {
        const existing = s.profiles.find((p) => p.id === id);
        if (existing) {
          existing.name = name.trim() || existing.name;
          existing.role = role ?? existing.role;
          existing.environmentId = environmentId ?? existing.environmentId;
          return;
        }
      }
      s.profiles.push({
        id: nextId("pf"),
        siteId,
        name: name.trim() || "\u0E42\u0E1B\u0E23\u0E44\u0E1F\u0E25\u0E4C\u0E43\u0E2B\u0E21\u0E48",
        role: role?.trim() || "",
        environmentId: environmentId ?? null,
        lastLoginAt: null,
        expiresAt: null,
        note: ""
      });
    });
    return lightView(state);
  },
  "profile.delete": async (params) => {
    const { profileId } = params;
    const state = await saveState((s) => {
      s.profiles = s.profiles.filter((p) => p.id !== profileId);
      s.remoteSessions = s.remoteSessions.filter((r) => r.profileId !== profileId);
    });
    return lightView(state);
  },
  "profile.login.open": async (params) => {
    const { profileId, url } = params;
    const profile = (await loadState()).profiles.find((p) => p.id === profileId);
    if (!profile)
      throw new Error("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E42\u0E1B\u0E23\u0E44\u0E1F\u0E25\u0E4C\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23");
    const browser = requireBrowserEngine();
    const dir = await getSurfaceDataDir();
    const profileDir = join7(dir, "sessions", profileId);
    await mkdir5(profileDir, { recursive: true });
    try {
      const session = await launchChromium({ userDataDir: profileDir, headless: false, startUrl: url });
      await session.conn.send("Target.createTarget", { url }).catch(() => {
        return;
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E15\u0E48\u0E32\u0E07\u0E40\u0E1A\u0E23\u0E32\u0E27\u0E4C\u0E40\u0E0B\u0E2D\u0E23\u0E4C\u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08: ${reason}`);
    }
    const state = await saveState((s) => {
      profile.sessionDir = profileDir;
      const existing = s.remoteSessions.find((r) => r.profileId === profileId);
      const marker = { profileId, cookieCount: existing ? existing.cookieCount : 0, savedAt: Date.now(), valid: existing?.valid ?? false };
      if (existing)
        Object.assign(existing, marker);
      else
        s.remoteSessions.push(marker);
    });
    return {
      opened: true,
      profileDir,
      targetUrl: url,
      browserName: browser.name,
      engine: "cdp",
      note: `\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E15\u0E48\u0E32\u0E07 ${browser.name} \u0E14\u0E49\u0E27\u0E22\u0E42\u0E1B\u0E23\u0E44\u0E1F\u0E25\u0E4C\u0E41\u0E22\u0E01\u0E41\u0E25\u0E49\u0E27 \u2014 \u0E25\u0E47\u0E2D\u0E01\u0E2D\u0E34\u0E19\u0E43\u0E19\u0E2B\u0E19\u0E49\u0E32\u0E15\u0E48\u0E32\u0E07\u0E19\u0E31\u0E49\u0E19\u0E04\u0E23\u0E31\u0E49\u0E07\u0E40\u0E14\u0E35\u0E22\u0E27 \u0E41\u0E25\u0E49\u0E27\u0E01\u0E25\u0E31\u0E1A\u0E21\u0E32\u0E01\u0E14 \u201C\u0E25\u0E47\u0E2D\u0E01\u0E2D\u0E34\u0E19\u0E40\u0E2A\u0E23\u0E47\u0E08\u0E41\u0E25\u0E49\u0E27\u201D (\u0E41\u0E2D\u0E1B\u0E44\u0E21\u0E48\u0E40\u0E01\u0E47\u0E1A\u0E23\u0E2B\u0E31\u0E2A\u0E1C\u0E48\u0E32\u0E19)`,
      state: lightView(state)
    };
  },
  "profile.session.check": async (params) => {
    const { profileId } = params;
    const state = await loadState();
    const profile = state.profiles.find((p) => p.id === profileId);
    if (!profile)
      throw new Error("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E42\u0E1B\u0E23\u0E44\u0E1F\u0E25\u0E4C\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23");
    const dir = profile.sessionDir;
    if (!dir)
      return { ok: false, cookieCount: 0, reason: "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E40\u0E04\u0E22\u0E40\u0E1B\u0E34\u0E14\u0E2B\u0E19\u0E49\u0E32\u0E15\u0E48\u0E32\u0E07\u0E25\u0E47\u0E2D\u0E01\u0E2D\u0E34\u0E19" };
    try {
      const cookies = await readProfileCookies(dir);
      return { ok: cookies.count > 0, cookieCount: cookies.count, hosts: cookies.hosts, reason: cookies.count > 0 ? "\u0E1E\u0E1A session \u0E02\u0E2D\u0E07\u0E40\u0E27\u0E47\u0E1A\u0E19\u0E35\u0E49\u0E43\u0E19\u0E42\u0E1B\u0E23\u0E44\u0E1F\u0E25\u0E4C" : "\u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E1E\u0E1A session \u2014 \u0E22\u0E31\u0E07\u0E44\u0E21\u0E48\u0E44\u0E14\u0E49\u0E25\u0E47\u0E2D\u0E01\u0E2D\u0E34\u0E19\u0E2B\u0E23\u0E37\u0E2D session \u0E2B\u0E21\u0E14\u0E2D\u0E32\u0E22\u0E38" };
    } catch (error) {
      return { ok: false, cookieCount: 0, reason: error instanceof Error ? error.message : "\u0E2D\u0E48\u0E32\u0E19 session \u0E44\u0E21\u0E48\u0E2A\u0E33\u0E40\u0E23\u0E47\u0E08" };
    }
  },
  "browser.status": async () => {
    return { ...browserEngineInfo(), sessions: browserSessionCount() };
  },
  "profile.login.mark": async (params) => {
    const { profileId, action } = params;
    let cookieCount = 0;
    let detectedHosts = [];
    if (action === "connected") {
      const known = (await loadState()).profiles.find((p) => p.id === profileId);
      if (known?.sessionDir) {
        const cookies = await readProfileCookies(known.sessionDir).catch(() => ({ count: 0, hosts: [] }));
        cookieCount = cookies.count;
        detectedHosts = cookies.hosts;
      }
    }
    const state = await saveState((s) => {
      const profile = s.profiles.find((p) => p.id === profileId);
      if (!profile)
        return;
      if (action === "connected") {
        profile.lastLoginAt = Date.now();
        profile.expiresAt = Date.now() + 8 * 60 * 60 * 1000;
        const session = s.remoteSessions.find((r) => r.profileId === profileId);
        if (session) {
          session.savedAt = Date.now();
          session.valid = true;
          session.cookieCount = cookieCount;
        } else {
          s.remoteSessions.push({ profileId, cookieCount, savedAt: Date.now(), valid: true });
        }
      } else {
        profile.lastLoginAt = null;
        profile.expiresAt = null;
        s.remoteSessions = s.remoteSessions.filter((r) => r.profileId !== profileId);
      }
    });
    return lightView(state);
  },
  "run.start": async (params) => {
    const input = params;
    const run = await startRun({ ...input, ai });
    return { run, state: lightView(await loadState()) };
  },
  "run.pause": async (params) => {
    const { runId } = params;
    return { ok: pauseRun(runId) };
  },
  "run.resume": async (params) => {
    const { runId } = params;
    return { ok: resumeRun(runId) };
  },
  "run.stop": async (params) => {
    const { runId } = params;
    return { ok: stopRun(runId) };
  },
  "run.delete": async (params) => {
    const { runId } = params;
    await deleteRunArtifacts(runId);
    const state = await saveState((s) => {
      s.runs = s.runs.filter((r) => r.id !== runId);
      s.pages = s.pages.filter((p) => p.runId !== runId);
      s.findings = s.findings.filter((f) => f.runId !== runId);
      s.reports = s.reports.filter((rep) => rep.runId !== runId);
      if (s.activeRunId === runId)
        s.activeRunId = s.runs[0]?.id ?? null;
    });
    return lightView(state);
  },
  "run.live": async (params) => {
    const { runId } = params;
    const state = await loadState();
    const target = runId ? state.runs.find((r) => r.id === runId) : state.runs[0];
    const pages = target ? state.pages.filter((p) => p.runId === target.id) : [];
    return {
      run: target ?? null,
      pages: pages.map(lightPage),
      findings: target ? findRunFindings(state, target.id) : [],
      state: lightView(state)
    };
  },
  "finding.ignore": async (params) => {
    const { findingId } = params;
    const state = await saveState((s) => {
      const target = s.findings.find((f) => f.id === findingId);
      if (!target)
        return;
      target.status = target.status === "ignored" ? "open" : "ignored";
      const run = s.runs.find((r) => r.id === target.runId);
      if (run) {
        const list = findRunFindings(s, run.id);
        run.findingsCount = list.filter((f) => f.status === "open").length;
        run.healthScore = healthScore(list);
      }
    });
    return lightView(state);
  },
  "scenario.parse": async (params) => {
    const { prompt } = params;
    const text = prompt.trim();
    if (!text)
      throw new Error("\u0E1E\u0E34\u0E21\u0E1E\u0E4C\u0E42\u0E08\u0E17\u0E22\u0E4C\u0E01\u0E48\u0E2D\u0E19\u0E19\u0E30\u0E04\u0E23\u0E31\u0E1A");
    const receipt = await runBackendAi(ai, {
      request_id: `scenario-${Date.now()}`,
      io: { inputs: ["text"], outputs: ["text"] },
      input: [
        {
          type: "text",
          text: `\u0E41\u0E1B\u0E25\u0E07\u0E42\u0E08\u0E17\u0E22\u0E4C\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E40\u0E27\u0E47\u0E1A\u0E15\u0E48\u0E2D\u0E44\u0E1B\u0E19\u0E35\u0E49\u0E40\u0E1B\u0E47\u0E19\u0E02\u0E31\u0E49\u0E19\u0E15\u0E2D\u0E19 JSON \u0E40\u0E17\u0E48\u0E32\u0E19\u0E31\u0E49\u0E19: [{"action":"goto|fill|click|wait|scroll|assert","target":"...","value":"...","label":"\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E44\u0E17\u0E22","danger":false}]
\u0E42\u0E08\u0E17\u0E22\u0E4C: ${text}`
        }
      ],
      budget: { seconds: 60, output_bytes: 65536 }
    });
    const steps = parseScenarioAiSteps(extractAiText(receipt));
    const scenario = {
      id: nextId("sc"),
      name: text.slice(0, 48),
      prompt: text,
      steps,
      source: "ai",
      createdAt: Date.now(),
      lastRunId: null,
      lastResults: []
    };
    const state = await saveState((s) => {
      s.scenarios.unshift(scenario);
    });
    return { scenario: state.scenarios[0], state: lightView(state) };
  },
  "scenario.run": async (params) => {
    const { scenarioId, baseUrl, safeMode } = params;
    const result = await runScenario(scenarioId, baseUrl, safeMode);
    if (!result)
      throw new Error("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E42\u0E08\u0E17\u0E22\u0E4C\u0E17\u0E35\u0E48\u0E15\u0E49\u0E2D\u0E07\u0E01\u0E32\u0E23\u0E23\u0E31\u0E19");
    return { scenario: result.scenario, results: result.results, state: lightView(await loadState()) };
  },
  "scenario.delete": async (params) => {
    const { scenarioId } = params;
    const state = await saveState((s) => {
      s.scenarios = s.scenarios.filter((sc) => sc.id !== scenarioId);
    });
    return lightView(state);
  },
  "checklist.import": async (params) => {
    const { name, text } = params;
    const lines = text.split(/\r?\n/).map((line) => line.replace(/^[-*\d.\s\[\]x]+/i, "").trim()).filter((line) => line.length > 2);
    if (lines.length === 0)
      throw new Error("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21 checklist \u0E43\u0E19\u0E44\u0E1F\u0E25\u0E4C");
    const checklist = {
      id: nextId("ck"),
      name: name || "checklist",
      items: lines.map((line, i) => ({ id: `ci${Date.now()}${i}`, text: line, matchedFindingIds: [] })),
      createdAt: Date.now()
    };
    const state = await saveState((s) => {
      s.checklists.unshift(checklist);
    });
    return { checklist, state: lightView(state) };
  },
  "checklist.import.file": async (params) => {
    const { path } = params;
    const info = await stat2(path);
    if (!info.isFile())
      throw new Error("\u0E40\u0E25\u0E37\u0E2D\u0E01\u0E40\u0E1B\u0E47\u0E19\u0E44\u0E1F\u0E25\u0E4C .md .txt \u0E2B\u0E23\u0E37\u0E2D .json");
    if (info.size > 512 * 1024)
      throw new Error("\u0E44\u0E1F\u0E25\u0E4C\u0E43\u0E2B\u0E0D\u0E48\u0E40\u0E01\u0E34\u0E19 512 KB");
    const text = await readFile5(path, "utf8");
    const lines = text.split(/\r?\n/).map((line) => line.replace(/^[-*\d.\s[\]x]+/i, "").trim()).filter((line) => line.length > 2);
    if (lines.length === 0)
      throw new Error("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21 checklist \u0E43\u0E19\u0E44\u0E1F\u0E25\u0E4C");
    const checklist = { id: nextId("ck"), name: basename2(path), items: lines.map((line, i) => ({ id: `ci${Date.now()}${i}`, text: line, matchedFindingIds: [] })), createdAt: Date.now() };
    const state = await saveState((s) => {
      s.checklists.unshift(checklist);
    });
    return { checklist, state: lightView(state) };
  },
  "checklist.evaluate": async (params) => {
    const { runId } = params;
    const state = await saveState((s) => {
      const findings = activeFindings(findRunFindings(s, runId));
      for (const checklist of s.checklists) {
        checklist.items = checklist.items.map((item) => {
          const words = item.text.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
          const matched = findings.filter((f) => {
            const haystack = `${f.title} ${f.detail} ${f.kind}`.toLowerCase();
            return words.some((w) => haystack.includes(w));
          });
          return { ...item, matchedFindingIds: matched.map((m) => m.id) };
        });
      }
    });
    return lightView(state);
  },
  "report.generate": async (params) => {
    const { runId, format } = params;
    const state = await loadState();
    const run = state.runs.find((r) => r.id === runId);
    if (!run)
      throw new Error("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E2D\u0E1A\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01");
    const pages = state.pages.filter((p) => p.runId === runId);
    const findings = sortFindings(findRunFindings(state, runId));
    const site = state.sites.find((s) => s.id === run.siteId) ?? null;
    const regression = regressionBetween(state, runId);
    const stamp = new Date(run.startedAt).toISOString().slice(0, 16).replace(/[:T]/g, "-");
    let content = "";
    let title = "";
    let ext = "";
    if (format === "html") {
      content = buildHtmlReport({ run, pages, findings, site, regression });
      title = `QA Report ${run.label} ${stamp}`;
      ext = "html";
    } else if (format === "markdown") {
      content = buildMarkdownReport({ run, pages, findings, site, regression });
      title = `QA Report ${run.label} ${stamp}`;
      ext = "md";
    } else {
      content = JSON.stringify({ run, pages: pages.map(lightPage), findings, regression, exportedAt: Date.now() }, null, 2);
      title = `QA Data ${run.label} ${stamp}`;
      ext = "json";
    }
    const filename = `web-qa-${run.id}-${format}-${stamp}.${ext}`;
    const outDir = await exportDir();
    const written = await safeWriteExport(outDir, filename, content);
    const doc = {
      id: nextId("rp"),
      runId,
      title,
      format,
      filePath: written.path ?? join7(outDir, filename),
      bytes: Buffer.byteLength(content, "utf8"),
      createdAt: Date.now()
    };
    const next = await saveState((s) => {
      s.reports.unshift(doc);
    });
    return { report: doc, state: lightView(next) };
  },
  "qa.summarize": async (params) => {
    const { runId, style } = params;
    const state = await loadState();
    const run = state.runs.find((r) => r.id === runId);
    if (!run)
      throw new Error("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E2D\u0E1A\u0E17\u0E14\u0E2A\u0E2D\u0E1A\u0E17\u0E35\u0E48\u0E40\u0E25\u0E37\u0E2D\u0E01");
    const findings = sortFindings(activeFindings(findRunFindings(state, runId)));
    const lines = findings.slice(0, 20).map((f, i) => `${i + 1}. [${f.severity}] ${f.title} \u2014 ${new URL(f.url).pathname} (${f.viewport}) :: ${f.detail}`);
    const fallback = style === "devMessage" ? `\u0E17\u0E35\u0E21 dev \u0E04\u0E23\u0E31\u0E1A \u0E23\u0E2D\u0E1A\u0E17\u0E14\u0E2A\u0E2D\u0E1A ${run.label} (${new Date(run.startedAt).toLocaleString("th-TH")}) \u0E04\u0E30\u0E41\u0E19\u0E19\u0E2A\u0E38\u0E02\u0E20\u0E32\u0E1E ${run.healthScore ?? "-"}/100 \u0E1E\u0E1A ${findings.length} \u0E1A\u0E31\u0E4A\u0E01:
${lines.join(`
`)}
\u0E40\u0E2A\u0E49\u0E19\u0E17\u0E32\u0E07\u0E17\u0E35\u0E48\u0E1E\u0E31\u0E07:
${findings.slice(0, 5).map((f) => `- ${new URL(f.url).pathname} @${f.viewport}`).join(`
`)}` : `${summarizeFindings(findings)}
\u0E04\u0E30\u0E41\u0E19\u0E19\u0E2A\u0E38\u0E02\u0E20\u0E32\u0E1E ${run.healthScore ?? "-"}/100 \xB7 ${run.done}/${run.total} \u0E2B\u0E19\u0E49\u0E32
${lines.join(`
`)}`;
    let text = fallback;
    let usedAi = false;
    try {
      const ask = style === "triage" ? "\u0E08\u0E31\u0E14\u0E25\u0E33\u0E14\u0E31\u0E1A\u0E04\u0E27\u0E32\u0E21\u0E2A\u0E33\u0E04\u0E31\u0E0D\u0E02\u0E2D\u0E07\u0E1A\u0E31\u0E4A\u0E01\u0E15\u0E48\u0E2D\u0E44\u0E1B\u0E19\u0E35\u0E49\u0E40\u0E1B\u0E47\u0E19\u0E02\u0E49\u0E2D \u0E46 \u0E2D\u0E18\u0E34\u0E1A\u0E32\u0E22\u0E2A\u0E31\u0E49\u0E19 \u0E46 \u0E27\u0E48\u0E32\u0E17\u0E33\u0E44\u0E21" : style === "devMessage" ? "\u0E23\u0E48\u0E32\u0E07\u0E02\u0E49\u0E2D\u0E04\u0E27\u0E32\u0E21\u0E41\u0E08\u0E49\u0E07\u0E17\u0E35\u0E21 dev \u0E20\u0E32\u0E29\u0E32\u0E44\u0E17\u0E22 \u0E01\u0E23\u0E30\u0E0A\u0E31\u0E1A \u0E21\u0E35\u0E40\u0E2A\u0E49\u0E19\u0E17\u0E32\u0E07\u0E17\u0E35\u0E48\u0E1E\u0E31\u0E07\u0E41\u0E25\u0E30\u0E04\u0E27\u0E32\u0E21\u0E23\u0E38\u0E19\u0E41\u0E23\u0E07" : `\u0E2A\u0E23\u0E38\u0E1B\u0E1C\u0E25 QA \u0E20\u0E32\u0E29\u0E32\u0E44\u0E17\u0E22
\u0E2A\u0E31\u0E49\u0E19 \u0E01\u0E23\u0E30\u0E0A\u0E31\u0E1A 3-5 \u0E1A\u0E23\u0E23\u0E17\u0E31\u0E14`;
      const receipt = await runBackendAi(ai, {
        request_id: `qa-${style}-${Date.now()}`,
        io: { inputs: ["text"], outputs: ["text"] },
        input: [{ type: "text", text: `${ask}

rundata: ${JSON.stringify({ label: run.label, score: run.healthScore, findings: lines })}` }],
        budget: { seconds: 90, output_bytes: 131072 }
      });
      const out = extractAiText(receipt).trim();
      if (out) {
        text = out;
        usedAi = true;
      }
    } catch {
      usedAi = false;
    }
    return { text, usedAi, fallback: !usedAi };
  },
  "scenario.steps.check": async () => ({ ok: true }),
  "report.read": async (params) => {
    const { reportId } = params;
    const state = await loadState();
    const doc = state.reports.find((r) => r.id === reportId);
    if (!doc)
      throw new Error("\u0E44\u0E21\u0E48\u0E1E\u0E1A\u0E23\u0E32\u0E22\u0E07\u0E32\u0E19");
    return { path: doc.filePath };
  }
});
async function exportDir() {
  try {
    const dir = await getSurfaceDataDir();
    await mkdir5(join7(dir, "exports"), { recursive: true });
    return join7(dir, "exports");
  } catch {
    const fallback = join7(tmpdir3(), "web-qa-pro-exports");
    await mkdir5(fallback, { recursive: true });
    return fallback;
  }
}
var shutdown = () => {
  stopAllRuns();
  killAllBrowsers();
};
for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"])
  process.on(signal, shutdown);
process.on("beforeExit", shutdown);
(async () => {
  try {
    await mkdir5(await getSurfaceDataDir(), { recursive: true });
  } catch {
    await mkdir5(join7(tmpdir3(), "web-qa-pro-fallback"), { recursive: true }).catch(() => {
      return;
    });
  }
})();
