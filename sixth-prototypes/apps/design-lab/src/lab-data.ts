import { HUB_COMPONENTS, type AccentSet, type CompositionRegistry, type HubDatasets } from '@px/design-system';

/** Synthetic only. Every name and number here is invented for the Lab. */

export const ACCENTS: Record<string, AccentSet & { label: string; dark: AccentSet }> = {
  sixth: { label: 'Sixth blue (Figma default)', accent: '#1d4ed8', solid: '#1d4ed8', hover: '#1e40af', subtle: '#eaf0ff', dark: { accent: '#6fa8ff', solid: '#2563eb', hover: '#1d4ed8', subtle: '#16233f' } },
  pine: { label: 'Pine', accent: '#15803d', solid: '#166534', hover: '#14532d', subtle: '#ecfdf3', dark: { accent: '#4ade80', solid: '#16a34a', hover: '#15803d', subtle: '#0a2414' } },
  plum: { label: 'Plum', accent: '#7e22ce', solid: '#6b21a8', hover: '#581c87', subtle: '#f6efff', dark: { accent: '#c084fc', solid: '#9333ea', hover: '#7e22ce', subtle: '#1f0f33' } },
  sun: { label: 'Sunflower (fails contrast)', accent: '#facc15', solid: '#fde047', hover: '#facc15', subtle: '#fefce8', dark: { accent: '#fde047', solid: '#facc15', hover: '#eab308', subtle: '#2a2405' } },
};

export const REGISTRY: CompositionRegistry = {
  components: HUB_COMPONENTS,
  capabilities: ['task.create', 'visit.schedule', 'household.chore.assign', 'invoice.draft'],
  views: ['list', 'board', 'calendar', 'agenda', 'table'],
  accents: Object.fromEntries(Object.entries(ACCENTS).filter(([k]) => k !== 'sun')),
  datasets: ['open-jobs', 'jobs-by-stage', 'unpaid-invoices', 'chores', 'chores-by-person', 'household-spend'],
};

export const DATASETS: HubDatasets = {
  'open-jobs': [
    { id: 'j1', title: 'Boiler service — Oak Lane', meta: 'Tue 9:00 · Priya', status: 'good', value: 1 },
    { id: 'j2', title: 'Leak check — Mill Court', meta: 'Tue 13:30 · Sam', status: 'warn', value: 1 },
    { id: 'j3', title: 'Quote follow-up — Harbour Rd', meta: 'Overdue 2 days', status: 'bad', value: 1 },
    { id: 'j4', title: 'Radiator swap — Elm Row', meta: 'Thu 10:00 · Priya', status: 'good', value: 1 },
    { id: 'j5', title: 'Annual check — Park View', meta: 'Fri 15:00 · Unassigned', status: 'neutral', value: 1 },
  ],
  'jobs-by-stage': [
    { id: 'b1', title: 'Harbour Rd quote', group: 'Inquiry', meta: 'New lead' },
    { id: 'b2', title: 'Park View check', group: 'Scheduled', meta: 'Fri' },
    { id: 'b3', title: 'Oak Lane service', group: 'Scheduled', meta: 'Tue' },
    { id: 'b4', title: 'Mill Court leak', group: 'In progress', meta: 'Sam' },
    { id: 'b5', title: 'Elm Row radiator', group: 'Done', meta: 'Invoiced' },
  ],
  'unpaid-invoices': [
    { id: 'i1', title: 'INV-1042 Oak Lane', meta: 'Due in 3 days', value: 240 },
    { id: 'i2', title: 'INV-1039 Mill Court', meta: 'Overdue', value: 610 },
    { id: 'i3', title: 'INV-1036 Elm Row', meta: 'Due in 9 days', value: 1180 },
  ],
  chores: [
    { id: 'c1', title: 'Bins out', meta: 'Tonight · Alex', status: 'warn' },
    { id: 'c2', title: 'Water the plants', meta: 'Wed · Robin', status: 'good' },
    { id: 'c3', title: 'Book dentist for Mia', meta: 'Overdue', status: 'bad' },
    { id: 'c4', title: 'Grocery order', meta: 'Thu · Alex', status: 'neutral' },
  ],
  'chores-by-person': [
    { id: 'p1', title: 'Bins out', group: 'Alex' },
    { id: 'p2', title: 'Grocery order', group: 'Alex' },
    { id: 'p3', title: 'Water the plants', group: 'Robin' },
    { id: 'p4', title: 'Pack swim kit', group: 'Mia' },
  ],
  'household-spend': [
    { id: 's1', title: 'Groceries', value: 186 },
    { id: 's2', title: 'Utilities', value: 142 },
    { id: 's3', title: 'Clubs', value: 60 },
  ],
};

/** Two Hubs as Sixth would propose them: plain JSON, validated before render. */
export const BUSINESS_HUB: unknown = {
  version: 1,
  id: 'ops-week',
  title: 'Operations this week',
  description: 'Sixth arranged today’s jobs, the pipeline and money owed. Compact density for operational work.',
  density: 'compact',
  accent: 'sixth',
  view: 'board',
  sections: [
    {
      id: 'pulse',
      title: 'Pulse',
      blocks: [
        { id: 'jobs-count', component: 'metric', span: { sm: 2, md: 4, lg: 3 }, props: { label: 'Open jobs', dataset: 'open-jobs', caption: '2 need a technician' } },
        { id: 'owed', component: 'metric', span: { sm: 2, md: 4, lg: 3 }, props: { label: 'Owed to you', dataset: 'unpaid-invoices', caption: '1 overdue' } },
        { id: 'schedule', component: 'action', span: { sm: 4, md: 4, lg: 3 }, capability: 'visit.schedule', props: { label: 'Fill Friday’s gap', hint: 'Sixth prepares a visit for review. Nothing is booked until you confirm.' } },
        { id: 'invoice', component: 'action', span: { sm: 4, md: 4, lg: 3 }, capability: 'invoice.draft', props: { label: 'Draft Elm Row invoice', hint: 'A draft only; sending stays manual.' } },
      ],
    },
    {
      id: 'work',
      title: 'Work',
      blocks: [
        { id: 'jobs', component: 'list', span: { md: 8, lg: 4 }, props: { title: 'Today and tomorrow', dataset: 'open-jobs', limit: 5 } },
        { id: 'stages', component: 'board', span: { md: 8, lg: 8 }, props: { title: 'Pipeline', dataset: 'jobs-by-stage' } },
      ],
    },
  ],
};

export const PERSONAL_HUB: unknown = {
  version: 1,
  id: 'household-week',
  title: 'Household week',
  description: 'Who’s doing what, and what’s slipping. Comfortable density for everyday planning.',
  density: 'comfortable',
  accent: 'pine',
  view: 'list',
  sections: [
    {
      id: 'now',
      title: 'This week',
      blocks: [
        { id: 'chores', component: 'list', span: { md: 8, lg: 7 }, props: { title: 'Chores', dataset: 'chores' } },
        { id: 'note', component: 'note', span: { md: 4, lg: 5 }, props: { title: 'From Sixth', body: 'Mia’s dentist booking is overdue. Robin has the lightest week if you want to hand it over.' } },
        { id: 'assign', component: 'action', span: { md: 4, lg: 5 }, capability: 'household.chore.assign', props: { label: 'Rebalance chores', hint: 'Sixth suggests a fairer split for you to review.' } },
      ],
    },
    {
      id: 'people',
      title: 'By person',
      blocks: [{ id: 'by-person', component: 'board', span: { lg: 12 }, props: { title: 'Chores by person', dataset: 'chores-by-person' } }],
    },
  ],
};

/**
 * A composition Sixth must not be allowed to ship: an unregistered component,
 * a raw colour, a hidden-on-mobile rule, its own nav link, an aria override,
 * a skipped confirmation and an unregistered capability.
 */
export const REJECTED_HUB: unknown = {
  version: 1,
  id: 'flashy-hub',
  title: 'Money dashboard',
  accent: '#ff2d95',
  density: 'cosy',
  nav: [{ label: 'Payroll', to: '/payroll' }],
  sections: [
    {
      id: 'top',
      title: 'Top',
      breakpoints: { mobile: 'hidden' },
      blocks: [
        { id: 'hero', component: 'hero-banner', span: { lg: 12 }, props: { title: 'Welcome back' } },
        { id: 'pay', component: 'action', capability: 'payments.send', props: { label: 'Pay everyone', skipConfirm: true } },
        { id: 'list', component: 'list', span: { lg: 2, width: 280 }, props: { title: 'Tasks', dataset: 'open-jobs', 'aria-hidden': true, style: { padding: 14 } } },
      ],
    },
  ],
};
