import type { ViteDevServer } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Vue from '@vitejs/plugin-vue'
import matter from 'gray-matter'
import UnoCSS from 'unocss/vite'
import Markdown from 'unplugin-vue-markdown/vite'
import { defineConfig } from 'vite'
import VueRouter from 'vue-router/vite'
import { feedback } from './tools/design-feedback/server'

function staticSlidesIndex() {
  return {
    name: 'static-slides-index',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        const raw = req.url?.split('?')[0]
        if (!raw || !raw.startsWith('/slides/'))
          return next()
        const match = raw.match(/^\/slides\/([^/]+)\/?$/)
        if (!match)
          return next()
        if (!raw.endsWith('/')) {
          res.writeHead(301, { Location: `${raw}/` })
          res.end()
          return
        }
        const indexPath = resolve(server.config.publicDir, 'slides', match[1], 'index.html')
        if (existsSync(indexPath)) {
          req.url = `/slides/${match[1]}/index.html`
        }
        next()
      })
    },
  }
}

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 3166,
    strictPort: true,
    allowedHosts: ['oracle'],
  },
  plugins: [
    staticSlidesIndex(),
    feedback(),
    UnoCSS(),
    VueRouter({
      routesFolder: 'pages',
      caseSensitive: false,
      extensions: ['.vue', '.md'],
      dts: false,
      extendRoute(route) {
        const path = route.components.get('default')
        if (path?.endsWith('.md')) {
          const { data } = matter(readFileSync(path, 'utf8'))
          route.addToMeta({ title: data.title, date: data.date })
        }
      },
    }),
    Vue({
      include: [/\.vue$/, /\.md$/],
    }),
    Markdown({ headEnabled: false, wrapperClasses: 'prose' }),
  ],
})
