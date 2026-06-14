import type { RankingEntry } from '../../types/reading'
import { SectionHeading } from './SectionHeading'

interface RankingCardProps {
  title: string
  plainTitle: string
  description: string
  color: string
  entries: RankingEntry[]
  formatValue?: (value: number) => string
  highlightUnfinished?: boolean
}

interface ReadingRankingsSectionProps {
  stylePreference: RankingEntry[]
  highlightCount: RankingEntry[]
  readingTime: RankingEntry[]
  coldPalace: RankingEntry[]
}

const LABEL_WIDTH = 160
const TICK_COUNT = 5
const BAR_HEIGHT = 36

function computeNiceStep(rawMax: number): number {
  if (rawMax <= 0) return 1
  const rough = rawMax / TICK_COUNT
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)))
  const residual = rough / magnitude

  if (residual <= 1.5) return magnitude
  if (residual <= 3) return 2 * magnitude
  if (residual <= 7) return 5 * magnitude
  return 10 * magnitude
}

function formatDefault(value: number): string {
  return String(Math.round(value))
}

function formatHours(seconds: number): string {
  const hours = seconds / 3600
  if (hours >= 10) return `${Math.round(hours)}h`
  return `${hours.toFixed(1)}h`
}

function RankingCard({
  title,
  plainTitle,
  description,
  color,
  entries,
  formatValue,
  highlightUnfinished,
}: RankingCardProps) {
  const format = formatValue ?? formatDefault
  const maxValue = Math.max(...entries.map((entry) => entry.value), 1)
  const step = computeNiceStep(maxValue)
  const niceMax = Math.max(Math.ceil(maxValue / step) * step, step)
  const intervalCount = Math.round(niceMax / step)

  return (
    <article className="rounded-[1.75rem] border border-stone-200 bg-[linear-gradient(180deg,rgba(255,252,246,0.98),rgba(247,241,230,0.94))] p-5 shadow-[0_16px_42px_rgba(54,38,14,0.06)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl tracking-[-0.03em] text-stone-950">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-stone-500">{description}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xl tracking-[-0.03em] text-stone-300">{plainTitle}</p>
          <div className="mt-1 flex items-center justify-end gap-3">
            {highlightUnfinished ? (
              <p className="text-xs leading-5 text-rose-600">*红色表示至今尚未读完</p>
            ) : null}
            <span
              className="block h-3 w-3 rounded-full"
              style={{ backgroundColor: color }}
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-stone-200 bg-white/45 px-4 py-6 text-sm leading-7 text-stone-500">
          当前没有足够数据生成这组排行。
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-[1.25rem] border border-stone-200 bg-[linear-gradient(180deg,rgba(255,252,246,0.96),rgba(248,242,231,0.96))]">
          <div className="relative w-full">
            <div className="flex border-b border-stone-200 bg-[rgba(255,251,243,0.96)] backdrop-blur">
              <div
                className="shrink-0 border-r border-stone-200 bg-[#fbf8f1] px-4 py-2 text-left"
                style={{ width: LABEL_WIDTH }}
              >
                <p className="text-[11px] tracking-[0.16em] text-stone-400 uppercase">Name</p>
              </div>
              <div className="relative min-w-0 flex-1 py-2">
                {Array.from({ length: intervalCount }, (_, i) => (
                  <span
                    key={i}
                    className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[11px] tracking-[0.08em] text-stone-500"
                    style={{ left: `${((i + 1) / intervalCount) * 100}%` }}
                  >
                    {format(step * (i + 1))}
                  </span>
                ))}
              </div>
            </div>

            {entries.map((entry, index) => (
              <div
                key={entry.id}
                className="flex border-b border-stone-200/80 last:border-b-0"
              >
                <div
                  className="flex shrink-0 items-center border-r border-stone-200 bg-[#fbf8f1] px-4"
                  style={{ width: LABEL_WIDTH, minHeight: BAR_HEIGHT }}
                >
                  <p className={`truncate text-sm leading-5 ${highlightUnfinished && entry.unfinished ? 'text-red-700' : 'text-stone-900'}`}>
                    <span className="mr-2 text-[11px] tracking-[0.16em] text-stone-400">{`${index + 1}`.padStart(2, '0')}</span>
                    {entry.label}
                  </p>
                </div>

                <div
                  className="relative min-w-0 flex-1"
                  style={{ minHeight: BAR_HEIGHT }}
                >
                  <div className="pointer-events-none absolute inset-0 flex">
                    {Array.from({ length: intervalCount }, (_, i) => (
                      <div
                        key={i}
                        className="h-full border-r border-stone-200/70"
                        style={{ width: `${100 / intervalCount}%` }}
                      />
                    ))}
                  </div>
                  <div
                    className="pointer-events-none absolute top-1/2 z-10 h-5 -translate-y-1/2 rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                    style={{
                      width: `${Math.max(1, (entry.value / niceMax) * 100)}%`,
                      backgroundColor: color,
                    }}
                    aria-hidden="true"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

export function ReadingRankingsSection({
  stylePreference,
  highlightCount,
  readingTime,
  coldPalace,
}: ReadingRankingsSectionProps) {
  return (
    <section className="rounded-[2rem] border border-stone-300/70 bg-white/72 p-6 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-8">
      <SectionHeading
        eyebrow="Reading Rankings"
        title="回首"
        description="当时明月在，曾照彩云归。"
        plainTitle="阅读排行榜"
      />

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <RankingCard
          title="相契"
          plainTitle="风格偏好"
          description="我见青山多妩媚，料青山见我应如是。"
          color="#7B5B3E"
          entries={stylePreference}
        />
        <RankingCard
          title="朱批"
          plainTitle="划线条数"
          description="酒逢知己千杯少，话不投机半句多。"
          color="#486B56"
          entries={highlightCount}
        />
        <RankingCard
          title="流连"
          plainTitle="阅读时长"
          description="被酒莫惊春睡重，赌书消得泼茶香。当时只道是寻常。"
          color="#2F537F"
          entries={readingTime}
          formatValue={formatHours}
        />
        <RankingCard
          title="冷宫"
          plainTitle="阅读天数"
          description="和羞走，倚门回首，却把青梅嗅。"
          color="#A96247"
          entries={coldPalace}
          highlightUnfinished
        />
      </div>
    </section>
  )
}
