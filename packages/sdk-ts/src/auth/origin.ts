/**
 * Localhost detection for the request's *browser-facing* hostname.
 *
 * Used by the auth gate to skip login on developer machines, and only
 * when the config sets `localhostIsAdmin: true` (default false).
 *
 * Trust model: Host and X-Forwarded-Host both come from the client. Many
 * proxies (nginx included) pass X-Forwarded-Host through untouched, and
 * nginx's default Host for `proxy_pass http://localhost:3000` is itself
 * `localhost:3000`. So this is a dev convenience, not an auth check:
 * never enable it on a server other people can reach.
 */
import type { GravelRequest } from '../types.js'

const LITERAL_LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1'])

/**
 * Returns the hostname the browser thinks it's talking to. Strips port
 * and IPv6 brackets. `null` when no host header is present (rare —
 * HTTP/1.1 requires it, but defensive against pathological clients).
 */
export function browserFacingHostname(req: GravelRequest): string | null {
  const xfh = req.headers.get('x-forwarded-host')
  const host = req.headers.get('host')
  // X-Forwarded-Host can be a comma-separated list when there's a chain
  // of proxies — the leftmost is the original client-facing hostname.
  const first = (xfh ?? host ?? '').split(',')[0]?.trim() ?? ''
  if (!first) return null
  return stripPortAndBrackets(first).toLowerCase()
}

/**
 * Pull the hostname out of a Host-header value, handling IPv6 brackets
 * (e.g. `[::1]:3000` → `::1`, plain `::1` → `::1`) and IPv4-with-port
 * (`127.0.0.1:8080` → `127.0.0.1`). Bare IPv6 with no brackets *and*
 * no port (`::1`) is left alone — the colons are part of the address.
 */
function stripPortAndBrackets(input: string): string {
  if (input.startsWith('[')) {
    const close = input.indexOf(']')
    return close === -1 ? input.slice(1) : input.slice(1, close)
  }
  // Treat as host:port only when there's exactly one colon (so an IPv6
  // literal isn't mangled). For IPv4 / DNS hosts the colon count is
  // always 0 or 1.
  const colons = (input.match(/:/g) ?? []).length
  if (colons === 1) {
    const idx = input.lastIndexOf(':')
    return input.slice(0, idx)
  }
  return input
}

export function isLocalhostRequest(req: GravelRequest): boolean {
  const hostname = browserFacingHostname(req)
  if (!hostname || !isLocalHostname(hostname)) return false
  // A forwarded "localhost" on top of a public Host is a spoof.
  const host = req.headers.get('host')
  return !host || isLocalHostname(stripPortAndBrackets(host.trim()).toLowerCase())
}

function isLocalHostname(hostname: string): boolean {
  if (LITERAL_LOCAL_HOSTS.has(hostname)) return true
  // RFC 6761: `*.localhost` is reserved as loopback.
  if (hostname.endsWith('.localhost')) return true
  // Whole 127.0.0.0/8 block is loopback.
  if (/^127(\.\d{1,3}){3}$/.test(hostname)) return true
  return false
}
