import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { homepageBooks } from '../../data/homepageMock'
import { HomepageTopSection } from './HomepageTopSection'

function createMemoryStorage() {
  const store = new Map<string, string>()

  return {
    getItem(key: string) {
      return store.get(key) ?? null
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
  }
}

describe('HomepageTopSection container', () => {
  it('shows the API key form when neither local configuration nor server key is available', async () => {
    const storage = createMemoryStorage()
    const loader = vi.fn().mockRejectedValue(new Error('missing key'))

    render(
      <HomepageTopSection
        initialApiKey=""
        storage={storage}
        loader={loader}
        today="2026-06-07"
      />,
    )

    await waitFor(() => {
      expect(screen.getByLabelText('微信读书 API Key')).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: '载入我的阅读数据' })).toBeInTheDocument()
    expect(loader).toHaveBeenCalledWith(undefined)
  })

  it('auto loads the homepage modules when the server environment already has an API key', async () => {
    const loader = vi.fn().mockResolvedValue(homepageBooks)
    const storage = createMemoryStorage()

    render(
      <HomepageTopSection
        initialApiKey=""
        storage={storage}
        loader={loader}
        today="2026-06-07"
      />,
    )

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '年度阅读时间线' })).toBeInTheDocument()
    })

    expect(loader).toHaveBeenCalledWith(undefined)
  })

  it('loads the homepage modules after the user submits an API key', async () => {
    const user = userEvent.setup()
    const loader = vi.fn((apiKey?: string) =>
      apiKey ? Promise.resolve(homepageBooks) : Promise.reject(new Error('missing server key')),
    )
    const storage = createMemoryStorage()

    render(
      <HomepageTopSection
        initialApiKey=""
        storage={storage}
        loader={loader}
        today="2026-06-07"
      />,
    )

    await waitFor(() => {
      expect(screen.getByLabelText('微信读书 API Key')).toBeInTheDocument()
    })

    await user.type(screen.getByLabelText('微信读书 API Key'), 'wrk-test-key')
    await user.click(screen.getByRole('button', { name: '载入我的阅读数据' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '年度阅读时间线' })).toBeInTheDocument()
    })

    expect(loader).toHaveBeenCalledWith(undefined)
    expect(loader).toHaveBeenCalledWith('wrk-test-key')
  })

  it('shows an error state when loading fails', async () => {
    const user = userEvent.setup()
    const loader = vi.fn().mockRejectedValue(new Error('bad key'))
    const storage = createMemoryStorage()

    render(
      <HomepageTopSection
        initialApiKey=""
        storage={storage}
        loader={loader}
        today="2026-06-07"
      />,
    )

    await waitFor(() => {
      expect(screen.getByLabelText('微信读书 API Key')).toBeInTheDocument()
    })

    await user.type(screen.getByLabelText('微信读书 API Key'), 'wrk-bad-key')
    await user.click(screen.getByRole('button', { name: '载入我的阅读数据' }))

    await waitFor(() => {
      expect(screen.getByText('读取失败，请检查 API Key 或稍后重试。')).toBeInTheDocument()
    })
  })
})
