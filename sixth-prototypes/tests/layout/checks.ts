import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page, TestInfo } from '@playwright/test';

/** SX-DS-01 §11 layout checks. Each returns plain violations; the spec decides how to fail. */

export const WIDTHS = [390, 768, 1024, 1440, 1920] as const;
export const HEIGHT: Record<number, number> = { 390: 844, 768: 1024, 1024: 768, 1440: 900, 1920: 1080 };

export interface Violation {
  check: 'overflow' | 'clipped' | 'control-height' | 'focus-visible';
  detail: string;
}

/** Set PX_LAYOUT_DENSITY=comfortable to project the matrix as if the app had adopted a DensityProvider. */
export const PROJECTED_DENSITY = process.env.PX_LAYOUT_DENSITY;

export const REPORT_FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'layout-report', PROJECTED_DENSITY ? `results-${PROJECTED_DENSITY}.jsonl` : 'results.jsonl');

/** The page, or any scroll container that should not scroll sideways, is wider than its box. */
export async function overflow(page: Page): Promise<Violation[]> {
  return page.evaluate(() => {
    const out: { check: 'overflow'; detail: string }[] = [];
    const doc = document.scrollingElement as HTMLElement;
    if (doc.scrollWidth > window.innerWidth + 1) out.push({ check: 'overflow', detail: `document is ${doc.scrollWidth}px wide in a ${window.innerWidth}px viewport` });
    const main = document.querySelector('main');
    if (main && main.scrollWidth > main.clientWidth + 1) out.push({ check: 'overflow', detail: `main scrolls sideways: ${main.scrollWidth}px content in ${main.clientWidth}px` });
    return out;
  });
}

/**
 * Visible content cut off: text boxes that overflow a hidden/clip parent
 * without an ellipsis, and elements that extend past the viewport's right edge
 * outside any horizontal scroll region.
 */
export async function clipped(page: Page): Promise<Violation[]> {
  return page.evaluate(() => {
    const out: { check: 'clipped'; detail: string }[] = [];
    const label = (el: Element) => {
      const t = (el.getAttribute('aria-label') || (el as HTMLElement).innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50);
      return `<${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}> “${t}”`;
    };
    const visible = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0;
    };
    const inScroller = (el: Element) => {
      for (let p = el.parentElement; p; p = p.parentElement) {
        const ox = getComputedStyle(p).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      return false;
    };
    const seen = new Set<string>();
    for (const el of Array.from(document.body.querySelectorAll('*'))) {
      if (!visible(el) || el.closest('[aria-hidden="true"], .sr-only, svg')) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (r.right > window.innerWidth + 1 && r.left < window.innerWidth && !inScroller(el) && cs.position !== 'fixed') {
        const k = 'off:' + label(el);
        if (!seen.has(k)) {
          seen.add(k);
          out.push({ check: 'clipped', detail: `${label(el)} runs ${Math.round(r.right - window.innerWidth)}px past the right edge` });
        }
      }
      const hasText = Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent!.trim().length > 0);
      if (hasText && (cs.overflowX === 'hidden' || cs.overflowX === 'clip') && cs.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2) {
        const k = 'clip:' + label(el);
        if (!seen.has(k)) {
          seen.add(k);
          out.push({ check: 'clipped', detail: `${label(el)} text is cut off (${el.scrollWidth}px in ${el.clientWidth}px, no ellipsis)` });
        }
      }
    }
    return out.slice(0, 25);
  });
}

/**
 * Interactive controls meet the target size: 44 px on touch widths (<768, D04),
 * 24 px everywhere (WCAG 2.2 AA 2.5.8). Inline links inside running text are
 * exempt, as WCAG allows.
 */
export async function controlHeights(page: Page): Promise<Violation[]> {
  return page.evaluate(() => {
    const touch = window.innerWidth < 768;
    const min = touch ? 44 : 24;
    const out: { check: 'control-height'; detail: string }[] = [];
    const sel = 'button, select, textarea, input:not([type=hidden]):not([type=checkbox]):not([type=radio]), [role=tab], [role=radio], [role=option], a[href]';
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
      if (el.closest('[aria-hidden="true"], .sr-only, [inert]')) continue;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (r.width < 2 || r.height < 2 || cs.visibility === 'hidden' || cs.display === 'none') continue;
      if (r.bottom < 0 || r.top > window.innerHeight * 3) continue;
      if (el.tagName === 'A' && cs.display === 'inline' && el.parentElement && /^(P|LI|SPAN|SMALL)$/.test(el.parentElement.tagName)) continue;
      const tooSmall = r.height < min - 0.5 || (touch && r.width < min - 0.5);
      if (tooSmall) {
        const t = (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
        out.push({ check: 'control-height', detail: `${el.tagName.toLowerCase()}${el.getAttribute('role') ? `[role=${el.getAttribute('role')}]` : ''} “${t}” is ${Math.round(r.width)}×${Math.round(r.height)}px (needs ${min}px)` });
      }
    }
    return out;
  });
}

/** Tabs through the first `steps` stops; each focused element must show an outline or ring. */
export async function focusVisible(page: Page, steps = 14): Promise<Violation[]> {
  const out: Violation[] = [];
  await page.locator('body').click({ position: { x: 1, y: 1 }, force: true }).catch(() => undefined);
  for (let i = 0; i < steps; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(() => {
      let el = document.activeElement as HTMLElement | null;
      while (el instanceof HTMLIFrameElement && el.contentDocument?.activeElement) el = el.contentDocument.activeElement as HTMLElement;
      if (!el || el.tagName === 'BODY') return null;
      const cs = (el.ownerDocument.defaultView ?? window).getComputedStyle(el);
      const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
      const ring = cs.boxShadow && cs.boxShadow !== 'none';
      const rect = el.getBoundingClientRect();
      const t = (el.getAttribute('aria-label') || el.innerText || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
      return { ok: outline || !!ring, name: `${el.tagName.toLowerCase()} “${t}”`, offscreen: rect.width < 2 || rect.height < 2 };
    });
    if (r && !r.ok && !r.offscreen) out.push({ check: 'focus-visible', detail: `${r.name} has no visible focus indicator` });
  }
  return out;
}

export async function runAll(page: Page): Promise<Violation[]> {
  return [...(await overflow(page)), ...(await clipped(page)), ...(await controlHeights(page)), ...(await focusVisible(page))];
}

export function record(info: TestInfo, row: { app: string; route: string; width: number; panel: string; nav: string; violations: Violation[] }) {
  mkdirSync(dirname(REPORT_FILE), { recursive: true });
  appendFileSync(REPORT_FILE, JSON.stringify({ ...row, test: info.title }) + '\n');
}
