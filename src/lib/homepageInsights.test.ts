import { describe, expect, it } from 'vitest'

import type { ReadingBook } from '../types/reading'
import { buildQuarterlyTasteShift, buildReadingValueDensity } from './homepageInsights'

describe('homepage insights', () => {
  it('builds reading value density points from reading time, highlights, progress, and recency', () => {
    const books = [
      {
        id: 'history-book',
        title: '历史样本',
        author: '作者甲',
        coverColor: '#123456',
        coverLabel: '历',
        category: '历史-中国古代',
        startedAt: '2026-04-01',
        lastActivityAt: '2026-06-01',
        readingTimeSeconds: 7200,
        highlightCount: 6,
        progressPercent: 67,
        status: 'reading',
      },
      {
        id: 'novel-book',
        title: '小说样本',
        author: '作者乙',
        coverColor: '#654321',
        coverLabel: '小',
        category: '文学-小说',
        startedAt: '2026-02-01',
        finishedAt: '2026-02-09',
        lastActivityAt: '2026-02-09',
        readingTimeSeconds: 3600,
        highlightCount: 0,
        progressPercent: 100,
        status: 'finished',
      },
    ] as ReadingBook[]

    const points = buildReadingValueDensity(books, {
      today: '2026-06-08',
    })

    expect(points).toHaveLength(2)
    expect(points[0]).toMatchObject({
      id: 'history-book',
      label: '历史样本',
      x: 7200,
      y: 6,
      readingHours: 2,
      progressPercent: 67,
      categoryLabel: '历史',
      daysSinceLastActivity: 7,
    })
    expect(points[1]).toMatchObject({
      id: 'novel-book',
      categoryLabel: '文学',
      progressPercent: 100,
      daysSinceLastActivity: 119,
    })
  })

  it('builds quarterly taste shift rows grouped by quarter and top-level category', () => {
    const books = [
      {
        id: 'history-q2-a',
        title: '历史一',
        author: '作者甲',
        coverColor: '#123456',
        coverLabel: '历',
        category: '历史-中国古代',
        startedAt: '2026-04-03',
        readingTimeSeconds: 5400,
        status: 'reading',
      },
      {
        id: 'history-q2-b',
        title: '历史二',
        author: '作者乙',
        coverColor: '#123457',
        coverLabel: '史',
        category: '历史-世界史',
        startedAt: '2026-05-14',
        readingTimeSeconds: 1800,
        status: 'reading',
      },
      {
        id: 'literature-q2',
        title: '文学一',
        author: '作者丙',
        coverColor: '#123458',
        coverLabel: '文',
        category: '文学-小说',
        startedAt: '2026-06-01',
        readingTimeSeconds: 2700,
        status: 'reading',
      },
      {
        id: 'economy-q1',
        title: '经济一',
        author: '作者丁',
        coverColor: '#123459',
        coverLabel: '经',
        category: '经济理财-投资',
        startedAt: '2026-01-20',
        readingTimeSeconds: 3600,
        status: 'finished',
      },
    ] as ReadingBook[]

    const quarters = buildQuarterlyTasteShift(books)

    expect(quarters).toHaveLength(2)
    expect(quarters[0]).toMatchObject({
      quarterKey: '2026-Q2',
      label: '2026 Q2',
      totalReadingTimeSeconds: 9900,
    })
    expect(quarters[0].categories[0]).toMatchObject({
      id: '2026-Q2-历史',
      label: '历史',
      readingTimeSeconds: 7200,
      bookCount: 2,
      share: 0.7272727272727273,
    })
    expect(quarters[0].categories[1]).toMatchObject({
      id: '2026-Q2-文学',
      label: '文学',
      readingTimeSeconds: 2700,
      bookCount: 1,
    })
    expect(quarters[1]).toMatchObject({
      quarterKey: '2026-Q1',
      totalReadingTimeSeconds: 3600,
    })
  })
})
