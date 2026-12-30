import { at } from '@px/prototype-data';

/**
 * Synthetic sources for the section 9 scenarios. Every place, school,
 * venue and race is invented; nothing is fetched from the network.
 */

export const WASTE_SOURCE = 'Creekside waste calendar';
export const SCHOOL_SOURCE = 'Maple Grove Elementary newsletter';
export const RACES_SOURCE = 'Regional race listings';
export const FILMS_SOURCE = 'Creekside Cinema listings';
export const MUSIC_SOURCE = 'Riverside Jazz Club calendar';

export const SOURCES = [WASTE_SOURCE, SCHOOL_SOURCE, RACES_SOURCE, FILMS_SOURCE, MUSIC_SOURCE] as const;

export const WASTE_FILE = {
  name: 'creekside-waste-2027.pdf',
  label: 'Creekside waste calendar 2027 (synthetic PDF)',
  summary: 'Trash every Tuesday; recycling every other Thursday; yard waste monthly. Holiday weeks shift one day later.',
};

/** Next N occurrences for the trash scenario, relative to today. */
export function wasteDates(weeks = 4): { title: string; date: string; recurrence: 'weekly' | 'biweekly' }[] {
  const out: { title: string; date: string; recurrence: 'weekly' | 'biweekly' }[] = [];
  const today = new Date();
  const toTue = (2 - today.getDay() + 7) % 7 || 7;
  const toThu = (4 - today.getDay() + 7) % 7 || 7;
  for (let w = 0; w < weeks; w++) {
    out.push({ title: 'Trash out tonight', date: at(toTue - 1 + w * 7, 19), recurrence: 'weekly' });
    if (w % 2 === 0) out.push({ title: 'Recycling out tonight', date: at(toThu - 1 + w * 7, 19), recurrence: 'biweekly' });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export const NEWSLETTER = {
  subject: 'Maple Grove Elementary — January family newsletter (synthetic)',
  from: 'office@maplegrove.example.test',
  body: `Dear families,

Welcome back! A few dates for January:
• Field trip to the Science Center — next Thursday. Packed lunch and signed permission slip due Monday.
• Picture day — Friday in two weeks. Order forms in folders.
• Early dismissal at 12:30 — Wednesday the week after next.
• Parent–teacher conferences — sign up for a slot by this Friday.
• Bake sale for the library — volunteers needed, the last Friday of the month.

Thank you, Ms. Alvarez (Grade 3)`,
};

export interface ExtractedItem {
  key: string;
  title: string;
  date: string;
  type: 'event' | 'task';
  assigneeId?: string;
  include: boolean;
  quote: string;
}

/** Deterministic extraction for the newsletter scenario. Dates are relative to today. */
/** Who the newsletter's dates go to: the person importing, another adult if there is one, and a child if there is one. */
export interface NewsletterPeople {
  me: string;
  other?: string;
  child?: { id: string; first: string };
}

export function newsletterItems(p: NewsletterPeople): ExtractedItem[] {
  const d = new Date();
  const until = (dow: number, plusWeeks = 0) => ((dow - d.getDay() + 7) % 7 || 7) + plusWeeks * 7;
  const kid = p.child;
  return [
    { key: 'trip', title: kid ? `Science Center field trip (${kid.first})` : 'Science Center field trip', date: at(until(4, 1), 8, 30), type: 'event', assigneeId: kid?.id, include: true, quote: 'Field trip to the Science Center — next Thursday.' },
    { key: 'slip', title: 'Sign and return field-trip permission slip', date: at(until(1), 8), type: 'task', assigneeId: p.me, include: true, quote: 'signed permission slip due Monday.' },
    { key: 'lunch', title: 'Pack lunch for the field trip', date: at(until(4, 1), 7, 30), type: 'task', assigneeId: p.other ?? p.me, include: true, quote: 'Packed lunch' },
    { key: 'picture', title: 'Picture day', date: at(until(5, 1), 8, 30), type: 'event', include: true, quote: 'Picture day — Friday in two weeks.' },
    { key: 'early', title: kid ? `Early dismissal 12:30 — pick up ${kid.first}` : 'Early dismissal 12:30', date: at(until(3, 1), 12, 30), type: 'event', assigneeId: p.other ?? p.me, include: true, quote: 'Early dismissal at 12:30 — Wednesday the week after next.' },
    { key: 'conf', title: 'Sign up for a parent–teacher conference slot', date: at(until(5), 17), type: 'task', assigneeId: p.me, include: true, quote: 'sign up for a slot by this Friday.' },
    { key: 'bake', title: 'Library bake sale (volunteer?)', date: at(until(5, 3), 15), type: 'event', include: false, quote: 'Bake sale for the library — volunteers needed.' },
  ];
}

export interface Race {
  id: string;
  name: string;
  date: string;
  miles: number;
  town: string;
  fee: string;
  distance: '5K' | '10K';
}

export function races(): Race[] {
  return [
    { id: 'race_1', name: 'Creekside Winter 5K', date: at(17, 8), miles: 4, town: 'Creekside', fee: '$25 (illustrative)', distance: '5K' },
    { id: 'race_2', name: 'Maple Grove Library Fun Run 5K', date: at(31, 9), miles: 9, town: 'Maple Grove', fee: '$20 (illustrative)', distance: '5K' },
    { id: 'race_3', name: 'Lakeshore Valentine 5K', date: at(45, 8, 30), miles: 18, town: 'Lakeshore', fee: '$30 (illustrative)', distance: '5K' },
    { id: 'race_4', name: 'Hill Country 5K Trail', date: at(52, 7, 30), miles: 34, town: 'Hill Country', fee: '$35 (illustrative)', distance: '5K' },
    { id: 'race_5', name: 'Riverside St. Patrick’s 5K', date: at(74, 9), miles: 22, town: 'Riverside', fee: '$28 (illustrative)', distance: '5K' },
    { id: 'race_6', name: 'Creekside Spring 10K', date: at(38, 8), miles: 6, town: 'Creekside', fee: '$35 (illustrative)', distance: '10K' },
    { id: 'race_7', name: 'Lakeshore Harbor 10K', date: at(66, 7, 30), miles: 21, town: 'Lakeshore', fee: '$40 (illustrative)', distance: '10K' },
  ];
}

export interface FollowMatch {
  id: string;
  kind: 'films' | 'music' | 'races';
  title: string;
  date: string;
  where: string;
  source: string;
  /** Disclosed referral (P07-D06); never reorders results. */
  referral?: string;
}

export function followMatches(): FollowMatch[] {
  return [
    { id: 'fm_1', kind: 'films', title: 'The Lantern House (horror) — opening night', date: at(4, 19, 30), where: 'Creekside Cinema', source: FILMS_SOURCE, referral: 'Tickets link is a disclosed referral (simulated).' },
    { id: 'fm_2', kind: 'films', title: 'Midnight classics: Night of the Pale Moon', date: at(11, 23, 45), where: 'Creekside Cinema', source: FILMS_SOURCE },
    { id: 'fm_3', kind: 'music', title: 'Sunday jazz brunch — Ada Fields Trio', date: at(5, 11), where: 'Riverside Jazz Club · 6 mi', source: MUSIC_SOURCE },
    { id: 'fm_4', kind: 'music', title: 'Late set: Marcus Bell Quartet', date: at(9, 21), where: 'Riverside Jazz Club · 6 mi', source: MUSIC_SOURCE },
    { id: 'fm_5', kind: 'music', title: 'Lakeshore Jazz Weekend', date: at(26, 14), where: 'Lakeshore Park · 18 mi', source: MUSIC_SOURCE },
    { id: 'fm_6', kind: 'races', title: 'Creekside Winter 5K', date: at(17, 8), where: 'Creekside · 4 mi', source: RACES_SOURCE },
  ];
}

export const DISTANCES: Record<string, number> = { fm_3: 6, fm_4: 6, fm_5: 18, fm_6: 4 };
