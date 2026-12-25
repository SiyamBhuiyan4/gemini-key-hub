"""A fake OpenAI-compatible provider for tests.

Keys beginning 'BAD' get 401. Behaviour per upstream model id can be changed:
POST /_control {"model": ..., "mode": "ok|minute|day|error|missing"}. GET /_last returns the last chat request.
"""
import json
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MODES = {}
LAST = {}
CALLS = []
LOCK = threading.Lock()


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, obj, headers=None):
        raw = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path == "/_last":
            return self._send(200, {"last": LAST.get("req"), "auth": LAST.get("auth"), "calls": CALLS[-50:]})
        return self._send(404, {"error": {"message": "not found"}})

    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        data = json.loads(self.rfile.read(n) or b"{}")
        if self.path == "/_control":
            with LOCK:
                if data.get("reset"):
                    MODES.clear(); CALLS.clear()
                else:
                    MODES[data["model"]] = data["mode"]
            return self._send(200, {"ok": True})
        if not self.path.endswith("/chat/completions"):
            return self._send(404, {"error": {"message": "not found"}})
        auth = self.headers.get("Authorization", "")
        model = data.get("model", "")
        with LOCK:
            LAST["req"] = data
            LAST["auth"] = auth
            CALLS.append(model)
        if auth.startswith("Bearer BAD"):
            return self._send(401, {"error": {"message": "Invalid API key", "type": "authentication_error"}})
        mode = MODES.get(model, "ok")
        if mode == "minute":
            return self._send(429, {"error": {"message": "Rate limit reached: requests per minute"}}, {"Retry-After": "2"})
        if mode == "day":
            return self._send(429, {"error": {"message": "Rate limit exceeded: free-models-per-day"}})
        if mode == "error":
            return self._send(500, {"error": {"message": "upstream exploded"}})
        if mode == "missing":
            return self._send(404, {"error": {"message": "model not found"}})
        last = data["messages"][-1]["content"]
        if isinstance(last, list):
            last = " ".join(p.get("text", "[image]") if p.get("type") == "text" else "[image]" for p in last)
        sys_msg = next((m["content"] for m in data["messages"] if m["role"] == "system"), "")
        text = f"mock:{model}:{last}" + (f" sys={sys_msg}" if sys_msg else "")
        return self._send(200, {"id": "x", "object": "chat.completion", "model": model,
                                "choices": [{"index": 0, "message": {"role": "assistant", "content": "<think>hidden</think>" + text}, "finish_reason": "stop"}],
                                "usage": {"prompt_tokens": 5, "completion_tokens": 7, "total_tokens": 12}})


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()
