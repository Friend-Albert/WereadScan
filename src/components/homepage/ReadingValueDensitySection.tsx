import type { ReadingValueDensityPoint } from '../../types/reading'
import { SectionHeading } from './SectionHeading'

const CHART_WIDTH = 100
const CHART_HEIGHT = 100

const CATEGORY_COLORS: Record<string, string> = {
  历史: '#7B5B3E',
  文学: '#486B56',
  经济理财: '#2F537F',
  个人成长: '#A96247',
  政治军事: '#87554D',
  社会文化: '#5F6D7A',
  科学技术: '#4C6E5C',
  未分类: '#7C7568',
}

function formatHours(seconds: number) {
  const hours = seconds / 3600
  return hours >= 10 ? `${Math.round(hours)}h` : `${hours.toFixed(1)}h`
}

function getCategoryColor(categoryLabel: string) {
  return CATEGORY_COLORS[categoryLabel] ?? '#7C7568'
}

function formatProgress(progressPercent: number | null) {
  if (progressPercent === null) return '进度待补齐'
  return `进度 ${progressPercent}%`
}

interface ReadingValueDensitySectionProps {
  points: ReadingValueDensityPoint[]
}

export function ReadingValueDensitySection({ points }: ReadingValueDensitySectionProps) {
  if (points.length === 0) {
    return (
      <section className="rounded-[2rem] border border-stone-300/70 bg-white/72 p-6 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-8">
        <SectionHeading
          eyebrow="Reading Density"
          title="青梅与天降"
          description="金风玉露一相逢，便胜却人间无数。"
          plainTitle="阅读价值密度"
        />
        <div className="mt-8 rounded-[1.5rem] border border-dashed border-stone-200 bg-[rgba(255,251,243,0.82)] px-5 py-8 text-sm leading-7 text-stone-500">
          当前没有足够的阅读时长或划线数据，暂时无法绘制这张图。
        </div>
      </section>
    )
  }

  const maxX = Math.max(...points.map((point) => point.x), 1)
  const maxY = Math.max(...points.map((point) => point.y), 1)

  return (
    <section className="rounded-[2rem] border border-stone-300/70 bg-white/72 p-6 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-8">
      <SectionHeading
        eyebrow="Reading Density"
        title="青梅与天降"
        description="金风玉露一相逢，便胜却人间无数。"
        plainTitle="阅读价值密度"
        align="between"
        meta="X 轴 = 阅读时长，Y 轴 = 划线数"
      />

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(18rem,0.9fr)]">
        <div className="rounded-[1.5rem] border border-stone-200 bg-[linear-gradient(180deg,rgba(255,252,246,0.98),rgba(247,241,230,0.94))] p-5">
          <div className="relative h-[22rem] rounded-[1.25rem] border border-stone-200 bg-[linear-gradient(180deg,rgba(252,248,239,0.95),rgba(250,244,234,0.92))] p-5">
            <div className="pointer-events-none absolute inset-x-5 top-5 bottom-12">
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="absolute inset-x-0 border-t border-dashed border-stone-200"
                  style={{ top: `${(index / 3) * CHART_HEIGHT}%` }}
                />
              ))}
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="absolute inset-y-0 border-l border-dashed border-stone-200"
                  style={{ left: `${(index / 3) * CHART_WIDTH}%` }}
                />
              ))}
            </div>

            <div className="absolute inset-x-5 top-5 bottom-12">
              {points.map((point) => {
                const left = `${(point.x / maxX) * CHART_WIDTH}%`
                const bottom = `${(point.y / maxY) * CHART_HEIGHT}%`

                return (
                  <div
                    key={point.id}
                    className="group absolute -translate-x-1/2 translate-y-1/2"
                    style={{ left, bottom }}
                  >
                    <div
                      className="h-4 w-4 rounded-full border-2 border-white shadow-[0_10px_20px_rgba(36,23,8,0.16)] transition group-hover:scale-110"
                      style={{ backgroundColor: getCategoryColor(point.categoryLabel) }}
                    />
                    <div className="pointer-events-none absolute bottom-6 left-1/2 hidden w-52 -translate-x-1/2 rounded-2xl border border-stone-200 bg-white/95 p-3 text-left shadow-[0_18px_40px_rgba(36,23,8,0.14)] group-hover:block">
                      <p className="text-sm font-semibold text-stone-950">{point.label}</p>
                      <p className="mt-1 text-xs text-stone-500">{point.author}</p>
                      <dl className="mt-3 space-y-1 text-xs text-stone-600">
                        <div className="flex justify-between gap-3">
                          <dt>阅读时长</dt>
                          <dd>{formatHours(point.readingTimeSeconds)}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>划线数</dt>
                          <dd>{point.highlightCount}</dd>
                        </div>
                        <div className="flex justify-between gap-3">
                          <dt>当前状态</dt>
                          <dd>{formatProgress(point.progressPercent)}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="pointer-events-none absolute inset-x-5 bottom-4 flex items-center justify-between text-xs text-stone-500">
              <span>0h</span>
              <span>{formatHours(maxX)}</span>
            </div>
            <div className="pointer-events-none absolute top-5 bottom-12 left-2 flex flex-col justify-between text-xs text-stone-500">
              <span>{maxY}</span>
              <span>{Math.round(maxY / 2)}</span>
              <span>0</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[1.5rem] border border-stone-200 bg-[rgba(255,251,243,0.9)] p-5">
            <p className="text-[11px] tracking-[0.24em] text-stone-500 uppercase">Read It Fast</p>
            <div className="mt-4 space-y-2 text-sm leading-6 text-stone-600">
              <p>右上：投入重，也留下了更多线索。</p>
              <p>右下：读得久，但沉淀偏少。</p>
              <p>左上：短时间内高密度触发。</p>
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-stone-200 bg-[rgba(255,251,243,0.82)] p-5">
            <p className="text-[11px] tracking-[0.24em] text-stone-500 uppercase">Top Samples</p>
            <div className="mt-4 space-y-3">
              {points.slice(0, 4).map((point) => (
                <div key={point.id} className="flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-stone-900">{point.label}</p>
                    <p className="text-xs text-stone-500">
                      {point.categoryLabel} · {formatProgress(point.progressPercent)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right text-xs text-stone-500">
                    <p>{formatHours(point.readingTimeSeconds)}</p>
                    <p>{point.highlightCount} 条划线</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
