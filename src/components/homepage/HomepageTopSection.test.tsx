import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { homepageBooks } from '../../data/homepageMock'
import { HomepageTopSectionView } from './HomepageTopSection'

describe('HomepageTopSectionView', () => {
  it('renders a single yearly timeline module with year selectors', () => {
    render(<HomepageTopSectionView books={homepageBooks} today="2026-06-07" />)
    const timelineSection = screen.getByRole('heading', { name: '年轮' }).closest('section')!
    const timelineQueries = within(timelineSection)

    expect(screen.getByRole('heading', { name: '年轮' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '回首' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '青梅与天降' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: '流转' })).toBeInTheDocument()
    expect(screen.getByText('2023 Q4')).toBeInTheDocument()
    expect(screen.getByText('2021 Q2')).toBeInTheDocument()
    expect(timelineQueries.getByRole('button', { name: '2026' })).toBeInTheDocument()
    expect(timelineQueries.getByRole('button', { name: '2025' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: '三年前历史阅读档案' })).not.toBeInTheDocument()
  })

  it('defaults to the current year, hides abandoned books, and shows the current-year abandonment note', () => {
    render(<HomepageTopSectionView books={homepageBooks} today="2026-06-07" />)
    const timelineSection = screen.getByRole('heading', { name: '年轮' }).closest('section')!
    const timelineQueries = within(timelineSection)

    expect(screen.getAllByText('包法利夫人').length).toBeGreaterThan(0)
    expect(screen.getAllByText('南明史（全2册）').length).toBeGreaterThan(0)
    expect(screen.getAllByText('叫魂：1768年中国妖术大恐慌').length).toBeGreaterThan(0)
    expect(timelineQueries.queryByText('AI 产品方法论')).not.toBeInTheDocument()
    expect(
      screen.getByText(
        /在读超过 180 天且未读完的书，判定为弃读并隐藏。当前年份共隐藏 2 本。跨年阅读仅截取当前年份内的时间段。/,
      ),
    ).toBeInTheDocument()
  })

  it('switches timeline content by year and keeps cross-year books in both adjacent years', async () => {
    const user = userEvent.setup()

    render(<HomepageTopSectionView books={homepageBooks} today="2026-06-07" />)
    const timelineSection = screen.getByRole('heading', { name: '年轮' }).closest('section')!
    const timelineQueries = within(timelineSection)

    expect(screen.getAllByText('叫魂：1768年中国妖术大恐慌').length).toBeGreaterThan(0)
    expect(timelineQueries.queryByText('风流去')).not.toBeInTheDocument()

    await user.click(timelineQueries.getByRole('button', { name: '2025' }))

    expect(screen.getAllByText('风流去').length).toBeGreaterThan(0)
    expect(screen.getAllByText('大变局').length).toBeGreaterThan(0)
    expect(screen.getAllByText('叫魂：1768年中国妖术大恐慌').length).toBeGreaterThan(0)
    expect(timelineQueries.queryByText('南明史（全2册）')).not.toBeInTheDocument()
  })

  it('keeps the heatmap year selector visible while the next year is loading', async () => {
    const user = userEvent.setup()
    let resolveHeatmap!: (value: Record<string, number>) => void

    render(
      <HomepageTopSectionView
        books={homepageBooks}
        today="2026-06-07"
        heatmapLoader={(apiKey, year) => {
          void apiKey

          if (year === 2025) {
            return new Promise<Record<string, number>>((resolve) => {
              resolveHeatmap = resolve
            })
          }

          return Promise.resolve({})
        }}
      />,
    )

    await user.click(screen.getAllByRole('button', { name: '2025' })[1])

    expect(screen.getByText('正在加载阅读热力数据…')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: '2025' })[1]).toBeInTheDocument()

    resolveHeatmap({})
  })
})
