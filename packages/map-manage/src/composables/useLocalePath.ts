import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

/**
 * Returns a path with current locale prefix.
 * zh: /upload -> /upload, /map/xxx?version=1 -> /map/xxx?version=1
 * en: /upload -> /en/upload, /map/xxx?version=1 -> /en/map/xxx?version=1
 */
export function useLocalePath() {
  const { locale } = useI18n()
  const route = useRoute()

  const localePath = (path: string): string => {
    if (path.startsWith('http')) return path
    const [pathname, search] = path.split('?')
    const normalized = pathname.startsWith('/') ? pathname : `/${pathname}`
    const cleanPath = normalized === '/' ? '' : normalized
    const localePrefix = locale.value === 'en' ? '/en' : ''
    const result = `${localePrefix}${cleanPath || ''}` || '/'
    return search ? `${result}?${search}` : result
  }

  /** Get path for a specific locale (for language switcher) */
  const pathForLocale = (targetLocale: 'zh' | 'en'): string => {
    const path = route.path
    const pathWithoutLocale = path.replace(/^\/en\/?/, '/') || '/'
    const cleanPath = pathWithoutLocale === '/' ? '' : pathWithoutLocale
    if (targetLocale === 'en') {
      return `/en${cleanPath}` || '/en'
    }
    return cleanPath || '/'
  }

  return { localePath, pathForLocale, locale }
}
