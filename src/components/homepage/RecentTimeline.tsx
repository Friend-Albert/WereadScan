import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type UIEvent } from 'react'
import { createPortal } from 'react-dom'

import type { ReadingBook, TimelineRow } from '../../types/reading'
import { BookCover } from './BookCover'
import { SectionHeading } from './SectionHeading'

const TIMELINE_LABEL_WIDTH = 192
const WEEK_CELL_WIDTH = 44
const TIMELINE_MAX_HEIGHT = 384
const TIMELINE_CARD_WIDTH = 288
const TIMELINE_CARD_HEIGHT = 176
const VIEWPORT_PADDING = 16
const TIMELINE_HEADER_HEIGHT = 52
const MONTH_TINTS = [
  'rgba(174, 146, 98, 0.19)',
  'rgba(135, 105, 67, 0.17)',
  'rgba(112, 139, 109, 0.19)',
  'rgba(88, 118, 156, 0.17)',
  'rgba(148, 104, 87, 0.19)',
  'rgba(111, 103, 138, 0.17)',
  'rgba(161, 138, 103, 0.19)',
  'rgba(110, 126, 92, 0.17)',
  'rgba(120, 101, 77, 0.19)',
  'rgba(99, 123, 132, 0.17)',
  'rgba(145, 113, 96, 0.19)',
  'rgba(121, 115, 96, 0.17)',
] as const

interface HoveredCardState {
  book: ReadingBook
  row: TimelineRow
  top: number
  left: number
}

interface MonthSegment {
  key: string
  monthLabel: string
  startIndex: number
  span: number
  tint: string
}

interface OverlayMonthLabel {
  key: string
  label: string
  x: number
}

function formatShortDate(value: string) {
  const [year, month, day] = value.split('-')
  return `${year}.${month}.${day}`
}

function formatWeekLabel(value: string) {
  const date = new Date(`${value}T00:00:00Z`)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  const dayOffset = Math.floor((date.getTime() - yearStart.getTime()) / (24 * 60 * 60 * 1000))

  return `${Math.floor(dayOffset / 7) + 1}`
}

function formatMonthLabel(value: string) {
  const [, month] = value.split('-')
  return `${Number(month)}月`
}

function buildMonthSegments(weeks: string[]): MonthSegment[] {
  const segments: MonthSegment[] = []

  for (const [index, week] of weeks.entries()) {
    const [year, month] = week.split('-')
    const key = `${year}-${month}`
    const previous = segments[segments.length - 1]

    if (previous?.key === key) {
      previous.span += 1
      continue
    }

    const monthIndex = Number(month) - 1

    segments.push({
      key,
      monthLabel: formatMonthLabel(week),
      startIndex: index,
      span: 1,
      tint: MONTH_TINTS[monthIndex % MONTH_TINTS.length],
    })
  }

  return segments
}

function buildBarRadius(row: TimelineRow) {
  if (row.startsBeforeRange && row.endsAfterRange) {
    return '0.5rem'
  }

  if (row.startsBeforeRange) {
    return '0.5rem 999px 999px 0.5rem'
  }

  if (row.endsAfterRange) {
    return '999px 0.5rem 0.5rem 999px'
  }

  return '999px'
}

function computeOverlayMonthLabels(
  segments: MonthSegment[],
  scrollLeft: number,
  viewportWidth: number,
): OverlayMonthLabel[] {
  if (viewportWidth <= 0) {
    return []
  }

  const viewportRight = scrollLeft + viewportWidth

  return segments.flatMap((segment) => {
    const segmentLeft = segment.startIndex * WEEK_CELL_WIDTH
    const segmentRight = segmentLeft + segment.span * WEEK_CELL_WIDTH
    const visibleLeft = Math.max(segmentLeft, scrollLeft)
    const visibleRight = Math.min(segmentRight, viewportRight)
    const visibleWidth = visibleRight - visibleLeft

    if (visibleWidth <= 24) {
      return []
    }

    return [
      {
        key: segment.key,
        label: segment.monthLabel,
        x: visibleLeft - scrollLeft + visibleWidth / 2,
      },
    ]
  })
}

interface RecentTimelineProps {
  year: number
  years: number[]
  weeks: string[]
  rows: TimelineRow[]
  hiddenAbandonedCount: number
  today: string
  onYearChange: (year: number) => void
}

function TimelineCard({
  book,
  today,
  top,
  left,
}: {
  book: ReadingBook
  today: string
  top: number
  left: number
}) {
  const endLabel = book.finishedAt ? formatShortDate(book.finishedAt) : `读至 ${formatShortDate(today)}`

  return (
    <div
      className="pointer-events-none fixed z-[80] w-72 rounded-2xl border border-stone-200 bg-white/95 p-4 text-left shadow-[0_18px_40px_rgba(36,23,8,0.12)] backdrop-blur"
      style={{ top, left }}
    >
      <div className="flex gap-3">
        <BookCover
          book={book}
          className="h-20 w-14 shrink-0 rounded-xl object-cover text-xs font-semibold text-white"
        />
        <div className="min-w-0">
          <p className="text-sm leading-5 font-semibold text-stone-950">{book.title}</p>
          <p className="mt-1 text-xs leading-5 text-stone-500">{book.author}</p>
          <dl className="mt-3 space-y-1 text-xs text-stone-600">
            <div className="flex justify-between gap-3">
              <dt>开始</dt>
              <dd>{formatShortDate(book.startedAt)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>结束</dt>
              <dd>{endLabel}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  )
}

export function RecentTimeline({
  year,
  years,
  weeks,
  rows,
  hiddenAbandonedCount,
  today,
  onYearChange,
}: RecentTimelineProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const timelineWidth = weeks.length * WEEK_CELL_WIDTH
  const monthSegments = buildMonthSegments(weeks)
  const [hoveredCard, setHoveredCard] = useState<HoveredCardState | null>(null)
  const [scrollLeft, setScrollLeft] = useState(0)
  const [timelineViewportWidth, setTimelineViewportWidth] = useState(0)
  const overlayMonthLabels = computeOverlayMonthLabels(monthSegments, scrollLeft, timelineViewportWidth)

  useLayoutEffect(() => {
    const element = scrollContainerRef.current

    if (!element) {
      return
    }

    element.scrollLeft = Math.max(element.scrollWidth - element.clientWidth, 0)
  }, [year, weeks.length, rows.length])

  useEffect(() => {
    const element = scrollContainerRef.current

    if (!element) {
      return
    }

    const scrollElement = element

    function updateViewportMetrics() {
      setScrollLeft(scrollElement.scrollLeft)
      setTimelineViewportWidth(Math.max(0, scrollElement.clientWidth - TIMELINE_LABEL_WIDTH))
    }

    updateViewportMetrics()

    if (typeof ResizeObserver === 'undefined') {
      return
    }

    const resizeObserver = new ResizeObserver(() => {
      updateViewportMetrics()
    })

    resizeObserver.observe(scrollElement)

    return () => {
      resizeObserver.disconnect()
    }
  }, [])

  function handleScroll(event: UIEvent<HTMLDivElement>) {
    setScrollLeft(event.currentTarget.scrollLeft)
  }

  function openHoveredCard(event: MouseEvent<HTMLDivElement>, book: ReadingBook, row: TimelineRow) {
    const rect = event.currentTarget.getBoundingClientRect()
    const preferRight = rect.right + 14
    const fallbackLeft = rect.left - TIMELINE_CARD_WIDTH - 14
    const left =
      preferRight + TIMELINE_CARD_WIDTH <= window.innerWidth - VIEWPORT_PADDING
        ? preferRight
        : Math.max(VIEWPORT_PADDING, fallbackLeft)
    const top = Math.min(
      Math.max(VIEWPORT_PADDING, rect.top + rect.height / 2 - TIMELINE_CARD_HEIGHT / 2),
      window.innerHeight - TIMELINE_CARD_HEIGHT - VIEWPORT_PADDING,
    )

    setHoveredCard({
      book,
      row,
      top,
      left,
    })
  }

  function closeHoveredCard(bookId: string) {
    setHoveredCard((current) => (current?.book.id === bookId ? null : current))
  }

  return (
    <section className="rounded-[2rem] border border-stone-300/70 bg-white/72 p-6 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-8">
      <SectionHeading
        eyebrow="Reading Timeline"
        title="年度阅读时间线"
        description="按年份回看你的阅读轨迹。每一格代表一周，只展示与当前年份有交集的书；跨年阅读会自动裁切到本年范围内。"
        align="between"
        meta="一格 = 1 周"
      />

      <div className="mt-6 flex flex-wrap gap-3">
        {years.map((optionYear) => {
          const active = optionYear === year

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

      <div className="mt-8 overflow-hidden rounded-[1.75rem] border border-stone-200 bg-[linear-gradient(180deg,rgba(255,252,246,0.96),rgba(248,242,231,0.96))]">
        <div className="border-b border-stone-200 px-5 py-4 text-sm text-stone-500">
          当前只显示 {year} 年内真实发生过阅读的书。横向拖动看完整年份，纵向滚动查看更多书。
        </div>

        <div className="relative">
          <div
            className="pointer-events-none absolute top-0 right-0 bottom-0 left-0 z-20 overflow-hidden"
            style={{
              left: `${TIMELINE_LABEL_WIDTH}px`,
              top: `${TIMELINE_HEADER_HEIGHT}px`,
            }}
          >
            {overlayMonthLabels.map((label) => (
              <span
                key={label.key}
                className="absolute top-1/2 text-[2.65rem] font-semibold tracking-[-0.05em] text-stone-500/16"
                style={{
                  left: label.x,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {label.label}
              </span>
            ))}
          </div>

          <div
            ref={scrollContainerRef}
            className="relative overflow-auto"
            style={{ maxHeight: `${TIMELINE_MAX_HEIGHT}px` }}
            onScroll={handleScroll}
          >
          <div className="relative min-w-fit" style={{ width: TIMELINE_LABEL_WIDTH + timelineWidth }}>
            <div
              className="pointer-events-none absolute right-0 bottom-0 left-[192px] z-0"
              style={{ top: `${TIMELINE_HEADER_HEIGHT}px` }}
            >
              {monthSegments.map((segment) => (
                <div
                  key={segment.key}
                  className="absolute top-0 bottom-0"
                  style={{
                    left: segment.startIndex * WEEK_CELL_WIDTH,
                    width: segment.span * WEEK_CELL_WIDTH,
                    backgroundColor: segment.tint,
                  }}
                />
              ))}
            </div>

            <div className="sticky top-0 z-30 flex border-b border-stone-200 bg-[rgba(255,251,243,0.96)] backdrop-blur">
              <div
                className="sticky left-0 z-40 shrink-0 border-r border-stone-200 bg-[#fbf8f1] px-5 py-3 text-left"
                style={{ width: TIMELINE_LABEL_WIDTH }}
              >
                <p className="text-xs tracking-[0.24em] text-stone-500 uppercase">Books</p>
              </div>
              <div
                className="grid shrink-0"
                style={{ gridTemplateColumns: `repeat(${weeks.length}, ${WEEK_CELL_WIDTH}px)` }}
              >
                {weeks.map((week) => (
                  <div
                    key={week}
                    className="border-r border-stone-200/80 px-2 py-2.5 text-center text-[11px] tracking-[0.12em] text-stone-500"
                  >
                    {formatWeekLabel(week)}
                  </div>
                ))}
              </div>
            </div>

            {rows.map((row) => (
              <div
                key={`${year}-${row.book.id}`}
                className="flex border-b border-stone-200/80 last:border-b-0"
              >
                <div
                  className="sticky left-0 z-40 flex shrink-0 items-center border-r border-stone-200 bg-[#fbf8f1] px-5 py-1.5 shadow-[8px_0_18px_rgba(251,248,241,0.9)]"
                  style={{ width: TIMELINE_LABEL_WIDTH }}
                >
                  <div
                    className="relative z-40 w-full"
                    onMouseEnter={(event) => openHoveredCard(event, row.book, row)}
                    onMouseLeave={() => closeHoveredCard(row.book.id)}
                  >
                    <p className="truncate text-sm leading-5 text-stone-900">{row.book.title}</p>
                  </div>
                </div>

                <div
                  className="relative z-0 grid shrink-0"
                  style={{ gridTemplateColumns: `repeat(${weeks.length}, ${WEEK_CELL_WIDTH}px)` }}
                >
                  {weeks.map((week) => (
                    <div
                      key={`${row.book.id}-${week}`}
                      className="h-[2.55rem] border-r border-stone-200/70 bg-white/5"
                    />
                  ))}

                  <div
                    className="pointer-events-none absolute top-1/2 z-10 h-5 -translate-y-1/2 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                    style={{
                      left: row.startWeekOffset * WEEK_CELL_WIDTH + 5,
                      width: row.spanWeeks * WEEK_CELL_WIDTH - 10,
                      backgroundColor: row.book.coverColor,
                      borderRadius: buildBarRadius(row),
                    }}
                  />
                </div>
              </div>
            ))}

            {rows.length === 0 ? (
              <div className="flex min-h-[14rem] items-center justify-center px-6 py-10 text-center text-sm leading-7 text-stone-500">
                这一年没有满足展示条件的阅读记录。你可以切换到其他年份继续查看。
              </div>
            ) : null}
          </div>
        </div>
        </div>

        {hoveredCard && typeof document !== 'undefined'
          ? createPortal(
              <TimelineCard
                book={hoveredCard.book}
                today={today}
                top={hoveredCard.top}
                left={hoveredCard.left}
              />,
              document.body,
            )
          : null}

        <div className="border-t border-dashed border-stone-200 px-5 py-4 text-sm leading-6 text-stone-500">
          在读超过 180 天且未读完的书，判定为弃读并隐藏。当前年份共隐藏 {hiddenAbandonedCount} 本。跨年阅读仅截取当前年份内的时间段。
        </div>
      </div>
    </section>
  )
}
