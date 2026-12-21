# Security model

**Real Gemini keys never leave the server.**
- Keys are stored AES-256-GCM encrypted (`KEY_ENC_SECRET`); only the last 4 characters are ever shown.
- Users and agents get hub API keys (`hub_...`), stored as SHA-256 hashes. The hub makes the Gemini call itself
  (proxy mode), so a caller never receives a Google key. Raw-key "lease" mode is OFF unless `ALLOW_LEASE=1`.
- No page or API response ever contains a key; normal users never see other users' Gmail addresses or key labels.

**Accounts**
- No sign-up: only the admin creates users. Passwords: scrypt (N=16384) with a random salt, minimum 10 characters.
- Sign-in brakes: 8 failures per IP in 10 min and 10 failures per username in 15 min. Unknown usernames take
  the same time and get the same answer as wrong passwords.
- Session cookie: HMAC-signed, `HttpOnly`, `Secure`, `SameSite=Strict`, `__Host-` prefix, 7 days. Changing a
  password (or an admin resetting it) signs out every other session. Disabled users lose access at once.

**Requests**
- Every permission check happens on the server. Inspecting or editing the page in the browser changes nothing:
  the browser only receives data the signed-in account may see.
- Browser writes need a same-site `Origin` / `Sec-Fetch-Site` and JSON (blocks CSRF). Bodies over 4 MB are refused.
- Headers: strict CSP (`script-src 'self'`, no inline scripts, no framing), HSTS, nosniff, no referrer,
  COOP/CORP, Permissions-Policy, `Cache-Control: no-store`.
- All SQL is parameterised. CSV export escapes formulas. Per-user daily and per-minute limits.
- The daily cron endpoint needs `CRON_SECRET` (compared in constant time).

**Your part**
- Use long random values for `KEY_ENC_SECRET`, `SESSION_SECRET`, `CRON_SECRET`; keep a private backup of
  `KEY_ENC_SECRET` (losing it makes stored keys unreadable). Never commit `.env*` files.
- Delete `ADMIN_PASSWORD` from the environment after the first sign-in.

Found a problem? Please open a private security advisory on GitHub instead of a public issue.

## Per-key safety rules

Every hub API key can carry its own rules (Connect page → 🛡 Safety rules). All are optional.

| Rule | What it stops |
|---|---|
| Max requests per day / per minute | a leaked or abused key burning the whole pool |
| What it may be used for (text / voice / embedding) | a chatbot key being used to make voice |
| Max tokens per answer | huge answers draining quota |
| Expires after N days | forgotten keys living forever |
| Only from these IPs | use from anywhere but your own server |
| Auto-pause after N different IPs a day | a key that leaked: it stops itself and the reason shows on the page and in Activity |

Owners can pause and resume a key, and make a new secret for it (the old one stops at once; rules and history stay).
Callers that keep sending wrong keys are slowed down (30 per address per 10 minutes).

Website chatbots: keep the hub key on your server, never in browser JavaScript.
