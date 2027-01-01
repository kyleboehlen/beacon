import { fileURLToPath, URL } from 'node:url'
import { defineConfig, type PluginOption } from 'vite'
import { configDefaults } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  let plugins: PluginOption[]

  // the vueDevTools plugin will crash storybook
  const isStorybook = mode === 'storybook' || process.env.VITE_STORYBOOK_MODE === '1'
  const isDeploy = mode === 'deploy' || process.env.VITE_DEPLOY_MODE === '1'
  const isPreview = mode === 'preview' || process.env.VITE_PREVIEW_MODE === '1'

  if (isStorybook) {
    plugins = [vue(), tailwindcss()]
  } else if (isDeploy || isPreview) {
    plugins = [vue(), tailwindcss()]
  } else {
    plugins = [vue(), tailwindcss(), vueDevTools()]
  }

  return {
    plugins: plugins,
    resolve: {
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json'],
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    optimizeDeps: {
      include: ['preline'],
    },
    server: {
      // The beacon-playwright container reaches the dev server by its compose service name.
      allowedHosts: ['frontend-dev'],
      // Playwright writes its reports and saved state into frontend/; without this every e2e run reloads the open app.
      watch: {
        ignored: ['**/playwright-report/**', '**/test-results/**', '**/e2e/.auth/**'],
      },
      // The browser calls /api on the frontend's own origin and Vite forwards it, so dev has no CORS and works on any
      // host port. backend-dev only resolves inside the compose network, so `pnpm dev` run on the host has no backend.
      proxy: {
        '/api': 'http://backend-dev:8080',
      },
    },
    test: {
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }
})
