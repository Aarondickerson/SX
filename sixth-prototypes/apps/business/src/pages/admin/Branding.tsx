import { useEffect, useState } from 'react';
import { cn, Field, Input, PageHeader, SixthAttribution, Status } from '@px/design-system';
import { ACCENT_PRESETS, accentFor, customAccent, type AccentSet } from '../../data/config';
import type { AccentPreset } from '../../data/types';
import { editDraft } from '../../domain/actions';
import { useCan } from '../../hooks/access';
import { PendingChanges } from '../../components/PendingChanges';
import { useEditing } from './Configuration';
import { ReadingPage } from '../../components/Page';

const SURFACE = { light: { bg: '#F6F6F2', surface: '#FFFFFF', ink: '#1A1A1A', muted: '#5C5C5C', line: '#E2E2DC' }, dark: { bg: '#121214', surface: '#1B1B1E', ink: '#F2F2F0', muted: '#A3A3A3', line: '#2E2E33' } };
/** The Sixth mark colour for each preview card's own theme (tokens.css), not the page's theme. */
const SIXTH_DOT = { light: '29 78 216', dark: '111 168 255' };

function Preview({ theme, set, name, short }: { theme: 'light' | 'dark'; set: AccentSet; name: string; short: string }) {
  const sf = SURFACE[theme];
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-caption font-medium text-ink-strong">{theme === 'light' ? 'Light' : 'Dark'}</figcaption>
      <div className="rounded-card border p-4" style={{ background: sf.bg, borderColor: sf.line, color: sf.ink, ['--sixth-dot' as string]: SIXTH_DOT[theme] }}>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-micro font-bold" style={{ background: set.solid, color: '#FFFFFF' }}>
            {short}
          </span>
          <span className="text-body font-semibold">{name}</span>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-[8px] px-2 py-1.5 text-body font-medium" style={{ background: set.subtle, boxShadow: `inset 3px 0 0 ${set.accent}` }}>
          Today <span style={{ color: sf.muted }} className="text-caption font-normal">active nav</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="inline-flex h-9 items-center rounded-[8px] px-3 text-caption font-medium" style={{ background: set.solid, color: '#FFFFFF' }}>
            Create follow-up
          </span>
          <span className="text-caption font-medium underline underline-offset-2" style={{ color: set.accent }}>
            Open record
          </span>
        </div>
        <div className="mt-3 border-t pt-2 text-caption" style={{ borderColor: sf.line, color: sf.muted }}>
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
  const usingCustom = cfg.brand.accentPreset === 'custom';
  const applied = cfg.brand.customAccent;
  const appliedCheck = usingCustom && applied ? customAccent(applied) : null;
  const pick = (p: AccentPreset) => editDraft((c) => ({ ...c, brand: { ...c.brand, accentPreset: p, customAccent: p === 'custom' ? hex : c.brand.customAccent } }));

  return (
    <ReadingPage>
      <PageHeader title="Branding" description="Your workspace shows your name and colour. Sixth appears only as the attribution on its own suggestions." />
      <PendingChanges />

      <fieldset disabled={!canEdit} className="flex flex-col gap-4">
        <legend className="text-h3 text-ink">Accent colour</legend>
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
                className={cn('flex min-h-12 items-center gap-3 rounded-input border px-3 text-left text-body', on ? 'border-accent bg-accent-subtle font-medium' : 'border-line bg-surface hover:bg-elevated')}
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
              'flex min-h-12 items-center gap-3 rounded-input border px-3 text-left text-body disabled:cursor-not-allowed disabled:opacity-60',
              cfg.brand.accentPreset === 'custom' ? 'border-accent bg-accent-subtle font-medium' : 'border-line bg-surface hover:bg-elevated',
            )}
          >
            <span aria-hidden className="h-5 w-5 rounded-full border border-line" style={{ background: custom.ok ? hex : 'transparent' }} />
            Custom colour
          </button>
        </div>
        <Field
          label="Custom colour (hex)"
          hint="Checked in both themes: it must read as text on every surface and carry white labels."
          error={custom.ok ? undefined : "This colour can't be used. The checks below say why."}
        >
          {(p) => (
            <Input
              {...p}
              aria-describedby={[p['aria-describedby'], 'accent-checks'].filter(Boolean).join(' ')}
              className="max-w-48 font-mono"
              value={hex}
              onChange={(e) => {
                setHex(e.target.value);
                const next = customAccent(e.target.value);
                if (usingCustom && next.ok) editDraft((c) => ({ ...c, brand: { ...c.brand, customAccent: e.target.value } }));
              }}
            />
          )}
        </Field>
        <div id="accent-checks" role="status" className="flex flex-col gap-2 text-body">
          {custom.checks ? (
            (['light', 'dark'] as const).map((theme) => (
              <p key={theme} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <Status tone={custom.checks![theme].ok ? 'good' : 'bad'}>
                  {theme === 'light' ? 'Light mode' : 'Dark mode'}: {custom.checks![theme].ok ? 'passes' : 'fails'}
                </Status>
                <span className="text-ink-strong">{custom.checks![theme].detail}</span>
              </p>
            ))
          ) : (
            <p className="text-ink-strong">{custom.ok ? '' : custom.problems.join(' ')}</p>
          )}
          {!custom.ok &&
            custom.checks &&
            custom.problems
              .filter((x) => !x.startsWith('In light mode:') && x !== custom.checks!.dark.detail)
              .map((x) => (
                <p key={x} className="text-ink-strong">
                  {x}
                </p>
              ))}
          {!custom.ok && usingCustom && applied && applied.toLowerCase() !== hex.toLowerCase() && (
            <p className="text-ink-strong">Not applied: the workspace keeps {applied} until the new colour passes in both themes.</p>
          )}
        </div>
        {appliedCheck && !appliedCheck.ok && (
          <p role="alert" className="rounded-input border border-bad/40 bg-surface px-3 py-2 text-body text-ink">
            The saved custom colour {applied} no longer passes the contrast checks, so the workspace shows Sixth blue instead. Choose a preset or a colour that passes.
          </p>
        )}
      </fieldset>

      <section aria-labelledby="pv" className="flex flex-col gap-3">
        <h2 id="pv" className="text-h3 text-ink">
          Preview
        </h2>
        <p className="text-body text-muted">Shows the drafted brand. Use Preview above to see it across the whole app before committing.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Preview theme="light" set={sets.light} name={cfg.brand.name} short={cfg.brand.short} />
          <Preview theme="dark" set={sets.dark} name={cfg.brand.name} short={cfg.brand.short} />
        </div>
      </section>
    </ReadingPage>
  );
}
