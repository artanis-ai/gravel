# @artanis-ai/gravel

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

The TypeScript SDK for [Gravel](https://gravel.artanis.ai).

**Status:** deprecated, final release 0.10.6 on npm.

```bash
npx @artanis-ai/gravel init
# or pnpm dlx / yarn dlx / bunx (anything that resolves the bin script)
```

This package ships both the runtime SDK library AND a thin `bin/gravel.js` wrapper that lazy-downloads the matching Go binary from signed GitHub Release assets on first invocation. `npx @artanis-ai/gravel init` runs the wizard; the wizard auto-adds `@artanis-ai/gravel` to your `package.json` deps so the generated `gravel.config.ts` resolves at runtime. The binary is NOT bundled in the npm tarball; the wrapper is ~150 lines of source-visible JS. See [`cli/DESIGN.md`](https://github.com/artanis-ai/gravel/blob/main/cli/DESIGN.md) for the rationale.

For users who don't want Node in their CLI install path (Docker, CI, polyglot repos), the same binary is installable via [`install.sh`](https://raw.githubusercontent.com/artanis-ai/gravel/main/install.sh) directly.

See [`/STATUS.md`](../../STATUS.md) for what's built and what's next.

## What's in this package

- The TS SDK (`@artanis-ai/gravel`).
- The bundled React dashboard (built from `packages/dashboard/` and copied here at release).
- Framework integrations: `@artanis-ai/gravel/next` (App Router), `/next-pages` (Pages Router), `/fastify` (typed plugin), and `/node` (the generic Node bridge that Express, Hono, and any other `(req, res)` framework uses via `gravelHandler({ config })`).
- The CLI wrapper at `bin/gravel.js`. Read it before you trust it; under 150 lines of straightforward JS.

## Layout

```
src/
├── index.ts                  # public API exports (defineConfig, types)
├── auto.ts                   # the import-side-effect tracing entry point
├── types.ts                  # GravelUser, GravelConfig, etc.
├── schema/                   # Drizzle schema for gravel_* tables (data plane)
├── db/                       # db connector (Postgres + SQLite via Drizzle)
├── auth/                     # default password mode + getUser delegation
├── handler/                  # createGravelHandler core
├── integrations/             # framework-specific adapters
├── manifest/                 # .gravel/manifest.json read/write/scan + hook
├── tracing/                  # auto-patches for OpenAI/Anthropic/etc.
└── cli/                      # init, migrate, manifest, scan
```
