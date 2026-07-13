# 🚀 RepoReader — Launch Kit

Copy-paste assets for announcing RepoReader. Tailor the handles/URLs before posting.

## 📝 GitHub Repo Description (set in repo Settings → About)
> RepoReader — your AI Software Engineer that understands your entire repository. Chat, review, refactor, document, and map architecture with any LLM (Gemini, OpenAI, Anthropic, Ollama & more). Local-first.

## 🏷️ GitHub Topics (add in repo Settings → About → Topics)
`ai` · `llm` · `large-language-models` · `code-review` · `code-analysis` · `rag` ·
`developer-tools` · `github` · `gemini` · `openai` · `anthropic` · `ollama` ·
`self-hosted` · `typescript` · `react` · `developer-productivity`

## 📰 Show HN (Hacker News)
**Title:** Show HN: RepoReader – an AI “software engineer” that reads your whole repo and answers questions

**Body:**
```
I built RepoReader because I was tired of pasting files into a chat window one at a time.

It indexes any GitHub repo (or a local folder / ZIP), builds a map of the codebase, and lets
you chat with it. The assistant can READ_FILE and GREP actual source to ground its answers,
and it can also run AI code review, suggest refactors, map architecture, and draft a README.

Notable bits:
- Bring-your-own-model: Gemini, OpenAI, Anthropic, OpenRouter, DeepSeek, Groq, Ollama, LM Studio…
- Local-first: keys stay in your browser; the server just proxies.
- Security: outbound AI URLs are SSRF-guarded (no pivoting to 169.254.169.254 / internal nets).
- One-command Docker deploy.

Would love feedback on the analysis quality and what analyzers you'd want next.
Repo: https://github.com/Krish-1507/reporeader-OpenJules
```

## 💬 Reddit drafts
**r/selfhosted**
> Self-hosting RepoReader: a local-first AI code assistant. Drop in a GitHub repo or a ZIP and
> chat with your codebase using your own LLM key (or Ollama locally). Docker one-liner included.
> https://github.com/Krish-1507/reporeader-OpenJules

**r/programming** / **r/opensource**
> RepoReader is an open-source AI “software engineer” that indexes a repository and can review,
> refactor, document, and map its architecture. Multi-provider, MIT-licensed, and security-hardened.
> https://github.com/Krish-1507/reporeader-OpenJules

## 🐦 X / Twitter thread (start with this, then 4–5 replies)
```
1/ Shipping RepoReader 📖 — an open-source AI engineer for your codebase.
   Point it at a GitHub repo and ask “where is auth implemented?” It actually reads the files.
   ↓ MIT licensed, runs locally.
2/ It’s not just chat. One click gives you: AI code review, refactor suggestions,
   architecture maps, and an auto-generated README.
3/ Bring your own model: Gemini, GPT, Claude, DeepSeek, Groq, Ollama, LM Studio…
   Your keys never leave your browser.
4/ Security-first: outbound model URLs are SSRF-guarded so the server can’t be pivoted
   to internal services or cloud metadata.
5/ Self-host in one command with Docker. Star ⭐ + try it:
   https://github.com/Krish-1507/reporeader-OpenJules
```

## 📝 Dev.to / Hashnode article outline
- Title: “I built an open-source AI software engineer — here’s how it works”
- Sections: the problem → architecture (React + Express + Vite) → the agent loop
  (READ_FILE / GREP) → multi-provider design → security model (SSRF, local-first keys) →
  how to self-host → roadmap → call to contribute.

## ✅ Pre-launch checklist
- [ ] Replace `Krish-1507/reporeader-OpenJules` above with the final repo URL.
- [ ] Add a banner/OG image to the repo and README.
- [ ] Enable GitHub Discussions + "Good first issue" labels.
- [ ] Turn on Dependabot alerts + secret scanning.
- [ ] Schedule the Show HN for a weekday ~9–11am ET for max visibility.
