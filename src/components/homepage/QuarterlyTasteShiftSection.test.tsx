import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { QuarterlyTasteShiftRow } from '../../types/reading'
import { QuarterlyTasteShiftSection } from './QuarterlyTasteShiftSection'

const quarters: QuarterlyTasteShiftRow[] = [
  {
    quarterKey: '2026-Q2',
    label: '2026 Q2',
    totalReadingTimeSeconds: 9900,
    categories: [
      { id: '2026-Q2-历史', label: '历史', readingTimeSeconds: 7200, bookCount: 2, share: 0.73 },
      { id: '2026-Q2-文学', label: '文学', readingTimeSeconds: 2700, bookCount: 1, share: 0.27 },
      { id: '2026-Q2-社会文化', label: '社会文化', readingTimeSeconds: 1200, bookCount: 1, share: 0.12 },
      { id: '2026-Q2-心理', label: '心理', readingTimeSeconds: 600, bookCount: 1, share: 0.06 },
    ],
  },
  {
    quarterKey: '2026-Q1',
    label: '2026 Q1',
    totalReadingTimeSeconds: 3600,
    categories: [
      { id: '2026-Q1-历史', label: '历史', readingTimeSeconds: 1800, bookCount: 1, share: 0.5 },
      { id: '2026-Q1-经济理财', label: '经济理财', readingTimeSeconds: 1200, bookCount: 1, share: 0.33 },
      { id: '2026-Q1-文学', label: '文学', readingTimeSeconds: 600, bookCount: 1, share: 0.17 },
    ],
  },
]

describe('QuarterlyTasteShiftSection', () => {
  it('renders one linked top-3 chart per quarter instead of separate quarter cards', () => {
    const { container } = render(<QuarterlyTasteShiftSection quarters={quarters} />)

    const chart = screen.getByLabelText('季度口味迁移图')
    const queries = within(chart)

    expect(queries.getByText('2026 Q2')).toBeInTheDocument()
    expect(queries.getByText('2026 Q1')).toBeInTheDocument()
    expect(queries.getByText('历史-2.0h')).toBeInTheDocument()
    expect(queries.getByText('文学-0.8h')).toBeInTheDocument()
    expect(queries.getByText('经济理财-0.3h')).toBeInTheDocument()
    expect(queries.queryByText('心理-0.2h')).not.toBeInTheDocument()
    expect(container.querySelectorAll('article')).toHaveLength(0)
    expect(container.querySelectorAll('path').length).toBeGreaterThan(0)
  })
})
