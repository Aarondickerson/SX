import { useState } from 'react';
import { Icon } from '@/components/icons';
import { BRANDS, useBrand, type BrandId } from '@/lib/brand';
import { cn } from '@/lib/cn';

export function BrandSwitcher() {
  const { brand, brandId, setBrand } = useBrand();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-2 rounded-[10px] border border-line bg-surface px-2.5 text-ink-pri transition-colors hover:bg-elev"
        title="Switch brand / skin"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded bg-accent-solid font-logo text-[10px] text-white">
          {brand.mark}
        </span>
        <span className="hidden text-sm font-medium sm:inline">{brand.product}</span>
        <Icon.chevDown size={14} className="text-ink-sec" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-50 mt-2 w-64 animate-fade-in rounded-xl border border-line bg-elev p-1.5 shadow-pop">
            <div className="eyebrow px-2.5 py-1.5">Brand / white-label skin</div>
            {(Object.keys(BRANDS) as BrandId[]).map((id) => {
              const b = BRANDS[id];
              return (
                <button
                  key={id}
                  onClick={() => {
                    setBrand(id);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-surface',
                  )}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent-solid font-logo text-xs text-white">
                    {b.mark}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink-pri">{b.product}</span>
                    <span className="block text-xs text-ink-ter">
                      {id === 'sx' ? 'Chalk + Carbon · light' : 'Dark plum'}
                    </span>
                  </span>
                  {brandId === id && <Icon.check size={16} className="text-accent" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
