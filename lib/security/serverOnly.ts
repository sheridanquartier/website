/**
 * Lightweight server-only guard.
 *
 * The project intentionally does not depend on the `server-only` package, so
 * this runtime check prevents accidental importing of server modules into
 * client bundles without changing package files.
 */
export function assertServerOnly(moduleName: string): void {
  if (typeof window !== 'undefined') {
    throw new Error(`${moduleName} darf nur auf dem Server importiert werden.`)
  }
}
