import type { ReadingBook, TimelineRow } from '../types/reading'

interface TimelineConfig {
  today: string
  abandonmentDays?: number
}

interface YearTimelineConfig extends TimelineConfig {
  year: number
}

interface YearTimelineResult {
  year: number
  years: number[]
  weeks: string[]
  rows: TimelineRow[]
  rangeStart: string
  rangeEnd: string
  hiddenAbandonedCount: number
}

const DAY_MS = 24 * 60 * 60 * 1000

function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`)
}

function formatDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function startOfWeek(date: Date): Date {
  const clone = new Date(date)
  const day = clone.getUTCDay()
  const diff = day === 0 ? -6 : 1 - day
  clone.setUTCDate(clone.getUTCDate() + diff)
  return clone
}

function addDays(date: Date, days: number): Date {
  const clone = new Date(date)
  clone.setUTCDate(clone.getUTCDate() + days)
  return clone
}

function diffDays(start: Date, end: Date): number {
  return Math.floor((end.getTime() - start.getTime()) / DAY_MS)
}

function minDate(left: Date, right: Date): Date {
  return left <= right ? left : right
}

function maxDate(left: Date, right: Date): Date {
  return left >= right ? left : right
}

function buildYearStart(year: number): string {
  return `${year}-01-01`
}

function buildYearEnd(year: number): string {
  return `${year}-12-31`
}

function getEffectiveEndDate(book: ReadingBook, today: string): Date {
  const todayDate = parseDate(today)

  if (!book.finishedAt) {
    return todayDate
  }

  return minDate(parseDate(book.finishedAt), todayDate)
}

function intersectsRange(book: ReadingBook, rangeStart: Date, rangeEnd: Date, today: string): boolean {
  const startedAt = parseDate(book.startedAt)
  const endedAt = getEffectiveEndDate(book, today)

  return startedAt <= rangeEnd && endedAt >= rangeStart
}

export function sortBooksByStartedAtDesc(books: ReadingBook[]): ReadingBook[] {
  return [...books].sort((left, right) => right.startedAt.localeCompare(left.startedAt))
}

export function isAbandonedBook(
  book: ReadingBook,
  today: string,
  abandonmentDays = 180,
): boolean {
  if (book.status !== 'reading') {
    return false
  }

  const startedAt = parseDate(book.startedAt)
  const todayDate = parseDate(today)

  return diffDays(startedAt, todayDate) > abandonmentDays
}

export function getTimelineYears(
  books: ReadingBook[],
  { today, abandonmentDays = 180 }: TimelineConfig,
): number[] {
  const years = new Set<number>()

  for (const book of books) {
    if (isAbandonedBook(book, today, abandonmentDays)) {
      continue
    }

    const startedAt = parseDate(book.startedAt)
    const endedAt = getEffectiveEndDate(book, today)

    for (let year = startedAt.getUTCFullYear(); year <= endedAt.getUTCFullYear(); year += 1) {
      years.add(year)
    }
  }

  return [...years].sort((left, right) => right - left)
}

export function buildYearTimeline(
  books: ReadingBook[],
  { year, today, abandonmentDays = 180 }: YearTimelineConfig,
): YearTimelineResult {
  const years = getTimelineYears(books, { today, abandonmentDays })
  const rangeStart = buildYearStart(year)
  const rangeEnd = year === parseDate(today).getUTCFullYear() ? today : buildYearEnd(year)
  const rangeStartDate = parseDate(rangeStart)
  const rangeEndDate = parseDate(rangeEnd)
  const visibleBooks = sortBooksByStartedAtDesc(
    books.filter(
      (book) =>
        !isAbandonedBook(book, today, abandonmentDays) &&
        intersectsRange(book, rangeStartDate, rangeEndDate, today),
    ),
  )
  const hiddenAbandonedCount = books.filter(
    (book) =>
      isAbandonedBook(book, today, abandonmentDays) &&
      intersectsRange(book, rangeStartDate, rangeEndDate, today),
  ).length
  const startWeek = startOfWeek(rangeStartDate)
  const endWeek = startOfWeek(rangeEndDate)
  const weeks: string[] = []

  for (let cursor = startWeek; cursor <= endWeek; cursor = addDays(cursor, 7)) {
    weeks.push(formatDate(cursor))
  }

  const rows: TimelineRow[] = visibleBooks.map((book) => {
    const actualStart = parseDate(book.startedAt)
    const actualEnd = getEffectiveEndDate(book, today)
    const displayStart = maxDate(actualStart, rangeStartDate)
    const displayEnd = minDate(actualEnd, rangeEndDate)
    const startWeekOffset = Math.max(
      0,
      Math.floor(diffDays(startWeek, startOfWeek(displayStart)) / 7),
    )
    const endWeekOffset = Math.max(0, Math.floor(diffDays(startWeek, startOfWeek(displayEnd)) / 7))
    const spanWeeks = Math.max(1, endWeekOffset - startWeekOffset + 1)

    return {
      book,
      startWeekOffset,
      spanWeeks,
      displayStart: formatDate(displayStart),
      displayEnd: formatDate(displayEnd),
      startsBeforeRange: actualStart < rangeStartDate,
      endsAfterRange: actualEnd > rangeEndDate,
    }
  })

  return {
    year,
    years,
    weeks,
    rows,
    rangeStart,
    rangeEnd,
    hiddenAbandonedCount,
  }
}
