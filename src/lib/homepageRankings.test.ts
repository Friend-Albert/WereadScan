import { describe, expect, it } from 'vitest'

import { homepageBooks } from '../data/homepageMock'
import { buildHomepageRankings } from './homepageRankings'

describe('homepage rankings', () => {
  it('builds style preference ranking by top-level category count', () => {
    const rankings = buildHomepageRankings(homepageBooks, {
      today: '2026-06-07',
      topN: 5,
    })

    expect(rankings.stylePreference[0]).toMatchObject({
      label: '历史',
      value: 6,
    })
  })

  it('builds book-level highlight and reading-time rankings', () => {
    const rankings = buildHomepageRankings(homepageBooks, {
      today: '2026-06-07',
      topN: 5,
    })

    expect(rankings.highlightCount[0]).toMatchObject({
      label: '南明史（全2册）',
      value: 84,
    })
    expect(rankings.readingTime[0]).toMatchObject({
      label: '风流去',
      value: 60480,
    })
  })

  it('marks unfinished books in cold-palace ranking and uses current day as end date', () => {
    const rankings = buildHomepageRankings(homepageBooks, {
      today: '2026-06-07',
      topN: 5,
    })

    expect(rankings.coldPalace[0]).toMatchObject({
      label: '增长策略',
      unfinished: true,
      value: 727,
    })
    expect(rankings.coldPalace[1]).toMatchObject({
      label: 'AI 产品方法论',
      unfinished: true,
      value: 522,
    })
  })
})
