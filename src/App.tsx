import { useMemo, useRef, useState } from 'react'

import { HighlightBarrage } from './components/homepage/HighlightBarrage'
import { HeroActionBar } from './components/homepage/HeroActionBar'
import { HomepageTopSection } from './components/homepage/HomepageTopSection'
import { RandomHighlightCard } from './components/homepage/RandomHighlightCard'
import { exportReadingSurfaceAsPng } from './lib/exportReadingSurface'
import { resolveWereadApiKey, WEREAD_API_KEY_STORAGE_KEY } from './lib/wereadApiKey'

function App() {
  const storage = typeof window === 'undefined' ? null : window.localStorage
  const [apiKey, setApiKey] = useState(() =>
    resolveWereadApiKey(import.meta.env.VITE_WEREAD_API_KEY, storage),
  )
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)
  const exportRootRef = useRef<HTMLDivElement | null>(null)
  const homepageSectionKey = useMemo(() => apiKey || 'server-key', [apiKey])

  function handleSaveApiKey(nextApiKey: string) {
    storage?.setItem(WEREAD_API_KEY_STORAGE_KEY, nextApiKey)
    setApiKey(nextApiKey)
  }

  async function handleExport() {
    if (!exportRootRef.current) {
      return
    }

    setExporting(true)
    setExportError(null)

    try {
      await exportReadingSurfaceAsPng(exportRootRef.current, {
        filename: `weread-reading-surface-${new Date().toISOString().slice(0, 10)}.png`,
      })
    } catch (error) {
      console.error('导出长图失败', error)
      setExportError('导出失败了，请稍后重试。')
    } finally {
      setExporting(false)
    }
  }

  return (
    <main className="min-h-screen px-5 py-8 text-stone-900 sm:px-8 lg:px-12 lg:py-10">
      <div ref={exportRootRef} className="mx-auto max-w-7xl">
        <section className="mb-8 grid gap-8 lg:grid-cols-[minmax(0,1.75fr)_minmax(21rem,0.8fr)] lg:items-stretch">
          <div className="flex h-full flex-col max-w-none">
            <span className="inline-flex rounded-full border border-stone-300/80 bg-white/70 px-3 py-1 text-[11px] tracking-[0.28em] text-stone-500 uppercase backdrop-blur">
              WeRead Reading Surface
            </span>
            <h1 className="mt-5 text-5xl leading-[0.98] tracking-[-0.05em] text-stone-950 sm:text-6xl lg:text-[5.3rem] xl:text-[5.8rem] xl:whitespace-nowrap">
              WeRead开卷有痕
            </h1>
            <HighlightBarrage />
          </div>

          <div className="lg:pt-4">
            <div className="flex justify-end">
              <HeroActionBar
                apiKey={apiKey}
                exporting={exporting}
                exportError={exportError}
                onExport={handleExport}
                onSaveApiKey={handleSaveApiKey}
              />
            </div>
            <div className="mt-4">
              <RandomHighlightCard apiKey={apiKey} compact />
            </div>
          </div>
        </section>

        <HomepageTopSection key={homepageSectionKey} initialApiKey={apiKey} />
      </div>
    </main>
  )
}

export default App
