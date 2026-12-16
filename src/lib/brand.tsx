import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/**
 * Brand / skin layer. The same product shell renders under either brand —
 * demonstrating the white-label platform. WFD Connect = dark plum;
 * SX = the house brand in Chalk + Carbon (light).
 */

export type BrandId = 'wfd' | 'sx';

export interface Brand {
  id: BrandId;
  /** Monogram shown in the logo square. */
  mark: string;
  /** First (neutral) word of the wordmark. */
  name: string;
  /** Second (accent plum) word of the wordmark. */
  accentWord: string;
  /** Full product name. */
  product: string;
  tagline: string;
  /** <html> theme class. */
  themeClass: string;
  /**
   * AI assistant display name. Canonical default is "Sixth" across brands;
   * a tenant-specific name is supported only as an explicit white-label
   * exception (never auto-derived per tenant). Product-naming only — this does
   * not rename DB tables, API identifiers, the Intelligence architecture, or routes.
   */
  ai: string;
}

export const BRANDS: Record<BrandId, Brand> = {
  wfd: {
    id: 'wfd',
    mark: 'W',
    name: 'WFD',
    accentWord: 'Connect',
    product: 'WFD Connect',
    tagline: 'White-label front-office workspace for Woodlands Family Dental.',
    themeClass: 'theme-wfd',
    ai: 'Sixth',
  },
  sx: {
    id: 'sx',
    mark: 'SX',
    name: 'SX',
    accentWord: 'Core',
    product: 'SX Core',
    tagline: 'The business experience platform. One operating workspace for every front office.',
    themeClass: 'theme-sx',
    ai: 'Sixth',
  },
};

const BKEY = 'wfd-connect:brand:v1';

function readBrand(): BrandId {
  try {
    const v = localStorage.getItem(BKEY);
    if (v === 'wfd' || v === 'sx') return v;
  } catch {
    /* ignore */
  }
  return 'sx';
}

interface BrandCtx {
  brand: Brand;
  brandId: BrandId;
  setBrand: (id: BrandId) => void;
}

const Ctx = createContext<BrandCtx | null>(null);

export function applyBrandClass(id: BrandId) {
  const el = document.documentElement;
  el.classList.remove('theme-wfd', 'theme-sx');
  el.classList.add(BRANDS[id].themeClass);
}

export function BrandProvider({ children }: { children: ReactNode }) {
  const [brandId, setBrandId] = useState<BrandId>(readBrand);

  useEffect(() => {
    applyBrandClass(brandId);
    try {
      localStorage.setItem(BKEY, brandId);
    } catch {
      /* ignore */
    }
  }, [brandId]);

  const setBrand = useCallback((id: BrandId) => setBrandId(id), []);

  const value = useMemo(
    () => ({ brand: BRANDS[brandId], brandId, setBrand }),
    [brandId, setBrand],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useBrand() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useBrand must be used within BrandProvider');
  return ctx;
}
