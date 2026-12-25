"""A fake Gemini server for tests (no real quota is used).

Keys beginning 'AIzaBAD' are rejected; model 'gone-model' returns 404. Behaviour per (key, model) can be
changed at runtime:  POST /_control {"key":..., "model":..., "mode":"ok|day_quota|minute_quota|invalid", "retry": 2}
GET /_hits returns how many calls each key made.
"""

import json
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MODES: dict[tuple[str, str], tuple[str, float]] = {}
HITS: dict[str, int] = {}
PROJECT: dict[str, str] = {}   # key -> project id (default: every key is its own project)
FILES: dict[str, list] = {}     # project -> file names
UPLOADS: dict[str, dict] = {}   # resumable uploads in progress
LAST_GEN: dict = {}             # last generateContent body (GET /_lastgen)
proj = lambda k: PROJECT.get(k, k)
LOCK = threading.Lock()


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, obj):
        raw = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        key = self.headers.get("x-goog-api-key", "")
        if self.path.startswith("/v1beta/models"):
            if key.startswith("AIzaBAD"):
                return self._send(400, {"error": {"code": 400, "message": "API key not valid.", "status": "INVALID_ARGUMENT"}})
            gen = ["generateContent", "countTokens"]
            return self._send(200, {"models": [{"name": "models/" + n, "supportedGenerationMethods": gen} for n in
                                               ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-2.5-flash-preview-tts", "gone-model"]]
                                    + [{"name": "models/gemini-embedding-001", "supportedGenerationMethods": ["embedContent"]}]})
        if self.path == "/_lastgen":
            with LOCK:
                return self._send(200, LAST_GEN)
        if self.path.startswith("/v1beta/files/"):
            name = self.path.split("/v1beta/", 1)[-1]
            with LOCK:
                if name not in FILES.get(proj(key), []):
                    return self._send(404, {"error": {"code": 404, "message": "not found"}})
            return self._send(200, {"name": name, "state": "ACTIVE"})
        if self.path.startswith("/v1beta/files"):
            if key.startswith("AIzaBAD"):
                return self._send(400, {"error": {"code": 400, "message": "API key not valid."}})
            with LOCK:
                return self._send(200, {"files": [{"name": n} for n in FILES.get(proj(key), [])]})
        with LOCK:
            self._send(200, HITS)

    def do_DELETE(self):
        key = self.headers.get("x-goog-api-key", "")
        name = self.path.split("/v1beta/", 1)[-1]
        with LOCK:
            if name in FILES.get(proj(key), []):
                FILES[proj(key)].remove(name)
        self._send(200, {})

    def do_POST(self):
        n = int(self.headers.get("Content-Length", "0") or 0)
        raw = self.rfile.read(n) or b"{}"
        try:
            body = json.loads(raw)
        except ValueError:
            body = {}
        if self.path == "/_project":
            with LOCK:
                PROJECT[body["key"]] = body["project"]
            return self._send(200, {"ok": True})
        if self.path.startswith("/upload/v1beta/files") and self.headers.get("X-Goog-Upload-Command", "") == "start":
            key = self.headers.get("x-goog-api-key", "")
            with LOCK:
                uid = str(len(UPLOADS) + 1)
                UPLOADS[uid] = {"key": key, "size": int(self.headers.get("X-Goog-Upload-Header-Content-Length", "0")), "got": 0,
                                "mime": self.headers.get("X-Goog-Upload-Header-Content-Type", "")}
            self.send_response(200)
            self.send_header("x-goog-upload-url", f"http://127.0.0.1:{self.server.server_port}/resumable/{uid}")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return
        if self.path.startswith("/resumable/"):
            up = UPLOADS.get(self.path.rsplit("/", 1)[-1])
            cmd = self.headers.get("X-Goog-Upload-Command", "")
            off = int(self.headers.get("X-Goog-Upload-Offset", "-1"))
            if not up or off != up["got"] or self.headers.get("x-goog-api-key", "") != up["key"]:
                return self._send(400, {"error": {"code": 400, "message": "bad upload offset"}})
            with LOCK:
                up["got"] += n
                if "finalize" not in cmd:
                    return self._send(200, {})
                if up["got"] != up["size"]:
                    return self._send(400, {"error": {"code": 400, "message": "size mismatch"}})
                name = f"files/up{len(FILES.get(proj(up['key']), []))}{up['key'][-4:]}"
                FILES.setdefault(proj(up["key"]), []).append(name)
            return self._send(200, {"file": {"name": name, "uri": "https://mock.files/" + name, "mimeType": up["mime"], "state": "PROCESSING"}})
        if self.path.startswith("/upload/v1beta/files"):
            key = self.headers.get("x-goog-api-key", "")
            with LOCK:
                name = f"files/m{sum(len(v) for v in FILES.values())}{len(HITS)}{key[-4:]}"
                FILES.setdefault(proj(key), []).append(name)
            return self._send(200, {"file": {"name": name}})
        if self.path == "/_control":
            with LOCK:
                MODES[(body["key"], body["model"])] = (body["mode"], float(body.get("retry", 0)))
            return self._send(200, {"ok": True})
        key = self.headers.get("x-goog-api-key", "")
        model = self.path.rsplit("/", 1)[-1].split(":")[0]
        with LOCK:
            LAST_GEN.clear(); LAST_GEN.update({"key": key[-4:], "model": model, "body": body})
        with LOCK:
            HITS[key] = HITS.get(key, 0) + 1
            mode, retry = MODES.get((key, model), MODES.get(("*", model), ("ok", 0)))
        if key.startswith("AIzaBAD") or mode == "invalid":
            return self._send(400, {"error": {"code": 400, "status": "INVALID_ARGUMENT",
                                              "message": "API key not valid.", "details": [{"reason": "API_KEY_INVALID"}]}})
        if model == "gone-model":
            return self._send(404, {"error": {"code": 404, "status": "NOT_FOUND", "message": "model not found"}})
        if "bad" in json.dumps(body) and "bad_request" in json.dumps(body):
            return self._send(400, {"error": {"code": 400, "status": "INVALID_ARGUMENT", "message": "bad request body"}})
        if mode == "hang":
            import time; time.sleep(20)
            return self._send(503, {"error": {"code": 503, "status": "UNAVAILABLE", "message": "late"}})
        if mode == "overloaded":
            return self._send(503, {"error": {"code": 503, "status": "UNAVAILABLE", "message": "This model is currently experiencing high demand. Please try again later."}})
        if mode in ("day_quota", "minute_quota"):
            quota = "GenerateRequestsPerDayPerProjectPerModel-FreeTier" if mode == "day_quota" else "GenerateRequestsPerMinutePerProjectPerModel-FreeTier"
            return self._send(429, {"error": {"code": 429, "status": "RESOURCE_EXHAUSTED", "message": "quota",
                                              "details": [{"violations": [{"quotaId": quota, "quotaValue": "250" if mode == "day_quota" else "15"}]},
                                                          {"retryDelay": f"{int(retry) or 50000}s"}]}})
        method = self.path.rsplit(":", 1)[-1] if ":" in self.path else ""
        if method == "embedContent":
            return self._send(200, {"embedding": {"values": [0.1, 0.2, 0.3]}})
        if method == "batchEmbedContents":
            return self._send(200, {"embeddings": [{"values": [0.1, 0.2, 0.3]} for _ in body.get("requests", [])]})
        if "tts" in model:
            import base64
            return self._send(200, {"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": "audio/L16;codec=pcm;rate=24000", "data": base64.b64encode(b"\x00\x01" * (3_000_000 if "LONG_VOICE" in json.dumps(body) else 2400)).decode()}}]}}]})
        return self._send(200, {"candidates": [{"content": {"parts": [{"text": f"hello from {key[-4:]} via {model}"}]}}], "usageMetadata": {"promptTokenCount": 7, "candidatesTokenCount": 5, "totalTokenCount": 12}})


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8781
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
