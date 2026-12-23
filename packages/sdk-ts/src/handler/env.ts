/**
 * Server-side .env writer for the dashboard handler. Used by the
 * GitHub-App install callback to persist the resolved
 * GH_INSTALLATION_ID + GH_INSTALL_SECRET into `.env.local` (or `.env`
 * if the project only has the legacy file).
 *
 * Lives here because the gravel CLI is no longer a TS module; the
 * Go binary owns wizard-time writes (gravel.config, mount route,
 * GRAVEL_ADMIN_PASSWORD). This helper is the small subset the
 * dashboard handler still needs at runtime.
 */
import { promises as fs } from 'node:fs'
import { join } from 'node:path'

/**
 * Append the given env vars to whatever env file the project already
 * uses, never clobbering existing keys unless `overwrite` is set.
 * Returns the basename of the file we wrote to (`.env.local` or
 * `.env`), so the handler's UI can correctly tell the user where the
 * value landed.
 */
export async function writeEnvAdditions(
  cwd: string,
  vars: Record<string, string>,
  opts: {
    /**
     * When true, replace existing values for keys we're writing
     * (instead of skipping). Used by the GH install callback so a
     * reinstall (which produces a new installation_id + secret)
     * actually updates `.env.local` instead of being silently dropped.
     */
    overwrite?: boolean
  } = {},
): Promise<{ file: '.env.local' | '.env' }> {
  // A line break in a value would add extra variables to the env file.
  for (const [k, v] of Object.entries(vars)) {
    if (/[\r\n]/.test(v)) throw new Error(`line break in value for ${k}`)
  }

  // Prefer .env.local (Next convention) if present, else .env.
  const localPath = join(cwd, '.env.local')
  const fallback = join(cwd, '.env')
  let target = localPath
  let basename: '.env.local' | '.env' = '.env.local'
  let existing = ''
  try {
    existing = await fs.readFile(localPath, 'utf8')
  } catch {
    try {
      existing = await fs.readFile(fallback, 'utf8')
      target = fallback
      basename = '.env'
    } catch {
      target = localPath
      basename = '.env.local'
    }
  }

  if (opts.overwrite) {
    const seen = new Set<string>()
    const updated = existing
      .split('\n')
      .map((line) => {
        const m = line.match(/^([A-Z_][A-Z0-9_]*)=/)
        if (!m) return line
        const key = m[1]!
        if (key in vars) {
          seen.add(key)
          return `${key}=${vars[key]}`
        }
        return line
      })
      .join('\n')
    const additions: string[] = []
    for (const [k, v] of Object.entries(vars)) {
      if (!seen.has(k)) additions.push(`${k}=${v}`)
    }
    let next = updated
    if (additions.length > 0) {
      const sep = updated.endsWith('\n') ? '' : updated.length > 0 ? '\n' : ''
      next = updated + sep + additions.join('\n') + '\n'
    }
    if (next !== existing) await fs.writeFile(target, next)
    return { file: basename }
  }

  const lines: string[] = []
  for (const [k, v] of Object.entries(vars)) {
    if (existing.includes(`${k}=`)) continue // never overwrite
    lines.push(`${k}=${v}`)
  }
  if (lines.length > 0) {
    const sep = existing.endsWith('\n') ? '' : existing.length > 0 ? '\n' : ''
    await fs.writeFile(target, existing + sep + lines.join('\n') + '\n')
  }
  return { file: basename }
}
