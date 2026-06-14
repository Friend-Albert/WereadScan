import { useEffect, useMemo, useState } from 'react'

import {
  createRandomHighlightSession,
  type RandomHighlightResult,
} from '../../lib/wereadRandomHighlight'
import { readStoredWereadApiKey } from '../../lib/wereadApiKey'

interface StorageLike {
  getItem(key: string): string | null
}

interface RandomHighlightSession {
  next(): Promise<RandomHighlightResult>
}

interface RandomHighlightCardProps {
  apiKey?: string
  storage?: StorageLike | null
  createSession?: (apiKey?: string) => RandomHighlightSession
  compact?: boolean
}

function defaultCreateSession(resolvedApiKey?: string) {
  return createRandomHighlightSession({ apiKey: resolvedApiKey })
}

function readStoredApiKey(storage?: StorageLike | null) {
  return readStoredWereadApiKey(storage)
}

function resolveApiKey(apiKey?: string, storage?: StorageLike | null) {
  return apiKey?.trim() || readStoredApiKey(storage) || undefined
}

export function RandomHighlightCard({
  apiKey,
  storage = typeof window === 'undefined' ? null : window.localStorage,
  createSession = defaultCreateSession,
  compact = false,
}: RandomHighlightCardProps) {
  const resolvedApiKey = resolveApiKey(apiKey, storage)
  const session = useMemo(
    () => createSession(resolvedApiKey),
    [createSession, resolvedApiKey],
  )

  const [result, setResult] = useState<RandomHighlightResult | null>(null)
  const [initialLoading, setInitialLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    let stale = false

    session.next()
      .then((nextResult) => {
        if (!stale) {
          setResult(nextResult)
        }
      })
      .finally(() => {
        if (!stale) {
          setInitialLoading(false)
        }
      })

    return () => {
      stale = true
    }
  }, [session])

  async function handleRefresh() {
    setRefreshing(true)

    try {
      const nextResult = await session.next()
      setResult(nextResult)
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <aside className="rounded-[2rem] border border-stone-300/75 bg-[linear-gradient(180deg,rgba(255,252,246,0.94),rgba(246,239,226,0.92))] p-5 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] tracking-[0.28em] text-stone-500 uppercase">Random Walk</p>
          <h2 className="mt-2 text-[1.65rem] leading-tight tracking-[-0.04em] text-stone-950">
            偶得
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-stone-600">
            有约不来过夜半，闲敲棋子落灯花。
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={initialLoading || refreshing}
          className="shrink-0 rounded-full border border-stone-300 bg-white/75 px-4 py-2 text-sm text-stone-700 transition hover:border-stone-500 hover:text-stone-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {refreshing ? '刷新中…' : '换一句'}
        </button>
      </div>

      <div
        className={`mt-5 rounded-[1.5rem] border border-stone-200/90 bg-white/72 px-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] ${
          compact ? 'min-h-[10.25rem] py-4' : 'min-h-[12.5rem] py-5'
        }`}
      >
        {initialLoading && !result ? (
          <div
            className={`flex h-full items-center text-sm leading-7 text-stone-500 ${
              compact ? 'min-h-[7.5rem]' : 'min-h-[9rem]'
            }`}
          >
            正在沿着推荐书单缓慢游走，替你捞一句值得停一下的话。
          </div>
        ) : result?.kind === 'quote' ? (
          <div
            className={`flex h-full flex-col justify-between gap-4 ${
              compact ? 'min-h-[7.5rem]' : 'min-h-[9rem]'
            }`}
          >
            <blockquote
              className={`tracking-[-0.02em] text-stone-900 ${
                compact ? 'text-[1.08rem] leading-[1.66]' : 'text-[1.18rem] leading-[1.72]'
              }`}
            >
              {result.entry.quote}
            </blockquote>
            <p className="text-sm text-stone-500">
              ——《{result.entry.title}》 {result.entry.author}
            </p>
          </div>
        ) : (
          <div
            className={`flex h-full items-center text-sm leading-7 text-stone-500 ${
              compact ? 'min-h-[7.5rem]' : 'min-h-[9rem]'
            }`}
          >
            {result?.message ?? '这一轮没有找到适合展示的句子，换个时刻再来看看。'}
          </div>
        )}
      </div>
    </aside>
  )
}
