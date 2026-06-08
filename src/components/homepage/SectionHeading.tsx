interface SectionHeadingProps {
  eyebrow: string
  title: string
  description: string
  align?: 'left' | 'between'
  meta?: string
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  meta,
}: SectionHeadingProps) {
  return (
    <div
      className={
        align === 'between'
          ? 'flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'
          : 'flex flex-col gap-3'
      }
    >
      <div className="max-w-3xl">
        <p className="text-[11px] tracking-[0.28em] text-stone-500 uppercase">{eyebrow}</p>
        <h2 className="mt-3 text-3xl leading-tight tracking-[-0.04em] text-stone-950 sm:text-4xl">
          {title}
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-stone-600 sm:text-base">
          {description}
        </p>
      </div>
      {meta ? <p className="text-sm text-stone-500">{meta}</p> : null}
    </div>
  )
}
