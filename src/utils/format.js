import i18n from '@/i18n'

const { t, locale } = i18n.global

// Kody Intl dla języków aplikacji.
const INTL_LOCALES = { pl: 'pl-PL', en: 'en-GB' }
const intlLocale = () => INTL_LOCALES[locale.value] ?? 'pl-PL'

const dateTimeFormats = {}
const zoneFormats = {}
const numberFormats = {}

const dateTimeFormat = () =>
  (dateTimeFormats[intlLocale()] ??= new Intl.DateTimeFormat(intlLocale(), {
    dateStyle: 'medium',
    timeStyle: 'short',
  }))
// Osobny format, bo Intl nie pozwala łączyć timeZoneName z dateStyle/timeStyle.
const zoneFormat = () =>
  (zoneFormats[intlLocale()] ??= new Intl.DateTimeFormat(intlLocale(), { timeZoneName: 'short' }))
const numberFormat = () =>
  (numberFormats[intlLocale()] ??= new Intl.NumberFormat(intlLocale(), { useGrouping: 'always' }))

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

// wartość z API -> klucz tłumaczenia (tankType.<klucz>)
const TANK_TYPE_KEYS = {
  heavyTank: 'heavy',
  mediumTank: 'medium',
  lightTank: 'light',
  'AT-SPG': 'atSpg',
  SPG: 'spg',
  unknown: 'unknown',
}

// nation.<kod> – kody znane z API
const NATIONS = new Set([
  'usa',
  'ussr',
  'germany',
  'uk',
  'france',
  'china',
  'japan',
  'czech',
  'sweden',
  'poland',
  'italy',
  'switzerland',
  'merc',
  'unknown',
])

/** @param {string|null|undefined} iso */
export const formatDateTime = (iso) => (iso ? dateTimeFormat().format(new Date(iso)) : '—')

/** Skrót strefy użytkownika w danym dniu (CET / CEST, a gdy brak skrótu: GMT-5). */
const zoneName = (iso) =>
  zoneFormat()
    .formatToParts(new Date(iso))
    .find((part) => part.type === 'timeZoneName')?.value ?? ''

/** Jak formatDateTime, ale ze skrótem strefy, np. "2 sty 2027, 20:00 CET". */
export const formatDateTimeZone = (iso) =>
  iso ? `${formatDateTime(iso)} ${zoneName(iso)}`.trim() : '—'

/** "start – koniec CET"; strefa przy obu datach tylko, gdy w trakcie zmienia się czas letni/zimowy. */
export function formatDateRange(start, end) {
  const sameZone = start && end && zoneName(start) === zoneName(end)
  return `${sameZone ? formatDateTime(start) : formatDateTimeZone(start)} – ${formatDateTimeZone(end)}`
}

/** Nazwa strefy czasowej urządzenia, np. "Europe/Warsaw". */
export const userTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/** @param {number|null|undefined} value */
export const formatNumber = (value) => (value == null ? '—' : numberFormat().format(value))

/** 1..10 -> I..X */
export const formatTier = (tier) => ROMAN[tier - 1] ?? String(tier)

export const formatConsole = (code) => (code === 'x' || code === 'p' ? t(`console.${code}`) : '—')

export const formatNation = (nation) => (NATIONS.has(nation) ? t(`nation.${nation}`) : nation)

export const formatTankType = (type) =>
  type in TANK_TYPE_KEYS ? t(`tankType.${TANK_TYPE_KEYS[type]}`) : type

/** Milisekundy -> "2 d 03:04:05" albo "03:04:05" */
export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(total / 86400)
  const hours = Math.floor((total % 86400) / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const hms = [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':')
  return days > 0 ? `${days} ${t('format.daysShort')} ${hms}` : hms
}

/** Opcje do filtrów i formularzy eventów (bez "unknown" i artylerii, która nie bierze w nich udziału). `label` jest getterem, więc zmienia się wraz z językiem. */
export const TANK_TYPE_OPTIONS = Object.keys(TANK_TYPE_KEYS)
  .filter((value) => value !== 'unknown' && value !== 'SPG')
  .map((value) => ({
    value,
    get label() {
      return formatTankType(value)
    },
  }))

/** Eventy są rozgrywane na tierach IV–X. */
export const MIN_EVENT_TIER = 4

export const TIER_OPTIONS = ROMAN.map((label, index) => ({ value: index + 1, label })).filter(
  ({ value }) => value >= MIN_EVENT_TIER,
)
