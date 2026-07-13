<div align="center">

# 📖 RepoReader

**Your AI Software Engineer that understands your entire repository.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](package.json)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#contributing)
[![Security Policy](https://img.shields.io/badge/security-policy-blue)](SECURITY.md)

RepoReader indexes any GitHub repository (or local project) and lets you **chat**, **review**, **refactor**, **document**, and **map the architecture** of a codebase using state-of-the-art LLMs — all from a beautiful, local-first web UI.

</div>

---

## ✨ Features

- 🔌 **Bring-your-own-model** — Works with OpenAI, Anthropic, Google Gemini, OpenRouter, DeepSeek, Qwen, Groq, Ollama, LM Studio, Azure OpenAI, and any OpenAI-compatible endpoint.
- 🐙 **GitHub import** — Paste a `owner/repo` URL; RepoReader fetches the tree and key files automatically (public *and* private repos via a PAT).
- 📦 **Local projects** — Upload a `.zip` archive or pick a local folder; no code ever leaves your machine unless you choose a cloud model.
- 💬 **Context-aware chat** — Ask questions about the codebase. RepoReader can `READ_FILE` and `GREP` to ground its answers in real source.
- 🔍 **AI Code Review** — Surfaces security issues, bugs, performance smells, and cleanup opportunities as structured findings.
- ♻️ **Refactoring suggestions** — Actionable improvements with impact/effort ratings.
- 🏛️ **Architecture mapping** — Visualizes services, databases, frontends, and workers.
- 📝 **Auto-documentation** — Generates a ready-to-use `README.md` from the repository structure.
- 🖥️ **Local-first** — Your API keys are stored in your browser; the server proxies requests on demand.

## 🧱 Architecture

RepoReader is a single-process app: an **Express** server (API + dev proxy) and a **React + Vite** SPA.

```
┌─────────────────────────┐         ┌──────────────────────────────┐
│   Browser (React SPA)   │  REST   │   Express Server (server.ts)  │
│  Chat / Review / Docs   │ ──────▶ │  /api/repos/*  endpoints      │
└─────────────────────────┘         │  • imports GitHub / local     │
        │ localStorage               │  • builds AI context         │
        │ (API keys, config)         │  • calls LLM provider        │
        └──────────────────────────▶│  (Gemini/OpenAI/Anthropic…)   │
                                     └──────────────────────────────┘
```

| Layer        | Stack                                                        |
| ------------ | ----------------------------------------------------------- |
| Frontend     | React 19, TypeScript, Tailwind CSS v4, Framer Motion, Vite  |
| Backend      | Node.js, Express, `@google/genai`, `tsx`                    |
| AI Providers | Any OpenAI-compatible API, Anthropic, Google Gemini        |

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- An API key for at least one supported provider (or a local Ollama / LM Studio instance)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/reporeader.git
cd reporeader

# 2. Install dependencies
npm install

# 3. Configure environment (optional — you can also set keys in the UI)
cp .env.example .env.local
#   then edit .env.local and set GEMINI_API_KEY / GITHUB_TOKEN as needed

# 4. Run the app (Vite dev server + Express API on :3000)
npm run dev
```

Open <http://localhost:3000> in your browser.

### Production build

```bash
npm run build      # bundles client + server into dist/
npm start          # serves the built app on :3000
```

## 🛠️ Usage

1. **Connect a repository** from the Dashboard:
   - *Connect GitHub* — enter `https://github.com/owner/repo`.
   - *Upload ZIP* — drag in an archive of your project.
   - *Local Folder* — pick a directory from your machine.
2. **Chat** — ask anything ("Where is auth implemented?", "Explain the payment flow"). Attach specific files for extra context.
3. **Review / Refactor / Architecture / Docs** — run AI analyses from the sidebar.
4. **Settings** — choose your provider, model, base URL, and API keys. Keys are stored only in your browser's `localStorage`.

## ⚙️ Configuration

All configuration can be done in the in-app **Settings** panel or via environment variables (see [`.env.example`](.env.example)).

| Variable         | Description                                              |
| ---------------- | -------------------------------------------------------- |
| `GEMINI_API_KEY` | Default Google Gemini key used server-side.             |
| `GITHUB_TOKEN`   | Default GitHub PAT for higher rate limits / private repos. |
| `PORT`           | Port to bind (default `3000`).                           |
| `HOST`           | Host to bind (default `127.0.0.1` — see Security notes). |

## 🔌 API Reference

| Method | Endpoint                                  | Purpose                              |
| ------ | ----------------------------------------- | ------------------------------------ |
| `POST` | `/api/repos/import`                       | Import a GitHub repository.          |
| `POST` | `/api/repos/import-local`                 | Import a local repo (tree + files).  |
| `GET`  | `/api/repos`                              | List imported repositories.          |
| `GET`  | `/api/repos/:owner/:repo/tree`            | Get the file tree.                   |
| `GET`  | `/api/repos/:owner/:repo/chat`            | Get chat history.                    |
| `POST` | `/api/repos/:owner/:repo/chat`            | Send a chat message.                 |
| `POST` | `/api/repos/:owner/:repo/summarize`       | Generate a repo summary.             |
| `POST` | `/api/repos/:owner/:repo/analyze`         | Run `review`/`refactor`/`architecture`/`docs`. |

> The AI provider, model, base URL, and API key are supplied per-request via the
> `x-ai-provider`, `x-ai-model`, `x-ai-base-url`, and `x-ai-api-key` headers
> (populated automatically from the Settings panel).

## 🔒 Security

RepoReader is **local-first** and intended to run on your own machine. Please read
[SECURITY.md](SECURITY.md) before deploying it anywhere reachable by untrusted users.
Highlights:

- Outbound AI/base URLs are validated to block **SSRF** to internal/loopback/link-local addresses.
- Request bodies are size-limited and basic hardening headers are set.
- API keys are **never** stored on the server — they live in your browser and are forwarded only to the provider you configure.

## 🗺️ Roadmap

- [ ] Streaming chat responses
- [ ] Multi-repo cross-indexing
- [ ] Persistent storage (SQLite) instead of in-memory maps
- [ ] Plugin system for custom analyzers
- [ ] Docker image & one-command deploy

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md) before opening an issue or PR.

## 📄 License

[MIT](LICENSE) © Krish J. and contributors.
