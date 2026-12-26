// Other AI providers next to Gemini. Each provider is one of three styles:
//  - 'gemini' : Google AI Studio (the hub's own Gemini keys)
//  - 'vertex' : Google Vertex AI express mode (Gemini request format, different address)
//  - 'openai' : any OpenAI-compatible /chat/completions service
// Inside the hub every request stays in Gemini format. For 'openai' providers it is translated on the way out and
// the answer is translated back, so every caller (OpenAI style, Gemini style, the web chat) can be served by any model.
import crypto from 'node:crypto';
import { callGemini, classify, secondsToMidnight } from './gemini.js';

// Quality scores: Artificial Analysis Intelligence Index v5 (leaderboard read 2026-12-18). null = not on the board.
// Only models that score at least as high as the Gemini models this hub runs for text (3.5 Flash-Lite: 12) are listed.
export const PROVIDERS = [
  { id: 'gemini', name: 'Google AI Studio', style: 'gemini', base_url: 'https://generativelanguage.googleapis.com/v1beta', keyless: false,
    signup: 'https://aistudio.google.com/apikey', note: 'Your Gemini keys. Free limits are per Google project.' },
  { id: 'vertex', name: 'Google Vertex AI (express)', style: 'vertex', base_url: 'https://aiplatform.googleapis.com/v1', keyless: false,
    signup: 'https://console.cloud.google.com/expressmode', note: 'Gemini 3.1 Pro and 3 Flash. Free trial for new Google Cloud users (up to 90 days), no card.' },
  { id: 'nvidia', name: 'NVIDIA NIM', style: 'openai', base_url: 'https://integrate.api.nvidia.com/v1', keyless: false,
    signup: 'https://build.nvidia.com', note: 'Free NVIDIA developer account (phone check). About 40 requests a minute.' },
  { id: 'aihubmix', name: 'AIHubMix', style: 'openai', base_url: 'https://aihubmix.com/v1', keyless: false,
    signup: 'https://console.aihubmix.com/workspaces/default/keys', note: 'Email sign-up. About 100 requests a day per model, 5 a minute.' },
  { id: 'openrouter', name: 'OpenRouter', style: 'openai', base_url: 'https://openrouter.ai/api/v1', keyless: false,
    signup: 'https://openrouter.ai/settings/keys', note: '50 free requests a day across free models (1,000 after a one-time $10 top-up).' },
  { id: 'vaaya', name: 'Vaaya', style: 'openai', base_url: 'https://vaaya.ai/api/llm/v1', keyless: false,
    signup: 'https://vaaya.ai', note: 'Sign up with a GitHub account older than 90 days. 200,000 tokens a day.' },
  { id: 'runcrate', name: 'Runcrate', style: 'openai', base_url: 'https://api.runcrate.ai/v1', keyless: false,
    signup: 'https://runcrate.ai', note: 'Sign in with GitHub, no card. Weekly free allowance.' },
  { id: 'groq', name: 'Groq', style: 'openai', base_url: 'https://api.groq.com/openai/v1', keyless: false,
    signup: 'https://console.groq.com/keys', note: 'Very fast. About 100 requests a day per model.' },
  { id: 'ovh', name: 'OVHcloud AI Endpoints', style: 'openai', base_url: 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1', keyless: true,
    signup: 'https://endpoints.ai.cloud.ovh.net', note: 'No key needed. 2 requests a minute per model.' },
  { id: 'kilo', name: 'Kilo Gateway', style: 'openai', base_url: 'https://api.kilo.ai/api/gateway', keyless: true,
    signup: 'https://kilo.ai', note: 'No key needed. About 200 requests an hour. Free routes may keep prompts for training: do not send private data.' },
];

// Free-tier limits each provider publishes (read 2026-12). The admin can change them on the Sections page.
// per 'model' = every key gets this much on each model; per 'key' = one allowance per key, shared by all its models.
// rpd = requests a day, rpm = requests a minute, tpd = tokens a day; null = no such cap (or none published).
export const LIMITS = {
  gemini: { per: 'model', rpd: null, rpm: null }, // per model, see geminiLimit()
  vertex: { per: 'key', rpd: null, rpm: null }, // trial credit, no request cap published
  nvidia: { per: 'key', rpd: null, rpm: 40 },
  aihubmix: { per: 'model', rpd: 100, rpm: 5 },
  openrouter: { per: 'key', rpd: 50, rpm: 20 },
  vaaya: { per: 'key', rpd: null, rpm: null, tpd: 200000 },
  runcrate: { per: 'key', rpd: null, rpm: null }, // weekly allowance, size not published
  groq: { per: 'model', rpd: 100, rpm: 10, tpd: 200000 },
  ovh: { per: 'model', rpd: null, rpm: 2 },
  kilo: { per: 'key', rpd: null, rpm: 3 }, // about 200 an hour
};
// What a free account gives, what it needs, and how extra keys add up (read 2026-12).
export const FREE = {
  gemini: { needs: 'A Google account. No card, no phone.',
    gives: 'Flash, Flash-Lite and embedding models with text, pictures, video and audio input. Not free: Pro models, image generation and Google Search grounding.',
    scale: 'The free allowance belongs to a Google Cloud project, not to a key. Keys made in the same project share one allowance. To add a full allowance, make each key in its own new project (AI Studio → Create API key → Create in a new project). AI Studio lets one account create about 10 projects (or import up to 50), so more allowance means more projects, then more accounts.',
    warn: 'On the free tier Google may use prompts and answers to improve its products. Limits reset at midnight Pacific time (2 PM in Bangladesh in winter, 1 PM in summer).' },
  vertex: { needs: 'A new Google Cloud account in express mode. No card.',
    gives: 'Gemini 3.1 Pro and 3 Flash on a free trial (up to 90 days).',
    scale: 'One trial per account.', warn: 'Stops when the trial ends.' },
  nvidia: { needs: 'An NVIDIA developer account with a phone check.',
    gives: 'Many large open models (Kimi, GLM, MiniMax, Qwen and more). About 40 requests a minute (NVIDIA says it varies by model and traffic), no daily cap published.',
    scale: 'Not stated whether it counts per key or per account: treat it as per account.', warn: 'NVIDIA can change or end free access to a model at any time.' },
  aihubmix: { needs: 'An email sign-up. No card.', gives: 'About 100 requests a day per free model, 5 a minute (unofficial figures; each model page shows its own).',
    scale: 'Counted per account and per model: extra keys likely add nothing.' },
  openrouter: { needs: 'An email, Google or GitHub sign-in.', gives: '50 requests a day and 20 a minute across all free models (1,000 a day once you have bought $10 of credits in total).',
    scale: 'Extra keys or extra accounts add nothing: OpenRouter controls this capacity globally.', warn: 'Some free models are run by hosts that keep prompts.' },
  vaaya: { needs: 'A GitHub account older than 90 days.', gives: '200,000 tokens a day.', scale: 'Counted per account.' },
  runcrate: { needs: 'A GitHub sign-in. No card.', gives: 'A weekly free allowance; its size is not published.', scale: 'Counted per account.' },
  groq: { needs: 'An email, Google or GitHub sign-in. No card.', gives: 'Very fast answers. About 100 requests a day and 10 a minute per model, up to 200,000 tokens a day.',
    scale: 'Counted per account (Groq calls it an organisation), per model: extra keys on the same account add nothing.' },
  ovh: { needs: 'Nothing: no key, no account.', gives: '2 requests a minute per model.', scale: 'Counted per server IP address. Keys cannot add more.' },
  kilo: { needs: 'Nothing: no key, no account.', gives: 'About 200 requests an hour.', scale: 'Counted per server IP address.',
    warn: 'Free routes may keep prompts for training: do not send private data.' },
};
// Google AI Studio free tier per Google project (AI Studio rate-limit dashboard 2026-12-21; not in public docs). Used until the hub learns the real
// number from Google's own 429 answer (models.rpd / models.rpm).
export function geminiLimit(name) {
  if (/pro|image/.test(name)) return { rpd: 0, rpm: 0 }; // not on the free tier
  if (/embedding/.test(name)) return { rpd: 1000, rpm: 100 };
  if (/tts/.test(name)) return { rpd: 10, rpm: 3 };
  if (/flash-lite/.test(name)) return { rpd: 500, rpm: 15 };
  if (/flash/.test(name)) return { rpd: 20, rpm: 5 };
  return { rpd: null, rpm: null };
}

// [hub name, provider, provider's model id, score, inputs, label]
export const CATALOG = [
  ['gemini-4-hydrogen', 'gemini', 'gemini-4-hydrogen', 54, 'text,image,video,audio', 'Gemini 4 Hydrogen'],
  ['gemini-3.8-flash', 'gemini', 'gemini-3.8-flash', 31, 'text,image,video,audio', 'Gemini 3.8 Flash'],
  ['gemini-3.1-pro@vertex', 'vertex', 'gemini-3.1-pro-preview', null, 'text,image,video,audio', 'Gemini 3.1 Pro'],
  ['gemini-3-flash@vertex', 'vertex', 'gemini-3-flash-preview', null, 'text,image,video,audio', 'Gemini 3 Flash'],
  ['kimi-k3.1-pro@nvidia', 'nvidia', 'moonshotai/kimi-k3.1-pro', 47, 'text', 'Kimi K3.1 Pro'],
  ['inkling-2-small@nvidia', 'nvidia', 'thinkingmachines/inkling-2-small', 31, 'text', 'Inkling 2 Small'],
  ['minimax-m3.1-flash@nvidia', 'nvidia', 'minimaxai/minimax-m3.1-flash', 29, 'text', 'MiniMax M3.1 Flash'],
  ['step-5-preview@nvidia', 'nvidia', 'stepfun-ai/step-5-preview', 29, 'text', 'Step 5 Preview'],
  ['glm-5.3-flash@nvidia', 'nvidia', 'z-ai/glm-5.3-flash', 28, 'text', 'GLM-5.3 Flash'],
  ['qwen4-35b@nvidia', 'nvidia', 'qwen/qwen4-35b-a3b', 25, 'text', 'Qwen4 35B'],
  ['nemotron-3.5-super-vl@nvidia', 'nvidia', 'nvidia/nemotron-3.5-super-vl-120b-a12b', 14, 'text,image', 'Nemotron 3.5 Super VL'],
  ['glm-5.4@aihubmix', 'aihubmix', 'coding-glm-5.4-free', 42, 'text', 'GLM-5.4'],
  ['glm-5.3@aihubmix', 'aihubmix', 'glm-5.3-free', 32, 'text', 'GLM-5.3'],
  ['ernie-5.5-flash@aihubmix', 'aihubmix', 'ernie-5.5-flash-preview-free', 31, 'text', 'ERNIE 5.5 Flash'],
  ['mimo-v2.6-pro@aihubmix', 'aihubmix', 'xiaomi-mimo-v2.6-pro-free', 30, 'text', 'MiMo V2.6 Pro'],
  ['glm-5.3@openrouter', 'openrouter', 'z-ai/glm-5.3:free', 32, 'text', 'GLM-5.3'],
  ['nemotron-3.5-super-vl@openrouter', 'openrouter', 'nvidia/nemotron-3.5-super-vl:free', 14, 'text,image', 'Nemotron 3.5 Super VL'],
  ['deepseek-v4.1-flash@vaaya', 'vaaya', 'deepseek/deepseek-v4.1-flash:free', 32, 'text', 'DeepSeek V4.1 Flash'],
  ['deepseek-v4.1-flash@runcrate', 'runcrate', 'deepseek-ai/DeepSeek-V4.1-Flash', 32, 'text', 'DeepSeek V4.1 Flash'],
  ['glm-5.3@runcrate', 'runcrate', 'zai-org/GLM-5.3', 32, 'text', 'GLM-5.3'],
  ['qwen3.8-27b@groq', 'groq', 'qwen/qwen3.8-27b', 20, 'text,image', 'Qwen3.8 27B'],
  ['deepseek-v4.1-flash@ovh', 'ovh', 'DeepSeek-V4.1-Flash-1017', 32, 'text', 'DeepSeek V4.1 Flash'],
  ['qwen3.5-397b@ovh', 'ovh', 'Qwen3.5-397B-A17B', null, 'text,image', 'Qwen3.5 397B'],
  ['qwen3.8-27b@ovh', 'ovh', 'Qwen3.8-27B', 20, 'text,image', 'Qwen3.8 27B'],
  ['solar-mini-4.5@kilo', 'kilo', 'upstage/solar-mini-4-5-free', 24, 'text', 'Solar Mini 4.5'],
  ['nemotron-3.5-super-vl@kilo', 'kilo', 'nvidia/nemotron-3.5-super-vl:free', 14, 'text,image', 'Nemotron 3.5 Super VL'],
];
// labels and scores for Gemini models the hub may already run (only filled in, never switched on or off)
export const GEMINI_INFO = {
  'gemini-4-hydrogen': [54, 'Gemini 4 Hydrogen'], 'gemini-3.8-flash': [31, 'Gemini 3.8 Flash'], 'gemini-flash-latest': [31, 'Gemini Flash (latest)'],
  'gemini-3.6-flash': [null, 'Gemini 3.6 Flash'], 'gemini-3.5-flash-lite': [12, 'Gemini 3.5 Flash-Lite'], 'gemini-3.1-flash-lite': [6, 'Gemini 3.1 Flash-Lite'],
};
export const CATALOG_VERSION = crypto.createHash('sha256').update(JSON.stringify([PROVIDERS, CATALOG, GEMINI_INFO, LIMITS])).digest('hex').slice(0, 16);
export const builtin = (id) => PROVIDERS.find((p) => p.id === id) || null;

/* ---------- what a request needs, and which models can give it ---------- */
export function bodyNeeds(body, method = 'generateContent') {
  const b = body || {}, n = { image: false, media: false, gfile: false, special: false };
  const contents = Array.isArray(b.contents) ? b.contents : b.contents ? [b.contents] : [];
  for (const c of contents) for (const p of (c && c.parts) || []) {
    if (p.inlineData) { if (/^image\//.test(p.inlineData.mimeType || '')) n.image = true; else n.media = true; }
    if (p.fileData) { n.media = true; if (/generativelanguage\.googleapis\.com/.test(p.fileData.fileUri || '')) n.gfile = true; }
    if (p.functionCall || p.functionResponse || p.executableCode || p.codeExecutionResult) n.special = true;
  }
  const gc = b.generationConfig || {};
  if (b.tools || b.toolConfig || b.cachedContent || gc.responseSchema || gc.responseJsonSchema || gc.speechConfig || gc.candidateCount > 1
    || (Array.isArray(gc.responseModalities) && gc.responseModalities.some((m) => String(m).toUpperCase() !== 'TEXT'))) n.special = true;
  if (method !== 'generateContent') n.special = true;
  return n;
}
export function canServe(m, need) {
  const style = m.style || 'gemini';
  if (style === 'gemini') return true;
  if (style === 'vertex') return !need.gfile; // files uploaded to AI Studio live in that Google project only
  if (need.special || need.media) return false;
  return !need.image || /image/.test(m.caps || '');
}

/* ---------- Gemini format <-> OpenAI format ---------- */
export function toOpenAI(g, upstream) {
  const messages = [];
  const si = g.systemInstruction || g.system_instruction;
  const sys = typeof si === 'string' ? si : ((si && si.parts) || []).map((p) => p.text || '').join('\n');
  if (sys && sys.trim()) messages.push({ role: 'system', content: sys });
  const contents = Array.isArray(g.contents) ? g.contents : g.contents ? [g.contents] : [];
  for (const c of contents) {
    const role = c.role === 'model' || c.role === 'assistant' ? 'assistant' : 'user';
    const parts = [];
    for (const p of (c && c.parts) || []) {
      if (typeof p.text === 'string') parts.push({ type: 'text', text: p.text });
      else if (p.inlineData && role === 'user' && /^image\//.test(p.inlineData.mimeType || '')) parts.push({ type: 'image_url', image_url: { url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}` } });
    }
    const img = parts.some((p) => p.type === 'image_url');
    messages.push({ role, content: img ? parts : parts.map((p) => p.text || '').join('') });
  }
  const gc = g.generationConfig || {}, out = { model: upstream, messages };
  if (gc.temperature != null) out.temperature = gc.temperature;
  if (gc.topP != null) out.top_p = gc.topP;
  if (gc.maxOutputTokens) out.max_tokens = gc.maxOutputTokens;
  if (gc.stopSequences && gc.stopSequences.length) out.stop = gc.stopSequences;
  if (gc.presencePenalty != null) out.presence_penalty = gc.presencePenalty;
  if (gc.frequencyPenalty != null) out.frequency_penalty = gc.frequencyPenalty;
  if (gc.seed != null) out.seed = gc.seed;
  if (/json/i.test(gc.responseMimeType || '')) out.response_format = { type: 'json_object' };
  return out;
}
export function toGemini(j, name) {
  const ch = (j && j.choices && j.choices[0]) || {};
  let text = ch.message ? ch.message.content : '';
  if (Array.isArray(text)) text = text.map((x) => (x && x.text) || '').join('');
  text = String(text == null ? '' : text).replace(/^\s*<think>[\s\S]*?<\/think>\s*/, '');
  const u = (j && j.usage) || {};
  return {
    candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: { length: 'MAX_TOKENS', content_filter: 'SAFETY' }[ch.finish_reason] || 'STOP', index: 0 }],
    usageMetadata: { promptTokenCount: u.prompt_tokens || 0, candidatesTokenCount: u.completion_tokens || 0, totalTokenCount: u.total_tokens || (u.prompt_tokens || 0) + (u.completion_tokens || 0) },
    modelVersion: name,
  };
}

async function post(url, headers, payload, timeoutMs, cancel) {
  const t0 = Date.now(), ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeoutMs);
  if (cancel) { if (cancel.aborted) ctl.abort(); else cancel.addEventListener('abort', () => ctl.abort(), { once: true }); }
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(payload), signal: ctl.signal });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: r.status, json, text, ms: Date.now() - t0, retryAfter: parseFloat(r.headers.get('retry-after')) || 0 };
  } catch (e) {
    return { status: 0, json: null, text: String((e && e.message) || e), ms: Date.now() - t0, network: true };
  } finally { clearTimeout(timer); }
}

// One real call to the model's provider. m = model row joined with its provider (style, base_url, upstream).
export async function callModel(m, secret, body, timeoutMs = 45000, method = 'generateContent', cancel = null) {
  const style = m.style || 'gemini', id = m.upstream || m.name;
  if (style === 'gemini') return callGemini(secret, id, body, timeoutMs, method, cancel);
  if (style === 'vertex') {
    const base = process.env.VERTEX_UPSTREAM || m.base_url;
    return post(`${base}/publishers/google/models/${encodeURIComponent(id)}:${method}`, { 'x-goog-api-key': secret }, body, timeoutMs, cancel);
  }
  const base = process.env.OPENAI_UPSTREAM || m.base_url; // OPENAI_UPSTREAM: tests point every provider at a fake server
  const res = await post(`${base.replace(/\/$/, '')}/chat/completions`, secret ? { authorization: `Bearer ${secret}` } : {}, toOpenAI(body, id), timeoutMs, cancel);
  if (res.status === 200 && res.json && Array.isArray(res.json.choices)) res.json = toGemini(res.json, m.name);
  else if (res.status === 200) res.status = 502; // a 200 without an answer in it
  return res;
}

// OpenAI-style providers answer errors differently from Google: same outcome names as classify() in gemini.js
export function classifyOpenAI(res) {
  const { status, json, text } = res;
  if (status === 200) return { outcome: 'ok' };
  if (status === 0) return { outcome: 'overloaded', retry: 15 };
  const blob = JSON.stringify(json || text || '');
  if (status === 429 || status === 402) {
    if (status === 402 || /per.?day|daily|\bRPD\b|\bTPD\b|tokens per day|requests per day|free-models-per-day|credits/i.test(blob))
      return { outcome: 'quota_day', retry: secondsToMidnight('UTC') + 60 };
    return { outcome: 'quota', retry: Math.max(Math.ceil(res.retryAfter || 0), 60) };
  }
  if (status === 401 || (status === 403 && /api.?key|unauthori[sz]ed|invalid.*(key|token)|authenticat/i.test(blob))) return { outcome: 'invalid_key' };
  if (status === 403) return { outcome: 'quota', retry: 3600 }; // this key may not use this model (e.g. region or moderation)
  if (status === 404) return { outcome: 'model_missing' };
  if (status === 400 || status === 413 || status === 422) return { outcome: 'bad_request' };
  return { outcome: 'overloaded', retry: 30 };
}
export const classifyFor = (m, res) => ((m.style || 'gemini') === 'openai' ? classifyOpenAI(res) : classify(res));
export const tinyGeminiBody = () => ({ contents: [{ role: 'user', parts: [{ text: 'Reply with one word: ok' }] }], generationConfig: { maxOutputTokens: 16 } });
