import { cn } from './cn';

/**
 * The Sixth mark: open-stroke "6" with a detached focus dot (founder G1
 * selection, Figma 347:290975, reconstructed in the brand guide 373:174).
 * Path geometry is copied from the Figma vectors and placed to match the
 * rendered Figma frame. PRELIMINARY: not trademark-cleared.
 */
export function SixthMark({ size = 28, title, className }: { size?: number; title?: string; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 150 150"
      fill="none"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={className}
    >
      <g transform="translate(29 40)">
        <path
          d="M6.63267 26.3801C10.6026 20.2228 16.0763 15.1788 22.537 11.7244C28.9977 8.27009 36.2322 6.51934 43.5575 6.63748C50.8827 6.75562 58.057 8.73877 64.403 12.3997C70.7489 16.0606 76.0571 21.2784 79.8264 27.5606C83.5958 33.8428 85.7018 40.9819 85.9457 48.3041C86.1895 55.6262 84.5632 62.8897 81.2203 69.4088C77.8773 75.9279 72.9281 81.4873 66.8398 85.5624C60.2224 89.3829 50.5315 92.725 43.2304 93.3303"
          stroke="rgb(var(--ink))"
          strokeWidth="13.2638"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g transform="translate(29 8)">
        <path
          d="M6.63367 59.6886C10.5585 47.7556 17.0437 36.8244 25.6353 27.66C34.2269 18.4956 44.7175 11.3194 56.3727 6.63364"
          stroke="rgb(var(--ink))"
          strokeWidth="13.2638"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <circle cx="52" cy="98" r="13.93" fill="rgb(var(--sixth-dot))" />
    </svg>
  );
}

/** Lowercase "sixth." wordmark; the period is the signature blue and never takes a tenant or brand-kit accent. */
export function SixthWordmark({ className }: { className?: string }) {
  return (
    <span className={cn('font-display font-semibold tracking-[-0.03em] text-ink', className)} aria-label="sixth">
      sixth<span style={{ color: 'rgb(var(--sixth-dot))' }} aria-hidden="true">.</span>
    </span>
  );
}

/** "Sixth" attribution for intelligence output (D04: always attributed, "Sixth" + dot). Uses the Sixth colour, never the tenant accent. */
export function SixthAttribution({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium text-[rgb(var(--sixth-dot))]', className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-[rgb(var(--sixth-dot))]" aria-hidden="true" />
      Sixth
    </span>
  );
}
