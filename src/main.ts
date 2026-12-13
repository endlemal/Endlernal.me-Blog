import { ViteSSG } from 'vite-ssg'
import { routes } from 'vue-router/auto-routes'
import App from './App.vue'
import 'virtual:uno.css'
import './styles/theme.css'
import './styles/blog.css'

export const createApp = ViteSSG(App, {
  routes,
  scrollBehavior(to, _from, saved) {
    if (saved)
      return saved
    if (to.hash)
      return { el: to.hash, top: 24 }
    return { top: 0 }
  },
}, ({ router }) => {
  // Static equivalents live in public/menu.html and public/garden*.html.
  router.addRoute({ path: '/menu', redirect: '/avalon' })
  router.addRoute({ path: '/garden', redirect: '/avalon' })
  router.addRoute({ path: '/garden/notes', redirect: '/avalon/notes' })
  router.addRoute({ path: '/garden/branches', redirect: '/avalon/branches' })
})
