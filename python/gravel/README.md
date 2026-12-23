# artanis-gravel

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

The Python SDK for [Gravel](https://gravel.artanis.ai).

**Status:** deprecated, final release 0.10.6 on PyPI.

```bash
uvx artanis-gravel init    # or `pipx run artanis-gravel init`
```

See [`/STATUS.md`](../../STATUS.md) for what's built and what's next.

## Layout

```
src/artanis_gravel/
├── __init__.py             # GravelConfig, GravelUser, defineConfig
├── auto.py                 # the import-side-effect tracing entry point
├── types.py
├── schema.py               # SQLAlchemy schema (gravel_samples + gravel_feedback)
├── db/                     # connector + bootstrap
├── auth.py                 # HMAC sessions + password verify
├── _handler.py             # shared framework-agnostic route dispatcher
├── _rate_limit.py          # per-IP login rate-limit bucket
├── _github_state.py        # GRAVEL_GH_INSTALL_* env read + CP token mint
├── _github_api.py          # multi-file PR REST flow
├── _prompts_submit.py      # drafts -> manifest rewrite -> PR
├── _env_writer.py          # .env.local writer used by the install callback
├── _migrations_status.py   # /api/migrations/status helper
├── version_check.py        # /api/version helper (importlib.metadata + PyPI)
├── manifest/               # .gravel/manifest.json read/write/scan + hook
├── tracing/                # OpenAI / Anthropic / LangChain + fetch_patch
├── fastapi.py              # FastAPI adapter over _handler.dispatch_request
├── django.py               # Django gravel_urls over the same dispatcher
├── flask.py                # Flask mount_on_flask via a2wsgi (extra: flask)
├── asgi.py                 # GravelAsgiApp + gravel_wsgi_app
└── _cli.py                 # binary-downloader wrapper around the Go CLI
```

## Schema parity

This package's SQLAlchemy schema is kept in lockstep with the TypeScript Drizzle schema in `packages/sdk-ts/src/schema/`. CI rejects drift.
