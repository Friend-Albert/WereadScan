import { describe, expect, it } from 'vitest'

import { buildHomepageReadingBooks } from './homepageWereadData'

describe('buildHomepageReadingBooks', () => {
  it('maps startReadingTime to startedAt and uses finishTime as the only finish signal', () => {
    const books = buildHomepageReadingBooks(
      [
        {
          bookId: 'book-finished',
          title: '读完的书',
          author: '作者甲',
          cover: 'https://example.com/finished.jpg',
          updateTime: 1768654324,
          finishReading: 1,
          readUpdateTime: 1768654324,
          secret: 0,
          category: '历史',
        },
        {
          bookId: 'book-reading',
          title: '还在读的书',
          author: '作者乙',
          cover: 'https://example.com/reading.jpg',
          updateTime: 1780204372,
          finishReading: 0,
          readUpdateTime: 1780204372,
          secret: 0,
          category: '文学',
        },
        {
          bookId: 'book-weird',
          title: '未读完但带 finishTime 的书',
          author: '作者丙',
          cover: 'https://example.com/weird.jpg',
          updateTime: 1776266188,
          finishReading: 0,
          readUpdateTime: 1776266188,
          secret: 0,
          category: '文学',
        },
      ],
      {
        'book-finished': {
          bookId: 'book-finished',
          book: {
            progress: 100,
            isStartReading: 1,
            startReadingTime: 1745910000,
            updateTime: 1768654324,
            finishTime: 1745910061,
            readingTime: 60188,
          },
          timestamp: 1780834700,
        },
        'book-reading': {
          bookId: 'book-reading',
          book: {
            progress: 32,
            isStartReading: 1,
            startReadingTime: 1757782515,
            updateTime: 1780204372,
            readingTime: 7759,
          },
          timestamp: 1780834701,
        },
        'book-weird': {
          bookId: 'book-weird',
          book: {
            progress: 67,
            isStartReading: 1,
            startReadingTime: 1768212872,
            updateTime: 1776266188,
            finishTime: 1769917533,
            readingTime: 20846,
          },
          timestamp: 1780834701,
        },
      },
      {
        'book-finished': { bookId: 'book-finished', noteCount: 12 },
        'book-reading': { bookId: 'book-reading', noteCount: 5 },
        'book-weird': { bookId: 'book-weird', noteCount: 8 },
      },
    )

    expect(books).toHaveLength(3)

    expect(books[0]).toMatchObject({
      id: 'book-finished',
      category: '历史',
      startedAt: '2025-04-29',
      finishedAt: '2025-04-29',
      readingTimeSeconds: 60188,
      highlightCount: 12,
      status: 'finished',
    })

    expect(books[1]).toMatchObject({
      id: 'book-reading',
      category: '文学',
      startedAt: '2025-09-13',
      finishedAt: undefined,
      readingTimeSeconds: 7759,
      highlightCount: 5,
      status: 'reading',
    })

    expect(books[2]).toMatchObject({
      id: 'book-weird',
      startedAt: '2026-01-12',
      finishedAt: '2026-02-01',
      highlightCount: 8,
      status: 'finished',
    })
  })

  it('drops books that have not truly started reading', () => {
    const books = buildHomepageReadingBooks(
      [
        {
          bookId: 'book-unstarted',
          title: '未开始的书',
          author: '作者丁',
          cover: 'https://example.com/unstarted.jpg',
          updateTime: 1780204372,
          finishReading: 0,
          readUpdateTime: 0,
          secret: 0,
          category: '历史',
        },
      ],
      {
        'book-unstarted': {
          bookId: 'book-unstarted',
          book: {
            progress: 0,
            isStartReading: 0,
            updateTime: 1780204372,
            readingTime: 0,
          },
          timestamp: 1780834701,
        },
      },
    )

    expect(books).toEqual([])
  })
})
