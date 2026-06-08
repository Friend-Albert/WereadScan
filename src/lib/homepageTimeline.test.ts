import { describe, expect, it } from 'vitest'

import { homepageBooks } from '../data/homepageMock'
import { buildYearTimeline, getTimelineYears, isAbandonedBook } from './homepageTimeline'

describe('homepage timeline helpers', () => {
  it('marks unfinished books whose start date is over 180 days old as abandoned', () => {
    const abandoned = homepageBooks.find((book) => book.id === 'abandoned-ai-product')
    const active = homepageBooks.find((book) => book.id === 'modern-madame-bovary')

    expect(abandoned).toBeDefined()
    expect(active).toBeDefined()

    expect(isAbandonedBook(abandoned!, '2026-06-07')).toBe(true)
    expect(isAbandonedBook(active!, '2026-06-07')).toBe(false)
  })

  it('builds the available year list from non-abandoned reading intervals, including cross-year books', () => {
    const years = getTimelineYears(homepageBooks, {
      today: '2026-06-07',
      abandonmentDays: 180,
    })

    expect(years).toEqual([2026, 2025, 2024, 2023, 2022, 2021])
  })

  it('clips cross-year books into the selected year range and hides abandoned books for that year', () => {
    const timeline2026 = buildYearTimeline(homepageBooks, {
      year: 2026,
      today: '2026-06-07',
      abandonmentDays: 180,
    })

    expect(timeline2026.hiddenAbandonedCount).toBe(2)
    expect(timeline2026.rows.map((row) => row.book.id)).not.toContain('abandoned-ai-product')

    const crossYearRow = timeline2026.rows.find((row) => row.book.id === 'cross-year-history')

    expect(crossYearRow).toMatchObject({
      displayStart: '2026-01-01',
      displayEnd: '2026-01-19',
      startsBeforeRange: true,
      endsAfterRange: false,
    })

    const timeline2025 = buildYearTimeline(homepageBooks, {
      year: 2025,
      today: '2026-06-07',
      abandonmentDays: 180,
    })

    const sameBookIn2025 = timeline2025.rows.find((row) => row.book.id === 'cross-year-history')

    expect(sameBookIn2025).toMatchObject({
      displayStart: '2025-12-22',
      displayEnd: '2025-12-31',
      startsBeforeRange: false,
      endsAfterRange: true,
    })
  })

  it('builds a single-year weekly timeline sorted by real start date from late to early', () => {
    const timeline = buildYearTimeline(homepageBooks, {
      year: 2026,
      today: '2026-06-07',
      abandonmentDays: 180,
    })

    expect(timeline.rows[0]?.book.id).toBe('modern-madame-bovary')
    expect(timeline.rows[1]?.book.id).toBe('late-ming-history')
    expect(timeline.rows[2]?.book.id).toBe('cross-year-history')
    expect(timeline.weeks.length).toBeGreaterThan(20)
  })
})
