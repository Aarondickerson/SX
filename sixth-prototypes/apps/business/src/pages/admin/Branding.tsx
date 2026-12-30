import { useEffect, useState } from 'react';
import { Field, Input, SixthAttribution, cn } from '@px/design-system';
import { ACCENT_PRESETS, accentFor, customAccent, type AccentSet } from '../../data/config';
import type { AccentPreset } from '../../data/types';
import { editDraft } from '../../domain/actions';
import { useCan } from '../../hooks/access';
import { Page, PageHeader } from '../../components/Page';
import { PendingChanges } from '../../components/PendingChanges';
import { useEditing } from './Configuration';

const SURFACE = { light: { bg: '#F6F6F2', surface: '#FFFFFF', ink: '#1A1A1A', muted: '#5C5C5C', line: '#E2E2DC' }, dark: { bg: '#121214', surface: '#1B1B1E', ink: '#F2F2F0', muted: '#A3A3A3', line: '#2E2E33' } };
/** The Sixth mark colour for each preview card's own theme (tokens.css), not the page's theme. */
const SIXTH_DOT = { light: '29 78 216', dark: '111 168 255' };

function Preview({ theme, set, name, short }: { theme: 'light' | 'dark'; set: AccentSet; name: string; short: string }) {
  const sf = SURFACE[theme];
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-xs font-medium text-ink-strong">{theme === 'light' ? 'Light' : 'Dark'}</figcaption>
      <div className="rounded-card border p-4" style={{ background: sf.bg, borderColor: sf.line, color: sf.ink, ['--sixth-dot' as string]: SIXTH_DOT[theme] }}>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[11px] font-bold" style={{ background: set.solid, color: '#FFFFFF' }}>
            {short}
          </span>
          <span className="text-sm font-semibold">{name}</span>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-[8px] px-2 py-1.5 text-sm font-medium" style={{ background: set.subtle, boxShadow: `inset 3px 0 0 ${set.accent}` }}>
          Today <span style={{ color: sf.muted }} className="text-xs font-normal">active nav</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="inline-flex h-9 items-center rounded-[8px] px-3 text-[13px] font-medium" style={{ background: set.solid, color: '#FFFFFF' }}>
            Create follow-up
          </span>
          <span className="text-[13px] font-medium underline underline-offset-2" style={{ color: set.accent }}>
            Open record
          </span>
        </div>
        <div className="mt-3 border-t pt-2 text-xs" style={{ borderColor: sf.line, color: sf.muted }}>
          <SixthAttribution /> keeps its own mark in every theme.
        </div>
      </div>
    </figure>
  );
}

export function BrandingPage() {
  const cfg = useEditing();
  const canEdit = useCan('business.config.commit').allowed;
  const [hex, setHex] = useState(cfg.brand.customAccent ?? '#0E7490');
  useEffect(() => {
    if (cfg.brand.customAccent) setHex(cfg.brand.customAccent);
  }, [cfg.brand.customAccent]);
  const custom = customAccent(hex);
  const sets = accentFor(cfg);
  const pick = (p: AccentPreset) => editDraft((c) => ({ ...c, brand: { ...c.brand, accentPreset: p, customAccent: p === 'custom' ? hex : c.brand.customAccent } }));

  return (
    <Page width="narrow">
      <PageHeader title="Branding" description="Your workspace shows your name and colour. Sixth appears only as the attribution on its own suggestions." />
      <PendingChanges />

      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
        <legend className="text-[17px] font-semibold text-ink">Accent colour</legend>
        <div role="radiogroup" aria-label="Accent colour" className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(ACCENT_PRESETS) as Exclude<AccentPreset, 'custom'>[]).map((k) => {
            const on = cfg.brand.accentPreset === k;
            return (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => pick(k)}
                className={cn('flex min-h-12 items-center gap-3 rounded-input border px-3 text-left text-sm', on ? 'border-accent bg-accent-subtle font-medium' : 'border-line bg-surface hover:bg-elevated')}
              >
                <span aria-hidden className="h-5 w-5 rounded-full" style={{ background: ACCENT_PRESETS[k].light.solid }} />
                {ACCENT_PRESETS[k].label}
              </button>
            );
          })}
          <button
            type="button"
            role="radio"
            aria-checked={cfg.brand.accentPreset === 'custom'}
            disabled={!custom.ok}
            onClick={() => pick('custom')}
            className={cn(
              'flex min-h-12 items-center gap-3 rounded-input border px-3 text-left text-sm disabled:cursor-not-allowed disabled:opacity-60',
              cfg.brand.accentPreset === 'custom' ? 'border-accent bg-accent-subtle font-medium' : 'border-line bg-surface hover:bg-elevated',
            )}
          >
            <span aria-hidden className="h-5 w-5 rounded-full border border-line" style={{ background: custom.ok ? hex : 'transparent' }} />
            Custom colour
          </button>
        </div>
        <Field label="Custom colour (hex)" hint="Must read clearly as text and behind white labels in both themes." error={custom.ok ? undefined : custom.problems.join(' ')}>
          {(p) => (
            <Input
              {...p}
              className="max-w-[200px] font-mono"
              value={hex}
              onChange={(e) => {
                setHex(e.target.value);
                const next = customAccent(e.target.value);
                if (cfg.brand.accentPreset === 'custom' && next.ok) editDraft((c) => ({ ...c, brand: { ...c.brand, customAccent: e.target.value } }));
              }}
            />
          )}
        </Field>
      </fieldset>

      <section aria-labelledby="pv" className="flex flex-col gap-3">
        <h2 id="pv" className="text-[17px] font-semibold text-ink">
          Preview
        </h2>
        <p className="text-sm text-muted">Shows the drafted brand. Use Preview above to see it across the whole app before committing.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Preview theme="light" set={sets.light} name={cfg.brand.name} short={cfg.brand.short} />
          <Preview theme="dark" set={sets.dark} name={cfg.brand.name} short={cfg.brand.short} />
        </div>
      </section>
    </Page>
  );
}
