import { createI18n } from 'vue-i18n'

import en from './locales/en.json'
import pl from './locales/pl.json'

export const SUPPORTED_LOCALES = ['pl', 'en']
const STORAGE_KEY = 'fatdmg_lang'

/** Zapisany wybór -> język przeglądarki (pl/en) -> angielski. */
function detectLocale() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (SUPPORTED_LOCALES.includes(saved)) return saved
  } catch {
    // localStorage niedostępny – ignorujemy
  }
  const browser = (navigator.language ?? '').slice(0, 2).toLowerCase()
  return SUPPORTED_LOCALES.includes(browser) ? browser : 'en'
}

const i18n = createI18n({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: 'pl',
  messages: { pl, en },
})

document.documentElement.lang = i18n.global.locale.value

/** Zmienia język w całej aplikacji i zapamiętuje wybór. */
export function setLocale(locale) {
  if (!SUPPORTED_LOCALES.includes(locale)) return
  i18n.global.locale.value = locale
  document.documentElement.lang = locale
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // localStorage niedostępny – ignorujemy
  }
}

export default i18n
