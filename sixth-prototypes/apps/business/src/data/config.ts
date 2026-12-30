import { checkAccent, contrastRatio, hexToRgb, rgbToHex, type Rgb } from '@px/design-system';
import type { AccentPreset, DefaultDue, OptionalModule, WorkspaceConfig } from './types';

export const SIXTH_CAPABILITY_IDS = ['business.task.create', 'business.appointment.request', 'business.report.summarize'] as const;

export function defaultConfig(): WorkspaceConfig {
  return {
    brand: { name: 'Woodlands Family Dental', short: 'WFD', location: 'Creekside location', accentPreset: 'sixth' },
    terms: { pack: 'dental', customer: 'Patient', customers: 'Patients' },
    modules: { schedule: true, activity: true, reports: true },
    sixth: { enabled: true, capabilities: Object.fromEntries(SIXTH_CAPABILITY_IDS.map((id) => [id, true])) },
    preferences: { defaultDue: 'tomorrow_9am', todaySchedule: true, todayInquiries: true, notifyOverdue: true },
  };
}

export const TERM_PACKS = {
  dental: { customer: 'Patient', customers: 'Patients' },
  core: { customer: 'Customer', customers: 'Customers' },
} as const;

export const MODULE_INFO: Record<OptionalModule, { label: string; adds: string; requirement: string }> = {
  schedule: { label: 'Schedule', adds: 'Practice-system schedule (simulated), appointment requests and internal meetings.', requirement: 'U04 · S6-04' },
  activity: { label: 'History & activity', adds: 'A workspace-wide timeline of changes, filterable by person and type.', requirement: 'U02 · S6-02' },
  reports: { label: 'Basic reports', adds: 'Deterministic metrics with definitions, sources and freshness.', requirement: 'U08 · S6-11' },
};

export const DUE_LABEL: Record<DefaultDue, string> = {
  today_4pm: 'Today at 4 PM',
  tomorrow_9am: 'Tomorrow at 9 AM',
  in_2_days: 'In 2 days at 9 AM',
  next_week: 'Next week at 9 AM',
};

/** Light/dark accent sets. Every preset was checked for AA as text and under white labels. */
export interface AccentSet {
  accent: string;
  solid: string;
  hover: string;
  subtle: string;
}

export const ACCENT_PRESETS: Record<Exclude<AccentPreset, 'custom'>, { label: string; light: AccentSet; dark: AccentSet }> = {
  sixth: {
    label: 'Sixth blue (default)',
    light: { accent: '#1D4ED8', solid: '#1D4ED8', hover: '#1E40AF', subtle: '#EAF0FF' },
    dark: { accent: '#6FA8FF', solid: '#2563EB', hover: '#1D4ED8', subtle: '#16233F' },
  },
  teal: {
    label: 'Lagoon teal',
    light: { accent: '#0F766E', solid: '#0F766E', hover: '#115E59', subtle: '#E3F3F1' },
    dark: { accent: '#5EC9BC', solid: '#0F766E', hover: '#115E59', subtle: '#12302D' },
  },
  plum: {
    label: 'Clinic plum',
    light: { accent: '#7E22CE', solid: '#7E22CE', hover: '#6B21A8', subtle: '#F4ECFC' },
    dark: { accent: '#C4A1FF', solid: '#7E22CE', hover: '#6B21A8', subtle: '#2A1A3D' },
  },
  forest: {
    label: 'Forest green',
    light: { accent: '#15803D', solid: '#15803D', hover: '#166534', subtle: '#E8F5EC' },
    dark: { accent: '#5FD08A', solid: '#15803D', hover: '#166534', subtle: '#14301E' },
  },
};

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb;

/**
 * Builds light and dark accent sets from one custom colour, or explains why it
 * can't be used. The dark text colour is lightened until it reads on the dark
 * background; the solid fill keeps the original hue.
 */
export function customAccent(hex: string): { ok: true; light: AccentSet; dark: AccentSet } | { ok: false; problems: string[] } {
  const rgb = hexToRgb(hex);
  if (!rgb) return { ok: false, problems: ['Enter a colour as a hex value, for example #0F766E.'] };
  const check = checkAccent(hex, 'light');
  if (!check.ok) return { ok: false, problems: check.problems };
  const norm = rgbToHex(rgb);
  let darkText = rgb;
  for (let t = 0; t <= 1 && contrastRatio(darkText, '#121214') < 4.5; t += 0.05) darkText = mix(rgb, [255, 255, 255], t);
  return {
    ok: true,
    light: { accent: norm, solid: norm, hover: rgbToHex(mix(rgb, [0, 0, 0], 0.18)), subtle: rgbToHex(mix(rgb, [255, 255, 255], 0.9)) },
    dark: { accent: rgbToHex(darkText), solid: norm, hover: rgbToHex(mix(rgb, [0, 0, 0], 0.18)), subtle: rgbToHex(mix(rgb, [18, 18, 20], 0.78)) },
  };
}

export function accentFor(cfg: WorkspaceConfig): { light: AccentSet; dark: AccentSet } {
  const { accentPreset, customAccent: hex } = cfg.brand;
  if (accentPreset === 'custom' && hex) {
    const c = customAccent(hex);
    if (c.ok) return c;
  }
  return ACCENT_PRESETS[accentPreset === 'custom' ? 'sixth' : accentPreset];
}

function accentLabel(cfg: WorkspaceConfig): string {
  return cfg.brand.accentPreset === 'custom' ? `custom ${cfg.brand.customAccent}` : ACCENT_PRESETS[cfg.brand.accentPreset].label;
}

const onOff = (v: boolean) => (v ? 'on' : 'off');

/** Plain-language list of what a commit would change. */
export function diffConfig(from: WorkspaceConfig, to: WorkspaceConfig, capLabel: (id: string) => string = (id) => id): string[] {
  const out: string[] = [];
  if (from.brand.name !== to.brand.name) out.push(`Workspace name: "${from.brand.name}" → "${to.brand.name}"`);
  if (from.brand.short !== to.brand.short) out.push(`Mark initials: ${from.brand.short} → ${to.brand.short}`);
  if (from.brand.location !== to.brand.location) out.push(`Location label: "${from.brand.location}" → "${to.brand.location}"`);
  if (accentLabel(from) !== accentLabel(to)) out.push(`Accent colour: ${accentLabel(from)} → ${accentLabel(to)}`);
  if (from.terms.pack !== to.terms.pack) out.push(`Terminology: ${from.terms.customers} → ${to.terms.customers}`);
  for (const m of Object.keys(to.modules) as OptionalModule[])
    if (from.modules[m] !== to.modules[m]) out.push(`${MODULE_INFO[m].label} module: ${onOff(from.modules[m])} → ${onOff(to.modules[m])}`);
  if (from.sixth.enabled !== to.sixth.enabled) out.push(`Sixth assistance: ${onOff(from.sixth.enabled)} → ${onOff(to.sixth.enabled)}`);
  for (const id of Object.keys(to.sixth.capabilities))
    if (from.sixth.capabilities[id] !== to.sixth.capabilities[id])
      out.push(`Sixth may "${capLabel(id).toLowerCase()}": ${onOff(from.sixth.capabilities[id])} → ${onOff(to.sixth.capabilities[id])}`);
  const p = from.preferences;
  const q = to.preferences;
  if (p.defaultDue !== q.defaultDue) out.push(`Default follow-up due: ${DUE_LABEL[p.defaultDue]} → ${DUE_LABEL[q.defaultDue]}`);
  if (p.todaySchedule !== q.todaySchedule) out.push(`Today shows the schedule: ${onOff(p.todaySchedule)} → ${onOff(q.todaySchedule)}`);
  if (p.todayInquiries !== q.todayInquiries) out.push(`Today shows new inquiries: ${onOff(p.todayInquiries)} → ${onOff(q.todayInquiries)}`);
  if (p.notifyOverdue !== q.notifyOverdue) out.push(`Overdue notifications: ${onOff(p.notifyOverdue)} → ${onOff(q.notifyOverdue)}`);
  return out;
}
