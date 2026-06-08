import type { RankingEntry, ReadingBook } from '../types/reading'

interface RankingOptions {
  topN?: number
  today: string
}

interface HomepageRankings {
  stylePreference: RankingEntry[]
  highlightCount: RankingEntry[]
  readingTime: RankingEntry[]
  coldPalace: RankingEntry[]
}

const DAY_MS = 24 * 60 * 60 * 1000

function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00Z`)
}

function diffDays(start: string, end: string): number {
  return Math.max(
    1,
    Math.ceil((parseDate(end).getTime() - parseDate(start).getTime()) / DAY_MS),
  )
}

function normalizeCategoryLabel(category?: string): string {
  const normalized = category?.split('-')[0]?.trim()
  return normalized || '未分类'
}

function sortAndSlice(entries: RankingEntry[], topN: number): RankingEntry[] {
  return [...entries].sort((left, right) => right.value - left.value).slice(0, topN)
}

export function buildHomepageRankings(
  books: ReadingBook[],
  { topN = 5, today }: RankingOptions,
): HomepageRankings {
  const categoryCounts = new Map<string, number>()

  for (const book of books) {
    const category = normalizeCategoryLabel(book.category)
    categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1)
  }

  const stylePreference = sortAndSlice(
    [...categoryCounts.entries()].map(([label, value]) => ({
      id: label,
      label,
      value,
    })),
    topN,
  )

  const highlightCount = sortAndSlice(
    books
      .filter((book) => (book.highlightCount ?? 0) > 0)
      .map((book) => ({
        id: book.id,
        label: book.title,
        value: book.highlightCount ?? 0,
      })),
    topN,
  )

  const readingTime = sortAndSlice(
    books
      .filter((book) => (book.readingTimeSeconds ?? 0) > 0)
      .map((book) => ({
        id: book.id,
        label: book.title,
        value: book.readingTimeSeconds ?? 0,
      })),
    topN,
  )

  const coldPalace = sortAndSlice(
    books.map((book) => ({
      id: book.id,
      label: book.title,
      value: diffDays(book.startedAt, book.finishedAt ?? today),
      unfinished: !book.finishedAt,
    })),
    topN,
  )

  return {
    stylePreference,
    highlightCount,
    readingTime,
    coldPalace,
  }
}
