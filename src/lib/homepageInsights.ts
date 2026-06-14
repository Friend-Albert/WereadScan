import type {
  QuarterlyTasteShiftRow,
  ReadingBook,
  ReadingValueDensityPoint,
} from '../types/reading'

const DAY_MS = 24 * 60 * 60 * 1000

function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`)
}

function normalizeCategoryLabel(category?: string): string {
  const normalized = category?.split('-')[0]?.trim()
  return normalized || '未分类'
}

function diffDays(start: string, end: string): number {
  return Math.max(
    0,
    Math.floor((parseDate(end).getTime() - parseDate(start).getTime()) / DAY_MS),
  )
}

function getQuarterKey(date: string): string {
  const [year, month] = date.split('-')
  const quarter = Math.floor((Number(month) - 1) / 3) + 1
  return `${year}-Q${quarter}`
}

function formatQuarterLabel(quarterKey: string): string {
  return quarterKey.replace('-', ' ')
}

export function buildReadingValueDensity(
  books: ReadingBook[],
  { today }: { today: string },
): ReadingValueDensityPoint[] {
  return books
    .filter((book) => (book.readingTimeSeconds ?? 0) > 0 || (book.highlightCount ?? 0) > 0)
    .map((book) => ({
      id: book.id,
      label: book.title,
      author: book.author,
      categoryLabel: normalizeCategoryLabel(book.category),
      readingTimeSeconds: book.readingTimeSeconds ?? 0,
      readingHours: Number(((book.readingTimeSeconds ?? 0) / 3600).toFixed(1)),
      highlightCount: book.highlightCount ?? 0,
      progressPercent: book.progressPercent ?? (book.status === 'finished' ? 100 : null),
      daysSinceLastActivity: book.lastActivityAt ? diffDays(book.lastActivityAt, today) : null,
      status: book.status,
      x: book.readingTimeSeconds ?? 0,
      y: book.highlightCount ?? 0,
    }))
    .sort((left, right) => right.x - left.x || right.y - left.y)
}

export function buildQuarterlyTasteShift(books: ReadingBook[]): QuarterlyTasteShiftRow[] {
  const quarterMap = new Map<
    string,
    {
      totalReadingTimeSeconds: number
      categories: Map<string, { readingTimeSeconds: number; bookCount: number }>
    }
  >()

  for (const book of books) {
    const readingTimeSeconds = book.readingTimeSeconds ?? 0

    if (readingTimeSeconds <= 0) {
      continue
    }

    const quarterKey = getQuarterKey(book.startedAt)
    const categoryLabel = normalizeCategoryLabel(book.category)
    const quarter = quarterMap.get(quarterKey) ?? {
      totalReadingTimeSeconds: 0,
      categories: new Map<string, { readingTimeSeconds: number; bookCount: number }>(),
    }
    const category = quarter.categories.get(categoryLabel) ?? {
      readingTimeSeconds: 0,
      bookCount: 0,
    }

    category.readingTimeSeconds += readingTimeSeconds
    category.bookCount += 1
    quarter.totalReadingTimeSeconds += readingTimeSeconds
    quarter.categories.set(categoryLabel, category)
    quarterMap.set(quarterKey, quarter)
  }

  return [...quarterMap.entries()]
    .map(([quarterKey, quarter]) => ({
      quarterKey,
      label: formatQuarterLabel(quarterKey),
      totalReadingTimeSeconds: quarter.totalReadingTimeSeconds,
      categories: [...quarter.categories.entries()]
        .map(([label, category]) => ({
          id: `${quarterKey}-${label}`,
          label,
          readingTimeSeconds: category.readingTimeSeconds,
          bookCount: category.bookCount,
          share: category.readingTimeSeconds / quarter.totalReadingTimeSeconds,
        }))
        .sort((left, right) => right.readingTimeSeconds - left.readingTimeSeconds),
    }))
    .sort((left, right) => right.quarterKey.localeCompare(left.quarterKey))
}
