import type { HeatmapCell, HeatmapMonthLabel, YearHeatmapData } from '../types/reading'

const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '日'] as const

/**
 * Convert a JS Date to 'YYYY-MM-DD' in UTC.
 */
function formatDateUTC(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Get the Monday-based ISO day of week for a UTC date (0=Mon ... 6=Sun).
 */
function getUTCDayOfWeekMondayBased(date: Date): number {
  const jsDay = date.getUTCDay()
  return jsDay === 0 ? 6 : jsDay - 1
}

/**
 * Compute the week column index for a date within a year.
 * Week 0 starts on the Monday on or before Jan 1.
 */
function getWeekIndex(date: Date, yearStartMonday: Date): number {
  const diffMs = date.getTime() - yearStartMonday.getTime()
  return Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000))
}

/**
 * Find the Monday on or before Jan 1 of the given year.
 */
function getYearStartMonday(year: number): Date {
  const jan1 = new Date(Date.UTC(year, 0, 1))
  const jsDay = jan1.getUTCDay()
  const offset = jsDay === 0 ? 6 : jsDay - 1
  return new Date(Date.UTC(year, 0, 1 - offset))
}

/**
 * Compute the total number of week columns for a full year (Jan 1 – Dec 31).
 */
function getTotalWeeksForYear(year: number): number {
  const yearStartMonday = getYearStartMonday(year)
  const dec31 = new Date(Date.UTC(year, 11, 31))
  return getWeekIndex(dec31, yearStartMonday) + 1
}

/**
 * Build the year heatmap data from readTimes records.
 * Always renders the full year (Jan 1 – Dec 31, 365 or 366 days),
 * regardless of the current date.
 *
 * @param readTimes - Map of Unix timestamp (seconds) → reading seconds
 * @param year - Target year
 * @param today - Current date string 'YYYY-MM-DD' (unused for cell range, kept for API compat)
 */
export function buildYearHeatmap(
  readTimes: Record<string, number>,
  year: number,
  today: string,
): YearHeatmapData {
  void today
  const yearStartMonday = getYearStartMonday(year)

  // Aggregate reading seconds per date
  const secondsByDate: Record<string, number> = {}

  for (const [timestampStr, seconds] of Object.entries(readTimes)) {
    const timestamp = Number(timestampStr)
    const date = new Date(timestamp * 1000)

    if (date.getUTCFullYear() !== year) continue

    const dateStr = formatDateUTC(date)
    secondsByDate[dateStr] = (secondsByDate[dateStr] ?? 0) + seconds
  }

  // Build cells: iterate Jan 1 – Dec 31
  const cells: HeatmapCell[] = []
  let totalSeconds = 0
  let activeDays = 0
  let longestStreak = 0
  let currentStreak = 0

  const dayIterator = new Date(Date.UTC(year, 0, 1))

  while (dayIterator.getUTCFullYear() === year) {
    const dateStr = formatDateUTC(dayIterator)
    const seconds = secondsByDate[dateStr] ?? 0
    const dayOfWeek = getUTCDayOfWeekMondayBased(dayIterator)
    const weekIndex = getWeekIndex(dayIterator, yearStartMonday)

    cells.push({ date: dateStr, dayOfWeek, weekIndex, seconds })

    if (seconds > 0) {
      totalSeconds += seconds
      activeDays += 1
      currentStreak += 1
      longestStreak = Math.max(longestStreak, currentStreak)
    } else {
      currentStreak = 0
    }

    dayIterator.setUTCDate(dayIterator.getUTCDate() + 1)
  }

  // Build month labels
  const monthLabels: HeatmapMonthLabel[] = []
  const seenMonths = new Set<string>()

  for (const cell of cells) {
    const monthKey = cell.date.slice(0, 7)

    if (!seenMonths.has(monthKey)) {
      seenMonths.add(monthKey)
      monthLabels.push({
        label: `${Number(cell.date.split('-')[1])}月`,
        weekIndex: cell.weekIndex,
      })
    }
  }

  return { year, cells, monthLabels, totalSeconds, activeDays, longestStreak }
}

export { DAY_NAMES, getTotalWeeksForYear as getTotalWeeks }
