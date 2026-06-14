import { afterEach, describe, expect, it, vi } from 'vitest'

import { exportReadingSurfaceAsPng } from './exportReadingSurface'

const html2canvasMock = vi.hoisted(() =>
  vi.fn(() => Promise.resolve({
    toDataURL: vi.fn(() => 'data:image/png;base64,test'),
  })),
)

vi.mock('html2canvas', () => ({
  default: html2canvasMock,
}))

describe('exportReadingSurfaceAsPng', () => {
  afterEach(() => {
    html2canvasMock.mockClear()
    vi.restoreAllMocks()
  })

  it('captures the full scrollable surface instead of only the visible box', async () => {
    const element = document.createElement('div')
    const clickMock = vi.fn()

    Object.defineProperties(element, {
      clientWidth: { configurable: true, value: 900 },
      clientHeight: { configurable: true, value: 600 },
      scrollWidth: { configurable: true, value: 1120 },
      scrollHeight: { configurable: true, value: 3200 },
      offsetWidth: { configurable: true, value: 900 },
      offsetHeight: { configurable: true, value: 600 },
    })
    Object.defineProperty(window, 'devicePixelRatio', {
      configurable: true,
      value: 2,
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(clickMock)

    await exportReadingSurfaceAsPng(element, { filename: 'surface.png' })

    expect(html2canvasMock).toHaveBeenCalledWith(
      element,
      expect.objectContaining({
        width: 1120,
        height: 3200,
        windowWidth: 1120,
        windowHeight: 3200,
        scale: 2,
      }),
    )
    expect(clickMock).toHaveBeenCalledTimes(1)
  })

  it('ignores controls that should not appear in the exported image', async () => {
    const root = document.createElement('div')
    const control = document.createElement('button')
    const content = document.createElement('section')

    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(vi.fn())
    control.dataset.exportExclude = 'true'
    content.textContent = 'keep me'
    root.append(control, content)

    await exportReadingSurfaceAsPng(root)

    const calls = html2canvasMock.mock.calls as unknown as Array<[HTMLElement, {
      ignoreElements: (node: Element) => boolean
    }]>
    const options = calls[0][1]
    expect(options?.ignoreElements(control)).toBe(true)
    expect(options?.ignoreElements(content)).toBe(false)
  })

  it('replaces Tailwind oklch variables and oklab opacity utilities in the cloned document before capture', async () => {
    const root = document.createElement('div')
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(vi.fn())

    await exportReadingSurfaceAsPng(root)

    const calls = html2canvasMock.mock.calls as unknown as Array<[HTMLElement, {
      onclone: (document: Document) => void
    }]>
    const clonedDocument = document.implementation.createHTMLDocument()
    clonedDocument.documentElement.style.setProperty('--color-stone-950', 'oklch(14.7% .004 49.25)')

    calls[0][1].onclone(clonedDocument)

    expect(clonedDocument.documentElement.style.getPropertyValue('--color-stone-950')).toBe('#0c0a09')
    expect(clonedDocument.documentElement.style.getPropertyValue('--color-amber-500')).toBe('#f59e0b')
    expect(clonedDocument.head.textContent).toContain('.bg-white\\/34')
    expect(clonedDocument.head.textContent).toContain('rgba(255,255,255,0.34)')
    expect(clonedDocument.head.textContent).not.toContain('oklab')
  })

  it('inlines html2canvas-safe colors for Tailwind color utilities inside the cloned document', async () => {
    const root = document.createElement('div')
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(vi.fn())

    await exportReadingSurfaceAsPng(root)

    const calls = html2canvasMock.mock.calls as unknown as Array<[HTMLElement, {
      onclone: (document: Document) => void
    }]>
    const clonedDocument = document.implementation.createHTMLDocument()
    clonedDocument.body.innerHTML = `
      <button class="text-stone-700 border-stone-300/80 bg-white/84">
        <svg class="fill-stone-400" viewBox="0 0 10 10">
          <path class="stroke-stone-700" d="M1 1h8" />
        </svg>
      </button>
      <p class="text-red-700">unfinished</p>
    `

    calls[0][1].onclone(clonedDocument)

    const button = clonedDocument.querySelector('button') as HTMLElement
    const svg = clonedDocument.querySelector('svg') as SVGElement
    const path = clonedDocument.querySelector('path') as SVGElement
    const paragraph = clonedDocument.querySelector('p') as HTMLElement

    expect(button.style.color).toBe('rgb(68, 64, 60)')
    expect(button.style.borderColor).toBe('rgba(214, 211, 209, 0.8)')
    expect(button.style.backgroundColor).toBe('rgba(255, 255, 255, 0.84)')
    expect(svg.style.fill).toBe('rgb(168, 162, 158)')
    expect(path.style.stroke).toBe('rgb(68, 64, 60)')
    expect(paragraph.style.color).toBe('rgb(185, 28, 28)')
  })
})
