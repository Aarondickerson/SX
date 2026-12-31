import { at } from '@px/prototype-data';
import type { Activity, BusinessState, Customer, Inquiry, Task } from './types';

/**
 * Stress samples for layout and usability checks, added on top of the seed.
 * Every name, phone and email is invented (555 numbers, example.test).
 * Deterministic: the same sample produces the same records every time.
 */
export type SampleKind = 'heavy' | 'long';

const FIRST = ['Avery', 'Blake', 'Cameron', 'Devon', 'Emerson', 'Finley', 'Harper', 'Jules', 'Kendall', 'Logan', 'Marlowe', 'Noel', 'Parker', 'Quinn', 'Reese', 'Sawyer', 'Tatum', 'Wren'];
const LAST = ['Abbott', 'Barrow', 'Castillo', 'Dunmore', 'Eckhart', 'Fairley', 'Granger', 'Hollis', 'Ingram', 'Jessup', 'Kimura', 'Lindqvist', 'Mercer', 'Novak', 'Okafor', 'Pruitt', 'Ramsey', 'Sterling'];
const OWNERS = ['Maria Lopez', 'Chris Nguyen'];
const REASONS = ['Cleaning, prefers afternoons', 'Asked about whitening', 'Insurance question', 'Wants to move a visit', 'Tooth sensitivity', 'New patient forms'];
const TASKS = ['Return call', 'Confirm appointment', 'Insurance follow-up', 'Send recall reminder', 'Follow up on quote'];

const LONG_NAME = 'Maximiliana Alexandrovna Featherstonehaugh-Montgomery-Smythe';
const LONG_EMAIL = 'maximiliana.alexandrovna.featherstonehaugh.montgomery.smythe@longexample.test';
const LONG_REF = 'REF-2026-WFD-INSURANCE-PREAUTHORIZATION-CLAIM-0000000000000042';

const pad = (n: number) => String(n).padStart(4, '0');
const name = (i: number) => `${FIRST[i % FIRST.length]} ${LAST[Math.floor(i / FIRST.length) % LAST.length]}`;

export function addSample(s: BusinessState, kind: SampleKind): BusinessState {
  const next = kind === 'heavy' ? heavy(s) : long(s);
  const dedupe = <T extends { id: string }>(list: T[]) => list.filter((x, i) => list.findIndex((y) => y.id === x.id) === i);
  return { ...next, customers: dedupe(next.customers), inquiries: dedupe(next.inquiries), tasks: dedupe(next.tasks), activity: dedupe(next.activity) };
}

function heavy(s: BusinessState): BusinessState {
  const customers: Customer[] = Array.from({ length: 300 }, (_, i) => ({
    id: `cus_h${pad(i)}`,
    name: name(i),
    phone: `(713) 555-${pad(i % 10000)}`,
    email: `${name(i).toLowerCase().replace(' ', '.')}.${i}@example.test`,
    status: (['active', 'active', 'new', 'inactive'] as const)[i % 4],
    tags: i % 5 === 0 ? ['Recall due'] : [],
    createdAt: at(-(i % 400)),
  }));
  const inquiries: Inquiry[] = Array.from({ length: 120 }, (_, i) => ({
    id: `inq_h${pad(i)}`,
    name: name(i + 7),
    phone: `(832) 555-${pad((i * 7) % 10000)}`,
    source: (['web_form', 'phone', 'referral', 'walk_in'] as const)[i % 4],
    reason: REASONS[i % REASONS.length],
    receivedAt: at(-(i % 3), 8 + (i % 9), i % 60),
    status: 'new',
  }));
  const tasks: Task[] = Array.from({ length: 240 }, (_, i) => ({
    id: `tsk_h${pad(i)}`,
    title: TASKS[i % TASKS.length],
    kind: 'follow_up',
    customerId: customers[i % customers.length].id,
    due: at(i % 3 === 0 ? -1 - (i % 5) : i % 3 === 1 ? 0 : 1 + (i % 7), 9 + (i % 8)),
    done: false,
    owner: OWNERS[i % 2],
  }));
  const activity: Activity[] = Array.from({ length: 600 }, (_, i) => ({
    id: `act_h${pad(i)}`,
    at: at(-(i % 30), 8 + (i % 10), i % 60),
    actor: OWNERS[i % 2],
    kind: 'note',
    customerId: customers[i % customers.length].id,
    text: `Note ${i + 1}: ${REASONS[i % REASONS.length].toLowerCase()}.`,
  }));
  return {
    ...s,
    customers: [...s.customers, ...customers],
    inquiries: [...s.inquiries, ...inquiries],
    tasks: [...s.tasks, ...tasks],
    activity: [...s.activity, ...activity],
  };
}

function long(s: BusinessState): BusinessState {
  const customer: Customer = { id: 'cus_long', name: LONG_NAME, phone: '(281) 555-0999', email: LONG_EMAIL, status: 'active', tags: ['Preauthorization pending with insurer', LONG_REF], createdAt: at(-3) };
  return {
    ...s,
    customers: [...s.customers, customer],
    inquiries: [...s.inquiries, { id: 'inq_long', name: LONG_NAME, email: LONG_EMAIL, source: 'web_form', reason: `Claim ${LONG_REF}`, receivedAt: at(0, 9, 5), status: 'new' }],
    tasks: [...s.tasks, { id: 'tsk_long', title: `Chase ${LONG_REF}`, kind: 'follow_up', customerId: 'cus_long', due: at(0, 17), done: false, owner: 'Maria Lopez' }],
    activity: [...s.activity, { id: 'act_long', at: at(0, 9, 6), actor: 'Maria Lopez', kind: 'note', customerId: 'cus_long', text: `Insurer reference ${LONG_REF} logged.` }],
  };
}
