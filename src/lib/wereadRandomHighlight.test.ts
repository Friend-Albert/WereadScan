import { describe, expect, it, vi } from 'vitest'

import { createRandomHighlightSession, sanitizeHighlightQuote } from './wereadRandomHighlight'

describe('sanitizeHighlightQuote', () => {
  it('accepts quotes inside the configured length range', () => {
    expect(sanitizeHighlightQuote('历史真正迷人的地方，在于每次回望都像重新认识自己。')).toBe(
      '历史真正迷人的地方，在于每次回望都像重新认识自己。',
    )
  })

  it('rejects quotes that are too short, too long, or look like headings', () => {
    expect(sanitizeHighlightQuote('太短了')).toBeNull()
    expect(sanitizeHighlightQuote('第十二章 晚清的财政崩坏与帝国困局')).toBeNull()
    expect(sanitizeHighlightQuote(`这是一句${'非常'.repeat(40)}长的话。`)).toBeNull()
  })
})

describe('createRandomHighlightSession', () => {
  it('skips books without valid quotes and returns the next available book', async () => {
    const fetchRecommendedBooks = vi.fn().mockResolvedValue([
      { bookId: 'book-1', title: '无效书', author: '甲' },
      { bookId: 'book-2', title: '有效书', author: '乙' },
    ])
    const fetchBestBookmarks = vi.fn(async (_apiKey: string | undefined, bookId: string) => {
      if (bookId === 'book-1') {
        return [{ bookId, markText: '太短了' }]
      }

      return [{ bookId, markText: '一个制度真正稳固，不在于它没有裂缝，而在于裂缝出现时仍有人愿意修补。' }]
    })

    const session = createRandomHighlightSession({
      fetchRecommendedBooks,
      fetchBestBookmarks,
      random: () => 0.999,
    })

    await expect(session.next()).resolves.toMatchObject({
      kind: 'quote',
      entry: {
        bookId: 'book-2',
        title: '有效书',
        author: '乙',
      },
    })
  })

  it('skips failed highlight requests and keeps trying the next book', async () => {
    const fetchRecommendedBooks = vi.fn().mockResolvedValue([
      { bookId: 'book-1', title: '失败书', author: '甲' },
      { bookId: 'book-2', title: '成功书', author: '乙' },
    ])
    const fetchBestBookmarks = vi.fn(async (_apiKey: string | undefined, bookId: string) => {
      if (bookId === 'book-1') {
        throw new Error('boom')
      }

      return [{ bookId, markText: '真正重要的，不是你站在谁那边，而是你能不能看清自己为什么站过去。' }]
    })

    const session = createRandomHighlightSession({
      fetchRecommendedBooks,
      fetchBestBookmarks,
      random: () => 0,
    })

    await expect(session.next()).resolves.toMatchObject({
      kind: 'quote',
      entry: {
        bookId: 'book-2',
      },
    })
  })

  it('prefers switching to a different book on refresh', async () => {
    const fetchRecommendedBooks = vi.fn().mockResolvedValue([
      { bookId: 'book-1', title: '第一本', author: '甲' },
      { bookId: 'book-2', title: '第二本', author: '乙' },
    ])
    const fetchBestBookmarks = vi.fn(async (_apiKey: string | undefined, bookId: string) => {
      if (bookId === 'book-1') {
        return [{ bookId, markText: '历史总在重复，不是因为它喜欢旧事，而是因为人总在相似的欲望里徘徊。' }]
      }

      return [{ bookId, markText: '人们以为自己是在选择道路，其实更常见的是道路在慢慢暴露人的底色。' }]
    })

    const session = createRandomHighlightSession({
      fetchRecommendedBooks,
      fetchBestBookmarks,
      random: () => 0,
    })

    const first = await session.next()
    const second = await session.next()

    expect(first).toMatchObject({ kind: 'quote' })
    expect(second).toMatchObject({ kind: 'quote' })
    if (first.kind === 'quote' && second.kind === 'quote') {
      expect(second.entry.bookId).not.toBe(first.entry.bookId)
    }
  })

  it('returns an empty result when the whole pool has no usable quotes', async () => {
    const session = createRandomHighlightSession({
      fetchRecommendedBooks: vi.fn().mockResolvedValue([
        { bookId: 'book-1', title: '无句', author: '甲' },
      ]),
      fetchBestBookmarks: vi.fn().mockResolvedValue([
        { bookId: 'book-1', markText: '太短了' },
      ]),
      random: () => 0,
    })

    await expect(session.next()).resolves.toEqual({
      kind: 'empty',
      message: '这一轮没有找到适合展示的句子，换个时刻再来看看。',
    })
  })
})
