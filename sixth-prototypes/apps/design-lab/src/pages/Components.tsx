import { useState } from 'react';
import {
  AgendaList,
  Board,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  DataTable,
  DeferredNote,
  Drawer,
  EmptyState,
  ErrorState,
  Field,
  FilterChips,
  Grid,
  GridItem,
  IconButton,
  Input,
  LoadingRows,
  Modal,
  MonthGrid,
  NotificationsButton,
  Page,
  PageHeader,
  PermissionNote,
  SearchBox,
  Section,
  Select,
  SimulatedTag,
  Status,
  TabPanel,
  Tabs,
  TaskList,
  Toggle,
  Toolbar,
  ViewSwitcher,
  WriteStatus,
  type AgendaEntry,
  type NotificationItem,
  type TaskItem,
} from '@px/design-system';
import { FailureCard, IntelligenceConsole, ProposalCard, type Failure, type Proposal } from '@px/intelligence-adapter';
import { LAB_ACTOR, LAB_SUGGESTIONS, labIntelligence } from '../lab-console';
import type { CapabilityContract } from '@px/shared-capabilities';

const day = (h: number, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

const CAP: CapabilityContract = {
  id: 'task.create',
  version: 1,
  product: 'shared',
  label: 'Create a task',
  summary: 'Adds a task to the list.',
  context: 'business',
  risk: 'reversible',
  surfaces: ['direct', 'intelligence'],
  inputs: [
    { key: 'title', label: 'Title', type: 'text', required: true },
    { key: 'due', label: 'Due', type: 'datetime' },
  ],
  requires: ['tasks.edit'],
  idempotent: false,
  intelligenceCost: { units: 1, display: '1 unit' },
};

const PROPOSAL: Proposal = {
  kind: 'proposal',
  id: 'p1',
  capability: CAP,
  intent: 'Remind me to call Oak Lane back tomorrow',
  context: { label: 'Today' },
  inputs: { title: 'Call Oak Lane back', due: day(33) },
  proposedResult: 'Adds “Call Oak Lane back” to your tasks, due tomorrow at 9:00.',
  permissions: { risk: 'reversible', needsConfirmation: false, requires: ['tasks.edit'] },
  sources: [{ label: 'Customer: Oak Lane', kind: 'record' }],
  cost: { units: 1, display: '1 unit' },
  simulated: true,
};

const FAILURE: Failure = {
  kind: 'failure',
  failure: 'unauthorized',
  title: 'You can’t change payroll',
  message: 'Only owners can run payroll. Nothing changed.',
  recovery: [
    { id: 'do_manually', label: 'Open payroll settings' },
    { id: 'clarify', label: 'Rephrase' },
  ],
};

const TASKS: TaskItem[] = [
  { id: 't1', title: 'Send Harbour Rd quote', done: false, status: { tone: 'bad', label: 'Overdue' }, meta: 'Customer follow-up' },
  { id: 't2', title: 'Order radiator valves', done: false, status: { tone: 'warn', label: 'Due today' } },
  { id: 't3', title: 'Confirm Friday visit with a very long customer name that must wrap rather than overflow the card', done: true },
];

const onDay = (offset: number, h: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};
const MONTH: AgendaEntry[] = [
  { id: 'm1', title: 'Boiler service', start: onDay(0, 9), meta: 'Oak Lane' },
  { id: 'm2', title: 'Leak check', start: onDay(0, 13), meta: 'Mill Court' },
  { id: 'm3', title: 'Annual check', start: onDay(2, 16), meta: 'Park View' },
  { id: 'm4', title: 'Quote visit', start: onDay(5, 10), meta: 'Harbour Rd' },
];
const keyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const NOTES: NotificationItem[] = [
  { id: 'n1', title: 'Access request: Payroll', body: 'Sam asked through Sixth. Simulated, in-app only.', read: false, createdAt: day(9, 12) },
  { id: 'n2', title: 'Invoice INV-1039 is overdue', read: true, createdAt: day(8, 0) },
];

const ROWS = [
  { id: 'r1', name: 'Oak Lane', city: 'Northfield', jobs: 4, owed: 240 },
  { id: 'r2', name: 'Mill Court', city: 'Riverside', jobs: 2, owed: 610 },
  { id: 'r3', name: 'Elm Row', city: 'Northfield', jobs: 7, owed: 1180 },
];

function States() {
  return (
    <Grid>
      <GridItem span={{ md: 4, lg: 3 }}>
        <Card title="Empty">
          <EmptyState title="No tasks yet" body="Tasks you or Sixth add show here." action={<Button size="sm">Add a task</Button>} />
        </Card>
      </GridItem>
      <GridItem span={{ md: 4, lg: 3 }}>
        <Card title="Loading">
          <LoadingRows rows={3} label="Loading tasks" />
        </Card>
      </GridItem>
      <GridItem span={{ md: 4, lg: 3 }}>
        <Card title="Error">
          <ErrorState onRetry={() => undefined} />
        </Card>
      </GridItem>
      <GridItem span={{ md: 4, lg: 3 }}>
        <Card title="Success and saving">
          <div className="flex flex-col gap-2">
            <WriteStatus phase="saved" />
            <WriteStatus phase="saving" />
            <WriteStatus phase="failed" onRetry={() => undefined} />
          </div>
        </Card>
      </GridItem>
      <GridItem span={{ md: 4, lg: 6 }}>
        <Card title="Permission and deferral">
          <PermissionNote role="Technician" what="change pricing" />
          <DeferredNote feature="Payroll" phase="later phase" />
        </Card>
      </GridItem>
    </Grid>
  );
}

export function Components() {
  const [tab, setTab] = useState<'overview' | 'jobs' | 'billing'>('overview');
  const [filter, setFilter] = useState<'all' | 'mine' | 'overdue'>('all');
  const [view, setView] = useState<'list' | 'board' | 'calendar'>('list');
  const [check, setCheck] = useState(true);
  const [toggle, setToggle] = useState(false);
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [notes, setNotes] = useState(NOTES);
  const [tasks, setTasks] = useState(TASKS);
  const [opened, setOpened] = useState<string | null>(null);
  const [month, setMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => keyOf(new Date()));
  const [drawer, setDrawer] = useState(false);
  const dayEntries = MONTH.filter((e) => keyOf(new Date(e.start)) === selectedDay);

  return (
    <Page>
      <PageHeader
        eyebrow="Foundation"
        title="Components and states"
        description="Every shared primitive both apps use, with its variants and interaction states. One implementation each. This page sits outside any density provider, so it shows the defaults an app gets before it adopts one."
        tabs={<Tabs idBase="lab" label="Example tabs" value={tab} onChange={setTab} tabs={[{ value: 'overview', label: 'Overview' }, { value: 'jobs', label: 'Jobs', count: 12 }, { value: 'billing', label: 'Billing' }]} />}
      />
      <TabPanel idBase="lab" value={tab}>
        <p className="text-caption text-muted">The tab row sits inside the page header, on the same left edge as the title and content.</p>
      </TabPanel>

      <Section title="Buttons" description="Primary, secondary, quiet, danger; small and default; disabled. Tab through to see the focus ring.">
        <Toolbar
          label="Button variants"
          start={
            <>
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="quiet">Quiet</Button>
              <Button variant="danger">Delete</Button>
              <Button disabled>Disabled</Button>
              <Button size="sm" variant="secondary">
                Small
              </Button>
              <IconButton icon="plus" label="Add" />
            </>
          }
        />
      </Section>

      <Section title="Inputs and selection">
        <Grid>
          <GridItem span={{ md: 4, lg: 4 }}>
            <Field label="Customer name" hint="As it appears on invoices.">
              {(p) => <Input {...p} defaultValue="Oak Lane" />}
            </Field>
          </GridItem>
          <GridItem span={{ md: 4, lg: 4 }}>
            <Field label="Email" error="Enter an email like name@example.com." required>
              {(p) => <Input {...p} defaultValue="oaklane" />}
            </Field>
          </GridItem>
          <GridItem span={{ md: 4, lg: 4 }}>
            <Field label="Technician">
              {(p) => (
                <Select {...p} defaultValue="priya">
                  <option value="priya">Priya</option>
                  <option value="sam">Sam</option>
                </Select>
              )}
            </Field>
          </GridItem>
          <GridItem span={{ md: 4, lg: 4 }}>
            <Checkbox checked={check} onChange={setCheck} label="Send a reminder" />
            <Toggle checked={toggle} onChange={setToggle} label="Quiet mode" description="Hide updates; keep attention items." />
          </GridItem>
          <GridItem span={{ md: 8, lg: 8 }}>
            <Toolbar
              label="Filters and views"
              start={<FilterChips label="Filter" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All', count: 12 }, { value: 'mine', label: 'Mine', count: 4 }, { value: 'overdue', label: 'Overdue', count: 1 }]} />}
              end={<ViewSwitcher value={view} onChange={setView} views={['list', 'board', 'calendar']} />}
            />
          </GridItem>
        </Grid>
      </Section>

      <Section title="Search, status and notifications">
        <Toolbar
          label="Search and notifications"
          start={<SearchBox placeholder="Search customers" query={(q) => ROWS.filter((r) => r.name.toLowerCase().includes(q.toLowerCase())).map((r) => ({ id: r.id, kind: 'customer', title: r.name, subtitle: r.city, href: '/components' }))} />}
          end={
            <>
              <Status tone="good">On track</Status>
              <Status tone="warn">Due soon</Status>
              <Status tone="bad">Overdue</Status>
              <Status tone="accent">New</Status>
              <SimulatedTag />
              <NotificationsButton items={notes} onOpenItem={(n) => setNotes((l) => l.map((x) => (x.id === n.id ? { ...x, read: true } : x)))} onMarkAllRead={() => setNotes((l) => l.map((x) => ({ ...x, read: true })))} />
            </>
          }
        />
      </Section>

      <Section title="Cards, lists and tables" description="One container style: 1 px border, no shadow, one card-title style.">
        <Grid>
          <GridItem span={{ md: 4, lg: 4 }}>
            <Card title="Tasks" eyebrow="Card" actions={<Button size="sm" variant="quiet">View all</Button>}>
              <TaskList label="Tasks" items={tasks} onToggle={(id, done) => setTasks((l) => l.map((t) => (t.id === id ? { ...t, done } : t)))} />
            </Card>
          </GridItem>
          <GridItem span={{ md: 4, lg: 4 }}>
            <Card title="Agenda" eyebrow="Card">
              <AgendaList label="Today" onOpen={(id) => setOpened(id)} entries={[{ id: 'a1', title: 'Boiler service', start: day(9), end: day(10), meta: 'Oak Lane' }, { id: 'a2', title: 'Leak check', start: day(13, 30), meta: 'Mill Court', tone: 'warn' }]} />
              <p className="text-caption text-muted" aria-live="polite">{opened ? `Opened ${opened === 'a1' ? 'Boiler service' : 'Leak check'}` : 'Select an item to open it.'}</p>
            </Card>
          </GridItem>
          <GridItem span={{ md: 8, lg: 4 }}>
            <Card tone="sixth" title="Prepared by Sixth" eyebrow="Sixth card">
              <p className="text-body text-ink-strong">Three customers have unpaid invoices over 30 days.</p>
            </Card>
          </GridItem>
          <GridItem span={{ md: 8, lg: 7 }}>
            <DataTable
              caption="Customers"
              rows={ROWS}
              rowKey={(r) => r.id}
              columns={[
                { key: 'name', header: 'Customer', cell: (r) => r.name },
                { key: 'city', header: 'Area', cell: (r) => r.city, priority: 'secondary' },
                { key: 'jobs', header: 'Jobs', cell: (r) => r.jobs, align: 'end' },
                { key: 'owed', header: 'Owed', cell: (r) => `$${r.owed}`, align: 'end' },
              ]}
            />
          </GridItem>
          <GridItem span={{ md: 8, lg: 5 }}>
            <Board
              label="Pipeline"
              itemKey={(r) => r.id}
              columns={[
                { key: 'new', title: 'New', items: [ROWS[0]] },
                { key: 'won', title: 'Won', items: [ROWS[1], ROWS[2]] },
                { key: 'lost', title: 'Lost', items: [] },
              ]}
              renderItem={(r) => <div className="rounded-control border border-line bg-surface p-3 text-sm">{r.name}</div>}
            />
          </GridItem>
        </Grid>
      </Section>

      <Section title="Planning" description="Month grid: days with entries show a count; arrow keys move between days.">
        <Grid>
          <GridItem span={{ md: 5, lg: 7 }}>
            <Card title="Month" eyebrow="MonthGrid">
              <MonthGrid month={month} entries={MONTH} selected={selectedDay} onSelect={setSelectedDay} onMonthChange={setMonth} />
            </Card>
          </GridItem>
          <GridItem span={{ md: 3, lg: 5 }}>
            <Card title="Selected day" eyebrow="AgendaList">
              <AgendaList label={selectedDay} entries={dayEntries} emptyText="Nothing on this day." />
            </Card>
          </GridItem>
        </Grid>
      </Section>

      <Section title="Dialogs">
        <Toolbar
          label="Dialogs"
          start={
            <>
              <Button variant="secondary" onClick={() => setModal(true)}>
                Open dialog
              </Button>
              <Button variant="danger" onClick={() => setConfirm(true)}>
                Delete customer…
              </Button>
              <Button variant="secondary" onClick={() => setDrawer(true)}>
                Open drawer
              </Button>
            </>
          }
        />
        <Modal open={modal} onClose={() => setModal(false)} title="Edit visit" description="Changes save when you press Save." footer={<Button onClick={() => setModal(false)}>Save</Button>}>
          <Field label="Notes">{(p) => <Input {...p} />}</Field>
        </Modal>
        <Drawer open={drawer} onClose={() => setDrawer(false)} title="Visit details" footer={<Button onClick={() => setDrawer(false)}>Done</Button>}>
          <div className="flex flex-col gap-component">
            <p className="text-body text-ink-strong">Boiler service at Oak Lane, 9:00–10:00. Escape or the scrim closes the drawer and returns focus to the button that opened it.</p>
            <Field label="Notes">{(p) => <Input {...p} />}</Field>
          </div>
        </Drawer>
        <ConfirmDialog open={confirm} title="Delete Oak Lane?" description="Their jobs and invoices stay; the customer record goes." confirmLabel="Delete customer" tone="danger" onConfirm={() => setConfirm(false)} onCancel={() => setConfirm(false)} />
      </Section>

      <Section title="Empty, loading, success and error states">
        <States />
      </Section>

      <Section title="Contextual Sixth" description="The shared console, live against a synthetic adapter, and its proposal and failure cards. Nothing runs until confirmed.">
        <Grid>
          <GridItem span={{ md: 8, lg: 12 }}>
            <Card title="Ask Sixth" eyebrow="IntelligenceConsole · live, synthetic" tone="sixth">
              <IntelligenceConsole adapter={labIntelligence} actor={LAB_ACTOR} context={{ label: 'Design Lab', route: '/components' }} suggestions={LAB_SUGGESTIONS} />
            </Card>
          </GridItem>
          <GridItem span={{ md: 4, lg: 6 }}>
            <ProposalCard proposal={PROPOSAL} phase="proposed" onConfirm={() => undefined} onCancel={() => undefined} />
          </GridItem>
          <GridItem span={{ md: 4, lg: 6 }}>
            <FailureCard failure={FAILURE} onRecover={() => undefined} />
          </GridItem>
        </Grid>
      </Section>
    </Page>
  );
}
