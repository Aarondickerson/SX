import { at } from '@px/prototype-data';
import type { BusinessState } from './types';

/**
 * Synthetic seed for the fictional Woodlands Family Dental (WFD) workspace.
 * Every name, phone and email is invented; 555 numbers and example.test
 * addresses only. Dates are relative to today.
 */
export function seedBusiness(): BusinessState {
  return {
    workspace: {
      name: 'Woodlands Family Dental',
      short: 'WFD',
      industry: 'dental',
      accent: null,
      terms: { customer: 'Patient', customers: 'Patients' },
    },
    roleKey: 'office_manager',
    customers: [
      { id: 'cus_jordan', name: 'Jordan Rivera', phone: '(281) 555-0140', email: 'jordan.rivera@example.test', status: 'active', tags: ['Recall due'] },
      { id: 'cus_priya', name: 'Priya Shah', phone: '(281) 555-0162', email: 'priya.shah@example.test', status: 'active', tags: ['Insurance'] },
      { id: 'cus_dana', name: 'Dana Lowe', phone: '(832) 555-0119', status: 'active', tags: [] },
      { id: 'cus_alex', name: 'Alex Chen', phone: '(713) 555-0188', email: 'alex.chen@example.test', status: 'new', tags: ['Quote sent'] },
      { id: 'cus_sam', name: 'Sam Park', phone: '(281) 555-0105', status: 'active', tags: [] },
      { id: 'cus_morgan', name: 'Morgan Ellis', phone: '(832) 555-0177', email: 'morgan.ellis@example.test', status: 'inactive', tags: [] },
    ],
    inquiries: [
      {
        id: 'inq_1',
        name: 'Taylor Brooks',
        phone: '(281) 555-0133',
        email: 'taylor.brooks@example.test',
        source: 'web_form',
        reason: 'New patient cleaning, prefers mornings',
        receivedAt: at(0, 8, 12),
        status: 'new',
      },
      {
        id: 'inq_2',
        name: 'Jordan Rivera',
        phone: '(281) 555-0140',
        source: 'phone',
        reason: 'Asked to move next visit',
        receivedAt: at(0, 7, 48),
        status: 'new',
      },
    ],
    tasks: [
      { id: 'tsk_1', title: 'Confirm appointment', kind: 'confirm', customerId: 'cus_jordan', due: at(-1, 15), done: false, owner: 'Maria' },
      { id: 'tsk_2', title: 'Insurance follow-up', kind: 'follow_up', customerId: 'cus_priya', due: at(-1, 11), done: false, owner: 'Maria' },
      { id: 'tsk_3', title: 'Follow up on quote', kind: 'follow_up', customerId: 'cus_alex', due: at(0, 13), done: false, owner: 'Maria' },
      { id: 'tsk_4', title: 'Return call', kind: 'call', customerId: 'cus_dana', due: at(0, 16), done: false, owner: 'Chris' },
      { id: 'tsk_5', title: 'Send recall reminder', kind: 'follow_up', customerId: 'cus_sam', due: at(2, 10), done: false, owner: 'Maria' },
    ],
    appointments: [
      { id: 'apt_1', customerId: 'cus_sam', title: 'Hygiene visit', start: at(0, 9), end: at(0, 10), status: 'confirmed', source: 'pms_simulated' },
      { id: 'apt_2', customerId: 'cus_jordan', title: 'Recall exam', start: at(0, 11, 30), end: at(0, 12), status: 'unconfirmed', source: 'pms_simulated' },
      { id: 'apt_3', customerId: 'cus_priya', title: 'Crown seat', start: at(0, 14), end: at(0, 15), status: 'confirmed', source: 'pms_simulated' },
      { id: 'apt_4', customerId: 'cus_dana', title: 'Consultation', start: at(1, 10), end: at(1, 10, 45), status: 'requested', source: 'sixth' },
    ],
    activity: [
      { id: 'act_1', at: at(-1, 16, 20), actor: 'Maria', customerId: 'cus_priya', text: 'Called about coverage; left a voicemail.' },
      { id: 'act_2', at: at(0, 8, 12), actor: 'System', text: 'Web form inquiry received from Taylor Brooks.' },
    ],
    notifications: [
      { id: 'ntf_1', kind: 'attention', title: '2 follow-ups are overdue', body: 'Jordan Rivera and Priya Shah', href: '/tasks', createdAt: at(0, 8), read: false },
      { id: 'ntf_2', kind: 'update', title: 'New web inquiry', body: 'Taylor Brooks · new patient cleaning', href: '/inquiries', createdAt: at(0, 8, 12), read: false, recordId: 'inq_1' },
      { id: 'ntf_3', kind: 'system', title: 'Practice system synced', body: 'Simulated PMS read, 4 min ago', createdAt: at(0, 7, 30), read: true },
    ],
  };
}
