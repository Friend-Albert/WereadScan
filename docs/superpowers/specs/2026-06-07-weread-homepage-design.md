# WeRead Homepage Design

## Context

This project is a pure frontend WeChat Reading visualization app for a single real user first.

The homepage should be simple, visually refined, and centered around reading behavior rather than a generic dashboard aesthetic.

The first design priority is the top half of the homepage.

## Goal

Build a homepage whose primary story is:

`What books are you reading in parallel across the last three years?`

The homepage should open with a strong, legible timeline system, then transition into an archival view for older reading history.

## Non-Goals

- Do not design the homepage as a dense BI dashboard.
- Do not model interrupted reading segments unless the API later supports reliable per-book reading history.
- Do not visualize "added to shelf" time as a separate timeline segment unless a real source field is later confirmed.
- Do not show abandoned books directly in the main timeline.

## Information Architecture

The top half of the homepage contains two stacked modules:

1. `Recent Reading Timeline`
2. `Historical Reading Archive`

These modules should feel related, but they must use different visual grammars.

- The top module is analytical.
- The bottom module is archival.

## Module 1: Recent Reading Timeline

### Purpose

Show what the user has been reading in parallel across the last three years.

This module is the first visual block on the homepage and the dominant narrative element.

### Core Semantics

- Time range: recent three years, ending at today
- `x` axis: time
- `y` axis: books
- Book ordering: by reading start time, from newer to older
- Each book renders as one continuous reading interval only
- No attempt is made to infer stop/start gaps inside a book's reading life

### Time Grid

- One grid cell equals `1 week`
- Grid cell width is visually consistent and mostly fixed
- The total number of columns expands naturally with the data range
- The visible chart area uses a fixed viewport
- Horizontal scrolling is allowed
- Vertical scrolling is allowed when the book count exceeds the fixed viewport height
- The default initial scroll position should bias toward the most recent time on the right side

### Book Rendering

- Each book uses a horizontal block with visible thickness, not a thin line
- The block represents the actual reading interval
- The block ends when the book is completed
- Default label: book title only
- Hover reveals richer content such as:
  - cover
  - title
  - author
  - reading start date
  - reading end date or "reading until today"
  - reading duration summary

### Abandoned Book Rule

Books should be excluded from the recent timeline when:

- the book is not finished
- and the active reading duration has exceeded `180 days`

These books are treated as abandoned for homepage display purposes.

The timeline should not show them directly.

Instead, a restrained footnote should appear below the timeline:

- explain the rule
- state how many books were hidden by this rule

Example copy direction:

`Books still unfinished after 180 days are treated as abandoned and hidden from this view. 4 books were excluded.`

### Visual Direction

- medium whitespace
- high legibility
- fixed-frame reading surface
- refined analytical tone, not enterprise reporting

The visual should feel like a reading instrument rather than a financial chart.

## Module 2: Historical Reading Archive

### Purpose

Show reading history older than three years without competing with the recent analytical timeline.

This module acts as a reading archive, not a second timeline.

### Structure

- Data scope: books older than the recent three-year range
- Organization unit: year
- Each year renders as a collapsible section
- Default state: collapsed
- Expanding a year reveals a grid or row-based archive of book cards

### Book Card Model

Each book card shows:

- book cover thumbnail
- book title
- reading start date
- reading end date

Inside each year, books are ordered by reading start time from newer to older.

### Layout Behavior

- Multiple cards can appear in one row
- The experience should feel like browsing an archive shelf or cabinet
- This module should not reuse the visual language of the recent timeline grid

### Visual Direction

- warmer
- softer
- slightly more tactile than the top module
- still restrained, but less analytical

The historical archive should feel like documented memory, not live activity.

## Relationship Between The Two Modules

The top and bottom modules should deliberately contrast:

- `Recent Reading Timeline`: active, analytical, comparative
- `Historical Reading Archive`: passive, archival, reflective

This contrast is important because the user wants the homepage to first explain current parallel reading behavior, then fall back into long-term memory.

## Data Interpretation Rules

### Rules We Will Use

- A recent book appears only if it can be represented as one valid reading interval
- Books are sorted by reading start time descending
- Historical items are grouped by year and sorted descending within each group
- One week equals one visible timeline cell
- Hidden abandoned books contribute only to the footnote count

### Rules We Will Not Invent

- No inferred shelf-added segment
- No inferred interruptions inside one book's reading life
- No guessed restart points
- No multi-segment reading bars without a reliable source

## Interaction Design

### Recent Timeline

- horizontal scroll
- vertical scroll
- hover tooltip/card
- sticky or stable axis labels should be considered during implementation

### Historical Archive

- click to expand or collapse a year
- expanded year reveals book cards inline
- no need for hover-first interaction as the cards already show their core information

## Responsive Direction

### Desktop

- recent timeline uses a fixed framed viewport with both scroll directions available as needed
- historical archive shows multiple book cards per row

### Tablet

- preserve the timeline viewport idea
- reduce visible card density in archive rows

### Mobile

- the recent timeline remains horizontally scrollable
- the book list on the `y` axis may need a tighter row height
- historical book cards collapse to fewer columns, potentially one or two per row

The recent timeline must remain readable on mobile without flattening into a completely different visualization.

## Visual System Direction

The homepage should stay aligned with the product direction already chosen:

- pure frontend
- simple stack
- elegant, minimal, and calm

Recommended visual characteristics:

- warm paper-like background tones
- ink-blue or muted mineral accents
- moderate contrast
- no purple gradient dashboard language
- serif-forward or editorial-feeling typography for headings
- clean sans-serif support text

## Implementation Notes

The current design is intentionally scoped to the homepage top section only.

This is enough to proceed into implementation planning for:

- layout shell
- recent timeline viewport
- weekly time grid logic
- abandoned-book filtering
- historical yearly archive with collapsible sections

Search, book detail, recommendation, and public highlights can remain outside this first homepage plan.

## Risks

### Data Precision Risk

The current API exploration does not confirm a reliable "added to shelf" timestamp.

Result:

- the homepage must not visualize a shelf-added segment

### Reading Interruption Risk

The current API set does not reliably support per-book daily reading history.

Result:

- the homepage must use one reading segment per book

### Density Risk

A three-year weekly grid can become visually dense.

Result:

- fixed viewport and scroll-based exploration are part of the design, not a fallback

## Design Decision Summary

- Homepage top section starts with the recent reading timeline
- Timeline range is three years ending today
- One cell equals one week
- Grid lives inside a fixed viewport with horizontal and vertical scroll
- Books are ordered by reading start time from newer to older
- Each book shows one continuous reading interval
- Default label is title only
- Hover reveals richer details
- Abandoned unfinished books older than 180 days are hidden
- Hidden count and rule are explained below the module
- Older history is shown in a second module
- Older history is grouped by year
- Each year is collapsed by default
- Expanded years reveal book cards, not timelines
- Historical book cards show cover, title, and reading start/end dates

## Next Step

Write an implementation plan for the homepage top section using this design as the source of truth.
