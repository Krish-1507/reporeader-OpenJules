# 🤝 Contributing to RepoReader

Thanks for your interest in improving RepoReader! This document explains how to get
set up and how we work.

## 🧰 Development Setup

```bash
git clone https://github.com/your-username/reporeader.git
cd reporeader
npm install
cp .env.example .env.local   # optional, set keys if needed
npm run dev                  # http://localhost:3000
```

Useful scripts:

| Script             | Description                                  |
| ------------------ | -------------------------------------------- |
| `npm run dev`      | Start Vite + Express in dev mode.            |
| `npm run build`    | Type-check + bundle client and server.       |
| `npm start`        | Run the production build.                    |
| `npm run lint`     | TypeScript type-check (`tsc --noEmit`).      |
| `npx tsx scripts/security-check.ts` | Run SSRF / security unit checks. |

## 🌿 Branching & Commits

- Branch from `main`: `feat/...`, `fix/...`, `docs/...`, `chore/...`.
- We follow [Conventional Commits](https://www.conventionalcommits.org/):
  `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- Keep PRs focused and small where possible.

## ✅ Pull Request Checklist

- [ ] `npm run lint` passes with no errors.
- [ ] `npm run build` succeeds.
- [ ] New behavior is covered by a test or a manual reproduction step.
- [ ] Security-sensitive changes (network egress, parsing, auth) are called out.
- [ ] Documentation updated where relevant (README / SECURITY / code comments).
- [ ] Linked to an issue (if applicable).

## 🐞 Reporting Bugs / Requesting Features

- Use the issue templates under `.github/ISSUE_TEMPLATE`.
- For security issues, follow [SECURITY.md](SECURITY.md) — **do not** file publicly.

## 💬 Code Style

- TypeScript with strict mode (see `tsconfig.json`).
- Prettier-style formatting; 2-space indent. Run `npx prettier --write .` if available.
- Prefer small, readable functions and explicit types over `any` where reasonable.

## 📜 License

By contributing, you agree that your contributions will be licensed under the
[MIT License](LICENSE).
