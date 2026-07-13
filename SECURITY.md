# 🔒 Security Policy

## Supported Versions

RepoReader is under active development. Security fixes are applied to the latest
`main` branch. We recommend always running the most recent release.

| Version | Supported          |
| ------- | ------------------ |
| `main`  | :white_check_mark: |
| `< 1.0` | :x: (pre-release)  |

## 🎯 Threat Model & Design

RepoReader is a **local-first developer tool**. By design:

- **API keys are client-side.** Your provider API keys and GitHub tokens are stored
  in the browser's `localStorage` and sent to the server only as request headers
  (`x-ai-api-key`, `x-github-token`). The server never persists them.
- **The server is a proxy.** The Express server forwards prompts to the AI provider
  you configure. It does **not** add its own credentials unless you set
  `GEMINI_API_KEY` / `GITHUB_TOKEN` in the environment.
- **Intended deployment:** a single user on their own machine (`127.0.0.1`).

> ⚠️ **Do not expose RepoReader to an untrusted network** without additional
> authentication. Out of the box it has no login, rate limiting beyond basic
> guards, or multi-tenant isolation.

## 🛡️ Hardening Already in Place

These protections live in [`server.ts`](server.ts) and [`src/lib/ssrf.ts`](src/lib/ssrf.ts):

1. **SSRF protection on outbound AI/base URLs.**
   Any caller-supplied `x-ai-base-url` (or custom provider base URL) is validated by
   `assertSafeUrl()` before the server will fetch it. The validator:
   - allows only `http:` / `https:` schemes (blocks `file:`, `gopher:`, etc.);
   - resolves the hostname and rejects **loopback**, **private** (RFC 1918),
     **link-local** (incl. `169.254.169.254` cloud metadata), and **unique-local**
     IPv6 ranges.
   This prevents the server from being used as a pivot to internal services or cloud
   metadata endpoints.

2. **Request body size limit.** `express.json({ limit: '1mb' })` mitigates
   memory-exhaustion / large-payload abuse.

3. **Baseline security headers.** `X-Content-Type-Options: nosniff`,
   `X-Frame-Options: DENY`, and `Referrer-Policy: no-referrer` are set on responses.

4. **GitHub host restriction.** Repository imports only ever fetch from
   `github.com` / `raw.githubusercontent.com`; the user-supplied URL is parsed for
   `owner/repo` and the host is not used to build outbound requests.

## 🔍 Known Limitations (by design)

- In-memory storage (`Map`) is cleared on restart — no durable secrets, but also no
  persistence.
- No built-in authentication/authorization. Run behind a reverse proxy with auth if
  exposed.
- `x-ai-api-key` travels in an HTTP header. Use HTTPS (reverse proxy) if the server
  is reachable beyond localhost.
- DNS-rebinding / TOCTOU on the SSRF check is mitigated by resolving at request time,
  but a determined attacker with control of DNS could still attempt it. Bind to
  `127.0.0.1` and avoid untrusted networks.

## 🧪 Security Testing

We ship a security check script that validates the SSRF guard and performs a live
SSRF attempt against a local server:

```bash
npm install
npx tsx scripts/security-check.ts     # unit checks on assertSafeUrl()
npm run security                      # starts server + live SSRF probe (optional)
```

CI also runs `npm run lint` (TypeScript type-check) and `npm run build` on every PR.

## 🐛 Reporting a Vulnerability

If you discover a security vulnerability, **please do not open a public issue.**

Instead, report it privately using GitHub's
[Private Vulnerability Reporting](https://github.com/your-username/reporeader/security/advisories/new)
or email **security@reporeader.dev** (replace with your real contact).

Please include:

- A description of the vulnerability and its impact.
- Steps to reproduce (PoC / minimal repo).
- Affected version(s).
- Any suggested mitigation.

We aim to acknowledge reports within **72 hours** and provide a remediation timeline
within **7 days**. Credit will be given (with your consent) in the release notes.

## 🔐 Best Practices for Users

- Run on `127.0.0.1` (default). Only change `HOST`/`PORT` if you put it behind a
  trusted reverse proxy.
- Use a **restricted** GitHub token (read-only, single repo) when possible.
- Prefer local models (Ollama / LM Studio) for maximum privacy.
- Keep dependencies updated (`npm audit`, Dependabot is enabled on this repo).
