import { buildHomepageReadingBooks } from './homepageWereadData'
import type { ReadingBook } from '../types/reading'
import type {
  WereadBestBookmarksResponse,
  WereadBookmarkItem,
  WereadBookmarkListResponse,
  WereadRecommendBook,
  WereadRecommendResponse,
  WereadBookProgressResponse,
  WereadBestBookmarkItem,
  WereadNotebookItem,
  WereadNotebooksResponse,
  WereadReadDataDetailResponse,
  WereadShelfBook,
  WereadShelfSyncResponse,
} from '../types/weread'

const WEREAD_PROXY_PATH = '/api/weread'
const WEREAD_SKILL_VERSION = '1.0.3'

interface GatewayBody {
  api_name: string
  skill_version?: string
  [key: string]: unknown
}

interface GatewayErrorLike {
  errcode?: number
  errmsg?: string
  upgrade_info?: {
    message?: string
  }
}

type FetchLike = typeof fetch

async function postWereadGateway<T>(
  apiKey: string | undefined,
  body: GatewayBody,
  fetchImpl: FetchLike = fetch,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  if (apiKey?.trim()) {
    headers['X-Weread-Api-Key'] = apiKey
  }

  const response = await fetchImpl(WEREAD_PROXY_PATH, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      skill_version: body.skill_version ?? WEREAD_SKILL_VERSION,
      ...body,
    }),
  })

  if (!response.ok) {
    throw new Error(`请求失败（${response.status}）`)
  }

  const data = (await response.json()) as T & GatewayErrorLike

  if (data.upgrade_info?.message) {
    throw new Error(data.upgrade_info.message)
  }

  if (data.errcode && data.errcode !== 0) {
    throw new Error(data.errmsg ?? '微信读书接口返回错误')
  }

  return data
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length)
  let cursor = 0

  async function worker() {
    while (cursor < items.length) {
      const currentIndex = cursor
      cursor += 1
      results[currentIndex] = await task(items[currentIndex])
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()))

  return results
}

async function fetchShelfBooks(
  apiKey: string | undefined,
  fetchImpl: FetchLike,
): Promise<WereadShelfBook[]> {
  const shelf = await postWereadGateway<WereadShelfSyncResponse>(
    apiKey,
    {
      api_name: '/shelf/sync',
    },
    fetchImpl,
  )

  return shelf.books ?? []
}

export async function fetchRecommendedBooks(
  apiKey?: string,
  fetchImpl: FetchLike = fetch,
): Promise<WereadRecommendBook[]> {
  const response = await postWereadGateway<WereadRecommendResponse>(
    apiKey,
    {
      api_name: '/book/recommend',
      count: 12,
      maxIdx: 0,
    },
    fetchImpl,
  )

  return response.books ?? []
}

export async function fetchBestBookmarks(
  apiKey: string | undefined,
  bookId: string,
  fetchImpl: FetchLike = fetch,
): Promise<WereadBestBookmarkItem[]> {
  const response = await postWereadGateway<WereadBestBookmarksResponse>(
    apiKey,
    {
      api_name: '/book/bestbookmarks',
      bookId,
      chapterUid: 0,
    },
    fetchImpl,
  )

  return response.items ?? []
}

export async function fetchNotebookBooks(
  apiKey: string | undefined,
  fetchImpl: FetchLike = fetch,
): Promise<WereadNotebookItem[]> {
  const collected: WereadNotebookItem[] = []
  let lastSort: number | undefined

  while (true) {
    const response = await postWereadGateway<WereadNotebooksResponse>(
      apiKey,
      {
        api_name: '/user/notebooks',
        count: 100,
        ...(lastSort ? { lastSort } : {}),
      },
      fetchImpl,
    )

    const books = response.books ?? []
    collected.push(...books)

    if (response.hasMore !== 1 || books.length === 0) {
      break
    }

    lastSort = books[books.length - 1]?.sort

    if (!lastSort) {
      break
    }
  }

  return collected
}

export async function fetchHomepageTopSectionBooks(
  apiKey?: string,
  fetchImpl: FetchLike = fetch,
): Promise<ReadingBook[]> {
  const shelfBooks = await fetchShelfBooks(apiKey, fetchImpl)
  const notebookByBookId = await fetchNotebookBooks(apiKey, fetchImpl)
    .then((books) => Object.fromEntries(books.map((book) => [book.bookId, book])))
    .catch(() => ({}))

  const progressEntries = await mapWithConcurrency(shelfBooks, 6, async (shelfBook) => {
    const progress = await postWereadGateway<WereadBookProgressResponse>(
      apiKey,
      {
        api_name: '/book/getprogress',
        bookId: shelfBook.bookId,
      },
      fetchImpl,
    )

    return [shelfBook.bookId, progress] as const
  })

  return buildHomepageReadingBooks(
    shelfBooks,
    Object.fromEntries(progressEntries),
    notebookByBookId,
  )
}

export async function fetchBookmarkList(
  apiKey: string | undefined,
  bookId: string,
  fetchImpl: FetchLike = fetch,
): Promise<WereadBookmarkItem[]> {
  const response = await postWereadGateway<WereadBookmarkListResponse>(
    apiKey,
    {
      api_name: '/book/bookmarklist',
      bookId,
    },
    fetchImpl,
  )

  return response.updated ?? []
}

export async function fetchReadDataDetail(
  apiKey: string | undefined,
  year: number,
  fetchImpl: FetchLike = fetch,
): Promise<Record<string, number>> {
  const merged: Record<string, number> = {}

  const baseTimes = Array.from({ length: 12 }, (_, month) =>
    Math.floor(Date.UTC(year, month, 1) / 1000),
  )

  // Fetch 3 months at a time to avoid overwhelming the proxy
  for (let i = 0; i < 12; i += 3) {
    const batch = baseTimes.slice(i, i + 3)

    const results = await Promise.allSettled(
      batch.map((baseTime) =>
        postWereadGateway<WereadReadDataDetailResponse>(
          apiKey,
          {
            api_name: '/readdata/detail',
            mode: 'monthly',
            baseTime,
          },
          fetchImpl,
        ),
      ),
    )

    for (const result of results) {
      if (result.status !== 'fulfilled') continue
      const readTimes = result.value.readTimes ?? {}
      for (const [ts, seconds] of Object.entries(readTimes)) {
        if (seconds > 0) {
          merged[ts] = (merged[ts] ?? 0) + seconds
        }
      }
    }
  }

  return merged
}
