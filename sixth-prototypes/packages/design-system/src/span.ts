/** Grid span per tier: columns of 4 (container under 600 px), 8 (600–959 px) and 12 (960 px and wider). */
export interface Span {
  /** Columns of 4 (container under 600 px). */
  sm?: number;
  /** Columns of 8 (600–959 px). */
  md?: number;
  /** Columns of 12 (960 px and wider). */
  lg?: number;
}

export const SPAN_COLUMNS: Required<Span> = { sm: 4, md: 8, lg: 12 };

const clamp = (n: number | undefined, max: number, fallback: number) => Math.max(1, Math.min(max, Math.round(n ?? fallback)));

/** Resolves a span to whole columns, never wider than the tier's column count. An omitted md follows lg; an omitted sm is full width. */
export function resolveSpan(span: Span = {}): Required<Span> {
  const lg = clamp(span.lg, 12, 12);
  const md = clamp(span.md, 8, Math.ceil((lg / 12) * 8));
  const sm = clamp(span.sm, 4, 4);
  return { sm, md, lg };
}
