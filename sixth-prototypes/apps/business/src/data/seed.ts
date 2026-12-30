import { at } from '@px/prototype-data';
import { defaultConfig } from './config';
import type { BusinessState } from './types';

/**
 * Synthetic seed for the fictional Woodlands Family Dental (WFD) workspace.
 * Every name, phone and email is invented; 555 numbers and example.test
 * addresses only. Dates are relative to today.
 *
 * Inquiries are chosen to exercise identification: Taylor Brooks is a new
 * person, "J. Rivera" matches Jordan Rivera by phone, and Casey Morgan
 * partially matches Morgan Ellis by name only.
 */
export function seedBusiness(): BusinessState {
  const config = defaultConfig();
  return {
    config,
    draft: null,
    previewing: false,
    versions: [{ version: 1, at: at(-14, 10), by: 'Pat Morgan', changes: ['Initial configuration from the dental pack'], config }],
    roleKey: 'office_manager',
    customers: [
      { id: 'cus_jordan', name: 'Jordan Rivera', phone: '(281) 555-0140', email: 'jordan.rivera@example.test', status: 'active', tags: ['Recall due'], createdAt: at(-400) },
      { id: 'cus_priya', name: 'Priya Shah', phone: '(281) 555-0162', email: 'priya.shah@example.test', status: 'active', tags: ['Insurance'], createdAt: at(-220) },
      { id: 'cus_dana', name: 'Dana Lowe', phone: '(832) 555-0119', status: 'active', tags: [], createdAt: at(-90) },
      { id: 'cus_alex', name: 'Alex Chen', phone: '(713) 555-0188', email: 'alex.chen@example.test', status: 'new', tags: ['Quote sent'], createdAt: at(-6) },
      { id: 'cus_sam', name: 'Sam Park', phone: '(281) 555-0105', status: 'active', tags: [], createdAt: at(-700) },
      { id: 'cus_morgan', name: 'Morgan Ellis', phone: '(832) 555-0177', email: 'morgan.ellis@example.test', status: 'inactive', tags: [], createdAt: at(-1200) },
    ],
    inquiries: [
      { id: 'inq_taylor', name: 'Taylor Brooks', phone: '(281) 555-0133', email: 'taylor.brooks@example.test', source: 'web_form', reason: 'New patient cleaning, prefers mornings', receivedAt: at(0, 8, 12), status: 'new' },
      { id: 'inq_jrivera', name: 'J. Rivera', phone: '(281) 555-0140', source: 'phone', reason: 'Asked to move next visit', receivedAt: at(0, 7, 48), status: 'new' },
      { id: 'inq_casey', name: 'Casey Morgan', phone: '(713) 555-0151', source: 'referral', reason: 'Referred by a friend for whitening consult', receivedAt: at(-1, 15, 5), status: 'new' },
      { id: 'inq_old', name: 'Priya Shah', phone: '(281) 555-0162', source: 'web_form', reason: 'Question about crown coverage', receivedAt: at(-5, 10, 30), status: 'linked', customerId: 'cus_priya', resolution: 'associated', resolvedBy: 'Maria Lopez', resolvedAt: at(-5, 11) },
    ],
    tasks: [
      { id: 'tsk_1', title: 'Confirm appointment', kind: 'confirm', customerId: 'cus_jordan', due: at(-1, 15), done: false, owner: 'Maria Lopez' },
      { id: 'tsk_2', title: 'Insurance follow-up', kind: 'follow_up', customerId: 'cus_priya', due: at(-1, 11), done: false, owner: 'Maria Lopez' },
      { id: 'tsk_3', title: 'Follow up on quote', kind: 'follow_up', customerId: 'cus_alex', due: at(0, 13), done: false, owner: 'Maria Lopez' },
      { id: 'tsk_4', title: 'Return call', kind: 'call', customerId: 'cus_dana', due: at(0, 16), done: false, owner: 'Chris Nguyen' },
      { id: 'tsk_5', title: 'Send recall reminder', kind: 'follow_up', customerId: 'cus_sam', due: at(2, 10), done: false, owner: 'Maria Lopez' },
      { id: 'tsk_6', title: 'Order impression trays', kind: 'admin', due: at(3, 12), done: false, owner: 'Chris Nguyen' },
      { id: 'tsk_7', title: 'Coverage question answered', kind: 'follow_up', customerId: 'cus_priya', due: at(-4, 10), done: true, completedAt: at(-4, 15), owner: 'Maria Lopez' },
    ],
    appointments: [
      { id: 'apt_1', customerId: 'cus_sam', kind: 'visit', title: 'Hygiene visit', start: at(0, 9), end: at(0, 10), status: 'confirmed', source: 'pms_simulated' },
      { id: 'apt_2', customerId: 'cus_jordan', kind: 'visit', title: 'Recall exam', start: at(0, 11, 30), end: at(0, 12), status: 'unconfirmed', source: 'pms_simulated' },
      { id: 'apt_3', customerId: 'cus_priya', kind: 'visit', title: 'Crown seat', start: at(0, 14), end: at(0, 15), status: 'confirmed', source: 'pms_simulated' },
      { id: 'apt_4', customerId: 'cus_dana', kind: 'visit', title: 'Consultation', start: at(1, 10), end: at(1, 10, 45), status: 'requested', source: 'sixth' },
      { id: 'apt_5', kind: 'internal', title: 'Team huddle', start: at(1, 8), end: at(1, 8, 20), status: 'confirmed', source: 'sixth' },
      { id: 'apt_6', customerId: 'cus_alex', kind: 'visit', title: 'Whitening consult', start: at(3, 15), end: at(3, 15, 30), status: 'confirmed', source: 'pms_simulated' },
    ],
    activity: [
      { id: 'act_1', at: at(-5, 11), actor: 'Maria Lopez', kind: 'inquiry', customerId: 'cus_priya', text: 'Associated a web inquiry with Priya Shah (not merged).' },
      { id: 'act_2', at: at(-4, 15), actor: 'Maria Lopez', kind: 'task', customerId: 'cus_priya', text: 'Completed "Coverage question answered".' },
      { id: 'act_3', at: at(-1, 16, 20), actor: 'Maria Lopez', kind: 'note', customerId: 'cus_priya', text: 'Called about coverage; left a voicemail.' },
      { id: 'act_4', at: at(-1, 15, 5), actor: 'System', kind: 'inquiry', text: 'Referral inquiry received from Casey Morgan.' },
      { id: 'act_5', at: at(0, 7, 48), actor: 'System', kind: 'inquiry', text: 'Phone inquiry logged from J. Rivera.' },
      { id: 'act_6', at: at(0, 8, 12), actor: 'System', kind: 'inquiry', text: 'Web form inquiry received from Taylor Brooks.' },
      { id: 'act_7', at: at(-14, 10), actor: 'Pat Morgan', kind: 'config', text: 'Workspace configured from the dental pack (version 1).' },
      { id: 'act_8', at: at(-35, 9), actor: 'Chris Nguyen', kind: 'customer', customerId: 'cus_jordan', text: 'Created the record for Jordan Rivera.' },
      { id: 'act_9', at: at(-3, 10, 30), actor: 'Chris Nguyen', kind: 'schedule', customerId: 'cus_jordan', text: 'Recall exam synced from the practice system (simulated), not yet confirmed.' },
      { id: 'act_10', at: at(-2, 14), actor: 'Maria Lopez', kind: 'task', customerId: 'cus_jordan', text: 'Created follow-up "Confirm appointment" for Jordan Rivera, owned by Maria.' },
      { id: 'act_11', at: at(-6, 11), actor: 'Chris Nguyen', kind: 'task', customerId: 'cus_alex', text: 'Created follow-up "Follow up on quote" for Alex Chen, owned by Maria.' },
      { id: 'act_12', at: at(-9, 16), actor: 'Maria Lopez', kind: 'note', customerId: 'cus_dana', text: 'Asked to be called back after 3 PM on weekdays.' },
      { id: 'act_13', at: at(-20, 9, 15), actor: 'Chris Nguyen', kind: 'schedule', customerId: 'cus_sam', text: 'Hygiene visit confirmed by the practice system (simulated).' },
    ],
    notifications: [
      { id: 'ntf_1', kind: 'attention', title: '2 follow-ups are overdue', body: 'Jordan Rivera and Priya Shah', href: '/tasks?view=overdue', createdAt: at(0, 8), read: false },
      { id: 'ntf_2', kind: 'update', title: 'New web inquiry', body: 'Taylor Brooks · new patient cleaning', href: '/inquiries/inq_taylor', createdAt: at(0, 8, 12), read: false, recordId: 'inq_taylor' },
      { id: 'ntf_3', kind: 'system', title: 'Practice system synced', body: 'Simulated PMS read, 4 min ago', createdAt: at(0, 7, 30), read: true },
    ],
  };
}
