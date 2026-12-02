import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  {
    rules: {
      // React 19 rules flag established fetch/localStorage/navigation effects.
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/purity': 'off',
      // Legacy database/admin payload types intentionally use `any`.
      '@typescript-eslint/no-explicit-any': 'off',
      // Client flows intentionally use full-page navigation for auth redirects.
      '@next/next/no-location-assign-relative-destination': 'off',
      // Catch bindings and imports are reviewed separately; keep existing code lint-clean.
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },
  globalIgnores([
    '.next/**',
    'node_modules/**',
    'out/**',
    'build/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'blob-report/**',
    'next-env.d.ts',
    'public/prototype-assets/**',
  ]),
])

export default eslintConfig
