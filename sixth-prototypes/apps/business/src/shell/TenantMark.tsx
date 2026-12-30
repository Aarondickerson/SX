import type { BrandConfig } from '../data/types';

/** White-label by default: the workspace shows the tenant's mark in its own accent, never a forced Sixth logo. */
export function TenantMark({ brand }: { brand: BrandConfig }) {
  return (
    <span
      role="img"
      aria-label={brand.name}
      className="inline-flex h-9 w-9 items-center justify-center rounded-input bg-accent-solid font-display text-[12px] font-bold tracking-[0.02em] text-accent-on"
    >
      {brand.short}
    </span>
  );
}
