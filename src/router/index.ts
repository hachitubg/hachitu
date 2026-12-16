import { apps } from '@/components/home/world'
import { addCollection } from '@iconify/vue'
import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import site from '@/data/site.json'
import { pageComponents } from '@/data/pages-loader'
import { usePagesStore } from '@/stores/usePagesStore'
import { useRecentlyViewedStore } from '@/stores/useRecentlyViewedStore'
import type { PageInfo } from '@/types/page'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    description?: string
    author?: string
    showToolbar?: boolean
    pagePath?: string
  }
}

const HomePage = () => import('@/views/HomePage.vue')

const CategoryPage = () => import('@/views/CategoryPage.vue')
const NotFound = () => import('@/views/NotFound.vue')

function buildPageRoutes(pages: PageInfo[]): RouteRecordRaw[] {
  return pages.map((page) => {
    const componentPath = `/src/views${page.path}/index.vue`
    const loader = pageComponents[componentPath]
    if (!loader) {
      console.warn(`[router] No component found for page "${page.name}" at ${componentPath}`)
    }
    return {
      path: page.path,
      name: page.path.slice(1),
      component: loader ? () => loader() : NotFound,
      meta: {
        title: `${page.name} · ${site.name}`,
        description: page.description,
        author: page.author,
        showToolbar: page.showToolbar !== false,
        pagePath: page.path,
      },
    }
  })
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, _from, savedPosition) => {
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }
    if (savedPosition) {
      return savedPosition
    }
    return { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomePage,
      meta: {
        title: site.name,
        description: site.description,
      },
    },
    {
      path: '/bookmarks',
      name: 'bookmarks',
      redirect: { name: 'home', query: { room: 'arcade', view: 'favorites' } },
    },
    {
      // Keep the socket test accessible by direct URL, outside the public catalog.
      path: '/chat-online',
      name: 'chat-online',
      component: () => import('@/views/chat-online/index.vue'),
      meta: { pagePath: '/chat-online', title: 'Chat Online · HACHITU' },
    },
    {
      path: '/category/:id',
      name: 'category',
      component: CategoryPage,
      meta: {
        title: 'Danh mục · ' + site.name,
        description: 'Khám phá mini-app trong HACHITU theo từng danh mục.',
      },
    },
  ],
})

// Load the Lucide subset only on routes that use it. See public/lucide-LICENSE.txt.
let iconsReady = false
let pagesInitialized = false

router.beforeEach(async (to) => {
  const store = usePagesStore()
  const [, icons] = await Promise.all([
    pagesInitialized ? undefined : store.init(),
    !iconsReady && to.path !== '/' ? import('@/assets/lucide.json') : undefined,
  ])
  if (icons) iconsReady = addCollection(icons.default)
  if (!pagesInitialized) {
    for (const route of buildPageRoutes(store.pages)) {
      router.addRoute(route)
    }

    router.addRoute({
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFound,
      meta: {
        title: '404 - Không tìm thấy trang | HACHITU',
        description: 'Trang bạn tìm không tồn tại trong HACHITU.',
      },
    })

    pagesInitialized = true

    if (to.matched.length === 0) {
      return to.fullPath
    }
  }
})

export function handleChunkError(error: Error, to: { fullPath: string }) {
  const isChunkError =
    error.message.includes('Failed to fetch dynamically imported module') ||
    error.message.includes('Importing a module script failed') ||
    error.name === 'ChunkLoadError'

  if (!isChunkError) return

  const reloadKey = `chunk-reload:${to.fullPath}`
  if (sessionStorage.getItem(reloadKey)) return
  sessionStorage.setItem(reloadKey, '1')
  window.location.href = to.fullPath
}

router.afterEach((to, _from, failure) => {
  if (failure) return
  const pagePath = to.meta.pagePath
  const app = typeof pagePath === 'string' && apps[pagePath]
  const folder = '/icons' + (app ? pagePath : '/home')
  document.querySelector('link[rel="manifest"]')?.setAttribute('href', folder + '/app.webmanifest')
  document.querySelector('link[rel="apple-touch-icon"]')?.setAttribute('href', folder + '/180.png')
  document
    .querySelector('meta[name="apple-mobile-web-app-title"]')
    ?.setAttribute('content', app ? app[0] : 'HACHITU')
  if (typeof pagePath !== 'string' || pagePath === '/chat-online') return
  useRecentlyViewedStore().addVisit(pagePath)
})

router.onError((error, to) => {
  if (!to) return
  handleChunkError(error, to)
})

export default router
