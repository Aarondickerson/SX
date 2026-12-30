import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, cn, ConfirmDialog, Icon, Input, Page, PageHeader, PermissionNote, Segmented, Select, SixthWordmark, Status, useAnnouncer, Grid, GridItem } from '@px/design-system';
import { DEFAULT_KIT, FONT_LABEL, FONT_STACK, PRESETS, checkKit, kitCss, sameKit } from '../brand/brandkit';
import { isAdult, kitOf, setKitFor, usePersonal } from '../data/store';
import type { AiTone, BrandKit, FontChoice } from '../data/types';
import { greeting } from '@px/prototype-data';
import { useMe } from '../shell/PersonalShell';
import { decisions } from '../ui/Page';

const TONE_SAMPLE: Record<AiTone, string> = {
  calm: 'I found 6 dates in the newsletter. Have a look before I add them.',
  direct: '6 dates found. Review and apply.',
  warm: 'Good news — I spotted 6 dates in the newsletter. Want to check them with me before I add them?',
};

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
/** "c54619" and "#c54619" both mean #C54619. */
const normalizeHex = (v: string) => (/^#?[0-9a-f]{6}$/i.test(v) ? `#${v.replace('#', '').toUpperCase()}` : v);

/** Unsaved edits per member, kept while you visit other pages in this session. */
const drafts = new Map<string, BrandKit>();

function ColorField({ label, value, onChange, help, disabled }: { label: string; value: string; onChange: (v: string) => void; help: string; disabled?: boolean }) {
  const id = `kit-${label.toLowerCase()}`;
  const bad = !isHex(value);
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-caption font-medium text-ink-strong">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`${label} colour picker`} value={isHex(value) ? value : '#FFFFFF'} disabled={disabled} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-control w-12 shrink-0 cursor-pointer rounded-input border border-line bg-surface p-1" />
        <Input id={id} value={value} disabled={disabled} aria-invalid={bad || undefined} onChange={(e) => onChange(normalizeHex(e.target.value.trim()))} className={cn('min-w-0 flex-1 !px-2 font-mono text-caption', bad && 'border-bad')} aria-describedby={`${id}-help`} />
      </div>
      {bad ? (
        <p id={`${id}-help`} className="text-xs text-bad-text">
          Enter a hex colour like #1D4ED8.
        </p>
      ) : (
        <p id={`${id}-help`} className="text-xs text-muted">
          {help}
        </p>
      )}
    </div>
  );
}

/**
 * Governed brand kits (P04-D03, P05-D05): live preview, accessibility checks
 * that block saving, and status colours that a kit can never change.
 */
export function BrandKitPage() {
  const { announce } = useAnnouncer();
  const me = useMe();
  const saved = usePersonal((s) => kitOf(s, me.id));
  const mayEdit = isAdult(me);
  const [d, setD] = useState<BrandKit>(() => drafts.get(me.id) ?? saved);
  const [restored] = useState(() => drafts.has(me.id));
  const [confirmReset, setConfirmReset] = useState(false);
  const lastSaved = useRef(saved);
  useEffect(() => {
    if (sameKit(lastSaved.current, saved)) return;
    lastSaved.current = saved;
    setD(saved);
  }, [saved]);
  const check = useMemo(() => checkKit(d), [d]);
  const coloursValid = isHex(d.primary) && isHex(d.secondary) && isHex(d.accent);
  const dirty = !sameKit(d, saved);
  useEffect(() => {
    if (dirty) drafts.set(me.id, d);
    else drafts.delete(me.id);
  }, [d, dirty, me.id]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const set = (p: Partial<BrandKit>) => {
    const next = { ...d, ...p };
    const preset = PRESETS.find((k) => sameKit(k, next));
    setD({ ...next, presetId: preset?.presetId ?? 'custom', name: preset?.name ?? 'Custom' });
  };

  return (
    <Page>
      <style>{kitCss(d, '#kit-preview')}</style>
      <PageHeader
        eyebrow="Brand kit"
        title="Make it yours"
        description="Choose colours, fonts and how Sixth sounds for your own account; other people in your household keep theirs. Changes preview live and apply only after you save. Status colours and the Sixth mark never change, so warnings always look like warnings."
        meta={decisions(['P04-D03', 'P05-D05', 'P05-D03'])}
      />
      <div role="group" aria-label="Brand kit actions" className="-mt-2 flex flex-wrap items-center gap-2">
        <Button variant="quiet" onClick={() => setConfirmReset(true)} disabled={!mayEdit || (sameKit(saved, DEFAULT_KIT) && !dirty)}>
          Reset to Sixth default
        </Button>
        <Button variant="quiet" disabled={!dirty} onClick={() => { setD(saved); announce('Changes discarded.'); }}>
          Discard changes
        </Button>
        <Button
          variant="primary"
          disabled={!mayEdit || !dirty || !check.ok || !coloursValid}
          onClick={() => {
            setKitFor(me.id, d);
            announce(`Brand kit saved: ${d.name}.`, { tone: 'good' });
          }}
        >
          Save brand kit
        </Button>
      </div>

      {restored && dirty && (
        <p role="status" className="rounded-input border border-warn/50 bg-warn/10 px-3 py-2 text-caption text-ink-strong">
          You have unsaved changes from earlier. Save them, or choose Discard changes.
        </p>
      )}
      {!mayEdit && <PermissionNote role="child (simulated)" what="Saving a brand kit" />}
      {!mayEdit && <p className="-mt-2 text-caption text-muted">An adult in the household sets this account’s look (simulated guardian control). You can still try colours in the preview.</p>}

      <Grid>
        <GridItem span={{ md: 8, lg: 6 }}>
          <div className="flex flex-col gap-6">
            <section aria-labelledby="pre-h">
              <h2 id="pre-h" className="text-body font-semibold text-ink">
                Start from
              </h2>
              <div role="radiogroup" aria-label="Brand kit presets" className="mt-2 flex flex-wrap gap-2">
                {PRESETS.map((p) => {
                  const on = d.presetId === p.presetId;
                  return (
                    <button
                      key={p.presetId}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setD({ ...p })}
                      className={cn('flex min-h-control items-center gap-2 rounded-input border px-3 text-sm', on ? 'border-accent bg-accent-subtle font-medium text-ink' : 'border-line bg-surface text-ink-strong')}
                    >
                      <span aria-hidden="true" className="flex">
                        <span className="h-4 w-4 rounded-full border border-line" style={{ background: p.primary }} />
                        <span className="-ml-1 h-4 w-4 rounded-full border border-line" style={{ background: p.secondary }} />
                      </span>
                      {p.name}
                    </button>
                  );
                })}
                {d.presetId === 'custom' && <span className="flex min-h-control items-center rounded-input border border-accent bg-accent-subtle px-3 text-sm font-medium text-ink">Custom</span>}
              </div>
            </section>

            <section aria-labelledby="col-h" className="flex flex-col gap-4">
              <h2 id="col-h" className="text-body font-semibold text-ink">
                Colours
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <ColorField label="Primary" value={d.primary} onChange={(v) => set({ primary: v })} help="Buttons, links, active items." />
                <ColorField label="Secondary" value={d.secondary} onChange={(v) => set({ secondary: v })} help="Selected and tinted backgrounds." />
                <ColorField label="Accent" value={d.accent} onChange={(v) => set({ accent: v })} help="Progress bars and markers." />
              </div>
            </section>

            <section aria-labelledby="font-h" className="grid gap-4 sm:grid-cols-2">
              <h2 id="font-h" className="text-body font-semibold text-ink sm:col-span-2">
                Fonts
              </h2>
              {(['heading', 'body'] as const).map((k) => (
                <label key={k} className="flex flex-col gap-1 text-caption font-medium text-ink-strong">
                  {k === 'heading' ? 'Headings' : 'Body text'}
                  <Select value={d[k]} onChange={(e) => set({ [k]: e.target.value as FontChoice })} >
                    {(Object.keys(FONT_LABEL) as FontChoice[]).map((f) => (
                      <option key={f} value={f}>
                        {FONT_LABEL[f]}
                      </option>
                    ))}
                  </Select>
                </label>
              ))}
              <p className="text-xs text-muted sm:col-span-2">System fonts only; no font files are downloaded.</p>
            </section>

            <section aria-labelledby="tone-h" className="flex flex-col gap-2">
              <h2 id="tone-h" className="text-body font-semibold text-ink">
                How Sixth sounds
              </h2>
              <Segmented
                label="Sixth tone"
                value={d.tone}
                onChange={(v) => set({ tone: v })}
                options={[
                  { value: 'calm', label: 'Calm' },
                  { value: 'direct', label: 'Direct' },
                  { value: 'warm', label: 'Warm' },
                ]}
              />
            </section>

            <section aria-labelledby="a11y-h" aria-live="polite" className={cn('rounded-card border p-4', check.ok ? 'border-good/40' : 'border-bad/50')}>
              <h2 id="a11y-h" className="flex items-center gap-2 text-body font-semibold text-ink">
                <Icon name={check.ok ? 'check' : 'alert'} size={18} className={check.ok ? 'text-good-text' : 'text-bad-text'} />
                {check.ok ? 'Readable in light and dark' : 'Needs a fix before saving'}
              </h2>
              {check.ok ? (
                <p className="mt-1 text-caption text-ink-strong">Text and controls meet WCAG AA contrast. Dark-mode colours are derived automatically.</p>
              ) : (
                <>
                  <ul className="mt-2 list-disc pl-5 text-caption text-ink-strong">
                    {check.problems.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                  {Object.keys(check.fixes).length > 0 && (
                    <Button size="sm" className="mt-3" onClick={() => { set(check.fixes); announce('Adjusted to the nearest readable colours.', { tone: 'good' }); }}>
                      Fix automatically
                    </Button>
                  )}
                </>
              )}
            </section>
          </div>
        </GridItem>

        <GridItem span={{ md: 8, lg: 6 }}>
          <section aria-labelledby="prev-h" className="lg:sticky lg:top-4 lg:self-start">
            <div className="flex items-center justify-between">
              <h2 id="prev-h" className="text-body font-semibold text-ink">
                Live preview
              </h2>
              <span className="text-xs text-muted">{dirty ? 'Unsaved changes' : 'Saved'}</span>
            </div>
            <div id="kit-preview" data-testid="kit-preview" className="mt-2 overflow-hidden rounded-card border border-line bg-bg" style={{ fontFamily: FONT_STACK[d.body] }}>
              <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3">
                <SixthWordmark className="text-h3 leading-none" />
                <span className="text-xs text-muted">Preview</span>
              </div>
              <div className="grid grid-cols-[120px_1fr]">
                <nav aria-label="Preview navigation" className="flex flex-col gap-1 border-r border-line bg-surface p-2 text-caption">
                  <span className="rounded-input bg-accent-subtle px-2 py-2 font-medium text-ink">Today</span>
                  <span className="px-2 py-2 text-ink-strong">Running</span>
                  <span className="px-2 py-2 text-ink-strong">Household</span>
                </nav>
                <div className="flex flex-col gap-3 p-4">
                  <h3 className="text-h2 text-ink" style={{ fontFamily: FONT_STACK[d.heading] }}>
                    {greeting()}, {me.name.split(' ')[0]}.
                  </h3>
                  <p className="text-caption text-ink-strong">
                    2 things on today. <a className="text-accent underline">See the week</a>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" tabIndex={-1} className="h-control-sm rounded-control bg-accent-solid px-3 text-caption font-medium" style={{ color: '#FFFFFF' }}>
                      Apply
                    </button>
                    <button type="button" tabIndex={-1} className="h-control-sm rounded-control border border-line bg-surface px-3 text-caption text-ink">
                      Discard
                    </button>
                  </div>
                  <div>
                    <div className="text-xs text-muted">Run a 5K · 40%</div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-elevated">
                      <div className="h-full w-2/5 rounded-full bg-highlight" />
                    </div>
                  </div>
                  <div className="rounded-input border border-ai-border bg-ai-surface px-3 py-2 text-caption text-ink" data-testid="tone-sample">
                    <span className="font-medium">Sixth: </span>
                    {TONE_SAMPLE[d.tone]}
                  </div>
                  <div aria-label="Status colours (never change)" className="flex flex-wrap gap-3 border-t border-line pt-2">
                    <Status tone="good">Done</Status>
                    <Status tone="warn">Due soon</Status>
                    <Status tone="bad">Overdue</Status>
                  </div>
                  <p className="text-micro text-muted">Status colours and the Sixth dot are fixed in every kit.</p>
                </div>
              </div>
            </div>
          </section>
        </GridItem>
      </Grid>

      <ConfirmDialog
        open={confirmReset}
        title="Reset to the Sixth default?"
        description="Colours, fonts and tone go back to the default kit. Your Hubs and records aren’t affected."
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setKitFor(me.id, { ...DEFAULT_KIT });
          setD({ ...DEFAULT_KIT });
          setConfirmReset(false);
          announce('Brand kit reset to the Sixth default.', { tone: 'good' });
        }}
      />
    </Page>
  );
}
