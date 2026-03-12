import { createRouter, createWebHashHistory, RouteRecordRaw } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { i18n, SUPPORT_LOCALES } from '~/i18n'

const routes: Array<RouteRecordRaw> = [
  {
    path: '/:locale?',
    name: 'home',
    component: HomeView,
    children: [
      {
        path: '',
        name: 'main',
        component: () => import('../views/MainView.vue')
      },
      {
        path: 'upload',
        name: 'upload',
        component: () => import('../views/UploadView.vue')
      },
      {
        path: 'setting',
        name: 'setting',
        component: () => import('../views/SettingView.vue')
      },
      {
        path: 'map/:mapid',
        name: 'map',
        component: () => import('../views/MapContainer.vue')
      },
      {
        path: 'cooperative',
        name: 'cooperative',
        component: () => import('../views/CooperativeView.vue')
      },
    ]
  }
]

const router = createRouter({ 
  history: createWebHashHistory('/app/cloud/'),//('/app/cloud/'),
  routes
})

router.beforeEach((to, from, next) => {
  // Handle ?lang= query param (may be in main URL or hash): redirect to hash path with locale
  const queryLang = (to.query.lang || new URLSearchParams(location.search).get('lang')) as string | undefined
  if (queryLang && SUPPORT_LOCALES.includes(queryLang as 'zh' | 'en')) {
    const path = to.path || '/'
    const localePath = queryLang === 'zh' ? path.replace(/^\/en\/?/, '/') || '/' : `/en${path === '/' ? '' : path}`
    const { query, hash } = to
    const newQuery = { ...query }
    delete newQuery.lang
    return next({
      path: localePath,
      query: Object.keys(newQuery).length ? newQuery : undefined,
      hash,
      replace: true
    })
  }

  const locale = (to.params.locale as string) || ''
  const effectiveLocale = locale === 'zh' || locale === '' ? 'zh' : locale

  if (locale && !SUPPORT_LOCALES.includes(effectiveLocale as 'zh' | 'en')) {
    const pathWithoutLocale = to.path.replace(new RegExp(`^/${locale}/?`), '/') || '/'
    return next(pathWithoutLocale)
  }

  i18n.global.locale.value = effectiveLocale
  next()
})

export default router
