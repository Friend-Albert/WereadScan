import type { QuarterlyTasteShiftCategory, QuarterlyTasteShiftRow } from '../../types/reading'
import { SectionHeading } from './SectionHeading'

const COLUMN_WIDTH = 156
const HEADER_HEIGHT = 46
const NODE_WIDTH = 132
const NODE_HEIGHT = 44
const ROW_GAP = 16
const ROW_COUNT = 3

const CATEGORY_COLORS: Record<string, string> = {
  历史: '#7B5B3E',
  文学: '#486B56',
  经济理财: '#2F537F',
  个人成长: '#A96247',
  政治军事: '#87554D',
  社会文化: '#5F6D7A',
  科学技术: '#4C6E5C',
  心理: '#6D5F86',
  未分类: '#7C7568',
}

function formatHours(seconds: number) {
  const hours = seconds / 3600
  return hours >= 10 ? `${Math.round(hours)}h` : `${hours.toFixed(1)}h`
}

function getCategoryColor(label: string) {
  return CATEGORY_COLORS[label] ?? '#7C7568'
}

function getNodeFill(label: string, slotIndex: number) {
  const color = getCategoryColor(label)

  if (slotIndex === 0) return `${color}`
  if (slotIndex === 1) return `${color}CC`
  return `${color}99`
}

function getTopThreeCategories(quarter: QuarterlyTasteShiftRow): QuarterlyTasteShiftCategory[] {
  return quarter.categories.slice(0, 3)
}

interface RenderNode {
  quarterKey: string
  quarterLabel: string
  category: QuarterlyTasteShiftCategory
  slotIndex: number
  quarterIndex: number
  x: number
  y: number
}

interface QuarterlyTasteShiftSectionProps {
  quarters: QuarterlyTasteShiftRow[]
}

export function QuarterlyTasteShiftSection({ quarters }: QuarterlyTasteShiftSectionProps) {
  if (quarters.length === 0) {
    return (
      <section className="rounded-[2rem] border border-stone-300/70 bg-white/72 p-6 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-8">
        <SectionHeading
          eyebrow="Taste Shift"
          title="流转"
          description="等闲变却故人心，却道故人心易变。"
          plainTitle="季度口味迁移"
        />
        <div className="mt-8 rounded-[1.5rem] border border-dashed border-stone-200 bg-[rgba(255,251,243,0.82)] px-5 py-8 text-sm leading-7 text-stone-500">
          当前没有足够的书籍样本，暂时看不出季度层的口味变化。
        </div>
      </section>
    )
  }

  const sortedQuarters = [...quarters].sort((left, right) => left.quarterKey.localeCompare(right.quarterKey))
  const chartWidth = sortedQuarters.length * COLUMN_WIDTH
  const nodeAreaHeight = ROW_COUNT * NODE_HEIGHT + (ROW_COUNT - 1) * ROW_GAP
  const chartHeight = HEADER_HEIGHT + nodeAreaHeight

  const renderNodes: RenderNode[] = sortedQuarters.flatMap((quarter, quarterIndex) => {
    const topThree = getTopThreeCategories(quarter)

    return topThree.map((category, slotIndex) => ({
      quarterKey: quarter.quarterKey,
      quarterLabel: quarter.label,
      category,
      slotIndex,
      quarterIndex,
      x: quarterIndex * COLUMN_WIDTH + (COLUMN_WIDTH - NODE_WIDTH) / 2,
      y: HEADER_HEIGHT + slotIndex * (NODE_HEIGHT + ROW_GAP),
    }))
  })

  const links = new Map<string, RenderNode[]>()

  for (const node of renderNodes) {
    const bucket = links.get(node.category.label) ?? []
    bucket.push(node)
    links.set(node.category.label, bucket)
  }

  return (
    <section className="rounded-[2rem] border border-stone-300/70 bg-white/72 p-6 shadow-[0_24px_70px_rgba(54,38,14,0.08)] backdrop-blur sm:p-8">
      <SectionHeading
        eyebrow="Taste Shift"
        title="流转"
        description="等闲变却故人心，却道故人心易变。"
        plainTitle="季度口味迁移"
      />

      <div className="mt-8 rounded-[1.5rem] border border-stone-200 bg-[linear-gradient(180deg,rgba(255,252,246,0.98),rgba(247,241,230,0.94))] p-5 shadow-[0_16px_42px_rgba(54,38,14,0.06)]">
        <div className="overflow-x-auto pb-2">
          <div style={{ width: `max(100%, ${chartWidth}px)` }}>
            <svg
              role="img"
              aria-label="季度口味迁移图"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="block h-auto w-full overflow-visible"
            >
              {sortedQuarters.map((quarter, quarterIndex) => (
                <g key={quarter.quarterKey}>
                  <text
                    x={quarterIndex * COLUMN_WIDTH + COLUMN_WIDTH / 2}
                    y={18}
                    textAnchor="middle"
                    className="fill-stone-700"
                    style={{ fontSize: 14, letterSpacing: '0.08em' }}
                  >
                    {quarter.label}
                  </text>
                  <text
                    x={quarterIndex * COLUMN_WIDTH + COLUMN_WIDTH / 2}
                    y={34}
                    textAnchor="middle"
                    className="fill-stone-400"
                    style={{ fontSize: 13 }}
                  >
                    {formatHours(quarter.totalReadingTimeSeconds)}
                  </text>
                </g>
              ))}

              {[...links.entries()].flatMap(([label, nodes]) =>
                nodes
                  .sort((left, right) => left.quarterIndex - right.quarterIndex)
                  .slice(1)
                  .map((node, index) => {
                    const previous = nodes[index]
                    const startX = previous.x + NODE_WIDTH
                    const startY = previous.y + NODE_HEIGHT / 2
                    const endX = node.x
                    const endY = node.y + NODE_HEIGHT / 2
                    const curve = Math.max((endX - startX) / 2, 18)

                    return (
                      <path
                        key={`${label}-${previous.quarterKey}-${node.quarterKey}`}
                        d={`M ${startX} ${startY} C ${startX + curve} ${startY}, ${endX - curve} ${endY}, ${endX} ${endY}`}
                        fill="none"
                        stroke={getCategoryColor(label)}
                        strokeOpacity="0.55"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    )
                  }),
              )}

              {renderNodes.map((node) => {
                const textY = node.y + NODE_HEIGHT / 2 + 5
                const label = `${node.category.label}-${formatHours(node.category.readingTimeSeconds)}`

                return (
                  <g key={`${node.quarterKey}-${node.category.id}`}>
                    <rect
                      x={node.x}
                      y={node.y}
                      rx="14"
                      ry="14"
                      width={NODE_WIDTH}
                      height={NODE_HEIGHT}
                      fill={getNodeFill(node.category.label, node.slotIndex)}
                    />
                    <rect
                      x={node.x}
                      y={node.y}
                      rx="14"
                      ry="14"
                      width={NODE_WIDTH}
                      height={NODE_HEIGHT}
                      fill="none"
                      stroke="rgba(255,255,255,0.65)"
                    />
                    <text
                      x={node.x + NODE_WIDTH / 2}
                      y={textY}
                      textAnchor="middle"
                      fill="white"
                      style={{ fontSize: 14, fontWeight: 600 }}
                    >
                      {label}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
          <p>每列只保留该季度阅读时长最高的 3 类。</p>
          <p>口径：按开始阅读时间归属季度，不代表日级真实阅读分布。</p>
        </div>
      </div>
    </section>
  )
}
