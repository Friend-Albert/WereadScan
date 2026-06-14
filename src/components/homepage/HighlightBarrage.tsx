import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import {
  loadPersonalHighlights,
  type PersonalHighlightEntry,
} from '../../lib/wereadPersonalHighlights'

const API_KEY_STORAGE_KEY = 'weread-api-key'
const BARRAGE_ROWS = 4
const LANE_GAP_MEAN = 96
const LANE_GAP_STD_DEV = 26
const LANE_GAP_MIN = 56
const LANE_GAP_MAX = 164

interface StorageLike {
  getItem(key: string): string | null
}

interface HighlightBarrageProps {
  apiKey?: string
  storage?: StorageLike | null
  loadEntries?: (options?: { apiKey?: string }) => Promise<PersonalHighlightEntry[]>
}

function defaultLoadEntries(
  { apiKey: resolvedApiKey }: { apiKey?: string } = {},
) {
  return loadPersonalHighlights({ apiKey: resolvedApiKey })
}

interface HighlightBarrageRowProps {
  row: PersonalHighlightEntry[]
  rowIndex: number
}

function readStoredApiKey(storage?: StorageLike | null) {
  return storage?.getItem(API_KEY_STORAGE_KEY)?.trim() || ''
}

function resolveApiKey(apiKey?: string, storage?: StorageLike | null) {
  return apiKey?.trim() || readStoredApiKey(storage) || undefined
}

function splitRows(entries: PersonalHighlightEntry[]) {
  const rows = Array.from({ length: BARRAGE_ROWS }, () => [] as PersonalHighlightEntry[])

  entries.forEach((entry, index) => {
    rows[index % BARRAGE_ROWS].push(entry)
  })

  return rows
}

function hashToUnit(seed: string) {
  let hash = 2166136261

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  return ((hash >>> 0) + 1) / 4294967297
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

function getNormalGap(entry: PersonalHighlightEntry, rowIndex: number, itemIndex: number) {
  const u1 = hashToUnit(`${entry.id}:${rowIndex}:${itemIndex}:a`)
  const u2 = hashToUnit(`${entry.id}:${rowIndex}:${itemIndex}:b`)
  const gaussian = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  const gap = LANE_GAP_MEAN + gaussian * LANE_GAP_STD_DEV

  return clamp(Math.round(gap), LANE_GAP_MIN, LANE_GAP_MAX)
}

function HighlightBarrageRow({ row, rowIndex }: HighlightBarrageRowProps) {
  const laneRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLSpanElement | null>>([])
  const pausedRef = useRef(false)

  useLayoutEffect(() => {
    const lane = laneRef.current
    const items = itemRefs.current.slice(0, row.length)

    if (!lane || items.length === 0) {
      return
    }

    const widths = items.map((item) => item?.getBoundingClientRect().width ?? 0)
    const gaps = row.map((entry, index) => getNormalGap(entry, rowIndex, index))
    const laneWidth = lane.getBoundingClientRect().width
    const positions = widths.map(() => 0)

    const rowPhaseOffset = (laneWidth / Math.max(row.length, 1)) * (rowIndex * 0.35)
    let cursor = -rowPhaseOffset
    for (let index = 0; index < widths.length; index += 1) {
      positions[index] = cursor
      cursor += widths[index] + gaps[index]
    }

    const speed = 60 + rowIndex * 3

    const render = () => {
      items.forEach((item, index) => {
        if (!item) return
        item.style.left = `${positions[index]}px`
      })
    }

    render()

    let lastTime = performance.now()
    let frameId = 0

    const tick = (now: number) => {
      const deltaSeconds = (now - lastTime) / 1000
      lastTime = now

      if (!pausedRef.current) {
        let maxRight = Math.max(
          laneWidth,
          ...positions.map((position, index) => position + widths[index]),
        )

        for (let index = 0; index < positions.length; index += 1) {
          positions[index] -= speed * deltaSeconds

          if (positions[index] + widths[index] < 0) {
            positions[index] = maxRight + gaps[index]
            maxRight = positions[index] + widths[index]
          }
        }

        render()
      }

      frameId = window.requestAnimationFrame(tick)
    }

    frameId = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(frameId)
    }
  }, [row, rowIndex])

  return (
    <div
      ref={laneRef}
      className="relative h-7 overflow-hidden"
      onMouseEnter={() => {
        pausedRef.current = true
      }}
      onMouseLeave={() => {
        pausedRef.current = false
      }}
    >
      {row.map((entry, index) => (
        <span
          key={entry.id}
          ref={(node) => {
            itemRefs.current[index] = node
          }}
          className="absolute top-1/2 left-0 inline-flex -translate-y-1/2 items-center whitespace-nowrap text-[1.08rem] text-stone-500/92"
        >
          {entry.quote} ——《{entry.title}》 {entry.author}
        </span>
      ))}
    </div>
  )
}

export function HighlightBarrage({
  apiKey,
  storage = typeof window === 'undefined' ? null : window.localStorage,
  loadEntries = defaultLoadEntries,
}: HighlightBarrageProps) {
  const resolvedApiKey = resolveApiKey(apiKey, storage)
  const [entries, setEntries] = useState<PersonalHighlightEntry[]>([])

  useEffect(() => {
    let stale = false

    loadEntries({ apiKey: resolvedApiKey })
      .then((nextEntries) => {
        if (!stale) {
          setEntries(nextEntries)
        }
      })
      .catch(() => {
        if (!stale) {
          setEntries([])
        }
      })

    return () => {
      stale = true
    }
  }, [loadEntries, resolvedApiKey])

  const rows = useMemo(() => splitRows(entries), [entries])

  return (
    <div className="mt-5 flex-1 overflow-hidden rounded-[1.75rem] border border-stone-200/70 bg-white/34 px-3 py-3 backdrop-blur-sm">
      <div className="flex h-full min-h-[13rem] flex-col justify-between gap-2">
        {rows.map((row, rowIndex) => (
          <HighlightBarrageRow key={rowIndex} row={row} rowIndex={rowIndex} />
        ))}
      </div>
    </div>
  )
}
