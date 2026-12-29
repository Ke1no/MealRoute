import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import type { Restaurant } from './src/lib/types.ts'

// The Pages build uses the public menu from the disposable, seeded CI server.
// A normal application build needs no running server and includes no sample data.
async function sampleCatalog(server: string) {
  const response = await fetch(new URL('/api/restaurants/menu', server), {
    redirect: 'error', signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error('Sample menu request failed: ' + response.status)
  const rows = await response.json() as Restaurant[]
  if (rows.length !== 12 || rows.some(row => row.menu_items.length !== 9)) {
    throw new Error('Build the demo with the seeded MealRoute database.')
  }
  function image(path?: string) {
    if (!path || !/^\/images\/[a-z0-9-]+\.jpg$/.test(path)) throw new Error('Expected a local menu photo')
    return '.' + path
  }
  return rows.map(({ id, name, address, image_url, menu_items }) => ({
    id, name, address, image_url: image(image_url),
    menu_items: menu_items.map(({ id, name, description, price, image_url }) =>
      ({ id, name, description, price, image_url: image(image_url) })),
  }))
}

export default defineConfig(async ({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.API_PROXY_TARGET || 'http://127.0.0.1:8080'
  const demo = mode === 'demo'
  const proxy = {
    '/api': {
      target,
      changeOrigin: true,
      rewrite: (path: string) => path.replace(/^\/api/, ''),
    },
  }
  return {
    base: demo ? './' : '/',
    build: { outDir: demo ? 'dist-demo' : 'dist' },
    define: {
      __DEMO_CATALOG__: JSON.stringify(demo && command === 'build' ? await sampleCatalog(target) : []),
    },
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { proxy },
    preview: { proxy: demo ? {} : proxy },
  }
})
