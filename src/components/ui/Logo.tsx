import { cn } from '@/lib/cn';

export function Logo({ size = 28, showText = true }: { size?: number; showText?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex items-center justify-center rounded-lg bg-plum font-logo text-white"
        style={{ width: size, height: size, fontSize: size * 0.52 }}
      >
        W
      </div>
      {showText && (
        <div className="font-display font-bold leading-none" style={{ fontSize: size * 0.46 }}>
          <span className="text-ink-pri">WFD</span>
          <span className="text-plum-bright"> Connect</span>
        </div>
      )}
    </div>
  );
}

export function PoweredBy({ className }: { className?: string }) {
  return (
    <div className={cn('eyebrow text-ink-ter', className)}>Powered by SX Core</div>
  );
}
