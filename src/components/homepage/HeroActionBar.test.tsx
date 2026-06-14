import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { HeroActionBar } from './HeroActionBar'

describe('HeroActionBar', () => {
  it('shows a masked api key in the icon control and allows rewriting it in the modal', async () => {
    const user = userEvent.setup()
    const handleSaveApiKey = vi.fn()

    render(
      <HeroActionBar
        apiKey="wrk-secret-key"
        exporting={false}
        onExport={vi.fn()}
        onSaveApiKey={handleSaveApiKey}
      />,
    )

    expect(screen.getByRole('button', { name: '打开 API Key 弹窗，当前 key 为 wrk-···' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '打开 API Key 弹窗，当前 key 为 wrk-···' }))
    expect(screen.getByRole('dialog', { name: '微信读书 API Key 设置' })).toBeInTheDocument()
    await user.clear(screen.getByLabelText('微信读书 API Key'))
    await user.type(screen.getByLabelText('微信读书 API Key'), 'wrk-next-key')
    await user.click(screen.getByRole('button', { name: '保存 API Key' }))

    expect(handleSaveApiKey).toHaveBeenCalledWith('wrk-next-key')
  })

  it('opens an empty api key modal when no key is available', async () => {
    const user = userEvent.setup()

    render(
      <HeroActionBar
        apiKey=""
        exporting={false}
        onExport={vi.fn()}
        onSaveApiKey={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '打开 API Key 弹窗，当前未填写' }))

    expect(screen.getByLabelText('微信读书 API Key')).toHaveValue('')
  })

  it('closes the export modal before triggering long image export', async () => {
    const user = userEvent.setup()
    const exportSnapshots: string[] = []
    const handleExport = vi.fn(() => {
      exportSnapshots.push(screen.queryByRole('dialog', { name: '导出长图' }) ? 'visible' : 'hidden')
    })
    const requestAnimationFrameSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback: FrameRequestCallback) => {
        callback(0)
        return 1
      })

    render(
      <HeroActionBar
        apiKey=""
        exporting={false}
        onExport={handleExport}
        onSaveApiKey={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: '打开导出弹窗' }))

    expect(screen.getByRole('dialog', { name: '导出长图' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '确认导出长图' }))

    expect(screen.queryByRole('dialog', { name: '导出长图' })).not.toBeInTheDocument()
    expect(handleExport).toHaveBeenCalledTimes(1)
    expect(exportSnapshots).toEqual(['hidden'])
    requestAnimationFrameSpy.mockRestore()
  })
})
