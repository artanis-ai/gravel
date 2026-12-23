> [!WARNING]
> **Deprecated.** Gravel is no longer maintained. 0.10.6 is the final release.
> If you still run an earlier version, upgrade to 0.10.6. Before 0.10.5,
> anyone who could reach the dashboard could become admin without the password by
> sending a `localhost` host header. 0.10.4 also fixed the GitHub install callback
> writing to the host app's env file, and 0.10.6 tightens the login attempt limit and
> the GitHub install flow.
>
> **Changed in 0.10.5:** opening the dashboard on `localhost` now asks for a login too.
> To skip it on a dev machine only, set `localhostIsAdmin: true` (TypeScript) or
> `localhost_is_admin=True` (Python).
>
> The login attempt limit counts by the last `X-Forwarded-For` address, the one your
> proxy adds. With no proxy in front of the app, or one that doesn't set that header, a
> client can forge it and avoid the limit, so use a long random password.

<p align="center">
  <a href="https://artanis.ai/gravel">
    <img src="https://artanis.ai/img/gravel-og.png" alt="Gravel" width="640">
  </a>
</p>

<h1 align="center">Gravel</h1>

<p align="center">
  Open-source library that mounts an admin dashboard inside your AI app.<br>
  Your domain experts edit prompts (kept in your git) and review LLM output, without engineers in the loop.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@artanis-ai/gravel"><img src="https://img.shields.io/npm/v/@artanis-ai/gravel.svg?label=npm&color=cb3837" alt="npm"></a>
  <a href="https://pypi.org/project/artanis-gravel/"><img src="https://img.shields.io/pypi/v/artanis-gravel.svg?label=pypi&color=3776ab" alt="PyPI"></a>
  <a href="https://github.com/artanis-ai/gravel/actions/workflows/ci.yml"><img src="https://github.com/artanis-ai/gravel/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache_2.0-blue.svg" alt="License"></a>
  <a href="https://artanis.ai/gravel"><img src="https://img.shields.io/badge/site-artanis.ai%2Fgravel-1f6feb" alt="Site"></a>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#what-you-get">What you get</a> ·
  <a href="#why-this-not-langfuse--langsmith">Why this, not Langfuse / LangSmith</a> ·
  <a href="https://artanis.ai/gravel">Site</a> ·
  <a href="STATUS.md">Status</a>
</p>

---

## Install

One command. Picks up your stack from lockfiles, mounts the dashboard, writes a config, generates an admin password, and (optionally) wires the database for tracing. About a minute end-to-end.

```bash
# TypeScript (Next.js / Express / Hono / Fastify / generic Node):
npx @artanis-ai/gravel init

# Python (FastAPI / Django / Flask / raw ASGI / raw WSGI):
uvx artanis-gravel init

# Direct CLI binary (Docker, CI, polyglot repos with no JS/Python):
curl -fsSL https://raw.githubusercontent.com/artanis-ai/gravel/main/install.sh | sh && gravel init
```

Driving the install via Claude Code / Codex / Cursor? Point the agent at:

```
https://artanis.ai/gravel/llms.txt
```

The wizard logic is a single Go binary, cross-compiled per platform. The npm and PyPI packages each ship a thin (~100-line) wrapper that downloads the matching binary from signed GitHub Release assets on first run, so installing the SDK gives you a working `gravel` command in one step.

## What you get

Once `gravel init` finishes, your app has a dashboard mounted at `/admin/ai`. Sign in with the password the wizard wrote to `.env.local`. Three pillars ship today:

- **Prompts.** Every prompt the scanner finds in your repo (`.md` / `.mdx` / template-literal hits / embedded strings) lands in a manifest. Domain experts open the dashboard, edit a prompt in a real WYSIWYG editor, and submit the change. Gravel opens a GitHub PR via the `gravel[bot]` App with the manifest rewritten atomically so multi-prompt edits stay consistent.
- **Traces.** Auto-patches for OpenAI, Anthropic, Gemini (including Vertex AI and Gemini Enterprise Agent Platform), LangChain, the Vercel AI SDK, and a generic `fetch` fallback. Sample rows go into your own database (Postgres or SQLite) via two `gravel_*` tables; nothing leaves your infrastructure. The dashboard renders each provider with a proper view (content blocks, tool calls, multimodal, citations, safety ratings) so the people reviewing don't have to read JSON.
- **Review + feedback.** Domain experts approve / reject / annotate traces. Feedback rows live next to the sample they're about. Once you have enough labelled data, the same dashboard runs evals against it.

The wizard installs only the pillars you say yes to. Prompts-only is a valid install (no database needed). Traces-only is fine too.

## Why this, not Langfuse / LangSmith

Those are dashboards for engineers, hosted in their own apps. Gravel ships a dashboard for the people whose job is *not* engineering: the clinicians, lawyers, recruiters, teachers, accountants, underwriters, who actually know what good output looks like in your domain. It mounts inside your existing app, so they sign in with the auth they already have, see the data that already exists, and edit prompts that get reviewed in your normal PR process.

In one line: **Langfuse / LangSmith for domain experts.**

## How tracing wires up

Add one import per stack. Auto-patches fire on import; no code changes anywhere your LLM call sites live.

**TypeScript** (`gravel.config.ts` is generated by the wizard; this is what gets added to your server entry):

```ts
import '@artanis-ai/gravel/auto'
```

**Python** (mounted via the wizard-generated `gravel_route.py`; auto-tracing fires as a side effect of `create_gravel_router(config)`):

```python
from artanis_gravel.fastapi import create_gravel_router
router = create_gravel_router(config=config)
```

A trace looks like this in your DB (`gravel_samples`): `{name: 'openai.chat.completions.create', input, output, model, status, tokens_input, tokens_output, started_at, completed_at, metadata}`. The dashboard reads the table directly; no extra service to deploy.

## What's open-source

This repo is the embedded library. Apache 2.0. You can audit every line, fork it, run it. The wizard, the dashboard React app, the cross-stack handler, the tracing patches, the GitHub-App PR pipeline: all here.

The judge service the eval runner talks to for paid evals is closed-source and lives elsewhere. That's the only thing not in this repo. Your tracing data and prompts always stay in your own database; only rows being judged ever leave your infrastructure.

## Repo layout

```
gravel/
├── cli/                    Go module: the `gravel` wizard binary
├── packages/sdk-ts/        @artanis-ai/gravel: TS SDK + bin/gravel.js wrapper
├── packages/dashboard/     React app, bundled into both SDKs at build time
├── python/gravel/          artanis-gravel: Python SDK + artanis_gravel._cli wrapper
├── examples/               Next.js, FastAPI, Django integration examples
├── install.sh              `curl | sh` install for the binary (POSIX)
├── install.ps1             PowerShell equivalent (Windows)
└── .github/workflows/      CI: lint, test, schema-drift, cross-compile, release
```

Architecture is in [`ARCHITECTURE.md`](ARCHITECTURE.md). Rolling progress + recent release notes are in [`STATUS.md`](STATUS.md). Per-source rendering catalogue (what shapes the dashboard understands) is in [`packages/dashboard/SOURCES.md`](packages/dashboard/SOURCES.md).

## Contributing

PRs welcome. See [`CONTRIBUTING.md`](CONTRIBUTING.md). The fastest way to test a change end-to-end is `examples/` plus `tools/test-agent-install-fastapi.sh`, which drives a fresh `gravel init` against a synthetic FastAPI project under Claude Code.

Bugs, questions, install transcripts that went sideways: [open an issue](https://github.com/artanis-ai/gravel/issues). Yousef reads install feedback personally and ships fixes within hours.

## License

[Apache 2.0](LICENSE).
