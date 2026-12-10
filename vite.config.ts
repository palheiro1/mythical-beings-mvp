/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync } from 'node:fs'

// Local HTTPS is opt-in: the certificates live in the gitignored `.certs/` directory, so
// every other checkout (and CI) must still get a plain HTTP dev server instead of an
// ENOENT crash. LAN exposure and extra host names are opt-in through untracked env vars
// rather than hard-coded personal hostnames.
const devServerCerts = () => {
  const key = '.certs/hawk-key.pem'
  const cert = '.certs/hawk-cert.pem'
  if (!existsSync(key) || !existsSync(cert)) return undefined
  return { key: readFileSync(key), cert: readFileSync(cert) }
}

// loadEnv so the untracked .env.local actually reaches the config: Vite does not
// populate process.env from .env files while evaluating this file. Passing '' as
// the prefix loads every variable (WISDOM_DEV_* is not VITE_-prefixed); real
// process.env exports keep the highest priority.
const devServerEnv = (mode: string) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    host: env.WISDOM_DEV_HOST?.trim() || undefined,
    allowedHosts: (env.WISDOM_DEV_ALLOWED_HOSTS ?? '')
      .split(',')
      .map((host) => host.trim())
      .filter(Boolean),
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const { host: devServerHost, allowedHosts: devServerAllowedHosts } = devServerEnv(mode)
  return {
    root: './',
    esbuild: command === 'build'
      ? { drop: ['console', 'debugger'] }
      : undefined,
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(process.env.npm_package_version ?? '0.1.0'),
      'import.meta.env.VITE_BUILD_SHA': JSON.stringify(process.env.COMMIT_REF ?? process.env.GITHUB_SHA ?? process.env.VITE_BUILD_SHA ?? 'local'),
    },
    plugins: [
      react(),
    ],
    server: {
      port: 5173,        // fixed port so the URL stays stable
      strictPort: true,  // fail instead of silently picking 5174 if taken
      ...(devServerHost ? { host: devServerHost } : {}),
      ...(devServerAllowedHosts.length > 0 ? { allowedHosts: devServerAllowedHosts } : {}),
      https: command === 'serve' ? devServerCerts() : undefined,
    },
    resolve: {
      alias: {
        '@mythical/ardor-core': '@mythicalb/ardor-core',
      },
    },
    build: {
      rollupOptions: {
        output: {
          onlyExplicitManualChunks: true,
          manualChunks(id) {
            // Keep the two pinned optional PostHog vendor chunks separate from
            // first-party code and from the initial render dependency graph.
            if (id.endsWith('/analytics/vendor/analytics-PMCQKV6M.js')) return 'vendor-analytics-core'
            if (id.endsWith('/analytics/vendor/analytics-A5QQIJ6P.js')) return 'vendor-analytics-replay'
            if (!id.includes('node_modules')) {
              return undefined
            }

            if (id.includes('/i18next/') || id.includes('/react-i18next/') || id.includes('/html-parse-stringify/')) {
              return 'vendor-i18n'
            }

            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/react-router')) {
              return 'vendor-react'
            }

            if (id.includes('/@supabase/') || id.includes('/supabase/')) {
              return 'vendor-supabase'
            }

            if (id.includes('/viem/')) {
              return 'vendor-web3'
            }

            if (id.includes('/ox/')) {
              return 'vendor-web3-ox'
            }

            if (id.includes('/@noble/') || id.includes('/@scure/')) {
              return 'vendor-crypto'
            }

            // Card faces on the landing page only need the printed catalog.
            if (id.includes('/@mythicalb/wisdom-duel-engine/dist/assets/') ||
                id.endsWith('/@mythicalb/wisdom-duel-engine/dist/game/catalog.js')) {
              return 'card-catalog'
            }

            if (id.includes('/@mythicalb/')) {
              return 'vendor-mythical'
            }

            if (id.includes('/lucide-react/')) {
              return 'vendor-icons'
            }

            return 'vendor'
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./tests/utils/testHelpers.ts'],
      include: ['tests/**/*.test.{ts,tsx}'],
    },
  }
})
