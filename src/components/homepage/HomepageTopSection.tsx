import { useEffect, useRef, useState } from 'react'

import { homepageBooks, mockReadTimes } from '../../data/homepageMock'
import { buildYearHeatmap } from '../../lib/homepageHeatmap'
import { buildQuarterlyTasteShift, buildReadingValueDensity } from '../../lib/homepageInsights'
import { buildHomepageRankings } from '../../lib/homepageRankings'
import { buildYearTimeline, getTimelineYears } from '../../lib/homepageTimeline'
import { fetchHomepageTopSectionBooks, fetchReadDataDetail } from '../../lib/wereadApi'
import {
  resolveWereadApiKey,
  WEREAD_API_KEY_STORAGE_KEY,
} from '../../lib/wereadApiKey'
import type { ReadingBook, YearHeatmapData } from '../../types/reading'
import { QuarterlyTasteShiftSection } from './QuarterlyTasteShiftSection'
import { ReadingHeatmap } from './ReadingHeatmap'
import { ReadingRankingsSection } from './ReadingRankingsSection'
import { ReadingValueDensitySection } from './ReadingValueDensitySection'
import { RecentTimeline } from './RecentTimeline'

const FALLBACK_TODAY = '2026-06-07'

type HeatmapLoader = (
  apiKey: string | undefined,
  year: number,
  fetchImpl?: typeof fetch,
) => Promise<Record<string, number>>

interface HomepageTopSectionViewProps {
  books: ReadingBook[]
  today: string
  heatmapLoader?: HeatmapLoader
  apiKey?: string
}

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

interface HomepageTopSectionProps {
  initialApiKey?: string | null
  storage?: StorageLike | null
  loader?: (apiKey?: string) => Promise<ReadingBook[]>
  today?: string
}

function getTodayString() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function resolveInitialApiKey(initialApiKey?: string | null, storage?: StorageLike | null) {
  return resolveWereadApiKey(initialApiKey, storage)
}

function EmptyState() {
  return (
    <section className="rounded-[2rem] border border-stone-300/65 bg-white/75 p-8 text-stone-600 shadow-[0_18px_60px_rgba(76,55,23,0.06)]">
      当前账号里还没有足够的已开始阅读书籍，暂时无法生成时间线。等你开始读几本书后，再回来刷新这里。
    </section>
  )
}

function ApiKeyCard({
  value,
  errorMessage,
  onChange,
  onSubmit,
}: {
  value: string
  errorMessage: string | null
  onChange: (value: string) => void
  onSubmit: () => void
}) {
  return (
    <section className="rounded-[2rem] border border-stone-300/70 bg-white/80 p-6 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-8">
      <p className="text-[11px] tracking-[0.28em] text-stone-500 uppercase">WeRead API</p>
      <h2 className="mt-3 text-3xl leading-tight tracking-[-0.04em] text-stone-950 sm:text-4xl">
        先接入你的实时阅读数据。
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-7 text-stone-600 sm:text-base">
        页面会优先读取本地配置；如果没有，就在这里手动输入你的微信读书 API Key。它只会保存在当前浏览器里，用来拉取你自己的实时书架和阅读进度。
      </p>

      <div className="mt-8 max-w-2xl space-y-4">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-stone-700">微信读书 API Key</span>
          <input
            type="password"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="wrk-xxxxxxxx"
            className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-stone-500"
          />
        </label>

        {errorMessage ? <p className="text-sm text-rose-600">{errorMessage}</p> : null}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onSubmit}
            className="rounded-full bg-stone-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-stone-800"
          >
            载入我的阅读数据
          </button>
          <p className="text-sm text-stone-500">优先读取本地配置，输入后会缓存到当前浏览器。</p>
        </div>
      </div>
    </section>
  )
}

function LoadingState() {
  return (
    <section className="rounded-[2rem] border border-stone-300/70 bg-white/80 p-8 text-stone-600 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur">
      正在拉取你的书架与阅读进度。这一步会逐本读取已开始阅读的书，请稍等片刻。
    </section>
  )
}

export function HomepageTopSectionView({ books, today, heatmapLoader, apiKey }: HomepageTopSectionViewProps) {
  const years = getTimelineYears(books, {
    today,
    abandonmentDays: 180,
  })
  const currentYear = new Date(`${today}T00:00:00Z`).getUTCFullYear()
  const fallbackYear = years.find((year) => year === currentYear) ?? years[0] ?? currentYear
  const [preferredYear, setPreferredYear] = useState<number>(fallbackYear)

  // All hooks must be called before early returns
  const selectedYear = years.length > 0
    ? (years.includes(preferredYear) ? preferredYear : fallbackYear)
    : currentYear

  const heatmapCacheRef = useRef<Record<number, YearHeatmapData>>({})
  const [heatmapData, setHeatmapData] = useState<YearHeatmapData | null>(null)
  const [heatmapLoading, setHeatmapLoading] = useState(false)

  // Load heatmap for selectedYear on demand; cache hits skip the fetch
  useEffect(() => {
    if (!heatmapLoader || years.length === 0) return

    const cached = heatmapCacheRef.current[selectedYear]
    if (cached) {
      setHeatmapLoading(false)
      setHeatmapData(cached)
      return
    }

    let stale = false
    setHeatmapLoading(true)

    heatmapLoader(apiKey, selectedYear)
      .then((readTimes) => {
        if (stale) return
        const data = buildYearHeatmap(readTimes, selectedYear, today)
        heatmapCacheRef.current[selectedYear] = data
        setHeatmapData(data)
      })
      .catch(() => {
        if (stale) return
        const emptyData = buildYearHeatmap({}, selectedYear, today)
        heatmapCacheRef.current[selectedYear] = emptyData
        setHeatmapData(emptyData)
      })
      .finally(() => {
        if (!stale) setHeatmapLoading(false)
      })

    return () => { stale = true }
  }, [selectedYear, apiKey, heatmapLoader, today, years.length])

  if (books.length === 0) {
    return <EmptyState />
  }

  if (years.length === 0) {
    return <EmptyState />
  }

  const timeline = buildYearTimeline(books, {
    year: selectedYear,
    today,
    abandonmentDays: 180,
  })
  const rankings = buildHomepageRankings(books, {
    today,
    topN: 5,
  })
  const densityPoints = buildReadingValueDensity(books, { today })
  const quarterlyTasteShift = buildQuarterlyTasteShift(books)

  return (
    <div className="space-y-8">
      <RecentTimeline
        year={timeline.year}
        years={timeline.years}
        weeks={timeline.weeks}
        rows={timeline.rows}
        hiddenAbandonedCount={timeline.hiddenAbandonedCount}
        today={today}
        onYearChange={setPreferredYear}
      />
      <ReadingHeatmap
        data={heatmapData}
        loading={heatmapLoading}
        years={years}
        selectedYear={selectedYear}
        onYearChange={setPreferredYear}
      />
      <ReadingRankingsSection
        stylePreference={rankings.stylePreference}
        highlightCount={rankings.highlightCount}
        readingTime={rankings.readingTime}
        coldPalace={rankings.coldPalace}
      />
      <ReadingValueDensitySection points={densityPoints} />
      <QuarterlyTasteShiftSection quarters={quarterlyTasteShift} />
    </div>
  )
}

export function HomepageTopSection({
  initialApiKey = import.meta.env.VITE_WEREAD_API_KEY ?? '',
  storage = typeof window === 'undefined' ? null : window.localStorage,
  loader = fetchHomepageTopSectionBooks,
  today,
}: HomepageTopSectionProps) {
  const resolvedToday = today ?? getTodayString()
  const [books, setBooks] = useState<ReadingBook[] | null>(null)
  const [activeApiKey, setActiveApiKey] = useState<string>(() =>
    resolveInitialApiKey(initialApiKey, storage),
  )
  const [inputValue, setInputValue] = useState<string>(() =>
    resolveInitialApiKey(initialApiKey, storage),
  )
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    activeApiKey ? 'loading' : 'idle',
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const hasAttemptedServerKeyLoadRef = useRef(activeApiKey.length > 0)

  useEffect(() => {
    if (!activeApiKey) {
      return
    }

    let cancelled = false

    async function load() {
      setStatus('loading')
      setErrorMessage(null)

      try {
        const nextBooks = await loader(activeApiKey)

        if (cancelled) {
          return
        }

        setBooks(nextBooks)
        setStatus('ready')
      } catch {
        if (cancelled) {
          return
        }

        setStatus('error')
        setBooks(null)
        setActiveApiKey('')
        setErrorMessage('读取失败，请检查 API Key 或稍后重试。')
      }
    }

    void load()

    return () => {
      cancelled = true
    }
  }, [activeApiKey, loader])

  useEffect(() => {
    if (activeApiKey || hasAttemptedServerKeyLoadRef.current) {
      return
    }

    let cancelled = false

    async function loadWithServerKey() {
      hasAttemptedServerKeyLoadRef.current = true
      setStatus('loading')
      setErrorMessage(null)

      try {
        const nextBooks = await loader(undefined)

        if (cancelled) {
          return
        }

        setBooks(nextBooks)
        setStatus('ready')
      } catch {
        if (cancelled) {
          return
        }

        setBooks(null)
        setStatus('idle')
      }
    }

    void loadWithServerKey()

    return () => {
      cancelled = true
    }
  }, [activeApiKey, loader])

  function handleSubmit() {
    const nextApiKey = inputValue.trim()

    if (!nextApiKey) {
      setErrorMessage('请输入有效的 API Key。')
      return
    }

    storage?.setItem(WEREAD_API_KEY_STORAGE_KEY, nextApiKey)
    setActiveApiKey(nextApiKey)
  }

  if (status === 'loading') {
    return <LoadingState />
  }

  if (status === 'ready' && books) {
    return (
      <HomepageTopSectionView
        books={books}
        today={resolvedToday}
        heatmapLoader={fetchReadDataDetail}
        apiKey={activeApiKey}
      />
    )
  }

  return (
    <ApiKeyCard
      value={inputValue}
      errorMessage={errorMessage}
      onChange={setInputValue}
      onSubmit={handleSubmit}
    />
  )
}

export function MockHomepageTopSection() {
  return (
    <HomepageTopSectionView
      books={homepageBooks}
      today={FALLBACK_TODAY}
      heatmapLoader={(apiKey, year) => {
        void apiKey
        void year
        return Promise.resolve(mockReadTimes)
      }}
    />
  )
}
