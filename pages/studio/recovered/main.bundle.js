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
async function copyToClipboard(text) {
  const value = String(text ?? "");
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {}
  try {
    if (typeof document === "undefined" || typeof document.createElement !== "function")
      return false;
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    const mount = document.body ?? document.documentElement;
    if (!mount?.append)
      return false;
    mount.append(area);
    area.select?.();
    const copied = typeof document.execCommand === "function" ? document.execCommand("copy") === true : false;
    area.remove?.();
    return copied;
  } catch {
    return false;
  }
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

// src/studio/state.ts
var studio = {
  data: null,
  runId: null,
  pageId: null,
  viewerViewport: "desktop",
  expanded: new Set,
  scope: "page",
  showIgnored: false,
  netFilter: "all",
  viewport: "mobile",
  selectedSiteId: null,
  confirmDeleteSiteId: null,
  activeEnvId: null,
  editingSiteId: null,
  envDraft: [],
  profileSiteId: null,
  pageHtml: new Map,
  pageShots: new Map,
  scenarioId: null,
  confirmDeleteScenarioId: null,
  followLast: true,
  busy: false
};
function $(id) {
  return document.getElementById(id);
}
function field(id) {
  return document.getElementById(id);
}
function currentRun() {
  if (!studio.data || !studio.runId)
    return null;
  return studio.data.runs.find((r) => r.id === studio.runId) ?? null;
}
function runPages() {
  if (!studio.data || !studio.runId)
    return [];
  return studio.data.pages.filter((p) => p.runId === studio.runId);
}
function runFindings() {
  if (!studio.data || !studio.runId)
    return [];
  return studio.data.findings.filter((f) => f.runId === studio.runId);
}
function selectedPage() {
  const pages = runPages();
  return pages.find((p) => p.id === studio.pageId) ?? pages[pages.length - 1] ?? null;
}
function setNote(text) {
  const el = $("run-note");
  if (el)
    el.textContent = text;
}

// src/model.ts
var SEVERITY_ORDER = ["critical", "high", "medium", "low"];
var SEVERITY_LABEL = {
  critical: "วิกฤต",
  high: "สูง",
  medium: "กลาง",
  low: "ต่ำ"
};
var IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
var VIEWPORTS = [
  { id: "desktop", label: "Desktop 1440×900", short: "Desktop", width: 1440, height: 900, deviceName: "Desktop", dpr: 1, mobile: false },
  { id: "laptop", label: "Laptop 1280×800", short: "Laptop", width: 1280, height: 800, deviceName: "Laptop", dpr: 1, mobile: false },
  {
    id: "mobile",
    label: "iPhone 15 (390×844 · DPR 3)",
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
var MOBILE_VIEWPORT_NOTE = "จำลอง iPhone 15 ผ่าน Chromium CDP (390×844 · DPR 3 · UA iOS · touch) — เป็นการเลียนแบบ ไม่ใช่ Safari บนเครื่องจริง";
function viewportOf(id) {
  return VIEWPORTS.find((v) => v.id === id) ?? VIEWPORTS[0];
}
var PROFILE_STATUS_LABEL = {
  none: "ยังไม่ล็อกอิน",
  active: "ใช้งานได้",
  expired: "หมดอายุ"
};
function profileStatus(profile, now) {
  if (!profile.lastLoginAt || !profile.expiresAt)
    return "none";
  return profile.expiresAt > now ? "active" : "expired";
}
function activeFindings(findings) {
  return findings.filter((f) => f.status === "open");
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
    return "—";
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
function relativeTime(at, now) {
  if (!at)
    return "ยังไม่มี";
  const diff = Math.max(0, now - at);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1)
    return "เมื่อสักครู่";
  if (minutes < 60)
    return `${minutes} นาทีที่แล้ว`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24)
    return `${hours} ชั่วโมงที่แล้ว`;
  const days = Math.floor(hours / 24);
  if (days < 30)
    return `${days} วันที่แล้ว`;
  return new Date(at).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });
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
function normalizeUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed)
    return "";
  if (/^https?:\/\//i.test(trimmed))
    return trimmed;
  if (/^(localhost|127\.0\.0\.1)/i.test(trimmed))
    return `http://${trimmed}`;
  return `https://${trimmed}`;
}
function isValidUrl(raw) {
  try {
    const url = new URL(normalizeUrl(raw));
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// src/view.ts
var esc = escapeHtml;
var ICONS = {
  play: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="9" y1="5" x2="9" y2="19"/><line x1="15" y1="5" x2="15" y2="19"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><polyline points="21 3 21 9 15 9"/></svg>',
  save: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
  shield: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>',
  zoom: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.7" y2="16.7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>'
};
function severityBadge(severity) {
  return `<span class="sev-pill sev-${severity}">${esc(SEVERITY_LABEL[severity])}</span>`;
}
function statusLabel(status) {
  switch (status) {
    case "queued":
      return "รอคิว";
    case "running":
      return "กำลังทดสอบ";
    case "passed":
      return "ผ่าน";
    case "issues":
      return "พบบั๊ก";
    case "blocked":
      return "ถูกกันไว้";
    case "error":
      return "เชื่อมต่อไม่ได้";
  }
}
function profileRow(profile, now, activeEnvId) {
  const status = profileStatus(profile, now);
  const cls = status === "active" ? "ok" : status === "expired" ? "warn" : "muted";
  return `<div class="pp-list-item qa-profile-row" data-profile-id="${esc(profile.id)}">
    <div class="qa-grow">
      <div class="qa-row-title">${esc(profile.name)}${profile.role ? ` <span class="qa-tag">${esc(profile.role)}</span>` : ""}</div>
      <div class="qa-sub">${status === "none" ? "ยังไม่ได้ล็อกอิน" : `ล็อกอิน${relativeTime(profile.lastLoginAt, now)} · ${status === "active" ? `เหลืออีก ${Math.max(0, Math.round(((profile.expiresAt ?? 0) - now) / 60000))} นาที` : `หมดอายุ${relativeTime(profile.expiresAt, now)}`}`}</div>
    </div>
    <span class="qa-state ${cls}">${esc(PROFILE_STATUS_LABEL[status])}</span>
    <button class="pp-button" type="button" data-action="profile-login" data-profile-id="${esc(profile.id)}" data-env-id="${esc(activeEnvId ?? "")}">${status === "active" ? "จัดการ session" : "เตรียมโปรไฟล์ล็อกอิน"}</button>
  </div>`;
}
function findingRow(finding, expanded) {
  return `<div class="qa-finding" data-finding-id="${esc(finding.id)}" data-sev="${finding.severity}"${finding.status === "ignored" ? ' data-ignored="true"' : ""}>
    <button class="qa-finding-head" type="button" data-action="toggle-finding" data-finding-id="${esc(finding.id)}" aria-expanded="${expanded}">
      ${severityBadge(finding.severity)}
      <span class="qa-grow qa-truncate" data-pp-tooltip="${esc(finding.title)}" title="${esc(finding.title)}">${esc(finding.title)}</span>
      <span class="qa-sub qa-nowrap">${esc(finding.viewport)}</span>
    </button>
    ${expanded ? `<div class="qa-finding-body">
      <p class="qa-finding-detail">${esc(finding.detail)}</p>
      <div class="qa-sub">${esc(finding.url)}</div>
      <pre class="qa-evidence">${esc(finding.evidence)}</pre>
      <div class="pp-row">
        <button class="pp-button" type="button" data-action="ignore-finding" data-finding-id="${esc(finding.id)}">${finding.status === "ignored" ? "เปิดอีกครั้ง" : "ไม่นับเป็นบั๊ก"}</button>
        <span class="qa-sub">${finding.status === "ignored" ? "ข้ามแล้ว ไม่คิดในคะแนน" : "นับในคะแนนสุขภาพ"}</span>
      </div>
    </div>` : ""}
  </div>`;
}
function groupedFindings(findings, expandedIds, showIgnored) {
  const list = findings.filter((f) => showIgnored || f.status === "open");
  if (list.length === 0) {
    return `<div class="pp-empty"><p>ยังไม่พบบั๊กในหน้านี้</p><span class="qa-sub">รันการทดสอบเพื่อเก็บผล</span></div>`;
  }
  return SEVERITY_ORDER.map((sev) => {
    const items = list.filter((f) => f.severity === sev);
    if (items.length === 0)
      return "";
    return `<section class="qa-sev-group"><h4 class="qa-section-label">${esc(SEVERITY_LABEL[sev])} · ${items.length}</h4>${items.map((f) => findingRow(f, expandedIds.has(f.id))).join("")}</section>`;
  }).join("");
}
function pageRow(page, selected, now) {
  const spec = viewportOf(page.viewport);
  const title = page.actionLabel || page.path;
  const meta = `${spec.short} · ${statusLabel(page.status)}${page.httpStatus ? ` · ${page.httpStatus}` : ""}${page.loadMs ? ` · ${formatMs(page.loadMs)}` : ""}${page.diffPercent !== null ? ` · ต่าง ${page.diffPercent}%` : ""}`;
  return `<button class="qa-page-row" type="button" data-action="select-page" data-page-id="${esc(page.id)}" data-status="${page.status}"${selected ? ' aria-current="true"' : ""}>
    <span class="qa-page-dot" data-status="${page.status}"></span>
    <span class="qa-grow">
      <span class="qa-row-title qa-truncate" data-pp-tooltip="${esc(title)} · ${esc(page.path)} · ${esc(spec.label)}" title="${esc(title)}">${page.aiDriven ? '<span class="qa-ai-pill">AI</span> ' : ""}${esc(title)}</span>
      <span class="qa-sub qa-truncate" data-pp-tooltip="${esc(page.aiObservation || meta)}" title="${esc(page.aiObservation || meta)}">${esc(meta)}</span>
    </span>
    <span class="qa-sub qa-nowrap">${esc(relativeTime(page.snapshotAt, now))}</span>
  </button>`;
}
function networkRow(req, index) {
  const shortUrl = (() => {
    try {
      const u = new URL(req.url);
      return `${u.pathname}${u.search}`;
    } catch {
      return req.url;
    }
  })();
  return `<tr>
    <td class="qa-method">${esc(req.method)}</td>
    <td class="qa-num">${req.status || "—"}</td>
    <td class="qa-net-url"><span class="qa-truncate" data-pp-tooltip="${esc(req.url)}" title="${esc(req.url)}">${esc(shortUrl)}</span><span class="qa-sub qa-net-meta qa-truncate" data-pp-tooltip="${esc(req.kind)} · ${esc(formatMs(req.ms))} · ${esc(formatBytes(req.size))}" title="${esc(req.kind)} · ${esc(formatMs(req.ms))} · ${esc(formatBytes(req.size))}">${esc(req.kind)} · ${esc(formatMs(req.ms))} · ${esc(formatBytes(req.size))}</span></td>
    <td><button class="pp-icon-button qa-icon-sm" type="button" data-action="copy-curl" data-net-index="${index}" aria-label="Copy as curl" data-pp-tooltip="Copy as curl">${ICONS.copy}</button></td>
  </tr>`;
}

// src/studio/render.ts
var api = null;
function bindApi(next) {
  api = next;
}
function renderEngineBadge() {
  const badge = $("engine-badge");
  const engine = studio.data?.engine;
  if (!badge || !engine)
    return;
  const real = engine.engine === "cdp";
  badge.dataset.engine = real ? "cdp" : "missing";
  badge.textContent = real ? `เอนจิน: Real Chromium CDP (${engine.name})` : "ไม่พบ Chrome/Chromium — ต้องติดตั้งเบราว์เซอร์ก่อนทดสอบ";
  badge.title = real ? `เรนเดอร์และจับภาพด้วย ${engine.name}` : "ติดตั้ง Chrome, Chromium, Edge หรือ Brave แล้วเปิดแอปใหม่อีกครั้ง";
}
function renderTopbar() {
  renderEngineBadge();
}
function renderSidebar() {
  const body = $("sidebar-body");
  const data = studio.data;
  if (!body || !data)
    return;
  if (data.sites.length === 0) {
    body.innerHTML = `<div class="pp-empty"><p>ยังไม่มีเว็บที่บันทึก</p><span class="qa-sub">กดปุ่ม ＋ ที่มุมขวาบนของแผงนี้ เพื่อเพิ่มเว็บและสภาพแวดล้อม แล้ววางลิงก์ในช่อง URL เพื่อเริ่มทดสอบ</span></div>`;
    return;
  }
  const now = Date.now();
  body.innerHTML = data.sites.map((site) => {
    const selected = site.id === studio.selectedSiteId;
    const profiles = data.profiles.filter((p) => p.siteId === site.id);
    const active = profiles.filter((p) => profileStatus(p, now) === "active").length;
    const envs = site.environments.map((env) => `<button class="qa-env-chip${studio.activeEnvId === env.id && selected ? " is-on" : ""}" type="button" data-action="pick-env" data-site-id="${esc(site.id)}" data-env-id="${esc(env.id)}" data-pp-tooltip="${esc(env.url)}" title="${esc(env.url)}">${esc(env.name)}</button>`).join("");
    const confirming = studio.confirmDeleteSiteId === site.id;
    const deleteCtrl = confirming ? `<button class="qa-env-chip qa-danger-chip" type="button" data-action="confirm-delete-site" data-site-id="${esc(site.id)}">ยืนยันลบ?</button><button class="qa-env-chip" type="button" data-action="cancel-delete-site">ยกเลิก</button>` : `<button class="qa-env-chip qa-env-del" type="button" data-action="delete-site" data-site-id="${esc(site.id)}" aria-label="ลบเว็บ ${esc(site.name)}">ลบ</button>`;
    return `<div class="qa-site${selected ? " is-on" : ""}" data-site-id="${esc(site.id)}">
        <button class="qa-site-head" type="button" data-action="select-site" data-site-id="${esc(site.id)}">
          <span class="qa-grow"><span class="qa-row-title qa-truncate" data-pp-tooltip="${esc(site.name)}" title="${esc(site.name)}">${esc(site.name)}</span>
          <span class="qa-sub">${site.environments.length} สภาพแวดล้อม · ${profiles.length} โปรไฟล์${active ? ` · ใช้ได้ ${active}` : ""}</span></span>
        </button>
        <div class="qa-env-chips">${envs}<button class="qa-env-chip qa-env-add" type="button" data-action="edit-site" data-site-id="${esc(site.id)}">แก้ไข</button>${deleteCtrl}</div>
        <button class="qa-link-btn" type="button" data-action="open-profiles" data-site-id="${esc(site.id)}">โปรไฟล์ล็อกอิน ${profiles.length ? `(${profiles.length})` : ""}</button>
      </div>`;
  }).join("");
}
function renderPills() {
  const select = field("viewport-select");
  if (!select)
    return;
  select.innerHTML = VIEWPORTS.map((v) => `<option value="${esc(v.id)}"${studio.viewport === v.id ? " selected" : ""}>${esc(v.label)}</option>`).join("");
  select.value = studio.viewport;
  renderViewportNote();
}
function renderViewportNote() {
  const note = $("viewport-note");
  if (!note)
    return;
  const spec = viewportOf(studio.viewport);
  if (spec.mobile) {
    note.textContent = MOBILE_VIEWPORT_NOTE;
    note.hidden = false;
    return;
  }
  note.textContent = `ความกว้างจริง ${spec.width}×${spec.height} CSS px · DPR ${spec.dpr ?? 1} · ไม่จำลองอุปกรณ์มือถือ`;
  note.hidden = false;
}
function renderRunControls() {
  const run = currentRun();
  const running = run?.status === "running";
  const paused = run?.status === "paused";
  const pause = field("btn-pause");
  const resume = field("btn-resume");
  const stop = field("btn-stop");
  const rerun = field("btn-rerun-failed");
  if (pause)
    pause.hidden = !running;
  if (resume)
    resume.hidden = !paused;
  if (stop)
    stop.hidden = !(running || paused);
  if (rerun) {
    const finished = run?.status === "completed" || run?.status === "stopped";
    const brokenPaths = [...new Set(runPages().filter((p) => p.status === "issues" || p.status === "error").map((p) => p.path))];
    rerun.hidden = !(finished && brokenPaths.length > 0);
    rerun.dataset.paths = JSON.stringify(brokenPaths);
  }
  const summary = $("run-summary");
  if (!summary)
    return;
  if (!run) {
    summary.textContent = "ยังไม่ได้รัน";
    return;
  }
  const label = run.status === "running" ? "กำลังรัน" : run.status === "paused" ? "พักอยู่" : run.status === "completed" ? "เสร็จสิ้น" : run.status === "stopped" ? "หยุดกลางทาง" : "ล้มเหลว";
  const aiTag = run.aiSteps ? ` · AI ${run.aiSteps} ขั้น` : "";
  const counting = run.status === "running" || run.status === "paused";
  summary.textContent = counting ? `${label} · ${run.done} ขั้นแล้ว${aiTag}` : `${label} · ${run.done} ขั้น${aiTag}`;
}
function renderProgress() {
  const list = $("progress-list");
  if (!list)
    return;
  const run = currentRun();
  if (!run) {
    list.innerHTML = `<div class="pp-empty"><p>ยังไม่มีการรัน</p><span class="qa-sub">วางลิงก์ด้านบนแล้วกด “ทดสอบทันที (AI Scan)” เพื่อเริ่มสำรวจเว็บ</span></div>`;
    return;
  }
  const pages = runPages();
  const now = Date.now();
  const rows = pages.map((p) => pageRow(p, p.id === selectedPage()?.id, now)).join("");
  const active = run.status === "running" || run.status === "paused";
  const waiting = active ? `<div class="qa-page-row qa-queued"><span class="qa-page-dot" data-status="queued"></span><span class="qa-grow"><span class="qa-sub">${esc(run.aiStatus || "กำลังทดสอบขั้นถัดไป…")}</span></span></div>` : "";
  list.innerHTML = rows + waiting;
}
function renderViewerTabs() {
  const tabs = $("viewer-tabs");
  if (!tabs)
    return;
  const run = currentRun();
  const vps = run?.viewports ?? [studio.viewport];
  const active = selectedPage()?.viewport ?? studio.viewerViewport;
  tabs.innerHTML = vps.map((id) => `<button type="button" role="tab" class="qa-tab${id === active ? " is-on" : ""}" aria-selected="${id === active}" data-action="viewer-tab" data-viewport="${id}">${esc(viewportOf(id).short)}</button>`).join("");
}
async function ensureHtml(pageId) {
  const cached = studio.pageHtml.get(pageId);
  if (cached !== undefined)
    return cached;
  if (!api)
    return "";
  try {
    const detail = await api.pageDetail(pageId);
    studio.pageHtml.set(pageId, detail.html || "");
    return detail.html || "";
  } catch {
    return "";
  }
}
async function ensureShot(pageId, shot) {
  const key = `${shot}:${pageId}`;
  const cached = studio.pageShots.get(key);
  if (cached !== undefined)
    return cached;
  if (!api)
    return null;
  try {
    const detail = await api.pageDetail(pageId, shot);
    studio.pageShots.set(key, detail.image ?? null);
    return detail.image ?? null;
  } catch {
    return null;
  }
}
async function renderViewer() {
  const frame = $("viewer-frame");
  if (!frame)
    return;
  const page = selectedPage();
  if (!page) {
    frame.innerHTML = `<div class="pp-empty"><p>ยังไม่มีภาพหน้าจอ</p><span class="qa-sub">เริ่มการทดสอบเพื่อดูภาพหน้าเว็บแต่ละหน้า</span></div>`;
    return;
  }
  const spec = viewportOf(page.viewport);
  const titleText = page.actionLabel ? `${page.actionLabel} (${page.path})` : page.path;
  const head = `<div class="qa-viewer-meta"><span class="qa-truncate" data-pp-tooltip="${esc(page.url)}" title="${esc(page.url)}">${esc(titleText)}</span><span class="qa-sub qa-nowrap">${esc(spec.label)} · HTTP ${page.httpStatus || "—"} · ${esc(formatMs(page.loadMs))}</span></div>${page.aiObservation ? `<div class="qa-obs-banner">${page.aiDriven ? '<span class="qa-ai-pill">AI</span> ' : ""}${esc(page.aiObservation)}</div>` : ""}`;
  if (page.status === "running") {
    frame.innerHTML = `${head}<div class="qa-loader-wrap"><img src="/__ponpoko/ponpoko-loading.svg" alt="" width="48" height="48"><span class="qa-sub">กำลังทดสอบ ${esc(page.path)}</span></div>`;
    return;
  }
  if (page.status === "error") {
    frame.innerHTML = `${head}<div class="pp-banner" data-tone="error">${esc(page.error ?? "โหลดหน้าไม่สำเร็จ")}</div>`;
    return;
  }
  if (frame.dataset.pageId === page.id && frame.dataset.rendered === String(page.snapshotAt))
    return;
  frame.dataset.pageId = page.id;
  frame.dataset.rendered = String(page.snapshotAt);
  const png = page.screenshotPath ? await ensureShot(page.id, "page") : null;
  const foot = `<div class="qa-shot-foot"><span class="qa-sub">ภาพล่าสุด ${esc(formatDateTime(page.snapshotAt))}</span>${page.probe ? `<span class="qa-sub">${esc(page.probe.title || "(ไม่มี title)")} · ${page.bytes} bytes</span>` : ""}</div>`;
  if (png) {
    frame.innerHTML = `${head}<div class="qa-shot qa-shot-png"><img class="qa-shot-img" src="${esc(png)}" alt="ภาพหน้าจอ ${esc(page.path)} ที่ ${spec.label}"></div>${foot}`;
    return;
  }
  const html = await ensureHtml(page.id);
  const scale = spec.width > 900 ? 0.5 : 0.74;
  frame.innerHTML = `${head}
    <div class="qa-shot">
      <iframe class="qa-shot-frame" title="ภาพ ${esc(page.path)}" sandbox srcdoc="${esc(html)}" style="width:${spec.width}px;height:${spec.height * 2}px;transform:scale(${scale})"></iframe>
    </div>${foot}`;
}
function renderBugs() {
  const panel = $("bugs-panel");
  const count = $("bug-count");
  if (!panel)
    return;
  const findings = runFindings();
  const open = activeFindings(findings);
  if (count)
    count.textContent = `${open.length}/${findings.length}`;
  const page = selectedPage();
  const scoped = page ? findings.filter((f) => f.pageId === page.id) : [];
  const switcher = `<div class="qa-bug-scope"><button class="qa-chip${studio.scope === "page" ? " is-on" : ""}" type="button" data-action="bug-scope" data-scope="page">หน้านี้ (${activeFindings(scoped).length})</button><button class="qa-chip${studio.scope === "run" ? " is-on" : ""}" type="button" data-action="bug-scope" data-scope="run">ทั้งรอบ (${open.length})</button></div>`;
  panel.innerHTML = (findings.length > 0 ? switcher : "") + groupedFindings(studio.scope === "page" ? scoped : findings, studio.expanded, studio.showIgnored);
}
function renderNetwork() {
  const panel = $("network-panel");
  if (!panel)
    return;
  const page = selectedPage();
  if (!page) {
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีข้อมูล Network</span></div>`;
    return;
  }
  const list = page.network.filter((r) => studio.netFilter === "all" || r.kind === studio.netFilter);
  if (list.length === 0) {
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">ไม่มีรายการที่ตรงกับตัวกรอง</span></div>`;
    return;
  }
  panel.innerHTML = `<table class="qa-net-table"><thead><tr><th>Method</th><th>Status</th><th>URL</th><th></th></tr></thead><tbody>${list.map((r, i) => networkRow(r, i)).join("")}</tbody></table>`;
}
async function renderDiff() {
  const panel = $("diff-panel");
  const badge = $("diff-badge");
  if (!panel)
    return;
  const page = selectedPage();
  if (!page) {
    if (badge)
      badge.textContent = "";
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีภาพให้เทียบ</span></div>`;
    return;
  }
  if (page.diffPercent === null || !page.diffBasePageId) {
    if (badge)
      badge.textContent = "ยังไม่มีรอบก่อนหน้า";
    panel.innerHTML = `<div class="pp-empty"><span class="qa-sub">รอบนี้เป็นภาพแรกของ ${esc(page.path)} — รันซ้ำเพื่อเทียบกับรอบก่อน</span></div>`;
    return;
  }
  if (badge)
    badge.textContent = `ต่าง ${page.diffPercent}%`;
  if (panel.dataset.diffPage === page.id && panel.dataset.diffRendered === String(page.snapshotAt))
    return;
  const beforePng = page.baseScreenshotPath ? await ensureShot(page.diffBasePageId, "base") : null;
  const afterPng = page.screenshotPath ? await ensureShot(page.id, "page") : null;
  if (beforePng && afterPng) {
    panel.dataset.diffPage = page.id;
    panel.dataset.diffRendered = String(page.snapshotAt);
    panel.innerHTML = `<div class="qa-diff-grid"><figure class="qa-diff-shot"><figcaption class="qa-sub">รอบก่อน</figcaption><div class="qa-diff-clip"><img class="qa-shot-img" src="${esc(beforePng)}" alt="ภาพรอบก่อน"></div></figure><figure class="qa-diff-shot"><figcaption class="qa-sub">รอบนี้</figcaption><div class="qa-diff-clip"><img class="qa-shot-img" src="${esc(afterPng)}" alt="ภาพรอบนี้"></div></figure></div>
      <div class="qa-diff-slider"><label for="diff-range" class="qa-sub">สไลเดอร์เทียบซ้อนทับ — ต่างจากพิกเซลจริง ${page.diffPercent}%</label><input id="diff-range" type="range" min="0" max="100" value="50" aria-label="สไลเดอร์เทียบภาพ">
      <div class="qa-diff-overlay"><img class="qa-diff-base qa-shot-img" src="${esc(beforePng)}" alt="รอบก่อน"><div class="qa-diff-top" style="width:50%"><img class="qa-diff-base qa-shot-img" src="${esc(afterPng)}" alt="รอบนี้"></div><div class="qa-diff-handle" style="left:50%"></div></div></div>`;
    const range = field("diff-range");
    if (range) {
      range.oninput = () => {
        const top = panel.querySelector(".qa-diff-top");
        const handle = panel.querySelector(".qa-diff-handle");
        if (top)
          top.style.width = `${range.value}%`;
        if (handle)
          handle.style.left = `${range.value}%`;
      };
    }
    return;
  }
  const before = await ensureHtml(page.diffBasePageId);
  const after = await ensureHtml(page.id);
  const shot = (html, title) => `<figure class="qa-diff-shot"><figcaption class="qa-sub">${esc(title)}</figcaption><div class="qa-diff-clip"><iframe title="${esc(title)}" sandbox srcdoc="${esc(html)}"></iframe></div></figure>`;
  panel.innerHTML = `<div class="qa-diff-grid">${shot(before, "รอบก่อน")}${shot(after, "รอบนี้")}</div>
    <div class="qa-diff-slider"><label for="diff-range" class="qa-sub">สไลเดอร์เทียบซ้อนทับ — ต่าง ${page.diffPercent}%</label><input id="diff-range" type="range" min="0" max="100" value="50" aria-label="สไลเดอร์เทียบภาพ">
    <div class="qa-diff-overlay"><iframe title="รอบก่อน" sandbox srcdoc="${esc(before)}" class="qa-diff-base"></iframe><div class="qa-diff-top" style="width:50%"><iframe title="รอบนี้" sandbox srcdoc="${esc(after)}" class="qa-diff-base"></iframe></div><div class="qa-diff-handle" style="left:50%"></div></div></div>`;
  const range = field("diff-range");
  if (range) {
    range.oninput = () => {
      const top = panel.querySelector(".qa-diff-top");
      const handle = panel.querySelector(".qa-diff-handle");
      if (top)
        top.style.width = `${range.value}%`;
      if (handle)
        handle.style.left = `${range.value}%`;
    };
  }
}
function renderScenarioHistory() {
  const list = $("scenario-history");
  if (!list)
    return;
  const scenarios = studio.data?.scenarios ?? [];
  if (scenarios.length === 0) {
    list.innerHTML = "";
    return;
  }
  const active = studio.data?.scenarios.find((s) => s.id === studio.scenarioId)?.id ?? scenarios[0]?.id ?? null;
  list.innerHTML = `<h4 class="qa-section-label">โจทย์ที่บันทึกไว้ (${scenarios.length})</h4>${scenarios.map((sc) => {
    const confirming = studio.confirmDeleteScenarioId === sc.id;
    const ctrl = confirming ? `<button class="qa-del-btn qa-danger-chip" type="button" data-action="confirm-delete-scenario" data-scenario-id="${esc(sc.id)}">ยืนยันลบ?</button><button class="qa-del-btn" type="button" data-action="cancel-delete-scenario">ยกเลิก</button>` : `<button class="qa-del-btn" type="button" data-action="delete-scenario" data-scenario-id="${esc(sc.id)}" aria-label="ลบโจทย์ ${esc(sc.name)}" data-pp-tooltip="ลบโจทย์นี้" title="ลบโจทย์นี้">ลบ</button>`;
    return `<div class="qa-scenario-row${sc.id === active ? " is-on" : ""}"><button class="qa-scenario-pick" type="button" data-action="pick-scenario" data-scenario-id="${esc(sc.id)}"><span class="qa-grow"><span class="qa-row-title qa-truncate" data-pp-tooltip="${esc(sc.name)}" title="${esc(sc.name)}">${esc(sc.name)}</span><span class="qa-sub">${sc.steps.length} ขั้นตอน · ${esc(formatDateTime(sc.createdAt))}${sc.source === "ai" ? " · AI" : ""}</span></span></button><div class="qa-scenario-ctrl">${ctrl}</div></div>`;
  }).join("")}`;
}
function renderScenario() {
  const card = $("scenario-card");
  const runBtn = field("btn-scenario-run");
  const hint = $("scenario-hint");
  if (!card)
    return;
  const scenario = studio.data?.scenarios.find((s) => s.id === studio.scenarioId) ?? studio.data?.scenarios[0] ?? null;
  renderScenarioHistory();
  if (!scenario) {
    card.innerHTML = `<div class="pp-empty"><span class="qa-sub">พิมพ์โจทย์ภาษาคนด้านบน แล้วกด “แปลงด้วย AI” เพื่อให้ AI แปลงเป็นขั้นตอนให้ตรวจก่อนรัน</span></div>`;
    if (runBtn)
      runBtn.hidden = true;
    if (hint)
      hint.textContent = "";
    initSurfaceTooltips({ root: document });
    return;
  }
  studio.scenarioId = scenario.id;
  if (runBtn)
    runBtn.hidden = false;
  if (hint)
    hint.textContent = scenario.source === "ai" ? "AI แปลงให้" : "ขั้นตอนเดิม";
  const results = new Map(scenario.lastResults.map((r) => [r.stepId, r]));
  card.innerHTML = `<div class="qa-scenario-steps">${scenario.steps.map((step, i) => {
    const res = results.get(step.id);
    const state = res ? res.status : "pending";
    return `<div class="qa-step" data-state="${state}"><span class="qa-step-no">${i + 1}</span><div class="qa-grow"><div class="qa-row-title">${esc(step.label)}${step.danger ? ' <span class="sev-pill sev-high">ต้องยืนยัน</span>' : ""}</div>${res ? `<div class="qa-sub">${esc(res.detail)}</div>` : `<div class="qa-sub">${esc(step.action)} ${esc(step.target)}${step.value ? ` · ${esc(step.value.slice(0, 60))}` : ""}</div>`}</div></div>`;
  }).join("")}</div>`;
  initSurfaceTooltips({ root: document });
}
function renderStatusbar() {
  const data = studio.data;
  if (!data)
    return;
  const runs = $("status-runs");
  const sites = $("status-sites");
  if (runs)
    runs.textContent = `${data.runs.length} รอบทดสอบ`;
  if (sites)
    sites.textContent = `${data.sites.length} เว็บ · ${data.profiles.length} โปรไฟล์`;
}
function renderAll() {
  if (!studio.data)
    return;
  renderTopbar();
  renderSidebar();
  renderPills();
  renderRunControls();
  renderProgress();
  renderViewerTabs();
  renderBugs();
  renderNetwork();
  renderStatusbar();
  renderScenario();
  renderViewer();
  renderDiff();
  initSurfaceTooltips({ root: document });
}
function renderProfileList() {
  const list = $("profile-list");
  const data = studio.data;
  if (!list || !data)
    return;
  const site = data.sites.find((s) => s.id === studio.profileSiteId);
  if (!site) {
    list.innerHTML = `<div class="pp-empty"><span class="qa-sub">บันทึกเว็บก่อน แล้วจึงเพิ่มโปรไฟล์</span></div>`;
    return;
  }
  const profiles = data.profiles.filter((p) => p.siteId === site.id);
  if (profiles.length === 0) {
    list.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีโปรไฟล์ของเว็บนี้ เพิ่มชื่อโปรไฟล์ด้านบนได้เลย</span></div>`;
    return;
  }
  const now = Date.now();
  const rows = profiles.map((p) => profileRow(p, now, studio.activeEnvId)).join("");
  const actions = profiles.map((p) => {
    const active = profileStatus(p, now) === "active";
    const status = profileStatus(p, now);
    return `<div class="qa-profile-extra" data-profile-id="${esc(p.id)}">
        ${status === "none" ? `<button class="pp-button" type="button" data-action="profile-connected" data-profile-id="${esc(p.id)}">ล็อกอินเสร็จแล้ว</button>` : active ? `<button class="pp-button" type="button" data-action="profile-clear" data-profile-id="${esc(p.id)}">ล้าง session</button>` : `<button class="pp-button" type="button" data-action="profile-connected" data-profile-id="${esc(p.id)}">ล็อกอินใหม่</button>`}
        <button class="pp-button" type="button" data-action="profile-delete" data-profile-id="${esc(p.id)}">ลบโปรไฟล์</button>
      </div>`;
  }).join("");
  list.innerHTML = rows + `<div class="qa-profile-extras">${actions}</div>`;
  initSurfaceTooltips({ root: document });
}
function renderEnvList() {
  const list = $("env-list");
  if (!list)
    return;
  if (studio.envDraft.length === 0) {
    list.innerHTML = `<div class="pp-empty"><span class="qa-sub">ยังไม่มีสภาพแวดล้อม กด “เพิ่มสภาพแวดล้อม” เพื่อใส่ Local / Staging / Prod</span></div>`;
    return;
  }
  list.innerHTML = studio.envDraft.map((env, index) => `<div class="qa-env-row" data-env-index="${index}">
      <input class="pp-input qa-env-name" data-env-field="name" value="${esc(env.name)}" placeholder="ชื่อ เช่น Staging" aria-label="ชื่อสภาพแวดล้อม">
      <input class="pp-input qa-grow" data-env-field="url" value="${esc(env.url)}" placeholder="https://staging.example.com" aria-label="URL สภาพแวดล้อม">
      <button class="pp-icon-button" type="button" data-action="remove-env" data-env-index="${index}" aria-label="ลบสภาพแวดล้อม" data-pp-tooltip="ลบสภาพแวดล้อม">✕</button>
    </div>`).join("");
}
function readEnvDraft() {
  document.querySelectorAll("#env-list .qa-env-row").forEach((row, index) => {
    const draft = studio.envDraft[index];
    if (!draft)
      return;
    draft.name = row.querySelector('[data-env-field="name"]')?.value ?? draft.name;
    draft.url = row.querySelector('[data-env-field="url"]')?.value ?? draft.url;
  });
}

// src/studio/actions.ts
var deps = null;
var pollTimer = null;
function bindDeps(next) {
  deps = next;
}
function currentUrl() {
  return normalizeUrl(field("url-input")?.value ?? "");
}
function setShowIgnored(value) {
  studio.showIgnored = value;
  renderAll();
}
function setNetFilter(value) {
  studio.netFilter = value;
}
function addEnvRow() {
  readEnvDraft();
  studio.envDraft.push({ name: "", url: "" });
  renderEnvList();
}
function suggestSiteName(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    return host || url;
  } catch {
    return "";
  }
}
function openSiteDialog(siteId, seedUrl = "") {
  const dialog = field("dialog-site");
  if (!dialog)
    return;
  if (dialog.open) {
    dialog.close();
    return;
  }
  const site = studio.data?.sites?.find((s) => s.id === siteId) ?? null;
  studio.editingSiteId = site?.id ?? null;
  studio.profileSiteId = site?.id ?? null;
  const nameField = field("site-name");
  const descField = field("site-desc");
  if (nameField)
    nameField.value = site?.name ?? suggestSiteName(seedUrl);
  if (descField)
    descField.value = site?.description ?? "";
  studio.envDraft = site ? site.environments.map((e) => ({ ...e })) : [{ name: "Staging", url: seedUrl }];
  renderEnvList();
  renderProfileList();
  openDialog(dialog);
  if (!site && nameField)
    nameField.select();
}
async function openProfiles(siteId) {
  const dialog = field("dialog-profile");
  if (!dialog || !deps)
    return;
  const site = studio.data?.sites?.find((s) => s.id === siteId) ?? null;
  if (!site) {
    deps.toast.show("บันทึกเว็บนี้ก่อน แล้วค่อยเพิ่มโปรไฟล์ล็อกอิน", { tone: "info" });
    return;
  }
  studio.profileSiteId = site.id;
  const title = $("profile-site-name");
  if (title)
    title.textContent = site.name;
  const note = $("login-note");
  if (note)
    note.textContent = "";
  renderProfileList();
  openDialog(dialog);
}
function ensurePolling() {
  if (pollTimer !== null || !deps)
    return;
  pollTimer = window.setInterval(async () => {
    if (!deps)
      return;
    const run = currentRun();
    if (!run || run.status !== "running" && run.status !== "paused") {
      stopPolling();
      return;
    }
    try {
      const live = await deps.api.live(run.id);
      studio.data = live.state;
      const latest = live.pages.find((p) => p.status === "running") ?? live.pages[live.pages.length - 1];
      if (latest && (!studio.pageId || studio.followLast))
        studio.pageId = latest.id;
      if (live.run && live.run.status !== "running" && live.run.status !== "paused") {
        const aiText = live.run.aiStatus ? ` · ${live.run.aiStatus}` : "";
        setNote(live.run.status === "stopped" ? "หยุดการรันแล้ว ผลที่เก็บได้ยังอยู่ครบ" : `รันเสร็จสิ้น ${live.run.done} ขั้น · คะแนนสุขภาพ ${live.run.healthScore ?? "-"}/100${aiText}`);
        studio.followLast = false;
        stopPolling();
      } else if (live.run?.aiStatus) {
        setNote(`กำลังสแกน: ${live.run.aiStatus}`);
      }
      renderAll();
    } catch (error) {
      setNote(`อัปเดตสถานะไม่สำเร็จ: ${errorMessage(error)}`);
    }
  }, 900);
}
function stopPolling() {
  if (pollTimer !== null)
    window.clearInterval(pollTimer);
  pollTimer = null;
}
function setViewport(id) {
  if (!VIEWPORTS.some((v) => v.id === id))
    return;
  studio.viewport = id;
  renderPills();
  renderViewerTabs();
}
async function startRun(opts) {
  if (studio.busy || !deps)
    return;
  if (studio.data?.engine?.engine !== "cdp") {
    const message = "ไม่พบ Chrome/Chromium — ติดตั้งเบราว์เซอร์ก่อนทดสอบ";
    deps.toast.show(message, { tone: "error" });
    setNote(message);
    return;
  }
  const url = opts.url ?? currentUrl();
  if (!isValidUrl(url)) {
    deps.toast.show("ลิงก์ยังไม่ถูกต้อง กรุณาวางลิงก์แบบ https://...", { tone: "warning" });
    setNote("ลิงก์ยังไม่ถูกต้อง");
    return;
  }
  if (!studio.viewport) {
    deps.toast.show("เลือกขนาดจอที่จะทดสอบก่อน", { tone: "warning" });
    return;
  }
  studio.busy = true;
  const runBtn = field("btn-run");
  if (runBtn)
    runBtn.disabled = true;
  try {
    const safeMode = true;
    const site = studio.data?.sites?.find((s) => s.environments?.some((e) => normalizeUrl(e.url) === url)) ?? null;
    const env = site?.environments.find((e) => normalizeUrl(e.url) === url);
    const label = site ? `${site.name} · ${env?.name ?? ""}` : new URL(url).host;
    const res = await deps.api.startRun({
      url,
      viewports: [studio.viewport],
      safeMode,
      mode: opts.mode ?? (site ? "site" : "url"),
      siteId: site?.id ?? null,
      label,
      onlyBrokenPaths: opts.onlyBrokenPaths
    });
    studio.data = res.state;
    studio.runId = res.run.id;
    studio.pageId = null;
    studio.pageHtml.clear();
    studio.followLast = true;
    setNote(`เริ่ม AI Scan แล้ว (${res.run.viewports.map((v) => viewportOf(v).short).join(", ")})`);
    renderAll();
    deps.ensurePolling();
  } catch (error) {
    deps.toast.show(`เริ่มรันไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
    setNote(`เริ่มรันไม่สำเร็จ: ${errorMessage(error)}`);
  } finally {
    studio.busy = false;
    if (runBtn)
      runBtn.disabled = false;
  }
}
async function handleAction(action, el) {
  if (!deps)
    return;
  switch (action) {
    case "set-viewport": {
      setViewport(el.dataset.viewport ?? "");
      return;
    }
    case "select-page": {
      studio.pageId = el.dataset.pageId ?? null;
      studio.followLast = false;
      renderAll();
      return;
    }
    case "viewer-tab": {
      const vp = el.dataset.viewport;
      studio.viewerViewport = vp;
      const pages = runPages();
      const path = selectedPage()?.path;
      const match = pages.find((p) => p.viewport === vp && p.path === path) ?? [...pages].reverse().find((p) => p.viewport === vp);
      if (match)
        studio.pageId = match.id;
      studio.followLast = false;
      renderAll();
      return;
    }
    case "toggle-finding": {
      const id = el.dataset.findingId;
      if (studio.expanded.has(id))
        studio.expanded.delete(id);
      else
        studio.expanded.add(id);
      renderAll();
      return;
    }
    case "bug-scope": {
      studio.scope = el.dataset.scope === "page" ? "page" : "run";
      renderAll();
      return;
    }
    case "ignore-finding": {
      try {
        studio.data = await deps.api.ignoreFinding(el.dataset.findingId);
        renderAll();
      } catch (error) {
        deps.toast.show(`อัปเดตบั๊กไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
    case "copy-curl": {
      const page = selectedPage();
      const filtered = page ? page.network.filter((r) => studio.netFilter === "all" || r.kind === studio.netFilter) : [];
      const req = filtered[Number(el.dataset.netIndex ?? -1)];
      if (!req)
        return;
      const ok = await copyToClipboard(curlCommand(req));
      deps.toast.show(ok ? "คัดลอก curl แล้ว" : "คัดลอกไม่สำเร็จ", { tone: ok ? "success" : "error" });
      return;
    }
    case "select-site": {
      const site = studio.data?.sites?.find((s) => s.id === el.dataset.siteId) ?? null;
      studio.selectedSiteId = site?.id ?? null;
      const env = site?.environments[0] ?? null;
      studio.activeEnvId = env?.id ?? null;
      const input = field("url-input");
      if (input && env)
        input.value = env.url;
      renderAll();
      setNote(site ? `เลือกเว็บ ${site.name} · ${env?.name ?? ""} ${env?.url ?? ""}` : "");
      return;
    }
    case "pick-env": {
      studio.selectedSiteId = el.dataset.siteId ?? null;
      studio.activeEnvId = el.dataset.envId ?? null;
      const env = studio.data?.sites?.find((s) => s.id === studio.selectedSiteId)?.environments?.find((e) => e.id === studio.activeEnvId);
      const input = field("url-input");
      if (input && env)
        input.value = env.url;
      renderAll();
      return;
    }
    case "edit-site":
      studio.confirmDeleteSiteId = null;
      openSiteDialog(el.dataset.siteId ?? null);
      return;
    case "delete-site":
      studio.confirmDeleteSiteId = el.dataset.siteId ?? null;
      renderAll();
      return;
    case "cancel-delete-site":
      studio.confirmDeleteSiteId = null;
      renderAll();
      return;
    case "confirm-delete-site": {
      const siteId = el.dataset.siteId ?? "";
      if (!siteId)
        return;
      try {
        studio.data = await deps.api.deleteSite(siteId);
        studio.confirmDeleteSiteId = null;
        if (studio.selectedSiteId === siteId) {
          const next = studio.data.sites[0] ?? null;
          studio.selectedSiteId = next?.id ?? null;
          studio.activeEnvId = next?.environments[0]?.id ?? null;
        }
        renderAll();
        deps.toast.show("ลบเว็บที่บันทึกแล้ว", { tone: "success" });
      } catch (error) {
        deps.toast.show(`ลบเว็บไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
    case "open-profiles":
      openProfiles(el.dataset.siteId ?? studio.selectedSiteId);
      return;
    case "pick-scenario": {
      const id = el.dataset.scenarioId ?? null;
      const picked = studio.data?.scenarios.find((s) => s.id === id) ?? null;
      studio.scenarioId = picked?.id ?? null;
      studio.confirmDeleteScenarioId = null;
      const prompt = field("scenario-prompt");
      if (prompt && picked)
        prompt.value = picked.prompt;
      renderScenario();
      return;
    }
    case "delete-scenario":
      studio.confirmDeleteScenarioId = el.dataset.scenarioId ?? null;
      renderScenario();
      return;
    case "cancel-delete-scenario":
      studio.confirmDeleteScenarioId = null;
      renderScenario();
      return;
    case "confirm-delete-scenario": {
      const id = el.dataset.scenarioId ?? "";
      if (!id)
        return;
      try {
        studio.data = await deps.api.deleteScenario(id);
        studio.confirmDeleteScenarioId = null;
        if (studio.scenarioId === id)
          studio.scenarioId = studio.data.scenarios[0]?.id ?? null;
        renderScenario();
        deps.toast.show("ลบโจทย์ที่บันทึกไว้แล้ว", { tone: "success" });
      } catch (error) {
        deps.toast.show(`ลบโจทย์ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
    case "remove-env":
      readEnvDraft();
      studio.envDraft.splice(Number(el.dataset.envIndex), 1);
      renderEnvList();
      return;
    case "profile-login": {
      const profileId = el.dataset.profileId;
      const profile = studio.data?.profiles.find((p) => p.id === profileId);
      const owner = studio.data?.sites?.find((s) => s.id === profile?.siteId);
      const envId = el.dataset.envId || studio.activeEnvId;
      const url = owner?.environments.find((e) => e.id === envId)?.url ?? owner?.environments[0]?.url ?? currentUrl();
      const note = $("login-note");
      try {
        const res = await deps.api.openLogin(profileId, url);
        studio.data = res.state;
        renderProfileList();
        if (note)
          note.textContent = `เปิดหน้าต่าง ${res.browserName ?? "เบราว์เซอร์"} ด้วยโปรไฟล์แยกสำหรับ ${url} แล้ว — ล็อกอินในหน้าต่างนั้นครั้งเดียว แล้วกลับมากด “ล็อกอินเสร็จแล้ว” (แอปเก็บเฉพาะสถานะเซสชัน ไม่เก็บรหัสผ่าน)`;
      } catch (error) {
        if (note)
          note.textContent = `เปิดหน้าต่างล็อกอินไม่สำเร็จ: ${errorMessage(error)}`;
      }
      return;
    }
    case "profile-connected": {
      try {
        studio.data = await deps.api.markLogin(el.dataset.profileId, "connected");
        renderProfileList();
        renderAll();
        const note = $("login-note");
        if (note)
          note.textContent = "บันทึก session ของโปรไฟล์นี้แล้ว ใช้ได้ 8 ชั่วโมง";
      } catch (error) {
        deps.toast.show(`บันทึก session ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
    case "profile-clear": {
      try {
        studio.data = await deps.api.markLogin(el.dataset.profileId, "cleared");
        renderProfileList();
        renderAll();
        const note = $("login-note");
        if (note)
          note.textContent = "ล้าง session ของโปรไฟล์นี้แล้ว";
      } catch (error) {
        deps.toast.show(`ล้าง session ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
    case "profile-delete": {
      try {
        studio.data = await deps.api.deleteProfile(el.dataset.profileId);
        renderProfileList();
        renderAll();
      } catch (error) {
        deps.toast.show(`ลบโปรไฟล์ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
      }
      return;
    }
  }
}
async function reloadFromBackend() {
  if (!deps)
    return false;
  try {
    studio.data = await deps.api.load();
    if (!studio.runId && studio.data.activeRunId)
      studio.runId = studio.data.activeRunId;
    if (!studio.runId && studio.data.runs[0])
      studio.runId = studio.data.runs[0].id;
    const pages = runPages();
    if (!studio.pageId && pages.length)
      studio.pageId = pages[pages.length - 1].id;
    if (!studio.selectedSiteId && studio.data.sites[0]) {
      studio.selectedSiteId = studio.data.sites[0].id;
      studio.activeEnvId = studio.data.sites[0].environments[0]?.id ?? null;
      const input = field("url-input");
      if (input && !input.value)
        input.value = studio.data.sites[0].environments[0]?.url ?? "";
    }
    renderAll();
    const run = currentRun();
    if (run && (run.status === "running" || run.status === "paused"))
      ensurePolling();
    if (run) {
      const label = run.status === "completed" ? "รันเสร็จสิ้น" : run.status === "paused" ? "พักอยู่ที่" : run.status === "stopped" ? "หยุดกลางทางที่" : run.status === "failed" ? "ล้มเหลว" : "กำลังรัน";
      setNote(`${label} ${run.done}/${run.total} หน้า${run.healthScore !== null ? ` · คะแนนสุขภาพ ${run.healthScore}/100` : ""}`);
    }
    return true;
  } catch (error) {
    setNote(`โหลดข้อมูลจาก backend ไม่สำเร็จ: ${errorMessage(error)}`);
    const list = $("progress-list");
    if (list)
      list.innerHTML = `<div class="pp-banner" data-tone="error">เชื่อมต่อ backend ไม่ได้ — ${esc(errorMessage(error))} <button class="pp-button" type="button" data-pp-backend-refresh>ลองอีกครั้ง</button></div>`;
    return false;
  }
}
async function quickSaveSite(url) {
  if (!deps)
    return;
  const normalized = normalizeUrl(url);
  if (!normalized) {
    deps.toast.show("วางลิงก์ก่อนนะครับ แล้วค่อยกดบันทึกเว็บ", { tone: "warning" });
    openSiteDialog(null, url);
    return;
  }
  const existing = studio.data?.sites?.find((s) => s.environments?.some((e) => normalizeUrl(e.url) === normalized));
  const name = existing?.name ?? (suggestSiteName(normalized) || "เว็บใหม่");
  const environments = existing ? existing.environments.map((e) => ({ id: e.id, name: e.name, url: normalizeUrl(e.url) })) : [{ name: "Staging", url: normalized }];
  try {
    studio.data = await deps.api.saveSite({ id: existing?.id, name, description: existing?.description ?? "", environments });
    const saved = (existing ? studio.data.sites.find((s) => s.id === existing.id) : studio.data.sites.find((s) => s.name === name)) ?? studio.data.sites[0];
    if (saved) {
      studio.selectedSiteId = saved.id;
      studio.activeEnvId = saved.environments.find((e) => normalizeUrl(e.url) === normalized)?.id ?? saved.environments[0]?.id ?? null;
      studio.profileSiteId = saved.id;
    }
    renderAll();
    renderProfileList();
    const save = $("status-save");
    if (save)
      save.textContent = `บันทึกล่าสุด ${formatDateTime(Date.now())}`;
    deps.toast.show(existing ? `เว็บนี้มีอยู่แล้ว — บันทึก ${name} · ${normalized} อีกครั้งแล้ว` : `บันทึกเว็บ ${name} แล้ว · ${normalized} — ตั้งชื่อหรือเพิ่มสภาพแวดล้อมต่อได้`, { tone: "success" });
    openSiteDialog(saved?.id ?? null, normalized);
  } catch (error) {
    deps.toast.show(`บันทึกเว็บไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}
async function saveSiteFromDialog() {
  if (!deps)
    return;
  readEnvDraft();
  const name = field("site-name")?.value.trim() ?? "";
  const desc = field("site-desc")?.value.trim() ?? "";
  const envs = studio.envDraft.filter((e) => e.name.trim() && e.url.trim()).map((e) => ({ id: e.id, name: e.name.trim(), url: normalizeUrl(e.url) }));
  if (!name) {
    deps.toast.show("ใส่ชื่อเว็บด้วยครับ", { tone: "warning" });
    return;
  }
  if (envs.length === 0) {
    deps.toast.show("เพิ่มสภาพแวดล้อมอย่างน้อยหนึ่งรายการพร้อม URL", { tone: "warning" });
    return;
  }
  try {
    studio.data = await deps.api.saveSite({ id: studio.editingSiteId ?? undefined, name, description: desc, environments: envs });
    const saved = studio.data.sites.find((s) => s.name === name) ?? studio.data.sites[0];
    studio.selectedSiteId = saved?.id ?? studio.selectedSiteId;
    studio.activeEnvId = saved?.environments[0]?.id ?? studio.activeEnvId;
    studio.profileSiteId = saved?.id ?? studio.profileSiteId;
    const input = field("url-input");
    if (input && saved?.environments[0])
      input.value = saved.environments[0].url;
    field("dialog-site")?.close();
    renderAll();
    renderProfileList();
    const save = $("status-save");
    if (save)
      save.textContent = `บันทึกล่าสุด ${formatDateTime(Date.now())}`;
    deps.toast.show(`บันทึกเว็บ ${name} แล้ว`, { tone: "success" });
  } catch (error) {
    deps.toast.show(`บันทึกเว็บไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}
async function addProfileFromDialog() {
  if (!deps || !studio.profileSiteId)
    return;
  const nameField = field("profile-name");
  const roleField = field("profile-role");
  const name = nameField?.value.trim() ?? "";
  if (!name) {
    deps.toast.show("ใส่ชื่อโปรไฟล์ก่อน", { tone: "warning" });
    return;
  }
  try {
    studio.data = await deps.api.saveProfile({ siteId: studio.profileSiteId, name, role: roleField?.value.trim() ?? "", environmentId: studio.activeEnvId });
    if (nameField)
      nameField.value = "";
    if (roleField)
      roleField.value = "";
    renderProfileList();
    renderAll();
  } catch (error) {
    deps.toast.show(`เพิ่มโปรไฟล์ไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}
async function togglePauseResume(kind) {
  if (!deps)
    return;
  const run = currentRun();
  if (!run)
    return;
  try {
    if (kind === "pause") {
      await deps.api.pause(run.id);
      setNote("กำลังพักการรัน… หน้าปัจจุบันจะจบแล้วหยุดรอที่หน้าถัดไป");
    } else if (kind === "resume") {
      await deps.api.resume(run.id);
      setNote("ทำต่อแล้ว");
    } else {
      await deps.api.stop(run.id);
      setNote("สั่งหยุดแล้ว ผลที่เก็บได้ยังอยู่");
    }
    renderRunControls();
  } catch (error) {
    setNote(`${kind === "pause" ? "พัก" : kind === "resume" ? "ทำต่อ" : "หยุด"}ไม่สำเร็จ: ${errorMessage(error)}`);
  }
}
function rerunFailed() {
  const run = currentRun();
  const btn = field("btn-rerun-failed");
  if (!run || !btn)
    return;
  let paths = [];
  try {
    paths = JSON.parse(btn.dataset.paths ?? "[]");
  } catch {
    paths = [];
  }
  if (paths.length === 0)
    return;
  startRun({ url: run.url, mode: run.mode, onlyBrokenPaths: paths });
}

// src/studio/scenario.ts
var ctx = null;
function bindScenario(next) {
  ctx = next;
}
function promptText() {
  return field("scenario-prompt")?.value.trim() ?? "";
}
function showScenarioWorking(message) {
  const card = field("scenario-card");
  if (!card)
    return;
  card.innerHTML = `<div class="qa-loader-wrap" role="status" aria-live="polite"><img src="/__ponpoko/ponpoko-loading.svg" alt="" width="40" height="40"><span class="qa-sub">${message}</span></div>`;
}
async function parseScenario() {
  if (!ctx)
    return;
  const prompt = promptText();
  if (!prompt) {
    ctx.toast.show("พิมพ์โจทย์ก่อนนะครับ", { tone: "warning" });
    return;
  }
  setNote("กำลังให้ AI แปลงโจทย์เป็นขั้นตอน…");
  showScenarioWorking("AI กำลังแปลงโจทย์เป็นขั้นตอน");
  try {
    const res = await ctx.api.parseScenario(prompt);
    studio.data = res.state;
    studio.scenarioId = res.scenario.id;
    studio.confirmDeleteScenarioId = null;
    renderScenario();
    const converted = res.scenario.steps.length;
    setNote(`AI แปลงโจทย์เป็น ${converted} ขั้นตอนแล้ว ตรวจแล้วกด “รันขั้นตอน”`);
  } catch (error) {
    const message = errorMessage(error);
    const card = field("scenario-card");
    if (card)
      card.innerHTML = `<div class="pp-banner" data-tone="error">แปลงโจทย์ด้วย AI ไม่สำเร็จ — ${esc(message)}</div>`;
    setNote(`แปลงโจทย์ด้วย AI ไม่สำเร็จ: ${message}`);
    ctx.toast.show(`แปลงโจทย์ด้วย AI ไม่สำเร็จ: ${message}`, { tone: "error" });
  }
}
async function runCurrentScenario(baseUrl) {
  if (!ctx)
    return;
  const scenario = studio.data?.scenarios.find((s) => s.id === studio.scenarioId) ?? studio.data?.scenarios[0];
  if (!scenario)
    return;
  const base = baseUrl;
  if (!isValidUrl(base)) {
    ctx.toast.show("กรุณาวาง URL ของเว็บที่ต้องการทดสอบก่อนรันขั้นตอน", { tone: "warning" });
    return;
  }
  try {
    const res = await ctx.api.runScenario(scenario.id, base, true);
    studio.data = res.state;
    renderScenario();
    const passed = res.results.filter((r) => r.status === "passed").length;
    const blocked = res.results.filter((r) => r.status === "blocked").length;
    setNote(`รันขั้นตอนแล้ว: ผ่าน ${passed}/${res.results.length}${blocked ? ` · Safe Mode หยุดไว้ ${blocked} ขั้น` : ""}`);
  } catch (error) {
    ctx.toast.show(`รันขั้นตอนไม่สำเร็จ: ${errorMessage(error)}`, { tone: "error" });
  }
}

// pages/studio/main.ts
function byId(id) {
  return document.getElementById(id);
}
function bindEvents() {
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!target)
      return;
    if (target.closest("[data-pp-backend-refresh]")) {
      reloadFromBackend();
      return;
    }
    const drawerTrigger = target.closest("[data-pp-toggle]");
    if (drawerTrigger && window.matchMedia("(max-width: 1040px)").matches) {
      const app = byId("app");
      const which = drawerTrigger.dataset.ppToggle ?? "";
      if (app && (which === "sidebar" || which === "inspector")) {
        const open = app.dataset.qaDrawer === which;
        app.dataset.qaDrawer = open ? "" : which;
        drawerTrigger.setAttribute("aria-expanded", String(!open));
      }
    }
    const openTrigger = target.closest("[data-open]");
    if (openTrigger) {
      const id = openTrigger.dataset.open;
      if (id === "dialog-site")
        openSiteDialog(null, currentUrl());
      else
        document.getElementById(id)?.showModal();
      return;
    }
    const actionEl = target.closest("[data-action]");
    if (actionEl)
      handleAction(actionEl.dataset.action, actionEl);
  });
  field("url-input")?.addEventListener("keydown", (event) => {
    if (event.key === "Enter")
      startRun({});
  });
  byId("btn-run")?.addEventListener("click", () => void startRun({}));
  byId("btn-save-site")?.addEventListener("click", () => void quickSaveSite(currentUrl()));
  field("viewport-select")?.addEventListener("change", (event) => {
    setViewport(event.target.value);
  });
  byId("btn-pause")?.addEventListener("click", () => void togglePauseResume("pause"));
  byId("btn-resume")?.addEventListener("click", () => void togglePauseResume("resume"));
  byId("btn-stop")?.addEventListener("click", () => void togglePauseResume("stop"));
  byId("btn-rerun-failed")?.addEventListener("click", () => rerunFailed());
  byId("btn-add-env")?.addEventListener("click", () => addEnvRow());
  byId("btn-save-site-confirm")?.addEventListener("click", () => void saveSiteFromDialog());
  byId("btn-add-profile")?.addEventListener("click", () => void addProfileFromDialog());
  byId("btn-scenario-parse")?.addEventListener("click", () => void parseScenario());
  byId("btn-scenario-run")?.addEventListener("click", () => void runCurrentScenario(currentUrl()));
  field("show-ignored")?.addEventListener("change", (event) => {
    setShowIgnored(event.target.checked);
  });
  field("net-filter")?.addEventListener("change", (event) => {
    setNetFilter(event.target.value);
    renderNetwork();
    initSurfaceTooltips({ root: document });
  });
  window.addEventListener("ponpoko:fault-recheck", () => void reloadFromBackend());
  window.addEventListener("pagehide", () => {
    stopPolling();
    if (heartbeat !== null)
      window.clearInterval(heartbeat);
    heartbeat = null;
  });
}
var heartbeat = null;
var CONNECTION_LOST = "backend ไม่ตอบสนอง";
function startHeartbeat(host) {
  const fail = (detail) => {
    const message = `เชื่อมต่อ backend ไม่ได้ — ${detail}`;
    const hint = byId("topbar-state");
    if (hint)
      hint.textContent = CONNECTION_LOST;
    const note = byId("run-note");
    if (note)
      note.textContent = message;
    const list = byId("progress-list");
    if (list && !list.querySelector(".qa-page-row") && !list.querySelector(".pp-banner")) {
      list.innerHTML = `<div class="pp-banner" data-tone="error" data-conn-banner="true">เชื่อมต่อ backend ไม่ได้ (${detail}) <button class="pp-button" type="button" data-pp-backend-refresh>ลองอีกครั้ง</button></div>`;
    }
  };
  const ping = async () => {
    if (document.visibilityState === "hidden")
      return;
    try {
      const answer = await host.backend("app.status");
      if (!answer || typeof answer !== "object") {
        fail("backend ไม่ตอบกลับข้อมูล");
        return;
      }
      const hint = byId("topbar-state");
      if (hint && hint.textContent === CONNECTION_LOST)
        hint.textContent = "";
      if (byId("progress-list")?.querySelector("[data-conn-banner]"))
        reloadFromBackend();
    } catch (error) {
      fail(error instanceof Error ? error.message : String(error));
    }
  };
  heartbeat = window.setInterval(() => void ping(), 15000);
}
mountSurface(async ({ host, showBanner, clearBanner }) => {
  clearBanner();
  const toast = createToastManager({});
  const progress = byId("progress-list");
  if (progress)
    progress.innerHTML = `<div class="qa-loader-wrap"><img src="/__ponpoko/ponpoko-loading.svg" alt="" width="40" height="40"><span class="qa-sub">กำลังโหลดข้อมูล</span></div>`;
  if (!host) {
    showBanner("ต้องเปิดหน้านี้ภายใน Ponpoko จึงจะเรียก backend ได้");
    return;
  }
  const api = createApi(host);
  bindApi(api);
  bindDeps({ api, toast, ensurePolling });
  bindScenario({ api, toast });
  bindEvents();
  initSurfaceTooltips({ root: document });
  const ok = await reloadFromBackend();
  document.documentElement.dataset.ppReady = "true";
  await host.ready();
  if (!ok)
    showBanner("backend ไม่ตอบสนอง — ลองอีกครั้งด้วยปุ่มในหน้า");
  startHeartbeat(host);
});
