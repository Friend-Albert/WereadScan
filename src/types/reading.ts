export type ReadingStatus = 'finished' | 'reading'

export interface ReadingBook {
  id: string
  title: string
  author: string
  coverColor: string
  coverLabel: string
  cover?: string
  category?: string
  startedAt: string
  finishedAt?: string
  lastActivityAt?: string
  readingTimeSeconds?: number
  highlightCount?: number
  status: ReadingStatus
}

export interface TimelineRow {
  book: ReadingBook
  startWeekOffset: number
  spanWeeks: number
  displayStart: string
  displayEnd: string
  startsBeforeRange: boolean
  endsAfterRange: boolean
}

export interface RankingEntry {
  id: string
  label: string
  value: number
  unfinished?: boolean
}

export interface HeatmapCell {
  date: string
  dayOfWeek: number
  weekIndex: number
  seconds: number
}

export interface HeatmapMonthLabel {
  label: string
  weekIndex: number
}

export interface YearHeatmapData {
  year: number
  cells: HeatmapCell[]
  monthLabels: HeatmapMonthLabel[]
  totalSeconds: number
  activeDays: number
  longestStreak: number
}
