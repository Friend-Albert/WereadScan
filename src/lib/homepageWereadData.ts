import type { ReadingBook } from '../types/reading'
import type {
  WereadBookProgressResponse,
  WereadNotebookItem,
  WereadProgressBook,
  WereadShelfBook,
} from '../types/weread'

const FALLBACK_COVER_COLORS = ['#1B365D', '#7B5B3E', '#4B6A4F', '#A55D47', '#6A5A7B']

function formatUnixDate(timestamp?: number): string | undefined {
  if (!timestamp) {
    return undefined
  }

  return new Date(timestamp * 1000).toISOString().slice(0, 10)
}

function buildCoverLabel(title: string): string {
  return title.trim().slice(0, 2) || '书籍'
}

function pickCoverColor(seed: string): string {
  let hash = 0

  for (const char of seed) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  }

  return FALLBACK_COVER_COLORS[hash % FALLBACK_COVER_COLORS.length]
}

function hasStartedReading(progress?: WereadProgressBook): progress is WereadProgressBook {
  return progress?.isStartReading === 1 && Boolean(progress.startReadingTime)
}

function toReadingStatus(progress?: WereadProgressBook): ReadingBook['status'] {
  return progress?.finishTime ? 'finished' : 'reading'
}

export function buildHomepageReadingBooks(
  shelfBooks: WereadShelfBook[],
  progressByBookId: Record<string, WereadBookProgressResponse>,
  notebookByBookId: Record<string, WereadNotebookItem> = {},
): ReadingBook[] {
  return shelfBooks.flatMap((shelfBook) => {
    const progressResponse = progressByBookId[shelfBook.bookId]
    const progress = progressResponse?.book
    const notebook = notebookByBookId[shelfBook.bookId]

    if (!hasStartedReading(progress)) {
      return []
    }

    const status = toReadingStatus(progress)
    const finishedAt = status === 'finished' ? formatUnixDate(progress.finishTime) : undefined

    return [
      {
        id: shelfBook.bookId,
        title: shelfBook.title,
        author: shelfBook.author,
        cover: shelfBook.cover,
        coverColor: pickCoverColor(shelfBook.bookId),
        coverLabel: buildCoverLabel(shelfBook.title),
        category: shelfBook.category,
        startedAt: formatUnixDate(progress.startReadingTime)!,
        finishedAt,
        lastActivityAt: formatUnixDate(
          progress.updateTime ?? shelfBook.readUpdateTime ?? shelfBook.updateTime,
        ),
        readingTimeSeconds: progress.readingTime ?? progress.recordReadingTime,
        highlightCount: notebook?.noteCount ?? 0,
        progressPercent: progress.progress,
        status,
      },
    ]
  })
}
