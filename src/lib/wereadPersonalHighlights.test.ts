import { describe, expect, it, vi } from 'vitest'

import { loadPersonalHighlights } from './wereadPersonalHighlights'

describe('loadPersonalHighlights', () => {
  it('collects personal highlights from top notebook books and filters invalid quotes', async () => {
    const result = await loadPersonalHighlights({
      fetchNotebookBooks: vi.fn().mockResolvedValue([
        {
          bookId: 'book-1',
          noteCount: 8,
          book: { title: '书一', author: '甲' },
        },
        {
          bookId: 'book-2',
          noteCount: 3,
          book: { title: '书二', author: '乙' },
        },
      ]),
      fetchBookmarkList: vi.fn(async (_apiKey, bookId) => {
        if (bookId === 'book-1') {
          return [
            { bookId, bookmarkId: 'a', markText: '这是一本真正值得慢慢读下去的书，因为每一次停顿都像重新推开一扇门。' },
            { bookId, bookmarkId: 'b', markText: '太短了' },
          ]
        }

        return [
          { bookId, bookmarkId: 'c', markText: '人真正难以面对的，不是变化，而是变化之后那个必须重新命名自己的自己。' },
        ]
      }),
    })

    expect(result).toHaveLength(2)
    expect(result.map((item) => item.title).sort()).toEqual(['书一', '书二'])
  })

  it('skips failed book requests and keeps usable highlights from other books', async () => {
    const result = await loadPersonalHighlights({
      fetchNotebookBooks: vi.fn().mockResolvedValue([
        {
          bookId: 'book-1',
          noteCount: 8,
          book: { title: '书一', author: '甲' },
        },
        {
          bookId: 'book-2',
          noteCount: 7,
          book: { title: '书二', author: '乙' },
        },
      ]),
      fetchBookmarkList: vi.fn(async (_apiKey, bookId) => {
        if (bookId === 'book-1') {
          throw new Error('boom')
        }

        return [
          { bookId, bookmarkId: 'c', markText: '如果一个人不能承受复杂性，他很快就会把世界简化成对自己有利的版本。' },
        ]
      }),
    })

    expect(result).toHaveLength(1)
    expect(result[0]).toMatchObject({ title: '书二', author: '乙' })
  })
})
