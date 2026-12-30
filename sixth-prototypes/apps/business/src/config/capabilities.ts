import { createRegistry, type CapabilityContract } from '@px/shared-capabilities';

const base = { version: 1, product: 'business' as const, context: 'business' as const, idempotent: true };

/**
 * Business capability set (S6-05). Direct controls and Sixth invoke the same
 * contracts, and each surface is checked independently. Role permissions come
 * from config/roles.ts; Configuration can switch off what Sixth may do.
 */
const contracts: CapabilityContract[] = [
  { ...base, id: 'business.customer.create', label: 'Create a person', summary: 'Adds a new person record.', risk: 'reversible', surfaces: ['direct'], inputs: [{ key: 'name', label: 'Name', type: 'text', required: true }], requires: ['customers.write'] },
  { ...base, id: 'business.customer.update', label: 'Edit a person', summary: 'Changes contact details, status or tags.', risk: 'reversible', surfaces: ['direct'], inputs: [], requires: ['customers.write'] },
  { ...base, id: 'business.customer.delete', label: 'Delete a person', summary: 'Removes the record and its open follow-ups and requests.', risk: 'consequential', surfaces: ['direct'], inputs: [], requires: ['customers.write'], idempotent: false },
  { ...base, id: 'business.inquiry.review', label: 'Review an inquiry', summary: 'Associates an inquiry with a person, creates one, or closes it.', risk: 'reversible', surfaces: ['direct'], inputs: [], requires: ['inquiries.review'] },
  {
    ...base,
    id: 'business.task.create',
    label: 'Create follow-up',
    summary: 'Adds a follow-up task with an owner and a due time.',
    risk: 'reversible',
    surfaces: ['direct', 'intelligence'],
    inputs: [
      { key: 'title', label: 'Task', type: 'text', required: true },
      { key: 'customer', label: 'Person', type: 'text' },
      { key: 'due', label: 'Due', type: 'datetime', required: true },
    ],
    requires: ['tasks.write'],
    intelligenceCost: { units: 1, display: '$0.01' },
  },
  { ...base, id: 'business.task.complete', label: 'Complete a follow-up', summary: 'Marks a follow-up done or reopens it.', risk: 'reversible', surfaces: ['direct'], inputs: [], requires: ['tasks.write'] },
  {
    ...base,
    id: 'business.appointment.request',
    label: 'Request appointment',
    summary: 'Sends an appointment request to the practice system. A request is not a booking.',
    risk: 'consequential',
    surfaces: ['direct', 'intelligence'],
    inputs: [
      { key: 'customer', label: 'Person', type: 'text', required: true },
      { key: 'start', label: 'Requested time', type: 'datetime', required: true },
    ],
    requires: ['schedule.request'],
    simulated: true,
    intelligenceCost: { units: 2, display: '$0.02' },
  },
  { ...base, id: 'business.appointment.confirm', label: 'Record practice-system confirmation', summary: 'Marks a request confirmed once the practice system books it.', risk: 'reversible', surfaces: ['direct'], inputs: [], requires: ['schedule.confirm'], simulated: true },
  { ...base, id: 'business.meeting.create', label: 'Add internal meeting', summary: 'Adds a staff meeting to the schedule. Not sent to the practice system.', risk: 'reversible', surfaces: ['direct'], inputs: [], requires: ['schedule.request'] },
  {
    ...base,
    id: 'business.report.summarize',
    label: 'Summarize this week',
    summary: 'Drafts a plain-language summary from the basic report metrics.',
    risk: 'draft',
    surfaces: ['intelligence'],
    inputs: [],
    requires: ['reports.read'],
    intelligenceCost: { units: 3, display: '$0.03' },
  },
  { ...base, id: 'business.config.commit', label: 'Commit configuration', summary: 'Applies previewed configuration as a new version.', risk: 'consequential', surfaces: ['direct'], inputs: [], requires: ['config.write'] },
  {
    ...base,
    id: 'business.campaign.publish',
    label: 'Publish campaign',
    summary: 'Publishes a marketing campaign.',
    risk: 'consequential',
    surfaces: ['direct', 'intelligence'],
    inputs: [],
    requires: ['campaigns.publish'],
    idempotent: false,
    deferred: { reason: 'Growth & marketing is outside the PX-01 Business slice.', phase: 'a later phase' },
  },
  {
    ...base,
    id: 'business.service.request',
    label: 'Request a service',
    summary: 'Asks The Ward for a quoted service.',
    risk: 'consequential',
    surfaces: ['direct'],
    inputs: [],
    requires: ['services.request'],
    deferred: { reason: 'Shared service requests are staged after the core (U10).', phase: 'a later phase' },
  },
];

export const businessRegistry = createRegistry(contracts);
