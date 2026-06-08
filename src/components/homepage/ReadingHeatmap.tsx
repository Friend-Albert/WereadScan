import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import type { YearHeatmapData } from '../../types/reading'
import { SectionHeading } from './SectionHeading'

const CELL_GAP = 3
const CELL_ROUND = 3
const DAY_LABEL_WIDTH = 28
const MONTH_LABEL_HEIGHT = 20

const AMBER_LEVELS = [
  '#fef3c7',
  '#fbbf24',
  '#f59e0b',
  '#d97706',
  '#92400e',
] as const

const DAY_LABELS = ['', '一', '', '三', '', '五', ''] as const

function getHeatColor(seconds: number, thresholds: number[]): string {
  if (seconds <= 0) return AMBER_LEVELS[0]
  if (thresholds.length === 0) return AMBER_LEVELS[4]

  for (let i = 0; i < thresholds.length; i++) {
    if (seconds <= thresholds[i]) return AMBER_LEVELS[i + 1]
  }

  return AMBER_LEVELS[4]
}

function computeThresholds(cells: YearHeatmapData['cells']): number[] {
  const positive = cells.filter((c) => c.seconds > 0).map((c) => c.seconds)

  if (positive.length === 0) return []

  positive.sort((a, b) => a - b)

  const p25 = positive[Math.floor(positive.length * 0.25)]
  const p50 = positive[Math.floor(positive.length * 0.50)]
  const p75 = positive[Math.floor(positive.length * 0.75)]

  return [p25, p50, p75]
}

function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  if (hours >= 100) return `${hours}小时`
  if (hours > 0 && minutes > 0) return `${hours}小时${minutes}分钟`
  if (hours > 0) return `${hours}小时`
  return `${minutes}分钟`
}

function formatCellDuration(seconds: number): string {
  if (seconds <= 0) return '无阅读记录'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}小时${m > 0 ? `${m}分钟` : ''}`
  return `${m}分钟`
}

function formatDateLabel(dateStr: string): string {
  const [year, month, day] = dateStr.split('-')
  return `${year}年${Number(month)}月${Number(day)}日`
}

interface TooltipState {
  date: string
  seconds: number
  x: number
  y: number
}

interface ReadingHeatmapInnerProps {
  data: YearHeatmapData
}

function ReadingHeatmapInner({ data }: ReadingHeatmapInnerProps) {
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)

  const thresholds = computeThresholds(data.cells)
  const maxWeek = data.cells.reduce((max, c) => Math.max(max, c.weekIndex), 0)
  const totalWeeks = maxWeek + 1

  // Measure container, compute square cell size
  useLayoutEffect(() => {
    const el = containerRef.current
    if (!el) return

    const update = () => setContainerWidth(el.clientWidth)
    update()

    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // cellSize = (containerWidth - dayLabels - allGaps) / totalWeeks
  const cellSize = containerWidth > 0
    ? Math.floor(
        (containerWidth - DAY_LABEL_WIDTH - CELL_GAP * (totalWeeks - 1)) / totalWeeks,
      )
    : 14

  // Organize cells into a grid map
  const cellMap = new Map<string, (typeof data.cells)[number]>()
  for (const cell of data.cells) {
    cellMap.set(`${cell.weekIndex}-${cell.dayOfWeek}`, cell)
  }

  return (
    <div>
      <div className="mt-6" ref={containerRef}>
        {/* Month labels */}
        <div
          className="relative"
          style={{ marginLeft: DAY_LABEL_WIDTH, height: MONTH_LABEL_HEIGHT }}
        >
          {data.monthLabels.map((label, i) => {
            const nextWeekIndex = data.monthLabels[i + 1]?.weekIndex ?? totalWeeks
            const centerWeek = label.weekIndex + (nextWeekIndex - label.weekIndex) / 2
            const leftPx = centerWeek * (cellSize + CELL_GAP) + cellSize / 2

            return (
              <span
                key={`${label.label}-${label.weekIndex}`}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 text-[11px] text-stone-500 whitespace-nowrap"
                style={{ left: leftPx }}
              >
                {label.label}
              </span>
            )
          })}
        </div>

        {/* Heatmap grid */}
        <div className="relative">
          {/* Day labels (left) */}
          <div
            className="absolute top-0"
            style={{ left: 0, width: DAY_LABEL_WIDTH }}
          >
            {DAY_LABELS.map((label, i) => (
              <div
                key={i}
                className="flex items-center justify-end pr-1 text-[11px] text-stone-400"
                style={{
                  height: cellSize + CELL_GAP,
                  lineHeight: 1,
                }}
              >
                {label}
              </div>
            ))}
          </div>

          {/* Cells grid */}
          <div
            style={{
              marginLeft: DAY_LABEL_WIDTH,
              display: 'grid',
              gridTemplateRows: `repeat(7, ${cellSize}px)`,
              gridTemplateColumns: `repeat(${totalWeeks}, ${cellSize}px)`,
              gap: `${CELL_GAP}px`,
            }}
          >
            {Array.from({ length: 7 }, (_, dayOfWeek) =>
              Array.from({ length: totalWeeks }, (_, weekIndex) => {
                const cell = cellMap.get(`${weekIndex}-${dayOfWeek}`)
                const seconds = cell?.seconds ?? 0
                const color = cell ? getHeatColor(seconds, thresholds) : 'transparent'

                return (
                  <div
                    key={`${weekIndex}-${dayOfWeek}`}
                    className="cursor-crosshair"
                    style={{
                      width: cellSize,
                      height: cellSize,
                      borderRadius: CELL_ROUND,
                      backgroundColor: color,
                    }}
                    onMouseEnter={(e) => {
                      if (!cell) return
                      const rect = e.currentTarget.getBoundingClientRect()
                      setTooltip({
                        date: cell.date,
                        seconds: cell.seconds,
                        x: rect.left + rect.width / 2,
                        y: rect.top - 8,
                      })
                    }}
                    onMouseLeave={() => setTooltip(null)}
                  />
                )
              }),
            )}
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="pointer-events-none fixed z-[80] -translate-x-1/2 -translate-y-full rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs text-white shadow-lg"
              style={{ left: tooltip.x, top: tooltip.y }}
            >
              <p className="font-medium">{formatDateLabel(tooltip.date)}</p>
              <p className="mt-0.5 text-stone-300">{formatCellDuration(tooltip.seconds)}</p>
            </div>,
            document.body,
          )
        : null}

      {/* Legend + Stats */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm text-stone-600">
        <div className="flex items-center gap-2">
          <span className="text-stone-400">少</span>
          {AMBER_LEVELS.map((color, i) => (
            <div
              key={i}
              style={{
                width: 14,
                height: 14,
                borderRadius: CELL_ROUND,
                backgroundColor: color,
              }}
            />
          ))}
          <span className="text-stone-400">多</span>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <span>
            活跃 <strong className="text-stone-900">{data.activeDays}</strong> 天
          </span>
          <span>
            最长连续 <strong className="text-stone-900">{data.longestStreak}</strong> 天
          </span>
          <span>
            累计 <strong className="text-stone-900">{formatDuration(data.totalSeconds)}</strong>
          </span>
        </div>
      </div>
    </div>
  )
}

interface ReadingHeatmapProps {
  data: YearHeatmapData | null
  loading?: boolean
  years: number[]
  selectedYear: number
  onYearChange: (year: number) => void
}

export function ReadingHeatmap({
  data,
  loading,
  years,
  selectedYear,
  onYearChange,
}: ReadingHeatmapProps) {
  return (
    <section className="rounded-[2rem] border border-stone-300/70 bg-white/72 p-6 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-8">
      <SectionHeading
        eyebrow="Reading Heatmap"
        title="年度阅读热力图"
        description="每天的阅读时长浓缩为一格颜色，一眼看清一年的阅读节奏。暖色越深，那天读得越久。"
      />

      <div className="mt-6 flex flex-wrap gap-3">
        {years.map((optionYear) => {
          const active = optionYear === selectedYear

          return (
            <button
              key={optionYear}
              type="button"
              onClick={() => onYearChange(optionYear)}
              className={`rounded-full border px-4 py-2 text-sm transition ${
                active
                  ? 'border-stone-950 bg-stone-950 text-white'
                  : 'border-stone-300 bg-white/80 text-stone-700 hover:border-stone-500'
              }`}
            >
              {optionYear}
            </button>
          )
        })}
      </div>

      {loading ? (
        <div className="mt-8 text-sm text-stone-500">正在加载阅读热力数据…</div>
      ) : data && data.cells.length > 0 ? (
        <ReadingHeatmapInner data={data} />
      ) : (
        <div className="mt-8 text-sm text-stone-500">暂无该年度的阅读数据。</div>
      )}
    </section>
  )
}
