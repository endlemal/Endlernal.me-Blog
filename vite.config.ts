import { readFileSync } from 'node:fs'
import Vue from '@vitejs/plugin-vue'
import matter from 'gray-matter'
import UnoCSS from 'unocss/vite'
import Markdown from 'unplugin-vue-markdown/vite'
import { defineConfig } from 'vite'
import VueRouter from 'vue-router/vite'
import { feedback } from './tools/design-feedback/server'

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 3166,
    strictPort: true,
    allowedHosts: ['oracle'],
  },
  plugins: [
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
