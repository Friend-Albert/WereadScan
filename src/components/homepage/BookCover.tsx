import type { ReadingBook } from '../../types/reading'

interface BookCoverProps {
  book: ReadingBook
  className?: string
}

export function BookCover({ book, className }: BookCoverProps) {
  if (book.cover) {
    return <img src={book.cover} alt={`${book.title}封面`} className={className} />
  }

  return (
    <div
      className={className}
      style={{ backgroundColor: book.coverColor }}
    >
      {book.coverLabel}
    </div>
  )
}
