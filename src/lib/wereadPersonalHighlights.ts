import { fetchBookmarkList, fetchNotebookBooks } from './wereadApi'
import type { WereadBookmarkItem, WereadNotebookItem } from '../types/weread'

const MIN_LENGTH = 18
const MAX_LENGTH = 48
const MAX_SOURCE_BOOKS = 12

export interface PersonalHighlightEntry {
  id: string
  quote: string
  title: string
  author: string
}

interface LoadPersonalHighlightsOptions {
  apiKey?: string
  fetchImpl?: typeof fetch
  fetchNotebookBooks?: (
    apiKey?: string,
    fetchImpl?: typeof fetch,
  ) => Promise<WereadNotebookItem[]>
  fetchBookmarkList?: (
    apiKey: string | undefined,
    bookId: string,
    fetchImpl?: typeof fetch,
  ) => Promise<WereadBookmarkItem[]>
}

function countChars(text: string) {
  return Array.from(text).length
}

function sanitizeQuote(text: string) {
  const normalized = text.replace(/\s+/g, ' ').trim()

  if (!normalized) return null
  if (countChars(normalized) < MIN_LENGTH || countChars(normalized) > MAX_LENGTH) return null
  if (/^第[\d一二三四五六七八九十百千零两〇]+[章节回部卷篇]/.test(normalized)) return null
  if (/^[\d\s.,，。:：;；\-—_/\\()（）]+$/.test(normalized)) return null

  return normalized
}

function pickSourceBooks(books: WereadNotebookItem[]) {
  return [...books]
    .filter((book) => (book.noteCount ?? 0) > 0)
    .sort((left, right) => (right.noteCount ?? 0) - (left.noteCount ?? 0))
    .slice(0, MAX_SOURCE_BOOKS)
}

function shuffle<T>(items: T[]) {
  const next = [...items]

  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }

  return next
}

export async function loadPersonalHighlights({
  apiKey,
  fetchImpl,
  fetchNotebookBooks: fetchNotebookBooksImpl = fetchNotebookBooks,
  fetchBookmarkList: fetchBookmarkListImpl = fetchBookmarkList,
}: LoadPersonalHighlightsOptions = {}): Promise<PersonalHighlightEntry[]> {
  const notebookBooks = await fetchNotebookBooksImpl(apiKey, fetchImpl)
  const sourceBooks = pickSourceBooks(notebookBooks)

  const settled = await Promise.allSettled(
    sourceBooks.map(async (book) => {
      const bookmarkItems = await fetchBookmarkListImpl(apiKey, book.bookId, fetchImpl)

      return bookmarkItems.map((item) => ({
        item,
        title: book.book?.title ?? '',
        author: book.book?.author ?? '',
      }))
    }),
  )

  const seenQuotes = new Set<string>()
  const entries: PersonalHighlightEntry[] = []

  for (const result of settled) {
    if (result.status !== 'fulfilled') continue

    for (const { item, title, author } of result.value) {
      const quote = sanitizeQuote(item.markText ?? '')
      if (!quote || !title || !author) continue

      const dedupeKey = `${title}:${quote}`
      if (seenQuotes.has(dedupeKey)) continue
      seenQuotes.add(dedupeKey)

      entries.push({
        id: item.bookmarkId ?? `${item.bookId}:${item.range ?? quote}`,
        quote,
        title,
        author,
      })
    }
  }

  return shuffle(entries)
}
