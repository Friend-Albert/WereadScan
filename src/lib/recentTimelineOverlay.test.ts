import { describe, expect, it } from 'vitest'

import {
  buildYearSegments,
  computeYearOverlayLabels,
  getYearBoundaryPositions,
} from './recentTimelineOverlay'

describe('recentTimelineOverlay', () => {
  it('builds year segments from weekly buckets', () => {
    const segments = buildYearSegments([
      '2024-12-23',
      '2024-12-30',
      '2025-01-06',
      '2025-01-13',
      '2026-01-05',
    ])

    expect(segments).toEqual([
      expect.objectContaining({ year: 2024, startIndex: 0, span: 2 }),
      expect.objectContaining({ year: 2025, startIndex: 2, span: 2 }),
      expect.objectContaining({ year: 2026, startIndex: 4, span: 1 }),
    ])
  })

  it('shows a single centered year label in the middle of a year segment', () => {
    const segments = buildYearSegments([
      '2024-12-23',
      '2024-12-30',
      '2025-01-06',
      '2025-01-13',
      '2026-01-05',
      '2026-01-12',
      '2026-01-19',
    ])

    const labels = computeYearOverlayLabels(segments, 272, 600)

    expect(labels).toEqual([{ year: 2026, x: 300, align: 'center' }])
  })

  it('shows two labels around the boundary when the viewport center is near a year transition', () => {
    const segments = buildYearSegments([
      '2024-12-23',
      '2024-12-30',
      '2025-01-06',
      '2025-01-13',
      '2025-01-20',
      '2026-01-05',
      '2026-01-12',
    ])

    const labels = computeYearOverlayLabels(segments, 175, 330)

    expect(labels).toEqual([
      { year: 2025, x: 147, align: 'right' },
      { year: 2026, x: 183, align: 'left' },
    ])
  })

  it('returns visible boundary positions for divider rendering', () => {
    const segments = buildYearSegments([
      '2024-12-23',
      '2024-12-30',
      '2025-01-06',
      '2025-01-13',
      '2026-01-05',
      '2026-01-12',
    ])

    expect(getYearBoundaryPositions(segments, 0, 400)).toEqual([136, 272])
  })
})
