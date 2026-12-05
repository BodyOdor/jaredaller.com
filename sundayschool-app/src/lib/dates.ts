/** Noon-stable instant so a calendar date stays that date in America/New_York. */
export function atNoon(iso: string): Date {
  const parsed = parseISODate(iso)
  if (!parsed) return new Date(NaN)
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 17, 0, 0))
}

export function parseISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null
  }
  return date
}

export function formatISODate(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(iso: string, days: number): string {
  const date = parseISODate(iso)
  if (!date) return iso
  date.setUTCDate(date.getUTCDate() + days)
  return formatISODate(date)
}

export function isSunday(iso: string): boolean {
  return parseISODate(iso)?.getUTCDay() === 0
}

export function nextSundayOnOrAfter(iso: string): string {
  const date = parseISODate(iso)
  if (!date) return iso
  const weekday = date.getUTCDay()
  return weekday === 0 ? iso : addDays(iso, 7 - weekday)
}

export function todayInNewYork(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value
  if (!year || !month || !day) return formatISODate(new Date())
  return `${year}-${month}-${day}`
}

function formatInNewYork(iso: string, options: Intl.DateTimeFormatOptions): string {
  if (!parseISODate(iso)) return iso
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...options }).format(atNoon(iso))
}

export function formatLong(iso: string, today?: string): string {
  const includeYear = today ? iso.slice(0, 4) !== today.slice(0, 4) : false
  return formatInNewYork(iso, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  })
}

export function monthDay(iso: string, today?: string): string {
  const includeYear = today ? iso.slice(0, 4) !== today.slice(0, 4) : false
  return formatInNewYork(iso, {
    month: 'long',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  })
}

export function weekdayName(iso: string): string {
  return formatInNewYork(iso, { weekday: 'long' })
}

export type RelativeKind = 'today' | 'this' | 'next' | 'later' | 'past'

export function relativeKind(iso: string, today: string): RelativeKind {
  if (iso === today) return 'today'
  const thisSunday = nextSundayOnOrAfter(today)
  if (iso === thisSunday) return 'this'
  if (iso === addDays(thisSunday, 7)) return 'next'
  if (iso < today) return 'past'
  return 'later'
}

export function sundaysInRange(start: string, end: string): string[] {
  if (!parseISODate(start) || !parseISODate(end) || end < start) return []
  const first = nextSundayOnOrAfter(start)
  if (first > end) return []
  const dates: string[] = []
  let cursor = first
  while (cursor <= end && dates.length <= 54) {
    dates.push(cursor)
    cursor = addDays(cursor, 7)
  }
  return dates
}
