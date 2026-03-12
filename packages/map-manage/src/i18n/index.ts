import { createI18n } from 'vue-i18n'
import zh from './locales/zh'
import en from './locales/en'

export const SUPPORT_LOCALES = ['zh', 'en'] as const
export type LocaleType = (typeof SUPPORT_LOCALES)[number]

export const i18n = createI18n({
  legacy: false,
  locale: 'zh',
  fallbackLocale: 'en',
  messages: {
    zh,
    en,
  },
  globalInjection: true,
})
