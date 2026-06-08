import { describe, expect, it, vi } from 'vitest'

import { fetchHomepageTopSectionBooks } from './wereadApi'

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
