const UPSTREAM = () => process.env.GEMINI_UPSTREAM || 'https://generativelanguage.googleapis.com/v1beta/models';
export const KEY_RE = /^[A-Za-z0-9_.\-]{20,160}$/;

// Files live inside one Google project. A file uploaded with key A shows up in key B's file list only when
// A and B belong to the same project — that is how the hub spots two keys that would share one quota.
const ROOT = () => UPSTREAM().replace(/\/v1beta\/models\/?$/, '');
async function gfetch(key, url, init = {}, ms = 15000) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { ...init, headers: { ...(init.headers || {}), 'x-goog-api-key': key }, signal: ctl.signal }); const tx = await r.text(); let j = null; try { j = JSON.parse(tx); } catch {} return { status: r.status, json: j }; }
  catch { return { status: 0, json: null }; } finally { clearTimeout(tm); }
}
export async function uploadMarker(key) {
  const r = await gfetch(key, `${ROOT()}/upload/v1beta/files`, { method: 'POST', headers: { 'X-Goog-Upload-Protocol': 'raw', 'content-type': 'text/plain' }, body: 'gemini-key-hub project check ' + Date.now() });
  return r.status === 200 && r.json && r.json.file && r.json.file.name ? r.json.file.name : null;
}
export async function listFileNames(key) {
  const names = []; let page = '';
  for (let i = 0; i < 5; i++) {
    const r = await gfetch(key, `${ROOT()}/v1beta/files?pageSize=100${page ? '&pageToken=' + encodeURIComponent(page) : ''}`);
    if (r.status !== 200) return null;
    for (const f of (r.json && r.json.files) || []) names.push(f.name);
    page = r.json && r.json.nextPageToken; if (!page) break;
  }
  return names;
}
export async function deleteFile(key, name) { await gfetch(key, `${ROOT()}/v1beta/${name}`, { method: 'DELETE' }); }

// Big files (videos) for the web chat: Google's resumable upload, fed in pieces small enough for one request each.
// The file lives in the key's Google project, so the question about it must be asked with that same key.
export async function startUpload(key, mime, size, name) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(`${ROOT()}/upload/v1beta/files`, { method: 'POST', signal: ctl.signal, headers: {
      'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start',
      'X-Goog-Upload-Header-Content-Length': String(size), 'X-Goog-Upload-Header-Content-Type': mime, 'content-type': 'application/json' },
      body: JSON.stringify({ file: { display_name: String(name || 'upload').slice(0, 120) } }) });
    return r.headers.get('x-goog-upload-url') || null;
  } catch { return null; } finally { clearTimeout(tm); }
}
export async function sendChunk(key, url, buf, offset, last) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await fetch(url, { method: 'POST', signal: ctl.signal, body: buf, headers: {
      'x-goog-api-key': key, 'X-Goog-Upload-Command': last ? 'upload, finalize' : 'upload', 'X-Goog-Upload-Offset': String(offset), 'content-length': String(buf.length) } });
    const tx = await r.text(); let j = null; try { j = JSON.parse(tx); } catch {}
    return { status: r.status, json: j };
  } catch { return { status: 0, json: null }; } finally { clearTimeout(tm); }
}
export async function fileInfo(key, fileName) {
  const r = await gfetch(key, `${ROOT()}/v1beta/${fileName}`);
  return r.status === 200 ? r.json : null;
}

// Google's own model list (to let the admin pick models without typing names)
// The model list doubles as a free key check: it answers 200 for a working key and 400/403 for a bad one, and costs no quota.
export async function modelList(key) {
  const r = await gfetch(key, `${ROOT()}/v1beta/models?pageSize=1000`);
  const models = r.status === 200 ? ((r.json && r.json.models) || []).map((m) => ({ name: String(m.name || '').replace(/^models\//, ''), methods: m.supportedGenerationMethods || [], display: m.displayName || '' })) : null;
  return { status: r.status, models, message: (r.json && r.json.error && r.json.error.message) || '' };
}
export async function listModels(key) { return (await modelList(key)).models; }

// Gemini TTS returns raw 16-bit mono PCM (24 kHz); wrap it in a WAV header so any player can open it.
export function pcmToWav(b64, rate = 24000) {
  const pcm = Buffer.from(b64, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12); h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export function normalizeGmail(g) {
  g = String(g || '').trim().toLowerCase();
  const m = g.match(/^([^@\s]+)@([^@\s]+\.[^@\s]+)$/);
  if (!m) return null;
  let [, local, dom] = m;
  if (dom === 'gmail.com' || dom === 'googlemail.com') { dom = 'gmail.com'; local = local.split('+')[0].replace(/\./g, ''); }
  return local ? local + '@' + dom : null;
}

// seconds until the next midnight in a timezone (used for Google's daily reset = midnight Pacific, and our own Dhaka day)
export function secondsToMidnight(tz) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date());
  const v = Object.fromEntries(parts.map((p) => [p.type, +p.value]));
  return 86400 - (v.hour * 3600 + v.minute * 60 + v.second);
}

export const methodFor = (kind) => (kind === 'embed' ? 'embedContent' : 'generateContent');
export function tinyBody(kind) {
  if (kind === 'embed') return { content: { parts: [{ text: 'ok' }] } };
  return kind === 'tts'
    ? { contents: [{ parts: [{ text: 'নমস্কার' }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } } } }
    : { contents: [{ parts: [{ text: 'Reply with one word: ok' }] }], generationConfig: { maxOutputTokens: 8 } };
}

// One real call to Gemini. The key goes in a header, never in the URL.
export async function callGemini(key, model, body, timeoutMs = 45000, method = 'generateContent', cancel = null) {
  const t0 = Date.now();
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  if (cancel) { if (cancel.aborted) ctl.abort(); else cancel.addEventListener('abort', () => ctl.abort(), { once: true }); }
  try {
    const r = await fetch(`${UPSTREAM()}/${encodeURIComponent(model)}:${method}`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: ctl.signal,
    });
    const text = await r.text();
    let json = null; try { json = JSON.parse(text); } catch {}
    return { status: r.status, json, text, ms: Date.now() - t0 };
  } catch (e) {
    return { status: 0, json: null, text: String(e && e.message || e), ms: Date.now() - t0, network: true };
  } finally { clearTimeout(timer); }
}

// Turn Google's answer into: ok | overloaded | quota_day | quota_minute | quota | invalid_key | model_missing | bad_request | error
export function classify(res) {
  const { status, json, text } = res;
  if (status === 200) return { outcome: 'ok' };
  // no answer at all (timeout / dropped connection): the model is stuck, not the key
  if (status === 0) return { outcome: 'overloaded', retry: 15 };
  const blob = JSON.stringify(json || text || '');
  let retry = 0;
  const m = blob.match(/"retryDelay"\s*:\s*"?([\d.]+)s/);
  if (m) retry = Math.ceil(parseFloat(m[1]));
  if (status === 429) {
    // Google usually says the exact limit it hit ("quotaValue"): the hub remembers it as the model's rpd / rpm
    const qv = blob.match(/"quotaValue"\s*:\s*"?(\d+)/);
    const limit = qv ? parseInt(qv[1], 10) : 0;
    if (/PerDay/i.test(blob)) return { outcome: 'quota_day', retry: secondsToMidnight('America/Los_Angeles') + 60, limit };
    if (/PerMinute/i.test(blob)) return { outcome: 'quota_minute', retry: Math.max(retry, 0) + 5 || 65, limit };
    return { outcome: 'quota', retry: retry || 65 };
  }
  if (status === 401 || status === 403 || (status === 400 && /API_KEY_INVALID|API key not valid|API key expired/i.test(blob))) return { outcome: 'invalid_key' };
  if (status === 404) return { outcome: 'model_missing' };
  if (status === 400) return { outcome: 'bad_request' };
  // Google's own servers are busy for this model (every key gets the same answer): not the key's fault
  if (status === 503 || /UNAVAILABLE|overloaded|high demand/i.test(blob)) return { outcome: 'overloaded', retry: 15 };
  return { outcome: 'error', retry: 30 };
}
