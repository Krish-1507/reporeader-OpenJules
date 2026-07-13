# 📋 Changelog

All notable changes to RepoReader are documented in this file. The format is based on
[Keep a Changelog](https://keepachangelog.com/) and this project adheres to
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Professional `README.md`, `LICENSE` (MIT), `SECURITY.md`, `CONTRIBUTING.md`,
  `CODE_OF_CONDUCT.md`, and `CHANGELOG.md`.
- GitHub templates: bug report, feature request, PR template, and Dependabot config.
- CI workflow (lint + build) under `.github/workflows`.
- `scripts/security-check.ts` — SSRF / outbound-URL validation tests.
- `src/lib/ssrf.ts` — reusable `assertSafeUrl()` / `isPrivateIp()` guards.

### Security
- **SSRF protection** on caller-supplied AI `baseUrl` (blocks loopback, RFC 1918,
  link-local / cloud-metadata, and non-http(s) schemes).
- Request body size limit (`express.json({ limit: '1mb' })`).
- Baseline security response headers (`X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`).
- Server now binds to `127.0.0.1` by default (override with `HOST`).

### Changed
- Default bind host changed from `0.0.0.0` to `127.0.0.1` for safer local runs.

---

## [0.0.0] - Initial prototype
- AI Studio export: React + Express + Vite scaffold with multi-provider chat,
  code review, refactoring, architecture, and documentation features.
