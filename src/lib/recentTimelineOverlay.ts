const WEEK_CELL_WIDTH = 68

export interface YearSegment {
  year: number
  startIndex: number
  span: number
  tint: string
}

export interface YearOverlayLabel {
  year: number
  x: number
  align: 'center' | 'left' | 'right'
}

const YEAR_TINTS = [
  'rgba(27,54,93,0.12)',
  'rgba(181,155,102,0.14)',
  'rgba(125,139,112,0.14)',
  'rgba(164,93,79,0.14)',
]

function getYear(value: string) {
  return Number(value.slice(0, 4))
}

export function buildYearSegments(weeks: string[]): YearSegment[] {
  return weeks.reduce<YearSegment[]>((segments, week, index) => {
    const year = getYear(week)
    const previous = segments.at(-1)

    if (!previous || previous.year !== year) {
      segments.push({
        year,
        startIndex: index,
        span: 1,
        tint: YEAR_TINTS[segments.length % YEAR_TINTS.length],
      })
      return segments
    }

    previous.span += 1
    return segments
  }, [])
}

export function getSegmentViewportBounds(segment: YearSegment, scrollLeft: number) {
  return {
    left: segment.startIndex * WEEK_CELL_WIDTH - scrollLeft,
    width: segment.span * WEEK_CELL_WIDTH,
  }
}

export function computeYearOverlayLabels(
  segments: YearSegment[],
  scrollLeft: number,
  viewportWidth: number,
): YearOverlayLabel[] {
  if (viewportWidth <= 0 || segments.length === 0) {
    return []
  }

  const centerX = viewportWidth / 2
  const boundaryThreshold = 132

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index]
    const left = segment.startIndex * WEEK_CELL_WIDTH - scrollLeft
    const right = left + segment.span * WEEK_CELL_WIDTH

    if (centerX < left || centerX > right) {
      continue
    }

    const next = segments[index + 1]

    if (next && right - centerX < boundaryThreshold) {
      return [
        {
          year: segment.year,
          x: right - 18,
          align: 'right',
        },
        {
          year: next.year,
          x: right + 18,
          align: 'left',
        },
      ]
    }

    return [
      {
        year: segment.year,
        x: centerX,
        align: 'center',
      },
    ]
  }

  const fallback = segments.at(-1)

  return fallback
    ? [
        {
          year: fallback.year,
          x: centerX,
          align: 'center',
        },
      ]
    : []
}

export function getYearBoundaryPositions(
  segments: YearSegment[],
  scrollLeft: number,
  viewportWidth: number,
) {
  return segments
    .slice(1)
    .map((segment) => segment.startIndex * WEEK_CELL_WIDTH - scrollLeft)
    .filter((position) => position >= 0 && position <= viewportWidth)
}
