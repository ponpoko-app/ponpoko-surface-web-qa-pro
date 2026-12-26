// node_modules/@ponpoko-app/surface-sdk/protocol.mjs
var BROKER_CHANNEL = "ponpoko.surface.v1";
var READY_CONTROL = "ponpoko.surface.ready";
var HELLO_CONTROL = "ponpoko.host.hello";
var PALETTE_CONTROL = "ponpoko.host.palette";
var DROP_CONTROL = "ponpoko.host.drop";
var PROTOCOL_VERSION = 1;
var HOST_PLATFORM = "host.platform";
var HOST_WORK = "host.work";
var HOST_SURFACE = "host.surface";
var SURFACE_OPERATIONS = [
  "tool.file",
  "tool.paste",
  "backend.call",
  "backend.cancel",
  "log.write",
  "page.context.get",
  "page.context.set",
  "page.navigate"
];
var NAMESPACES = [HOST_PLATFORM, HOST_WORK, HOST_SURFACE];
var PLATFORM_OPERATIONS = [
  "research.search",
  "ai.request",
  "protocol.info",
  "providers.list",
  "attachments.pick",
  "attachments.read",
  "attachments.paste-image",
  "files.save",
  "files.write-text",
  "preferences.list",
  "settings.open",
  "link.open",
  "storage.get",
  "storage.set",
  "storage.remove"
];
var WORK_OPERATIONS = [
  "list",
  "get",
  "events.subscribe",
  "events.unsubscribe",
  "instruction.append",
  "pause",
  "resume",
  "stop"
];
var OPERATIONS = {
  [HOST_PLATFORM]: PLATFORM_OPERATIONS,
  [HOST_WORK]: WORK_OPERATIONS,
  [HOST_SURFACE]: SURFACE_OPERATIONS
};
function isNamespace(value) {
  return typeof value === "string" && NAMESPACES.includes(value);
}
function isOperation(namespace, operation) {
  return typeof operation === "string" && OPERATIONS[namespace].includes(operation);
}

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

// node_modules/@ponpoko-app/surface-sdk/wait.mjs
async function abortable(promise, signal, error) {
  if (!signal)
    return promise;
  let cancel;
  const aborted = new Promise((_, reject) => {
    cancel = () => reject(error());
    if (signal.aborted)
      cancel();
    else
      signal.addEventListener("abort", cancel, { once: true });
  });
  try {
    return await Promise.race([promise, aborted]);
  } finally {
    signal.removeEventListener("abort", cancel);
  }
}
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

// node_modules/@ponpoko-app/surface-sdk/task.mjs
var TASK_STATES = Object.freeze(["idle", "running", "stalled", "error", "cancelled"]);
var CANCELLED_CODES = new Set(["aborted", "cancelled", "canceled"]);
var STALLED_CODES = new Set(["stalled", "idle_timeout", "idle_timeout_exceeded"]);
var TIMEOUT_CODES = new Set(["timeout", "timed_out", "deadline_exceeded"]);
var UNKNOWN_CODES = new Set(["unknown_outcome"]);
var UNAVAILABLE_CODES = new Set([
  "host_unavailable",
  "backend_dead",
  "backend_stopped",
  "backend_restarted",
  "backend_unavailable"
]);
var TERMINAL_OK = new Set(["succeeded", "completed", "complete", "done", "ok"]);
var TERMINAL_FAILED = new Set(["failed", "error", "errored"]);
var TERMINAL_CANCELLED = new Set(["cancelled", "canceled"]);
// node_modules/@ponpoko-app/surface-sdk/theme.mjs
var colors = {
  "canvas": "canvas",
  "sunken": "sunken",
  "surface": "surface",
  "panel": "panel",
  "raised": "raised",
  "floating": "floating",
  "backdrop": "backdrop",
  "text": "text",
  "muted": "muted",
  "subtle": "subtle",
  "disabled": "disabled",
  "link": "link",
  "link-hover": "link-hover",
  "accent": "accent",
  "accent-secondary": "accent-secondary",
  "accent-hover": "accent-hover",
  "accent-active": "accent-active",
  "accent-soft": "accent-soft",
  "accent-border": "accent-border",
  "on-accent": "on-accent",
  "accent-secondary-soft": "accent-secondary-soft",
  "accent-secondary-border": "accent-secondary-border",
  "on-accent-secondary": "on-accent-secondary",
  "control-bg": "control-bg",
  "control-hover": "control-hover",
  "control-active": "control-active",
  "control-border": "control-border",
  "hover": "hover",
  "active": "active",
  "selection": "selection",
  "success": "success",
  "warning": "warning",
  "danger": "danger",
  "info": "info",
  "success-soft": "success-soft",
  "success-border": "success-border",
  "on-success": "on-success",
  "warning-soft": "warning-soft",
  "warning-border": "warning-border",
  "on-warning": "on-warning",
  "danger-soft": "danger-soft",
  "danger-border": "danger-border",
  "on-danger": "on-danger",
  "info-soft": "info-soft",
  "info-border": "info-border",
  "on-info": "on-info",
  "neutral": "neutral",
  "neutral-soft": "neutral-soft",
  "neutral-border": "neutral-border",
  "on-neutral": "on-neutral",
  "cat-1": "cat-1",
  "cat-2": "cat-2",
  "cat-3": "cat-3",
  "cat-4": "cat-4",
  "cat-5": "cat-5",
  "cat-6": "cat-6",
  "cat-7": "cat-7",
  "cat-8": "cat-8",
  "cat-1-soft": "cat-1-soft",
  "cat-2-soft": "cat-2-soft",
  "cat-3-soft": "cat-3-soft",
  "cat-4-soft": "cat-4-soft",
  "cat-5-soft": "cat-5-soft",
  "cat-6-soft": "cat-6-soft",
  "cat-7-soft": "cat-7-soft",
  "cat-8-soft": "cat-8-soft",
  "cat-1-border": "cat-1-border",
  "cat-2-border": "cat-2-border",
  "cat-3-border": "cat-3-border",
  "cat-4-border": "cat-4-border",
  "cat-5-border": "cat-5-border",
  "cat-6-border": "cat-6-border",
  "cat-7-border": "cat-7-border",
  "cat-8-border": "cat-8-border",
  "chart-grid": "chart-grid",
  "chart-axis": "chart-axis",
  "chart-tooltip-bg": "chart-tooltip-bg",
  "diff-add": "diff-add",
  "diff-add-soft": "diff-add-soft",
  "diff-del": "diff-del",
  "diff-del-soft": "diff-del-soft",
  "diff-change": "diff-change",
  "diff-change-soft": "diff-change-soft",
  "syntax-keyword": "syntax-keyword",
  "syntax-string": "syntax-string",
  "syntax-number": "syntax-number",
  "syntax-function": "syntax-function",
  "syntax-type": "syntax-type",
  "syntax-comment": "syntax-comment",
  "syntax-operator": "syntax-operator",
  "syntax-punctuation": "syntax-punctuation",
  "border": "border",
  "ring": "ring",
  "overlay": "overlay",
  "border-subtle": "border-subtle",
  "border-strong": "border-strong",
  "row-alt": "row-alt",
  "mark-bg": "mark-bg",
  "mark-fg": "mark-fg",
  "kbd-bg": "kbd-bg",
  "kbd-border": "kbd-border",
  "scrollbar-thumb": "scrollbar-thumb",
  "scrollbar-thumb-hover": "scrollbar-thumb-hover"
};
var type = { body: "size-body", ui: "size-ui", code: "size-code", font: "font", mono: "font-mono" };
function bindSurfaceTheme(client, root = document.documentElement) {
  const applied = new Set;
  function clear() {
    for (const property of applied)
      root.style.removeProperty(property);
    applied.clear();
    delete root.dataset.ppHostTheme;
  }
  function set(role, value) {
    if (typeof value !== "string" || !value.trim())
      return;
    const property = `--pp-host-${role}`;
    root.style.setProperty(property, value);
    applied.add(property);
  }
  const off = client.onPalette((_tokens, appearance) => {
    clear();
    root.dataset.ppHostTheme = appearance?.theme === "light" || appearance?.theme === "dark" ? appearance.theme : "dark";
    for (const [role, source] of Object.entries(colors)) {
      set(role, appearance?.colors?.[`--color-${source}`]);
    }
    for (const [source, role] of Object.entries(type))
      set(role, appearance?.typography?.[source]);
  });
  return () => {
    off();
    clear();
  };
}

// node_modules/@ponpoko-app/surface-sdk/storage.mjs
function createSurfaceStorage(host) {
  return {
    get(key, options) {
      return host.call("host.platform", "storage.get", { key }, options);
    },
    async set(key, value, options) {
      await host.call("host.platform", "storage.set", { key, value }, options);
    },
    async remove(key, options) {
      await host.call("host.platform", "storage.remove", { key }, options);
    },
    async getJson(key, fallback = null, options) {
      const raw = await host.call("host.platform", "storage.get", { key }, options);
      if (raw === null || raw === undefined)
        return fallback;
      return JSON.parse(raw);
    },
    async setJson(key, value, options) {
      const serialized = JSON.stringify(value);
      if (serialized === undefined)
        throw new TypeError("Value cannot be serialized to JSON.");
      await host.call("host.platform", "storage.set", { key, value: serialized }, options);
    }
  };
}

// node_modules/@ponpoko-app/surface-sdk/ui/index.mjs
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}
function errorMessage(error, fallback = "Unexpected error") {
  if (typeof error === "string")
    return error.trim() || fallback;
  if (error && typeof error === "object") {
    const message = typeof error.message === "string" ? error.message.trim() : "";
    if (message)
      return message;
    const code = typeof error.code === "string" ? error.code.trim() : "";
    if (code)
      return code;
  }
  return fallback;
}
function createToastManager(options = {}) {
  const maxVisible = Number.isFinite(options.maxVisible) && options.maxVisible > 0 ? Math.floor(options.maxVisible) : 3;
  const defaultDurationMs = Number.isFinite(options.defaultDurationMs) && options.defaultDurationMs >= 0 ? options.defaultDurationMs : 3200;
  const doc = options.document ?? (typeof document === "undefined" ? null : document);
  let root = options.root ?? null;
  const toasts = new Set;
  function ensureRoot() {
    if (root)
      return root;
    if (!doc || typeof doc.createElement !== "function")
      return null;
    root = doc.createElement("div");
    root.className = "pp-toast-stack";
    root.setAttribute("role", "status");
    root.setAttribute("aria-live", "polite");
    const mount = doc.body ?? doc.documentElement;
    if (!mount?.append)
      return null;
    mount.append(root);
    return root;
  }
  function dismiss(entry) {
    if (!toasts.has(entry))
      return;
    toasts.delete(entry);
    if (entry.timer)
      clearTimeout(entry.timer);
    entry.element?.remove?.();
  }
  function show(message, showOptions = {}) {
    const container = ensureRoot();
    if (!container || typeof doc?.createElement !== "function")
      return () => {};
    const element = doc.createElement("div");
    element.className = "pp-toast";
    const tone = typeof showOptions.tone === "string" ? showOptions.tone : "info";
    element.dataset.tone = tone;
    element.textContent = String(message ?? "");
    container.append(element);
    const durationMs = Number.isFinite(showOptions.durationMs) ? showOptions.durationMs : defaultDurationMs;
    const entry = { element, timer: null };
    toasts.add(entry);
    while (toasts.size > maxVisible)
      dismiss(toasts.values().next().value);
    if (durationMs > 0)
      entry.timer = setTimeout(() => dismiss(entry), durationMs);
    return () => dismiss(entry);
  }
  function clear() {
    for (const entry of [...toasts])
      dismiss(entry);
  }
  function dispose() {
    clear();
    root?.remove?.();
    root = null;
  }
  return { show, clear, dispose };
}
function openDialog(dialogEl, options = {}) {
  const { triggerEl } = options;
  const doc = dialogEl?.ownerDocument ?? (typeof document === "undefined" ? null : document);
  const view = doc?.defaultView ?? (typeof window === "undefined" ? null : window);
  let closed = false;
  function onBackdrop(event) {
    if (event.target === dialogEl || Boolean(event.target?.closest?.("[data-pp-modal-close], [data-dialog-close]"))) {
      close();
    }
  }
  function onKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault?.();
      close();
    }
  }
  function close() {
    if (closed)
      return;
    closed = true;
    dialogEl?.removeEventListener?.("click", onBackdrop);
    dialogEl?.removeEventListener?.("close", onNativeClose);
    view?.removeEventListener?.("keydown", onKeyDown);
    if (typeof dialogEl?.close === "function") {
      try {
        dialogEl.close();
      } catch {
        dialogEl.open = false;
      }
    } else if (dialogEl) {
      dialogEl.open = false;
      dialogEl.removeAttribute?.("open");
    }
    triggerEl?.focus?.();
  }
  function onNativeClose() {
    close();
  }
  if (typeof dialogEl?.showModal === "function") {
    try {
      dialogEl.showModal();
    } catch {
      dialogEl.open = true;
      dialogEl.setAttribute?.("open", "");
    }
  } else if (dialogEl) {
    dialogEl.open = true;
    dialogEl.setAttribute?.("open", "");
  }
  dialogEl?.addEventListener?.("click", onBackdrop);
  dialogEl?.addEventListener?.("close", onNativeClose);
  view?.addEventListener?.("keydown", onKeyDown);
  return { close };
}
var tooltipIdSeq = 0;
function initSurfaceTooltips(options = {}) {
  const root = options.root ?? (typeof document2 === "undefined" ? null : document2);
  if (!root || typeof root.addEventListener !== "function")
    return () => {};
  const document2 = root.ownerDocument ?? root;
  const view = document2.defaultView ?? globalThis.window;
  const configuredDelay = Number(options.delayMs);
  const delay = Number.isFinite(configuredDelay) && configuredDelay >= 0 ? configuredDelay : 150;
  let tooltip;
  let active;
  let pending;
  let usesPopover = false;
  let pointerActive = false;
  function textFor(element) {
    const explicit = element.getAttribute("data-pp-tooltip");
    if (explicit)
      return explicit;
    if (element.matches(".pp-truncate") && element.scrollWidth <= element.clientWidth)
      return "";
    return element.getAttribute("data-pp-title-backup") ?? element.getAttribute("title") ?? element.getAttribute("aria-description") ?? (element.matches(".pp-truncate") ? element.textContent?.trim() : "");
  }
  function anchorFor(event) {
    const target = event.target;
    const element = typeof target?.closest === "function" ? target.closest("[data-pp-tooltip], .pp-truncate") : null;
    return element && textFor(element) ? element : null;
  }
  function cancelPending() {
    if (pending)
      clearTimeout(pending.timer);
    pending = undefined;
  }
  function restoreTitle(element, title) {
    if (title !== null && title !== undefined)
      element.setAttribute("title", title);
    element.removeAttribute("data-pp-title-backup");
  }
  function hide() {
    cancelPending();
    if (!active)
      return;
    restoreTitle(active.element, active.title);
    if (active.describedByAdded) {
      const descriptions = (active.element.getAttribute("aria-describedby") ?? "").split(/\s+/).filter((token) => token && token !== tooltip.id);
      if (descriptions.length)
        active.element.setAttribute("aria-describedby", descriptions.join(" "));
      else
        active.element.removeAttribute("aria-describedby");
    }
    if (usesPopover) {
      try {
        tooltip.hidePopover();
      } catch {}
    } else {
      tooltip.hidden = true;
    }
    active = undefined;
  }
  function position(element) {
    if (!tooltip?.style || typeof element.getBoundingClientRect !== "function")
      return;
    const anchor = element.getBoundingClientRect();
    const bounds = tooltip.getBoundingClientRect?.() ?? {};
    const width = bounds.width || tooltip.offsetWidth || 0;
    const height = bounds.height || tooltip.offsetHeight || 0;
    const viewportWidth = view?.innerWidth ?? document2.documentElement?.clientWidth ?? 1024;
    const viewportHeight = view?.innerHeight ?? document2.documentElement?.clientHeight ?? 768;
    const left = Math.max(8, Math.min(viewportWidth - width - 8, anchor.left + (anchor.width - width) / 2));
    const preferred = anchor.top - height - 8;
    const top = preferred >= 8 ? preferred : anchor.bottom + 8;
    tooltip.style.left = `${Math.round(left)}px`;
    tooltip.style.top = `${Math.round(Math.max(8, Math.min(viewportHeight - height - 8, top)))}px`;
  }
  function show(element) {
    cancelPending();
    const text = textFor(element);
    if (!text)
      return hide();
    if (active?.element === element)
      return;
    hide();
    if (!tooltip) {
      if (typeof document2.createElement !== "function")
        return;
      tooltip = document2.createElement("div");
      tooltip.id = `pp-tooltip-${++tooltipIdSeq}`;
      tooltip.className = "pp-tooltip";
      tooltip.setAttribute("role", "tooltip");
      usesPopover = typeof tooltip.showPopover === "function" && typeof tooltip.hidePopover === "function";
      if (usesPopover)
        tooltip.setAttribute("popover", "manual");
      else
        tooltip.hidden = true;
      const mount = document2.body ?? document2.documentElement ?? (root === document2 ? null : root);
      if (!mount?.append)
        return;
      mount.append(tooltip);
    }
    tooltip.textContent = text;
    const title = element.getAttribute("title");
    if (title !== null && title !== undefined) {
      element.setAttribute("data-pp-title-backup", title);
      element.removeAttribute("title");
    }
    const descriptions = new Set((element.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean));
    const describedByAdded = !descriptions.has(tooltip.id);
    descriptions.add(tooltip.id);
    element.setAttribute("aria-describedby", [...descriptions].join(" "));
    active = { element, title, describedByAdded };
    if (usesPopover)
      tooltip.showPopover();
    else
      tooltip.hidden = false;
    position(element);
  }
  function schedule(element) {
    if (active?.element === element)
      return;
    cancelPending();
    pending = { element, timer: setTimeout(() => show(element), delay) };
  }
  function onPointerOver(event) {
    const element = anchorFor(event);
    if (element && !element.contains?.(event.relatedTarget))
      schedule(element);
  }
  function onPointerOut(event) {
    const element = event.target?.closest?.("[data-pp-tooltip], .pp-truncate");
    if (!element || element.contains?.(event.relatedTarget))
      return;
    if (pending?.element === element)
      cancelPending();
    if (active?.element === element)
      hide();
  }
  function onFocusIn(event) {
    const element = anchorFor(event);
    if (!element || pointerActive)
      return;
    show(element);
  }
  function onFocusOut(event) {
    const element = event.target?.closest?.("[data-pp-tooltip], .pp-truncate");
    if (!element || element.contains?.(event.relatedTarget))
      return;
    if (pending?.element === element)
      cancelPending();
    if (active?.element === element)
      hide();
  }
  function onKeyDown(event) {
    if (event.key === "Escape")
      hide();
  }
  function onDismiss() {
    hide();
  }
  function onPointerDown() {
    pointerActive = true;
  }
  function onModalityKeyDown() {
    pointerActive = false;
  }
  root.addEventListener("pointerover", onPointerOver);
  root.addEventListener("pointerout", onPointerOut);
  root.addEventListener("focusin", onFocusIn);
  root.addEventListener("focusout", onFocusOut);
  root.addEventListener("keydown", onKeyDown);
  root.addEventListener("pointerdown", onDismiss);
  root.addEventListener("pointerdown", onPointerDown, true);
  root.addEventListener("keydown", onModalityKeyDown, true);
  root.addEventListener("scroll", onDismiss, true);
  return () => {
    hide();
    root.removeEventListener("pointerover", onPointerOver);
    root.removeEventListener("pointerout", onPointerOut);
    root.removeEventListener("focusin", onFocusIn);
    root.removeEventListener("focusout", onFocusOut);
    root.removeEventListener("keydown", onKeyDown);
    root.removeEventListener("pointerdown", onDismiss);
    root.removeEventListener("pointerdown", onPointerDown, true);
    root.removeEventListener("keydown", onModalityKeyDown, true);
    root.removeEventListener("scroll", onDismiss, true);
    tooltip?.remove();
    tooltip = undefined;
  };
}
function bindAppLayout(root, options = {}) {
  const doc = root?.nodeType === 9 ? root : root?.ownerDocument ?? (typeof document === "undefined" ? null : document);
  const view = doc?.defaultView ?? (typeof window === "undefined" ? null : window);
  const scope = root ?? doc;
  const app = scope?.matches?.(".pp-app") ? scope : scope?.querySelector?.(".pp-app") ?? null;
  const cleanups = [];
  const narrowMedia = typeof view?.matchMedia === "function" ? view.matchMedia("(max-width: 1040px)") : null;
  let isNarrow = narrowMedia?.matches === true;
  const state = {
    sidebar: app?.dataset?.ppSidebarCollapsed === "true",
    inspector: app?.dataset?.ppInspectorCollapsed === "true",
    drawer: app?.dataset?.ppDrawerOpen === "true"
  };
  const desktop = { sidebar: state.sidebar, inspector: state.inspector };
  if (isNarrow) {
    state.sidebar = true;
    state.inspector = true;
  }
  let scrimEl = null;
  function syncScrim() {
    if (!app || typeof doc?.createElement !== "function")
      return;
    const showScrim = isNarrow && (!state.sidebar || !state.inspector);
    if (showScrim && !scrimEl) {
      scrimEl = doc.createElement("div");
      scrimEl.className = "pp-drawer-scrim";
      scrimEl.addEventListener?.("click", () => {
        state.sidebar = true;
        state.inspector = true;
        apply();
      });
      app.append?.(scrimEl);
    } else if (!showScrim && scrimEl) {
      scrimEl.remove?.();
      scrimEl = null;
    }
  }
  function apply() {
    if (!app?.dataset)
      return;
    app.dataset.ppSidebarCollapsed = state.sidebar ? "true" : "false";
    app.dataset.ppInspectorCollapsed = state.inspector ? "true" : "false";
    app.dataset.ppDrawerOpen = state.drawer ? "true" : "false";
    for (const button of scope?.querySelectorAll?.("[data-pp-toggle='sidebar']") ?? []) {
      button.setAttribute("aria-expanded", state.sidebar ? "false" : "true");
    }
    for (const button of scope?.querySelectorAll?.("[data-pp-toggle='inspector']") ?? []) {
      button.setAttribute("aria-expanded", state.inspector ? "false" : "true");
    }
    for (const button of scope?.querySelectorAll?.("[data-pp-toggle='drawer']") ?? []) {
      button.setAttribute("aria-expanded", state.drawer ? "true" : "false");
    }
    syncScrim();
  }
  function toggleSidebar(force) {
    state.sidebar = typeof force === "boolean" ? force : !state.sidebar;
    if (isNarrow && !state.sidebar)
      state.inspector = true;
    if (!isNarrow)
      desktop.sidebar = state.sidebar;
    apply();
    return state.sidebar;
  }
  function toggleInspector(force) {
    state.inspector = typeof force === "boolean" ? force : !state.inspector;
    if (isNarrow && !state.inspector)
      state.sidebar = true;
    if (!isNarrow)
      desktop.inspector = state.inspector;
    apply();
    return state.inspector;
  }
  function toggleDrawer(force) {
    state.drawer = typeof force === "boolean" ? force : !state.drawer;
    apply();
    return state.drawer;
  }
  let openDialogHandle = null;
  function openModal(target) {
    const dialog = typeof target === "string" ? scope?.querySelector?.(target) ?? doc?.querySelector?.(target) : target ?? scope?.querySelector?.("dialog.pp-dialog") ?? doc?.querySelector?.("dialog.pp-dialog");
    if (!dialog)
      return null;
    openDialogHandle?.close?.();
    openDialogHandle = openDialog(dialog, { triggerEl: options.triggerEl ?? null });
    return openDialogHandle;
  }
  function closeModal() {
    openDialogHandle?.close?.();
    openDialogHandle = null;
  }
  function onClick(event) {
    const target = event.target;
    if (typeof target?.closest !== "function")
      return;
    const toggle = target.closest("[data-pp-toggle]");
    if (toggle) {
      const kind = toggle.getAttribute("data-pp-toggle");
      if (kind === "sidebar") {
        toggleSidebar();
        return;
      }
      if (kind === "inspector") {
        toggleInspector();
        return;
      }
      if (kind === "drawer") {
        toggleDrawer();
        return;
      }
    }
    const opener = target.closest("[data-pp-modal-open]");
    if (opener) {
      const selector = opener.getAttribute("data-pp-modal-open");
      openModal(selector && selector !== "true" ? selector : undefined);
      return;
    }
    if (target.closest("[data-pp-modal-close]"))
      closeModal();
  }
  function isEditableTarget(target) {
    const tag = typeof target?.tagName === "string" ? target.tagName.toUpperCase() : "";
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable === true;
  }
  function onKeyDown(event) {
    if (!app)
      return;
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey)
      return;
    if (isEditableTarget(event.target))
      return;
    const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
    if (key === "b") {
      event.preventDefault?.();
      toggleSidebar();
    } else if (key === "i") {
      event.preventDefault?.();
      toggleInspector();
    }
  }
  scope?.addEventListener?.("click", onClick);
  cleanups.push(() => scope?.removeEventListener?.("click", onClick));
  if (app) {
    view?.addEventListener?.("keydown", onKeyDown);
    cleanups.push(() => view?.removeEventListener?.("keydown", onKeyDown));
  }
  if (narrowMedia) {
    const onMediaChange = (event) => {
      const nextNarrow = Boolean(event?.matches);
      if (nextNarrow === isNarrow)
        return;
      if (nextNarrow) {
        desktop.sidebar = state.sidebar;
        desktop.inspector = state.inspector;
        isNarrow = true;
        state.sidebar = true;
        state.inspector = true;
      } else {
        isNarrow = false;
        state.sidebar = desktop.sidebar;
        state.inspector = desktop.inspector;
      }
      apply();
    };
    if (typeof narrowMedia.addEventListener === "function") {
      narrowMedia.addEventListener("change", onMediaChange);
      cleanups.push(() => narrowMedia.removeEventListener("change", onMediaChange));
    } else if (typeof narrowMedia.addListener === "function") {
      narrowMedia.addListener(onMediaChange);
      cleanups.push(() => narrowMedia.removeListener(onMediaChange));
    }
  }
  const cleanupTooltips = initSurfaceTooltips({ root: doc ?? undefined });
  cleanups.push(cleanupTooltips);
  cleanups.push(() => {
    scrimEl?.remove?.();
    scrimEl = null;
  });
  apply();
  return {
    toggleSidebar,
    toggleInspector,
    toggleDrawer,
    openModal,
    closeModal,
    isSidebarCollapsed: () => state.sidebar,
    isInspectorCollapsed: () => state.inspector,
    isDrawerOpen: () => state.drawer,
    dispose() {
      closeModal();
      for (const cleanup of cleanups.splice(0)) {
        try {
          cleanup();
        } catch {}
      }
    }
  };
}

// node_modules/@ponpoko-app/surface-sdk/mount.mjs
var FALLBACK_CODES = new Set(["stale_view", "host_unavailable"]);
function createLocalStorageAdapter(prefix = "pp-surface:") {
  const memory = new Map;
  const keyOf = (key) => `${prefix}${key}`;
  function read(key) {
    try {
      const raw = globalThis.localStorage?.getItem(keyOf(key));
      if (typeof raw === "string")
        return raw;
    } catch {}
    return memory.has(key) ? memory.get(key) : null;
  }
  function write(key, value) {
    memory.set(key, value);
    try {
      globalThis.localStorage?.setItem(keyOf(key), value);
    } catch {}
  }
  function drop(key) {
    memory.delete(key);
    try {
      globalThis.localStorage?.removeItem(keyOf(key));
    } catch {}
  }
  return {
    async get(key) {
      return read(key);
    },
    async set(key, value) {
      write(key, String(value));
    },
    async remove(key) {
      drop(key);
    },
    async getJson(key, fallback = null) {
      const raw = read(key);
      if (raw === null || raw === undefined)
        return fallback;
      return JSON.parse(raw);
    },
    async setJson(key, value) {
      const serialized = JSON.stringify(value);
      if (serialized === undefined)
        throw new TypeError("Value cannot be serialized to JSON.");
      write(key, serialized);
    }
  };
}
async function mountSurface(setup, options = {}) {
  const view = options.window ?? globalThis.window;
  const doc = options.document ?? view?.document ?? globalThis.document;
  const root = options.root ?? doc?.documentElement ?? null;
  const banner = options.banner ?? doc?.getElementById?.("host-banner") ?? null;
  const controller = new AbortController;
  const cleanups = [];
  let disposed = false;
  function showBanner(message) {
    const text = message == null ? "" : String(message);
    if (!banner)
      return;
    banner.textContent = text;
    banner.hidden = false;
  }
  function clearBanner() {
    if (!banner)
      return;
    banner.textContent = "";
    banner.hidden = true;
  }
  function markReady(state = "true") {
    if (root?.dataset)
      root.dataset.ppReady = state;
  }
  function onError(event) {
    showBanner(event?.message || "Unexpected error while running this surface.");
    markReady("error");
  }
  function onRejection(event) {
    showBanner(errorMessage(event?.reason, "Unexpected error while running this surface."));
    markReady("error");
  }
  view?.addEventListener?.("error", onError);
  view?.addEventListener?.("unhandledrejection", onRejection);
  cleanups.push(() => {
    view?.removeEventListener?.("error", onError);
    view?.removeEventListener?.("unhandledrejection", onRejection);
  });
  const layout = bindAppLayout(doc ?? undefined);
  cleanups.push(() => layout.dispose());
  let host = null;
  let storage = null;
  let unbindTheme = null;
  try {
    host = createSurfaceClient(options.clientOptions);
    unbindTheme = bindSurfaceTheme(host, root ?? undefined);
    storage = createSurfaceStorage(host);
  } catch (error) {
    try {
      unbindTheme?.();
    } catch {}
    try {
      host?.dispose?.();
    } catch {}
    unbindTheme = null;
    host = null;
    if (error instanceof HostError && FALLBACK_CODES.has(error.code)) {
      storage = createLocalStorageAdapter(options.storagePrefix);
    } else {
      throw error;
    }
  }
  function dispose() {
    if (disposed)
      return;
    disposed = true;
    controller.abort();
    for (const cleanup of cleanups.splice(0)) {
      try {
        cleanup();
      } catch {}
    }
    try {
      unbindTheme?.();
    } catch {}
    try {
      host?.dispose?.();
    } catch {}
  }
  view?.addEventListener?.("pagehide", dispose, { once: true });
  const handle = {
    host,
    storage,
    layout,
    showBanner,
    clearBanner,
    markReady,
    signal: controller.signal,
    dispose
  };
  try {
    await setup({ host, storage, layout, showBanner, clearBanner, signal: controller.signal });
  } catch (error) {
    showBanner(errorMessage(error, "This surface could not start."));
    markReady("error");
    return handle;
  }
  if (host) {
    try {
      await host.ready();
      markReady("true");
    } catch (error) {
      showBanner(errorMessage(error, "Ponpoko could not connect to this surface."));
      markReady("error");
    }
  } else {
    markReady("true");
  }
  return handle;
}
// node_modules/@ponpoko-app/surface-sdk/ai-helpers.mjs
var IDLE = new AbortController().signal;
// node_modules/@ponpoko-app/surface-sdk/surface.mjs
var BACKEND_EVENT_TYPES = Object.freeze(["backend.notification", "backend.restarted", "backend.stopped", "backend.dead"]);
var BACKEND_EVENTS = new Set(BACKEND_EVENT_TYPES);
var BACKEND_CANCEL = "host.surface.backend.cancel";
var CONTEXT_CONTROL = "ponpoko.host.context";
var HANDOFF_CONTROL = "ponpoko.host.handoff";
var PAGE_OPERATIONS = new Set(["page.context.get", "page.context.set", "page.navigate"]);
function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function newRequestId() {
  return globalThis.crypto?.randomUUID?.() ?? `sdk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

class HostError extends Error {
  constructor(code, message, { retryable = false, request_id, cursor, snapshot, cloud_request_id, retry } = {}) {
    super(message);
    this.name = "HostError";
    Object.assign(this, { code, retryable, request_id, cursor, snapshot, cloud_request_id, retry });
  }
}
function checkHost(hello, { ai = false } = {}) {
  if (hello?.protocol !== PROTOCOL_VERSION)
    throw new HostError("protocol_mismatch", "The running Host uses a different surface protocol.");
  if (ai && (hello.contracts?.ai?.version !== CONTRACT.version || hello.contracts?.ai?.schema_sha256 !== CONTRACT.schema_sha256)) {
    throw new HostError("ai_contract_mismatch", "Use the SDK matching the running Host AI contract.");
  }
  return { protocol: PROTOCOL_VERSION, ai: ai ? CONTRACT : null, paid_requests: 0, inference: "unmeasured" };
}
function parentTransport(frame = globalThis.window) {
  if (!frame || frame.parent === frame)
    throw new HostError("host_unavailable", "Open the installed surface inside Ponpoko.");
  return {
    post: (value) => frame.parent.postMessage(value, "*"),
    subscribe(handler) {
      const listener = (event) => {
        if (event.source === frame.parent)
          handler(event.data);
      };
      frame.addEventListener("message", listener);
      return () => frame.removeEventListener("message", listener);
    }
  };
}
var PICK_MODES = Object.freeze({
  folder: Object.freeze({ mode: "open", directory: true }),
  file: Object.freeze({ mode: "open", directory: false }),
  save: Object.freeze({ mode: "save", directory: false })
});
function pickPayload(options, fallback) {
  const source = options && typeof options === "object" && !Array.isArray(options) ? options : {};
  const requested = typeof source.mode === "string" ? source.mode : fallback;
  let normalized;
  if (requested === "open") {
    normalized = {
      mode: "open",
      directory: typeof source.directory === "boolean" ? source.directory : fallback === "folder"
    };
  } else if (PICK_MODES[requested]) {
    normalized = PICK_MODES[requested];
  } else {
    normalized = PICK_MODES[fallback];
  }
  const { mode: _mode, directory: _directory, ...rest } = source;
  if ((typeof rest.defaultPath !== "string" || !rest.defaultPath.trim()) && typeof rest.name === "string" && rest.name.trim()) {
    rest.defaultPath = rest.name.trim();
  }
  return { ...rest, ...normalized };
}
var READS = new Set([
  "host.platform.protocol.info",
  "host.platform.preferences.list",
  "host.platform.providers.list",
  "host.work.list",
  "host.work.get",
  "host.work.events.subscribe",
  "host.work.events.unsubscribe",
  "host.platform.storage.get",
  "host.surface.page.context.get"
]);
function createSurfaceClient({ view = new URLSearchParams(globalThis.location ? globalThis.location.search : "").get("view"), transport, timeoutMs = 65000 } = {}) {
  if (typeof view !== "string" || !view.trim())
    throw new HostError("stale_view", "The surface URL has no Host view token.");
  if (!Number.isFinite(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647)
    throw new HostError("invalid_input", "timeoutMs must fit a positive timer duration.");
  transport ??= parentTransport();
  const pending = new Map;
  const palettes = new Set;
  const drops = new Set;
  const pageContexts = new Set;
  const pageHandoffs = new Set;
  const events = new Set;
  const backendEvents = new Set;
  const lifetime = new AbortController;
  let hello = null;
  let palette = null;
  let appearance;
  let lastHandoff = null;
  let unsubscribe;
  let waiting = null;
  function finishReady(error) {
    if (!waiting)
      return;
    clearTimeout(waiting.timer);
    clearInterval(waiting.repeat);
    if (error)
      waiting.reject(error);
    else
      waiting.resolve(hello);
    waiting = null;
  }
  function ready() {
    if (lifetime.signal.aborted)
      return Promise.reject(new HostError("host_unavailable", "This surface client was disposed."));
    if (hello)
      return Promise.resolve(hello);
    if (waiting)
      return waiting.promise;
    let resolve, reject;
    const promise = new Promise((yes, no) => {
      resolve = yes;
      reject = no;
    });
    function announce() {
      try {
        transport.post({ channel: BROKER_CHANNEL, view, control: READY_CONTROL });
      } catch (error) {
        finishReady(new HostError("host_unavailable", String(error)));
      }
    }
    const timer = setTimeout(() => finishReady(new HostError("host_unavailable", "The Host did not complete the handshake.", { retryable: true })), Math.min(timeoutMs, 6000));
    waiting = { promise, resolve, reject, timer, repeat: setInterval(announce, 250) };
    try {
      unsubscribe ??= transport.subscribe(receive);
      announce();
    } catch (error) {
      finishReady(new HostError("host_unavailable", String(error)));
    }
    return promise;
  }
  function receive(message) {
    if (lifetime.signal.aborted || !message || message.channel !== BROKER_CHANNEL || message.view !== view)
      return;
    if (message.control === HELLO_CONTROL) {
      try {
        checkHost(message);
        hello = message;
        finishReady();
      } catch (error) {
        finishReady(error);
      }
    } else if (message.control === PALETTE_CONTROL && message.tokens && typeof message.tokens === "object") {
      palette = Object.fromEntries(Object.entries(message.tokens).filter(([, value]) => typeof value === "string"));
      appearance = message.appearance;
      for (const handler of palettes)
        handler(palette, appearance);
    } else if (message.control === DROP_CONTROL && Array.isArray(message.paths)) {
      const paths = message.paths.filter((path) => typeof path === "string" && path);
      for (const handler of drops)
        handler(paths);
    } else if (message.control === CONTEXT_CONTROL && isPlainObject(message.context)) {
      const context = { ...message.context };
      for (const handler of pageContexts)
        handler(context);
    } else if (message.control === HANDOFF_CONTROL) {
      const pageId = typeof message.page_id === "string" && message.page_id ? message.page_id : typeof message.pageId === "string" && message.pageId ? message.pageId : typeof message.handoff?.page_id === "string" && message.handoff.page_id ? message.handoff.page_id : typeof message.handoff?.pageId === "string" && message.handoff.pageId ? message.handoff.pageId : null;
      if (pageId) {
        const rawParams = message.params !== undefined ? message.params : message.handoff?.params;
        const params = isPlainObject(rawParams) ? { ...rawParams } : {};
        lastHandoff = { pageId, params };
        for (const handler of pageHandoffs)
          handler({ pageId, params: { ...params } });
      }
    } else if (typeof message.request_id === "string" && typeof message.ok === "boolean") {
      const held = pending.get(message.request_id);
      if (!held)
        return;
      held.release();
      if (message.ok)
        held.resolve(message.result);
      else if (held.needsConfirmation && message.error?.code === "host_unavailable")
        held.abandon("host_unavailable", message.error.message || "The Host did not confirm the response.");
      else
        held.reject(new HostError(message.error?.code ?? "host_unavailable", message.error?.message ?? "Host request failed.", { ...message.error, request_id: held.identity }));
    } else if (typeof message.event_id === "string" && Number.isSafeInteger(message.seq) && message.type === "providers-changed") {
      for (const handler of events)
        handler(message);
    } else if (typeof message.event_id === "string" && Number.isSafeInteger(message.seq) && BACKEND_EVENTS.has(message.type)) {
      const event = backendEvent(message);
      if (event)
        for (const handler of backendEvents)
          handler(event);
    }
  }
  function backendEvent(message) {
    const base = { event_id: message.event_id, seq: message.seq, timestamp: message.timestamp };
    if (message.type === "backend.notification") {
      const method = typeof message.method === "string" ? message.method : message.payload?.method;
      if (typeof method !== "string" || !method)
        return null;
      const params = message.method !== undefined ? message.params : message.payload?.params;
      return { kind: "notification", method, params, ...base };
    }
    const event = message.event ?? message.payload?.event ?? message.type.slice("backend.".length);
    if (event !== "restarted" && event !== "stopped" && event !== "dead")
      return null;
    const state = message.state ?? message.payload?.state;
    const pid = message.pid ?? message.payload?.pid;
    const reason = message.reason ?? message.payload?.reason;
    return { kind: "lifecycle", event, state, pid, reason, ...base };
  }
  async function call(namespace, operation, payload = {}, { signal, timeoutMs: waitMs, requestId, onAbort } = {}) {
    const knownOperation = isOperation(namespace, operation) || namespace === "host.surface" && PAGE_OPERATIONS.has(operation);
    if (!isNamespace(namespace) || !knownOperation)
      throw new HostError("unknown_operation", "This operation is not in the SDK contract.");
    if (!payload || typeof payload !== "object" || Array.isArray(payload))
      throw new HostError("invalid_input", "Payload must be an object.");
    const cancelled = () => new HostError("aborted", "The request was cancelled.");
    if (signal?.aborted)
      throw cancelled();
    const host = await abortable(ready(), signal, cancelled);
    if (lifetime.signal.aborted)
      throw new HostError("host_unavailable", "This surface client was disposed.");
    if (signal?.aborted)
      throw cancelled();
    const door = `${namespace}.${operation}`;
    if (host.doors && !host.doors.includes(door))
      throw new HostError("unknown_operation", `The running Host does not offer ${door}.`);
    const request_id = requestId ?? newRequestId();
    const ai = door === "host.platform.ai.request";
    const identity = ai ? payload.input?.request_id ?? payload.request_id ?? request_id : request_id;
    const uncertain = !(READS.has(door) || ai && !uncertainAiOperation(payload.operation));
    const needsConfirmation = ai || door === "host.platform.storage.set" || door === "host.platform.storage.remove";
    return new Promise((resolve, reject) => {
      function release() {
        clearTimeout(timer);
        signal?.removeEventListener("abort", cancel);
        pending.delete(request_id);
      }
      function abandon(code, message) {
        release();
        reject(new HostError(uncertain ? "unknown_outcome" : code, uncertain ? `${message} Inspect the original request before repeating.` : message, {
          request_id: identity,
          retryable: !uncertain && code === "host_unavailable"
        }));
      }
      function cancel() {
        onAbort?.();
        abandon("aborted", "The SDK stopped waiting for the Host response.");
      }
      const timer = setTimeout(() => abandon("host_unavailable", "The Host response was not confirmed."), waitMs ?? timeoutMs);
      pending.set(request_id, { resolve, reject, release, abandon, identity, needsConfirmation });
      signal?.addEventListener("abort", cancel, { once: true });
      try {
        transport.post({ channel: BROKER_CHANNEL, view, request_id, namespace, operation, payload });
      } catch {
        abandon("host_unavailable", "The request could not reach the Host.");
      }
    });
  }
  const checkCompatibility = async (options) => checkHost(await ready(), options);
  const ai = createHostAi(async (payload, options) => {
    const cancelled = () => new HostError("aborted", "The request was cancelled.");
    if (options?.signal?.aborted)
      throw cancelled();
    await abortable(checkCompatibility({ ai: payload.operation !== "contract" }), options?.signal, cancelled);
    return call("host.platform", "ai.request", payload, options);
  });
  function followSignal(signal) {
    return signal ? AbortSignal.any([signal, lifetime.signal]) : lifetime.signal;
  }
  async function* workEvents(work_id, { after = 0, signal, intervalMs = 750 } = {}) {
    signal = followSignal(signal);
    while (!signal.aborted) {
      const page = await call("host.work", "events.subscribe", { work_id, after }, { signal });
      after = page.cursor;
      yield page;
      if (page.exhausted)
        await delay(intervalMs, signal);
    }
  }
  async function* inferenceEvents(requestId, { after = 0, signal, intervalMs = 500 } = {}) {
    signal = followSignal(signal);
    while (!signal.aborted) {
      const receipt = await ai.status(requestId, { signal });
      if (!receipt.found)
        throw new HostError("not_found", "This surface has no inference receipt with that ID.", { request_id: requestId });
      const page = await ai.events(requestId, after, { signal });
      after = page.cursor;
      for (const event of page.events)
        yield event;
      if (page.events.length === 128)
        continue;
      if (receipt.status !== "running")
        return receipt;
      await delay(intervalMs, signal);
    }
  }
  function cancelBackend(requestId) {
    try {
      transport.post({ channel: BROKER_CHANNEL, view, request_id: newRequestId(), namespace: "host.surface", operation: "backend.cancel", payload: { request_id: requestId } });
    } catch {}
  }
  function backendCall(method, params = {}, { signal, timeoutMs: backendTimeoutMs, idleTimeoutMs } = {}) {
    const payload = { method, params };
    if (Number.isFinite(backendTimeoutMs) && backendTimeoutMs > 0)
      payload.timeout_ms = backendTimeoutMs;
    if (Number.isFinite(idleTimeoutMs) && idleTimeoutMs > 0)
      payload.idle_timeout_ms = idleTimeoutMs;
    const request_id = newRequestId();
    const extended = Math.max(Number.isFinite(backendTimeoutMs) && backendTimeoutMs > 0 ? backendTimeoutMs + 5000 : 0, Number.isFinite(idleTimeoutMs) && idleTimeoutMs > 0 ? idleTimeoutMs + 5000 : 0);
    const waitMs = Math.min(2147483647, Math.max(timeoutMs, extended));
    return call("host.surface", "backend.call", payload, {
      signal,
      timeoutMs: waitMs,
      requestId: request_id,
      onAbort: () => {
        if (hello?.doors?.includes(BACKEND_CANCEL))
          cancelBackend(request_id);
      }
    });
  }
  async function pick(kind, options, callOptions) {
    const result = await call("host.surface", "tool.file", pickPayload(options, kind), callOptions);
    const path = typeof result?.path === "string" && result.path ? result.path : null;
    return { path, canceled: path === null };
  }
  const pages = Object.freeze({
    async getContext(callOptions) {
      const result = await call("host.surface", "page.context.get", {}, callOptions);
      return {
        context: isPlainObject(result?.context) ? result.context : {},
        pageId: typeof result?.pageId === "string" && result.pageId ? result.pageId : null,
        params: isPlainObject(result?.params) ? result.params : null
      };
    },
    async setContext(patch, options = {}, callOptions) {
      if (!isPlainObject(patch))
        throw new HostError("invalid_input", "Context patch must be a plain object.");
      const payload = options?.replace !== undefined ? { patch, replace: Boolean(options.replace) } : { patch };
      const requestOptions = callOptions ?? (isPlainObject(options) ? { signal: options.signal, timeoutMs: options.timeoutMs } : undefined);
      const result = await call("host.surface", "page.context.set", payload, requestOptions);
      return isPlainObject(result) ? result : {};
    },
    async navigate(pageId, params, callOptions) {
      if (typeof pageId !== "string" || !pageId.trim())
        throw new HostError("invalid_input", "pageId must be a non-empty string.");
      if (params !== undefined && !isPlainObject(params))
        throw new HostError("invalid_input", "Navigation params must be a plain object.");
      const target = pageId.trim();
      const payload = params === undefined ? { pageId: target } : { pageId: target, params };
      const result = await call("host.surface", "page.navigate", payload, callOptions);
      return {
        ok: Boolean(result?.ok),
        pageId: typeof result?.pageId === "string" && result.pageId ? result.pageId : target
      };
    },
    onContextChange(handler) {
      pageContexts.add(handler);
      return () => pageContexts.delete(handler);
    },
    onHandoff(handler) {
      pageHandoffs.add(handler);
      if (lastHandoff)
        handler({ pageId: lastHandoff.pageId, params: { ...lastHandoff.params } });
      return () => pageHandoffs.delete(handler);
    }
  });
  return Object.freeze({
    ready,
    call,
    ai,
    pages,
    workEvents,
    inferenceEvents,
    pickFile: (options, callOptions) => pick("file", options, callOptions),
    pickFolder: (options, callOptions) => pick("folder", options, callOptions),
    saveFile: (options, callOptions) => pick("save", options, callOptions),
    research: Object.freeze({ search: (input, options) => call("host.platform", "research.search", input, options) }),
    backend: (method, params = {}, options = {}) => backendCall(method, params, options),
    checkCompatibility,
    onPalette(handler) {
      palettes.add(handler);
      if (palette)
        handler(palette, appearance);
      return () => palettes.delete(handler);
    },
    onDrop(handler) {
      drops.add(handler);
      return () => drops.delete(handler);
    },
    onEvent(handler) {
      events.add(handler);
      return () => events.delete(handler);
    },
    onBackendEvent(handler) {
      backendEvents.add(handler);
      return () => backendEvents.delete(handler);
    },
    dispose() {
      lifetime.abort();
      unsubscribe?.();
      unsubscribe = undefined;
      finishReady(new HostError("host_unavailable", "Surface closed during handshake."));
      for (const held of pending.values())
        held.abandon("host_unavailable", "Surface closed before the Host response was confirmed.");
      palettes.clear();
      drops.clear();
      pageContexts.clear();
      pageHandoffs.clear();
      events.clear();
      backendEvents.clear();
      hello = null;
      palette = null;
      lastHandoff = null;
    }
  });
}

// src/api.ts
var LIST_KEYS = ["sites", "profiles", "runs", "pages", "findings", "scenarios", "checklists", "reports"];
function ensureLiveState(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("backend ไม่ตอบกลับข้อมูลสถานะ (คำตอบว่าง)");
  }
  const data = raw;
  const missing = LIST_KEYS.filter((key) => !Array.isArray(data[key]));
  if (missing.length > 0) {
    throw new Error(`ข้อมูลจาก backend ไม่ครบ (ขาด ${missing.join(", ")})`);
  }
  return {
    ...data,
    settings: { safeMode: true, ...data.settings ?? {} },
    activeRunId: typeof data.activeRunId === "string" ? data.activeRunId : null,
    remoteSessions: Array.isArray(data.remoteSessions) ? data.remoteSessions : [],
    engine: data.engine,
    loadError: typeof data.loadError === "string" ? data.loadError : null
  };
}
function createApi(host) {
  const call = (method, params) => host.backend(method, params);
  const state = async (method, params) => ensureLiveState(await call(method, params));
  const stateful = async (method, params) => {
    const res = await call(method, params) ?? {};
    return { ...res, state: ensureLiveState(res.state) };
  };
  return {
    load: async () => ensureLiveState(await call("state.load")),
    pageDetail: async (pageId, shot) => {
      const res = await call("page.detail", { pageId, shot });
      return { page: res?.page ?? null, html: res?.html ?? "", image: res?.image ?? null };
    },
    checkSession: (profileId) => call("profile.session.check", { profileId }),
    browserStatus: () => call("browser.status"),
    saveSite: (p) => state("site.save", p),
    deleteSite: (siteId) => state("site.delete", { siteId }),
    saveProfile: (p) => state("profile.save", p),
    deleteProfile: (profileId) => state("profile.delete", { profileId }),
    openLogin: (profileId, url) => stateful("profile.login.open", { profileId, url }),
    markLogin: (profileId, action) => state("profile.login.mark", { profileId, action }),
    startRun: (p) => stateful("run.start", p),
    pause: (runId) => call("run.pause", { runId }),
    resume: (runId) => call("run.resume", { runId }),
    stop: (runId) => call("run.stop", { runId }),
    deleteRun: (runId) => state("run.delete", { runId }),
    live: (runId) => stateful("run.live", { runId }),
    ignoreFinding: (findingId) => state("finding.ignore", { findingId }),
    parseScenario: (prompt) => stateful("scenario.parse", { prompt }),
    runScenario: (scenarioId, baseUrl, safeMode) => stateful("scenario.run", { scenarioId, baseUrl, safeMode }),
    deleteScenario: (scenarioId) => state("scenario.delete", { scenarioId }),
    importChecklist: (name, text) => stateful("checklist.import", { name, text }),
    importChecklistFile: (path) => stateful("checklist.import.file", { path }),
    evaluateChecklist: (runId) => state("checklist.evaluate", { runId }),
    generateReport: (runId, format) => stateful("report.generate", { runId, format }),
    summarize: (runId, style) => call("qa.summarize", { runId, style })
  };
}

// src/model.ts
var SEVERITY_ORDER = ["critical", "high", "medium", "low"];
var SEVERITY_LABEL = {
  critical: "วิกฤต",
  high: "สูง",
  medium: "กลาง",
  low: "ต่ำ"
};
var SEVERITY_PENALTY = {
  critical: 25,
  high: 12,
  medium: 6,
  low: 2
};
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
function formatMs(ms) {
  if (!Number.isFinite(ms) || ms < 0)
    return "—";
  if (ms < 1000)
    return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}
function formatDateTime(at) {
  if (!at)
    return "—";
  return new Date(at).toLocaleString("th-TH", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

// src/view.ts
var esc = escapeHtml;
function severityBadge(severity) {
  return `<span class="sev-pill sev-${severity}">${esc(SEVERITY_LABEL[severity])}</span>`;
}
function lineChart(values, opts) {
  const width = opts.width ?? 620;
  const height = opts.height ?? 180;
  const pad = { l: 38, r: 14, t: 14, b: 26 };
  if (values.length === 0)
    return `<div class="pp-empty"><span class="qa-sub">ยังไม่มีข้อมูลให้วาดกราฟ</span></div>`;
  const min = opts.min ?? Math.min(...values, 0);
  const maxRaw = opts.max ?? Math.max(...values);
  const max = maxRaw === min ? min + 1 : maxRaw;
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const px = (i) => pad.l + (values.length === 1 ? innerW / 2 : i / (values.length - 1) * innerW);
  const py = (v) => pad.t + innerH - (v - min) / (max - min) * innerH;
  const points = values.map((v, i) => ({ x: px(i), y: py(v), v, label: opts.labels?.[i] ?? "" }));
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const area = `${path} L${points[points.length - 1].x.toFixed(1)} ${pad.t + innerH} L${points[0].x.toFixed(1)} ${pad.t + innerH} Z`;
  const gridVals = [min, (min + max) / 2, max];
  const grid = gridVals.map((v) => `<line x1="${pad.l}" x2="${width - pad.r}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" class="qa-grid-line"/><text x="${pad.l - 6}" y="${(py(v) + 4).toFixed(1)}" text-anchor="end" class="qa-axis">${Math.round(v)}${esc(opts.unit ?? "")}</text>`).join("");
  const dots = points.map((p) => `<g><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" class="qa-dot"/><title>${esc(p.label)}: ${Math.round(p.v)}${esc(opts.unit ?? "")}</title></g>`).join("");
  const ticks = points.filter((_, i) => values.length <= 8 || i % Math.ceil(values.length / 6) === 0 || i === values.length - 1).map((p) => `<text x="${p.x.toFixed(1)}" y="${height - 8}" text-anchor="middle" class="qa-axis">${esc(p.label)}</text>`).join("");
  return `<svg class="qa-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="กราฟเส้น">${grid}<path d="${area}" class="qa-area"/><path d="${path}" class="qa-line"/>${dots}${ticks}</svg>`;
}

// src/history/view.ts
function stageHtml(pageId, html, viewport) {
  const width = viewport === "mobile" ? 390 : 1100;
  const scale = viewport === "mobile" ? 0.42 : 0.44;
  return `<div class="qa-run-shot"><iframe title="${esc(pageId)}" sandbox srcdoc="${esc(html)}" style="width:${width}px;height:${Math.round(width * 1.1)}px;transform:scale(${scale})"></iframe></div>`;
}
function stageChart(pages) {
  const items = pages.map((p) => {
    const findings = (p.probe ? p.probe.buttons.length : 0) + (p.status === "error" ? 1 : 0);
    return `<div class="qa-stage" data-status="${p.status}"><div class="qa-stage-head"><span class="qa-truncate" data-pp-tooltip="${esc(p.path)}" title="${esc(p.path)}">${esc(p.path)}</span><span class="qa-sub qa-nowrap">${esc(p.viewport)}</span></div>${p.status === "running" ? '<div class="qa-loader-wrap"><img src="/__ponpoko/ponpoko-loading.svg" alt="" width="36" height="36"></div>' : p.status === "error" ? `<div class="pp-banner" data-tone="error">${esc(p.error ?? "โหลดไม่สำเร็จ")}</div>` : `<div class="qa-stage-shot" data-preview-page="${esc(p.id)}" data-viewport="${esc(p.viewport)}"></div>`}<div class="qa-stage-foot"><span class="pp-badge">${esc(p.status)}</span><span class="qa-sub">HTTP ${p.httpStatus || "—"} · ${esc(formatMs(p.loadMs))}</span></div></div>`;
  }).join("");
  return items || `<div class="pp-empty"><span class="qa-sub">รอบนี้ยังไม่มีหน้า</span></div>`;
}
function findingsList(findings) {
  const list = sortFindings(activeFindings(findings));
  if (list.length === 0)
    return `<div class="pp-empty"><span class="qa-sub">รอบนี้ไม่พบบั๊กที่ยังเปิด</span></div>`;
  return list.map((f) => `<div class="qa-finding-row" data-sev="${f.severity}">${severityBadge(f.severity)}<div class="qa-grow"><div class="qa-row-title">${esc(f.title)}</div><div class="qa-sub">${esc(new URL(f.url).pathname)} @ ${esc(f.viewport)} · ${esc(SEVERITY_LABEL[f.severity])}</div></div></div>`).join("");
}
function regressionBand(regression, run) {
  if (!run)
    return "";
  const delta = regression.scoreDelta;
  const tone = delta === null ? "info" : delta < 0 ? "error" : delta > 0 ? "success" : "info";
  const deltaText = delta === null ? "ยังไม่มีรอบก่อนหน้าให้เทียบ" : delta < 0 ? `คะแนนลดลง ${Math.abs(delta)}` : delta > 0 ? `คะแนนเพิ่มขึ้น ${delta}` : "คะแนนเท่าเดิม";
  return `<div class="qa-regression" data-tone="${tone}">
    <div><span class="qa-reg-label">${delta === null ? "Regression" : delta < 0 ? "ถอยหลัง" : delta > 0 ? "ดีขึ้น" : "ทรงตัว"}</span><b>${esc(deltaText)}</b></div>
    <div class="qa-reg-item"><span class="pp-badge">พังเพิ่มใหม่</span><b class="qa-num">${regression.newFindings.length}</b></div>
    <div class="qa-reg-item"><span class="pp-badge">แก้หายแล้ว</span><b class="qa-num">${regression.fixedFindings.length}</b></div>
    ${regression.newFindings.slice(0, 2).map((t) => `<span class="qa-reg-chip">+ ${esc(t)}</span>`).join("")}
  </div>`;
}

// pages/history/main.ts
var state = { data: null, runId: null, siteId: null, confirmDeleteRunId: null, htmlCache: new Map };
var api = null;
var toast = null;
var hostPages = null;
var $ = (id) => document.getElementById(id);
function scopedRuns() {
  const data = state.data;
  if (!data)
    return [];
  const runs = [...data.runs].sort((a, b) => b.startedAt - a.startedAt);
  if (!state.siteId)
    return runs;
  const site = data.sites.find((s) => s.id === state.siteId);
  const urls = new Set((site?.environments ?? []).map((e) => e.url));
  return runs.filter((r) => r.siteId === state.siteId || urls.has(r.url));
}
function regressionFor(run, runs, findings) {
  if (!run)
    return { newFindings: [], fixedFindings: [], scoreDelta: null };
  const prior = runs.filter((r) => r.url === run.url && r.id !== run.id && r.startedAt < run.startedAt)[0] ?? null;
  if (!prior)
    return { newFindings: [], fixedFindings: [], scoreDelta: null };
  const sig = (f) => `${f.kind}|${new URL(f.url).pathname}|${f.viewport}`;
  const mine = new Map(findings.filter((f) => f.runId === run.id).map((f) => [sig(f), f]));
  const prev = new Map(findings.filter((f) => f.runId === prior.id).map((f) => [sig(f), f]));
  const newFindings = [...mine.entries()].filter(([k]) => !prev.has(k)).map(([, f]) => f.title);
  const fixedFindings = [...prev.entries()].filter(([k]) => !mine.has(k)).map(([, f]) => f.title);
  return { newFindings, fixedFindings, scoreDelta: run.healthScore !== null && prior.healthScore !== null ? run.healthScore - prior.healthScore : null };
}
function renderSidebar() {
  const body = $("history-sidebar");
  const data = state.data;
  if (!body || !data)
    return;
  const all = document.createElement("button");
  const sites = data.sites.map((site) => {
    const count = data.runs.filter((r) => r.siteId === site.id || site.environments.some((e) => e.url === r.url)).length;
    return `<button class="qa-nav-row${state.siteId === site.id ? " is-on" : ""}" type="button" data-action="pick-site" data-site-id="${esc(site.id)}"><span class="qa-grow"><span class="qa-row-title qa-truncate" data-pp-tooltip="${esc(site.name)}" title="${esc(site.name)}">${esc(site.name)}</span><span class="qa-sub">${site.environments.length} สภาพแวดล้อม · ${count} รอบ</span></span></button>`;
  }).join("");
  body.innerHTML = `<button class="qa-nav-row${state.siteId === null ? " is-on" : ""}" type="button" data-action="pick-site" data-site-id=""><span class="qa-grow"><span class="qa-row-title">ทุกรอบทดสอบ</span><span class="qa-sub">${data.runs.length} รอบ</span></span></button>${sites || '<div class="pp-empty"><span class="qa-sub">ยังไม่มีเว็บที่บันทึก — รอบจากลิงก์ตรงจะแสดงใน "ทุกรอบทดสอบ"</span></div>'}`;
}
function renderKpis(runs, pages, findings) {
  const row = $("kpi-row");
  const scoreEl = $("score-chart");
  const loadEl = $("load-chart");
  if (!row)
    return;
  if (runs.length === 0) {
    row.innerHTML = `<div class="pp-empty"><p>ยังไม่มีประวัติการทดสอบ</p><span class="qa-sub">กลับไปหน้า Studio วางลิงก์เว็บแล้วกด “ทดสอบทันที (AI Scan)” เพื่อเริ่มรอบแรก</span></div>`;
    if (scoreEl)
      scoreEl.innerHTML = "";
    if (loadEl)
      loadEl.innerHTML = "";
    return;
  }
  const latest = state.runId ? runs.find((r) => r.id === state.runId) ?? runs[0] : runs[0];
  const samples = [...runs].sort((a, b) => a.startedAt - b.startedAt).slice(-10);
  const labels = samples.map((r) => new Date(r.startedAt).toLocaleDateString("th-TH", { day: "numeric", month: "short" }));
  const scores = samples.map((r) => r.healthScore ?? 0);
  const loads = samples.map((r) => {
    const list = pages.filter((p) => p.runId === r.id);
    return list.length ? Math.round(list.reduce((sum, p) => sum + p.loadMs, 0) / list.length) : 0;
  });
  const latestPages = pages.filter((p) => p.runId === latest.id);
  const open = activeFindings(findings.filter((f) => f.runId === latest.id));
  const avgLoad = latestPages.length ? Math.round(latestPages.reduce((s, p) => s + p.loadMs, 0) / latestPages.length) : 0;
  row.innerHTML = `<div class="qa-kpi"><span class="pp-stat-label">คะแนนล่าสุด</span><b class="pp-stat-value">${latest.healthScore ?? "—"}<span class="pp-stat-sub">/100</span></b><span class="qa-sub">${esc(formatDateTime(latest.startedAt))}</span></div>
    <div class="qa-kpi"><span class="pp-stat-label">หน้าในรอบล่าสุด</span><b class="pp-stat-value">${latestPages.length}<span class="pp-stat-sub">หน้า</span></b><span class="qa-sub">${esc(latest.viewports.join(" · "))}</span></div>
    <div class="qa-kpi"><span class="pp-stat-label">บั๊กที่ยังเปิด</span><b class="pp-stat-value">${open.length}<span class="pp-stat-sub">รายการ</span></b><span class="qa-sub">Safe Mode กันไว้ ${latest.blockedControls} ปุ่ม</span></div>
    <div class="qa-kpi"><span class="pp-stat-label">เวลาโหลดเฉลี่ย</span><b class="pp-stat-value">${esc(formatMs(avgLoad))}</b><span class="qa-sub">ทุกรอบล่าสุด ${samples.length} รอบ</span></div>`;
  if (scoreEl)
    scoreEl.innerHTML = lineChart(scores, { min: 0, max: 100, labels, height: 200 });
  if (loadEl)
    loadEl.innerHTML = lineChart(loads, { min: 0, labels, height: 190, unit: "ms" });
  const scoreHint = $("score-hint");
  if (scoreHint)
    scoreHint.textContent = `${samples.length} รอบล่าสุด · สูงกว่า = ดีขึ้น`;
  const loadHint = $("load-hint");
  if (loadHint)
    loadHint.textContent = "ค่าเฉลี่ยทุกหน้าในรอบ";
}
function renderTable(runs) {
  const table = $("run-table");
  if (!table)
    return;
  if (runs.length === 0) {
    table.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีรอบทดสอบในเว็บนี้</span></div>`;
    return;
  }
  table.innerHTML = `<table class="qa-history-table"><thead><tr><th>เวลา</th><th>เว็บ</th><th>จอ</th><th>ขั้น</th><th>คะแนน</th><th>บั๊ก</th><th>สถานะ</th><th></th></tr></thead><tbody>${runs.map((r) => {
    const confirming = state.confirmDeleteRunId === r.id;
    const delCell = confirming ? `<button class="qa-env-chip qa-danger-chip" type="button" data-action="confirm-delete-run" data-run-id="${esc(r.id)}">ยืนยัน?</button> <button class="qa-env-chip" type="button" data-action="cancel-delete-run">ยกเลิก</button>` : `<button class="qa-del-btn" type="button" data-action="delete-run" data-run-id="${esc(r.id)}" aria-label="ลบรอบทดสอบ ${esc(r.label)}">ลบ</button>`;
    return `<tr data-action="select-run" data-run-id="${esc(r.id)}"${r.id === (state.runId ?? runs[0].id) ? ' class="is-on"' : ""} tabindex="0"><td class="qa-num">${esc(formatDateTime(r.startedAt))}</td><td><span class="qa-truncate" data-pp-tooltip="${esc(r.label)}" title="${esc(r.label)}">${esc(r.label)}</span></td><td>${esc(r.viewports.join(", "))}</td><td class="qa-num">${r.done}/${Math.max(r.total, r.done)}</td><td class="qa-num"><b>${r.healthScore ?? "—"}</b></td><td class="qa-num">${r.findingsCount}</td><td><span class="pp-badge">${esc(r.status)}</span></td><td class="qa-nowrap">${delCell}</td></tr>`;
  }).join("")}</tbody></table>`;
}
async function paintPreviews() {
  if (!api)
    return;
  const holders = [...document.querySelectorAll("[data-preview-page]")];
  for (const holder of holders) {
    const id = holder.dataset.previewPage;
    if (holder.dataset.painted === "true")
      continue;
    let html = state.htmlCache.get(id);
    if (html === undefined) {
      try {
        html = (await api.pageDetail(id)).html || "";
      } catch {
        html = "";
      }
      state.htmlCache.set(id, html);
    }
    holder.dataset.painted = "true";
    holder.innerHTML = stageHtml(id, html, holder.dataset.viewport ?? "desktop");
  }
}
async function renderDetail(runs, pages, findings) {
  const panel = $("run-detail");
  if (!panel)
    return;
  const run = state.runId ? runs.find((r) => r.id === state.runId) ?? runs[0] : runs[0] ?? null;
  if (!run) {
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">เลือกรอบจากตารางเพื่อดูภาพและบั๊ก</span></div>`;
    return;
  }
  const runPages = pages.filter((p) => p.runId === run.id);
  const runFindings = findings.filter((f) => f.runId === run.id && f.status === "open");
  panel.innerHTML = `<div class="qa-detail-head">
      <div class="qa-row-title">${esc(run.label)}</div>
      <div class="qa-sub">${esc(formatDateTime(run.startedAt))} · ${esc(run.url)}</div>
      <div class="qa-row qa-wrap"><span class="pp-badge">คะแนน ${run.healthScore ?? "—"}/100</span><span class="pp-badge">${run.viewports.length} จอ</span><span class="pp-badge">Safe Mode ${run.safeMode ? "เปิด" : "ปิด"}</span></div>
      <div class="qa-row qa-wrap"><button class="pp-button" type="button" data-action="open-report" data-run-id="${esc(run.id)}">ใช้รอบนี้ในหน้ารายงาน</button><button class="pp-button" type="button" data-action="open-studio" data-run-id="${esc(run.id)}">เปิดใน Studio</button>${state.confirmDeleteRunId === run.id ? `<button class="pp-button" type="button" data-variant="danger" data-action="confirm-delete-run" data-run-id="${esc(run.id)}">ยืนยันลบรอบนี้?</button><button class="pp-button" type="button" data-action="cancel-delete-run">ยกเลิก</button>` : `<button class="pp-button" type="button" data-action="delete-run" data-run-id="${esc(run.id)}">ลบรอบนี้</button>`}</div>
    </div>
    <h3 class="pp-section-header">ภาพหน้าในรอบนี้ (${runPages.length})</h3>
    <div class="qa-stages">${stageChart(runPages)}</div>
    <h3 class="pp-section-header">บั๊กในรอบนี้ (${runFindings.length})</h3>
    <div class="qa-detail-findings">${findingsList(runFindings)}</div>`;
  await paintPreviews();
  initSurfaceTooltips({ root: document });
}
function render() {
  const data = state.data;
  if (!data)
    return;
  const runs = scopedRuns();
  const pages = data.pages;
  const findings = data.findings;
  renderSidebar();
  renderKpis(runs, pages, findings);
  renderTable(runs);
  const current = state.runId ? runs.find((r) => r.id === state.runId) ?? runs[0] : runs[0] ?? null;
  const band = $("regression-band");
  if (band)
    band.innerHTML = regressionBand(regressionFor(current, runs, findings), current);
  const summary = $("history-summary");
  if (summary)
    summary.textContent = runs.length ? `${runs.length} รอบ · ${state.siteId ? data.sites.find((s) => s.id === state.siteId)?.name ?? "" : "ทุกเว็บ"}` : "ยังไม่มีข้อมูล";
  const count = $("history-count");
  if (count)
    count.textContent = `${runs.length} รอบทดสอบ`;
  renderDetail(runs, pages, findings);
  initSurfaceTooltips({ root: document });
}
async function load() {
  if (!api)
    return false;
  try {
    state.data = await api.load();
    const ctx = hostPages ? await hostPages.getContext().catch(() => null) : null;
    const ctxRun = typeof ctx?.currentRunId === "string" ? ctx.currentRunId : null;
    const ctxSite = typeof ctx?.selectedSiteId === "string" ? ctx.selectedSiteId : null;
    if (ctxRun && state.data.runs.some((r) => r.id === ctxRun))
      state.runId = ctxRun;
    if (!state.runId && state.data.runs[0])
      state.runId = state.data.runs[0].id;
    if (!state.siteId && ctxSite)
      state.siteId = ctxSite;
    render();
    return true;
  } catch (error) {
    const panel = $("run-detail");
    if (panel)
      panel.innerHTML = `<div class="pp-banner" data-tone="error">โหลดประวัติไม่สำเร็จ — ${esc(errorMessage(error))} <button class="pp-button" type="button" data-action="retry">ลองอีกครั้ง</button></div>`;
    const row = $("kpi-row");
    if (row)
      row.innerHTML = `<div class="pp-banner" data-tone="error">เชื่อมต่อ backend ไม่ได้ — ${esc(errorMessage(error))} <button class="pp-button" type="button" data-action="retry">ลองอีกครั้ง</button></div>`;
    return false;
  }
}
function bind() {
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!target)
      return;
    if (target.closest("[data-action='retry']") || target.closest("[data-pp-backend-refresh]")) {
      load();
      return;
    }
    const delBtn = target.closest("[data-action='delete-run']");
    if (delBtn) {
      event.stopPropagation();
      state.confirmDeleteRunId = delBtn.dataset.runId ?? null;
      render();
      return;
    }
    if (target.closest("[data-action='cancel-delete-run']")) {
      event.stopPropagation();
      state.confirmDeleteRunId = null;
      render();
      return;
    }
    const confirmDel = target.closest("[data-action='confirm-delete-run']");
    if (confirmDel && api) {
      event.stopPropagation();
      const id = confirmDel.dataset.runId ?? "";
      if (id) {
        api.deleteRun(id).then((next) => {
          state.data = next;
          state.confirmDeleteRunId = null;
          if (state.runId === id)
            state.runId = scopedRuns()[0]?.id ?? null;
          render();
          toast?.show("ลบรอบทดสอบแล้ว", { tone: "success" });
        }).catch((error) => {
          toast?.show(`ลบรอบทดสอบไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
        });
      }
      return;
    }
    const siteBtn = target.closest("[data-action='pick-site']");
    if (siteBtn) {
      state.siteId = siteBtn.dataset.siteId || null;
      const runs = scopedRuns();
      state.runId = runs[0]?.id ?? null;
      render();
      return;
    }
    const row = target.closest("[data-action='select-run']");
    if (row) {
      state.runId = row.dataset.runId ?? null;
      render();
      return;
    }
    const report = target.closest("[data-action='open-report'], #btn-open-report");
    if (report) {
      const runId = report.dataset.runId ?? state.runId ?? scopedRuns()[0]?.id ?? null;
      openPage("reports", { currentRunId: runId, selectedSiteId: state.siteId });
      return;
    }
    const studio = target.closest("[data-action='open-studio']");
    if (studio)
      openPage("studio", { currentRunId: studio.dataset.runId ?? state.runId, selectedSiteId: state.siteId });
  });
  document.addEventListener("keydown", (event) => {
    const row = event.target?.closest?.("[data-action='select-run']");
    if (row && event.key === "Enter") {
      state.runId = row.dataset.runId ?? null;
      render();
    }
  });
  window.addEventListener("ponpoko:fault-recheck", () => void load());
}
async function openPage(pageId, params) {
  if (!hostPages)
    return;
  try {
    await hostPages.setContext(params);
    await hostPages.navigate(pageId, params);
  } catch {
    return;
  }
}
mountSurface(async ({ host, showBanner, clearBanner }) => {
  clearBanner();
  toast = createToastManager({});
  if (!host) {
    showBanner("ต้องเปิดหน้านี้ภายใน Ponpoko จึงจะเรียก backend ได้");
    return;
  }
  api = createApi(host);
  hostPages = host.pages;
  bind();
  await load();
  document.documentElement.dataset.ppReady = "true";
  await host.ready();
});
export {
  healthScore
};
