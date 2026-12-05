import { parseISODate, sundaysInRange } from './dates'
import type { GenerateInput, TeachMode } from './types'

export type PlannedSunday = {
  date: string
  teacherIds: string[]
}

export type PlanResult = {
  rows: PlannedSunday[]
  skipped: number
  problem: string | null
  summary: string
}

function unique(ids: string[]): string[] {
  return [...new Set(ids.filter(Boolean))]
}

export function savedGenerateMessage(created: number, skipped: number): string {
  if (created === 0 && skipped > 0) {
    return skipped === 1
      ? 'That Sunday is already on the schedule.'
      : `Those ${skipped} Sundays are already on the schedule.`
  }
  const added = created === 1 ? 'Added 1 Sunday.' : `Added ${created} Sundays.`
  if (skipped === 1) return `${added} 1 was already there.`
  if (skipped > 1) return `${added} ${skipped} were already there.`
  return added
}

function previewSummary(rows: number, skipped: number, mode: TeachMode): string {
  const how = mode === 'turns' ? 'Teachers take turns.' : 'The same teachers are on each Sunday.'
  if (rows === 0 && skipped > 0) {
    return skipped === 1
      ? 'That Sunday is already on the schedule.'
      : `Those ${skipped} Sundays are already on the schedule.`
  }
  const added = rows === 1 ? '1 Sunday will be added.' : `${rows} Sundays will be added.`
  const skip =
    skipped === 1
      ? ' 1 already on the schedule will be left as it is.'
      : skipped > 1
        ? ` ${skipped} already on the schedule will be left as they are.`
        : ''
  return `${added}${skip} ${how}`
}

export function planGenerate(input: GenerateInput, existingDates: string[]): PlanResult {
  const empty = (problem: string): PlanResult => ({ rows: [], skipped: 0, problem, summary: problem })
  if (!input.classId) return empty('Choose a class.')
  const teacherIds = unique(input.teacherIds)
  if (teacherIds.length === 0) return empty('Choose at least one teacher.')
  if (!input.startDate || !input.endDate) return empty('Choose the first and last dates.')
  if (!parseISODate(input.startDate) || !parseISODate(input.endDate)) return empty("Those dates don't look right.")
  if (input.endDate < input.startDate) {
    return empty('The last date needs to be the same day as the first, or later.')
  }

  const sundays = sundaysInRange(input.startDate, input.endDate)
  if (sundays.length === 0) return empty("Those dates don't include a Sunday.")
  if (sundays.length > 53) return empty("That's more than a year of Sundays. Shorten the end date.")

  const taken = new Set(existingDates)
  const rows: PlannedSunday[] = []
  let skipped = 0
  // Turns follow the calendar, including Sundays already on the schedule,
  // so a skipped week doesn't hand the next open Sunday to the wrong person.
  for (const [index, date] of sundays.entries()) {
    if (taken.has(date)) {
      skipped += 1
      continue
    }
    rows.push({
      date,
      teacherIds: input.mode === 'together' ? teacherIds : [teacherIds[index % teacherIds.length]],
    })
  }

  return {
    rows,
    skipped,
    problem: null,
    summary: previewSummary(rows.length, skipped, input.mode),
  }
}
