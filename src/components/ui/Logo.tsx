import { cn } from '@/lib/cn';
import { useBrand } from '@/lib/brand';

export function Logo({ size = 28, showText = true }: { size?: number; showText?: boolean }) {
  const { brand } = useBrand();
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex items-center justify-center rounded-lg bg-accent-solid font-logo text-white"
        style={{ width: size, height: size, fontSize: size * (brand.mark.length > 1 ? 0.4 : 0.52) }}
      >
        {brand.mark}
      </div>
      {showText && (
        <div className="font-display font-bold leading-none" style={{ fontSize: size * 0.46 }}>
          <span className="text-ink-pri">{brand.name}</span>
          <span className="text-accent"> {brand.accentWord}</span>
        </div>
      )}
    </div>
  );
}

export function PoweredBy({ className }: { className?: string }) {
  const { brandId } = useBrand();
  if (brandId === 'sx') return null; // SX is the platform itself
  return <div className={cn('eyebrow text-ink-ter', className)}>Powered by SX Core</div>;
}
