import { fetchBestBookmarks, fetchRecommendedBooks } from './wereadApi'
import type {
  WereadBestBookmarkItem,
  WereadRecommendBook,
} from '../types/weread'

const EMPTY_MESSAGE = '这一轮没有找到适合展示的句子，换个时刻再来看看。'
const MIN_QUOTE_LENGTH = 20
const MAX_QUOTE_LENGTH = 60
const DEFAULT_BOOK_TRY_LIMIT = 8

export interface RandomHighlightEntry {
  quote: string
  bookId: string
  title: string
  author: string
}

export type RandomHighlightResult =
  | { kind: 'quote'; entry: RandomHighlightEntry }
  | { kind: 'empty'; message: string }

type FetchRecommendedBooks = (
  apiKey?: string,
  fetchImpl?: typeof fetch,
) => Promise<WereadRecommendBook[]>

type FetchBestBookmarks = (
  apiKey: string | undefined,
  bookId: string,
  fetchImpl?: typeof fetch,
) => Promise<WereadBestBookmarkItem[]>

interface RandomHighlightSessionOptions {
  apiKey?: string
  fetchImpl?: typeof fetch
  fetchRecommendedBooks?: FetchRecommendedBooks
  fetchBestBookmarks?: FetchBestBookmarks
  random?: () => number
  maxBooksToTry?: number
}

interface RandomHighlightCache {
  recommendedBooks: WereadRecommendBook[] | null
  bookmarksByBookId: Map<string, WereadBestBookmarkItem[]>
  shownBookIds: Set<string>
  shownQuotes: Set<string>
}

function countDisplayChars(text: string) {
  return Array.from(text).length
}

function shuffleInPlace<T>(items: T[], random: () => number) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[items[i], items[j]] = [items[j], items[i]]
  }

  return items
}

export function sanitizeHighlightQuote(text: string) {
  const normalized = text.replace(/\s+/g, ' ').trim()

  if (!normalized) return null

  const length = countDisplayChars(normalized)
  if (length < MIN_QUOTE_LENGTH || length > MAX_QUOTE_LENGTH) return null
  if (/^第[\d一二三四五六七八九十百千零两〇]+[章节回部卷篇]/.test(normalized)) return null
  if (/^[\d\s.,，。:：;；\-—_/\\()（）]+$/.test(normalized)) return null

  return normalized
}

async function loadCandidateBookmarks(
  book: WereadRecommendBook,
  cache: RandomHighlightCache,
  apiKey: string | undefined,
  fetchImpl: typeof fetch | undefined,
  fetchBookmarks: FetchBestBookmarks,
) {
  const cached = cache.bookmarksByBookId.get(book.bookId)
  if (cached) return cached

  const bookmarks = await fetchBookmarks(apiKey, book.bookId, fetchImpl)
  cache.bookmarksByBookId.set(book.bookId, bookmarks)
  return bookmarks
}

function getCandidateQuote(
  book: WereadRecommendBook,
  bookmarks: WereadBestBookmarkItem[],
  shownQuotes: Set<string>,
  random: () => number,
) {
  const valid = bookmarks
    .map((item) => sanitizeHighlightQuote(item.markText ?? ''))
    .filter((quote): quote is string => Boolean(quote))

  if (valid.length === 0) return null

  const unseen = valid.filter((quote) => !shownQuotes.has(`${book.bookId}:${quote}`))
  const pool = unseen.length > 0 ? unseen : valid
  const quote = pool[Math.floor(random() * pool.length)]

  return {
    quote,
    bookId: book.bookId,
    title: book.title,
    author: book.author,
  } satisfies RandomHighlightEntry
}

function buildBookQueue(
  books: WereadRecommendBook[],
  shownBookIds: Set<string>,
  random: () => number,
) {
  const unseenBooks = books.filter((book) => !shownBookIds.has(book.bookId))
  const seenBooks = books.filter((book) => shownBookIds.has(book.bookId))

  return [
    ...shuffleInPlace([...unseenBooks], random),
    ...shuffleInPlace([...seenBooks], random),
  ]
}

export function createRandomHighlightSession({
  apiKey,
  fetchImpl,
  fetchRecommendedBooks: fetchRecommendedBooksImpl = fetchRecommendedBooks,
  fetchBestBookmarks: fetchBestBookmarksImpl = fetchBestBookmarks,
  random = Math.random,
  maxBooksToTry = DEFAULT_BOOK_TRY_LIMIT,
}: RandomHighlightSessionOptions = {}) {
  const cache: RandomHighlightCache = {
    recommendedBooks: null,
    bookmarksByBookId: new Map(),
    shownBookIds: new Set(),
    shownQuotes: new Set(),
  }

  async function ensureRecommendedBooks() {
    if (cache.recommendedBooks) return cache.recommendedBooks
    const books = await fetchRecommendedBooksImpl(apiKey, fetchImpl)
    cache.recommendedBooks = books
    return books
  }

  return {
    async next(): Promise<RandomHighlightResult> {
      const books = await ensureRecommendedBooks()
      if (books.length === 0) {
        return { kind: 'empty', message: EMPTY_MESSAGE }
      }

      const queue = buildBookQueue(books, cache.shownBookIds, random).slice(0, maxBooksToTry)

      for (const book of queue) {
        try {
          const bookmarks = await loadCandidateBookmarks(
            book,
            cache,
            apiKey,
            fetchImpl,
            fetchBestBookmarksImpl,
          )
          const entry = getCandidateQuote(book, bookmarks, cache.shownQuotes, random)

          if (!entry) continue

          cache.shownBookIds.add(entry.bookId)
          cache.shownQuotes.add(`${entry.bookId}:${entry.quote}`)

          return { kind: 'quote', entry }
        } catch {
          continue
        }
      }

      return { kind: 'empty', message: EMPTY_MESSAGE }
    },
  }
}
