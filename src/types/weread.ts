export interface WereadShelfBook {
  bookId: string
  title: string
  author: string
  cover?: string
  updateTime?: number
  finishReading?: number
  readUpdateTime?: number
  secret?: number
  category?: string
}

export interface WereadShelfSyncResponse {
  books: WereadShelfBook[]
}

export interface WereadProgressBook {
  progress?: number
  isStartReading?: number
  startReadingTime?: number
  updateTime?: number
  finishTime?: number
  readingTime?: number
  recordReadingTime?: number
  chapterUid?: number
  chapterOffset?: number
}

export interface WereadBookProgressResponse {
  bookId: string
  book?: WereadProgressBook
  timestamp?: number
  errcode?: number
  errmsg?: string
}

export interface WereadNotebookItem {
  bookId: string
  reviewCount?: number
  noteCount?: number
  bookmarkCount?: number
  readingProgress?: number
  markedStatus?: number
  sort?: number
  book?: {
    title?: string
    author?: string
    cover?: string
  }
}

export interface WereadNotebooksResponse {
  totalBookCount?: number
  totalNoteCount?: number
  hasMore?: number
  books?: WereadNotebookItem[]
  synckey?: number
}

export interface WereadReadDataDetailResponse {
  readTimes?: Record<string, number>
}

export interface WereadRecommendBook {
  bookId: string
  title: string
  author: string
  cover?: string
  category?: string
  intro?: string
  type?: number
  payType?: number
  price?: number
}

export interface WereadRecommendResponse {
  books?: WereadRecommendBook[]
}

export interface WereadBestBookmarkItem {
  bookId: string
  bookmarkId?: string
  chapterUid?: number
  range?: string
  markText?: string
  totalCount?: number
}

export interface WereadBestBookmarksResponse {
  totalCount?: number
  items?: WereadBestBookmarkItem[]
}

export interface WereadBookmarkItem {
  bookId: string
  chapterIdx?: number
  chapterUid?: number
  markText?: string
  range?: string
  bookmarkId?: string
  type?: number
  createTime?: number
}

export interface WereadBookmarkListResponse {
  updated?: WereadBookmarkItem[]
  removed?: unknown[]
  chapters?: unknown[]
  book?: unknown
  synckey?: number
}
