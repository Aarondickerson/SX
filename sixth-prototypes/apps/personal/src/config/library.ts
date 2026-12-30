import type { IconName } from '@px/design-system';
import type { CapabilityKey, Hub, HubStyle, HubTemplate, RecordType, ViewKind } from '../data/types';

export type Availability = 'functional' | 'simulated' | 'later';

export interface LibraryEntry {
  key: CapabilityKey;
  label: string;
  summary: string;
  icon: IconName;
  /** Record types this capability adds to a Hub. */
  records: RecordType[];
  availability: Availability;
  /** Decision IDs this entry traces to. */
  decisions: string[];
  note?: string;
}

/** Governed foundation library (P02-D03): broad, shallow, shared by every Hub. */
export const LIBRARY: LibraryEntry[] = [
  { key: 'tasks', label: 'Tasks', summary: 'Things to do, with due dates and done states.', icon: 'check', records: ['task'], availability: 'functional', decisions: ['P02-D03'] },
  { key: 'events', label: 'Events', summary: 'Dated plans that show on calendars and Today.', icon: 'calendar', records: ['event'], availability: 'functional', decisions: ['P02-D03', 'P02-D04'] },
  { key: 'reminders', label: 'Reminders', summary: 'Nudges at a time, optionally repeating.', icon: 'bell', records: ['reminder'], availability: 'functional', decisions: ['P03-D04'] },
  { key: 'goals', label: 'Goals & milestones', summary: 'A goal with a deadline, milestones and progress.', icon: 'flag', records: ['goal', 'milestone'], availability: 'functional', decisions: ['P02-D03'] },
  { key: 'routines', label: 'Routines', summary: 'Repeating plans such as a weekly long run.', icon: 'refresh', records: ['routine'], availability: 'functional', decisions: ['P03-D04'] },
  { key: 'habits', label: 'Habits', summary: 'Small daily check-ins.', icon: 'sparkle', records: ['habit'], availability: 'functional', decisions: ['P02-D03'] },
  { key: 'journal', label: 'Journal', summary: 'Private entries. Sixth only reads them if you allow it.', icon: 'journal', records: ['journal'], availability: 'functional', decisions: ['P02-D07', 'P03-D03'] },
  { key: 'notes', label: 'Notes', summary: 'Free-form notes.', icon: 'edit', records: ['note'], availability: 'functional', decisions: ['P02-D03'] },
  { key: 'spending', label: 'Manual spending', summary: 'Log what you spend, by category.', icon: 'wallet', records: ['expense'], availability: 'functional', decisions: ['P02-D03', 'P02-D07'] },
  { key: 'bills', label: 'Bills & subscriptions', summary: 'Renewal dates with reminders before they charge.', icon: 'inbox', records: ['bill'], availability: 'functional', decisions: ['P02-D03'] },
  { key: 'follows', label: 'Follows', summary: 'Watch a topic from official sources and get relevant matches.', icon: 'eye', records: [], availability: 'simulated', decisions: ['P03-D04', 'P07-D06'], note: 'Sources and matches are synthetic.' },
  { key: 'assignments', label: 'Shared assignments', summary: 'Give household tasks to a person.', icon: 'users', records: [], availability: 'functional', decisions: ['P02-D04'] },
  { key: 'collections', label: 'Collections', summary: 'Grouped lists such as packing or reading lists.', icon: 'library', records: ['collection'], availability: 'functional', decisions: ['P02-D03'], note: 'Works on synthetic data; tick items off as you go.' },
  { key: 'attachments', label: 'Attachments', summary: 'Files on records.', icon: 'link', records: [], availability: 'simulated', decisions: ['P02-D03'], note: 'Simulated storage: files stay in this browser only and are never uploaded.' },
];

export const libraryEntry = (k: CapabilityKey) => LIBRARY.find((e) => e.key === k)!;

export function recordTypesFor(caps: CapabilityKey[]): RecordType[] {
  return Array.from(new Set(caps.flatMap((c) => libraryEntry(c).records)));
}

/** Calendar is offered "as applicable" (P05-D04): only when the Hub holds dated records. */
export function viewsFor(caps: CapabilityKey[]): ViewKind[] {
  const dated = caps.some((c) => ['events', 'reminders', 'goals', 'routines', 'bills', 'tasks'].includes(c));
  return dated ? ['list', 'board', 'calendar', 'agenda', 'widget'] : ['list', 'board', 'agenda', 'widget'];
}

export const HUB_ICON: Record<HubTemplate, IconName> = {
  running: 'running',
  household: 'household',
  journal: 'journal',
  money: 'wallet',
  school: 'library',
  going_out: 'eye',
  custom: 'hub',
};

export interface HubTemplateDef {
  template: HubTemplate;
  name: string;
  capabilities: CapabilityKey[];
  context: Hub['context'];
  view: ViewKind;
  why: string;
  style: HubStyle;
}

export const TEMPLATES: Record<HubTemplate, HubTemplateDef> = {
  running: { template: 'running', name: 'Running', capabilities: ['events', 'goals', 'routines', 'follows'], context: 'personal', view: 'agenda', why: 'You mentioned running: races go on a calendar, a goal tracks your time, and a Follow can find 5Ks near you.', style: { tint: '#2F7D5B', cover: 'arc', icon: 'running' } },
  household: { template: 'household', name: 'Household', capabilities: ['events', 'tasks', 'reminders', 'assignments', 'collections', 'attachments'], context: 'household', view: 'list', why: 'Shared calendar, chores and reminders for the people you live with; private records stay private.', style: { tint: '#B4612B', cover: 'lines', icon: 'household' } },
  journal: { template: 'journal', name: 'Journal', capabilities: ['journal', 'habits'], context: 'personal', view: 'list', why: 'A private place to write, with small daily habits. Sixth does not read it unless you allow it.', style: { tint: '#6B5CA5', cover: 'dots', icon: 'journal' } },
  money: { template: 'money', name: 'Money', capabilities: ['spending', 'bills'], context: 'personal', view: 'widget', why: 'Log spending by hand and get reminded before subscriptions renew.', style: { tint: '#1F6F8B', cover: 'lines', icon: 'wallet' } },
  school: { template: 'school', name: 'School', capabilities: ['events', 'tasks', 'assignments', 'reminders', 'attachments'], context: 'household', view: 'calendar', why: 'School dates from newsletters on the shared calendar, with who is responsible for each.', style: { tint: '#9A4C7A', cover: 'dots', icon: 'library' } },
  going_out: { template: 'going_out', name: 'Going out', capabilities: ['follows', 'events'], context: 'personal', view: 'agenda', why: 'Follow films and concerts you care about; add the ones you pick to your calendar.', style: { tint: '#7A5B2F', cover: 'arc', icon: 'eye' } },
  custom: { template: 'custom', name: 'New Hub', capabilities: ['tasks', 'notes'], context: 'personal', view: 'list', why: 'Start small and add capabilities when you need them.', style: { tint: '#4A5568', cover: 'none', icon: 'hub' } },
};

/** Onboarding intents (P04-D02): selectable answers mapped to the first Hubs Sixth proposes. */
export const INTENTS: { id: string; label: string; templates: HubTemplate[] }[] = [
  { id: 'household', label: 'Keep the household in sync', templates: ['household'] },
  { id: 'school', label: 'Stay on top of school dates', templates: ['school'] },
  { id: 'running', label: 'Train for a race', templates: ['running'] },
  { id: 'money', label: 'Watch spending and renewals', templates: ['money'] },
  { id: 'journal', label: 'Journal and build habits', templates: ['journal'] },
  { id: 'going_out', label: 'Keep up with films and concerts', templates: ['going_out'] },
];

/** Open-ended answers map to templates by keyword, deterministically. */
export function templatesFromText(text: string): HubTemplate[] {
  const t = text.toLowerCase();
  const out: HubTemplate[] = [];
  if (/run|race|5k|marathon/.test(t)) out.push('running');
  if (/kid|school|teacher|newsletter/.test(t)) out.push('school');
  if (/chore|family|household|trash|spouse|partner/.test(t)) out.push('household');
  if (/money|spend|budget|bill|subscription/.test(t)) out.push('money');
  if (/journal|write|habit|mood/.test(t)) out.push('journal');
  if (/film|movie|horror|jazz|concert|music/.test(t)) out.push('going_out');
  return out;
}
