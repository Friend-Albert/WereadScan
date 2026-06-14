import { describe, expect, it, vi } from 'vitest'

import {
  fetchBestBookmarks,
  fetchHomepageTopSectionBooks,
  fetchRecommendedBooks,
} from './wereadApi'

describe('fetchHomepageTopSectionBooks', () => {
  it('keeps loading the homepage when notebooks data fails', async () => {
    const fetchImpl: typeof fetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { api_name: string; bookId?: string }

      if (body.api_name === '/shelf/sync') {
        return {
          ok: true,
          json: async () => ({
            books: [
              {
                bookId: 'book-1',
                title: '继续可见的书',
                author: '作者',
                category: '历史-历史读物',
              },
            ],
          }),
        } as Response
      }

      if (body.api_name === '/user/notebooks') {
        return {
          ok: false,
          status: 500,
          json: async () => ({}),
        } as Response
      }

      if (body.api_name === '/book/getprogress' && body.bookId === 'book-1') {
        return {
          ok: true,
          json: async () => ({
            bookId: 'book-1',
            book: {
              isStartReading: 1,
              startReadingTime: 1757782515,
              updateTime: 1780204372,
              readingTime: 7759,
            },
          }),
        } as Response
      }

      throw new Error(`Unexpected api_name: ${body.api_name}`)
    }) as typeof fetch

    const books = await fetchHomepageTopSectionBooks('wrk-test', fetchImpl)

    expect(books).toHaveLength(1)
    expect(books[0]).toMatchObject({
      id: 'book-1',
      title: '继续可见的书',
      highlightCount: 0,
    })
  })
})

describe('recommendation APIs', () => {
  it('loads recommended books from the gateway', async () => {
    const fetchImpl: typeof fetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { api_name: string }

      expect(body.api_name).toBe('/book/recommend')

      return {
        ok: true,
        json: async () => ({
          books: [
            { bookId: 'book-1', title: '推荐书', author: '作者' },
          ],
        }),
      } as Response
    }) as typeof fetch

    await expect(fetchRecommendedBooks('wrk-test', fetchImpl)).resolves.toEqual([
      { bookId: 'book-1', title: '推荐书', author: '作者' },
    ])
  })

  it('loads best bookmarks for a specific book', async () => {
    const fetchImpl: typeof fetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      const body = JSON.parse(String(init?.body)) as { api_name: string; bookId: string }

      expect(body).toMatchObject({
        api_name: '/book/bestbookmarks',
        bookId: 'book-1',
      })

      return {
        ok: true,
        json: async () => ({
          items: [
            { bookId: 'book-1', markText: '热门划线句子' },
          ],
        }),
      } as Response
    }) as typeof fetch

    await expect(fetchBestBookmarks('wrk-test', 'book-1', fetchImpl)).resolves.toEqual([
      { bookId: 'book-1', markText: '热门划线句子' },
    ])
  })
})
