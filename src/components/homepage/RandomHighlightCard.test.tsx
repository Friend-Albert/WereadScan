import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { RandomHighlightCard } from './RandomHighlightCard'
import type { RandomHighlightResult } from '../../lib/wereadRandomHighlight'

function createSession(results: Array<RandomHighlightResult | Promise<RandomHighlightResult>>) {
  let index = 0

  return {
    next: vi.fn(async () => {
      const result = results[Math.min(index, results.length - 1)]
      index += 1
      return result
    }),
  }
}

describe('RandomHighlightCard', () => {
  it('loads and renders a quote on first paint', async () => {
    render(
      <RandomHighlightCard
        createSession={() => createSession([
          {
            kind: 'quote',
            entry: {
              quote: '真正值得反复咀嚼的句子，往往在你第一次看到它时就已经留下了迟疑。',
              bookId: 'book-1',
              title: '好书',
              author: '作者',
            },
          },
        ])}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText('真正值得反复咀嚼的句子，往往在你第一次看到它时就已经留下了迟疑。')).toBeInTheDocument()
    })

    expect(screen.getByText('——《好书》 作者')).toBeInTheDocument()
  })

  it('keeps the current quote visible while refreshing, then swaps to the next one', async () => {
    const user = userEvent.setup()
    let resolveSecond!: (value: RandomHighlightResult) => void

    render(
      <RandomHighlightCard
        createSession={() => createSession([
          {
            kind: 'quote',
            entry: {
              quote: '旧句子会在刷新过程中保留，不会让卡片直接闪空。',
              bookId: 'book-1',
              title: '第一本书',
              author: '甲',
            },
          },
          new Promise<RandomHighlightResult>((resolve) => {
            resolveSecond = resolve
          }),
        ])}
      />,
    )

    await screen.findByText('旧句子会在刷新过程中保留，不会让卡片直接闪空。')

    await user.click(screen.getByRole('button', { name: '换一句' }))

    expect(screen.getByText('旧句子会在刷新过程中保留，不会让卡片直接闪空。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '刷新中…' })).toBeDisabled()

    resolveSecond({
      kind: 'quote',
      entry: {
        quote: '新句子会在请求完成后替换进来，而且尽量来自另一本书。',
        bookId: 'book-2',
        title: '第二本书',
        author: '乙',
      },
    })

    await screen.findByText('新句子会在请求完成后替换进来，而且尽量来自另一本书。')
    expect(screen.getByText('——《第二本书》 乙')).toBeInTheDocument()
  })

  it('shows the fallback message when no suitable quote can be found', async () => {
    render(
      <RandomHighlightCard
        createSession={() => createSession([
          {
            kind: 'empty',
            message: '这一轮没有找到适合展示的句子，换个时刻再来看看。',
          },
        ])}
      />,
    )

    await waitFor(() => {
      expect(screen.getByText('这一轮没有找到适合展示的句子，换个时刻再来看看。')).toBeInTheDocument()
    })
  })
})
