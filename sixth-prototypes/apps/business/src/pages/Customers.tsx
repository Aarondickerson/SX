import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, EmptyState, FilterChips, Icon, Input, Page, PageHeader, Select, Status } from '@px/design-system';
import { isSameDay } from '@px/prototype-data';
import { useBusiness, useConfig } from '../data/store';
import type { Customer } from '../data/types';
import { useCan } from '../hooks/access';
import { useLoad } from '../hooks/io';
import { LoadGate, fmtDate } from '../components/Page';
import { CustomerForm } from '../components/CustomerForm';
import { bucketOf } from '../components/taskItems';
import { ShowMore, useCapped } from '../components/ShowMore';

const STATUS_TONE = { new: 'accent', active: 'good', inactive: 'neutral' } as const;
const STATUS_LABEL = { new: 'New', active: 'Active', inactive: 'Inactive' } as const;

export function CustomersPage() {
  const cfg = useConfig();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const s = useBusiness((x) => x);
  const { phase, retry } = useLoad('customers');
  const canWrite = useCan('business.customer.create').allowed;
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | Customer['status']>('all');
  const [tag, setTag] = useState('');
  const creating = params.get('new') === '1';

  const tags = useMemo(() => [...new Set(s.customers.flatMap((c) => c.tags))].sort(), [s.customers]);
  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const digits = needle.replace(/\D/g, '');
    return s.customers
      .filter((c) => status === 'all' || c.status === status)
      .filter((c) => !tag || c.tags.includes(tag))
      .filter(
        (c) =>
          !needle ||
          c.name.toLowerCase().includes(needle) ||
          (c.email ?? '').toLowerCase().includes(needle) ||
          (digits.length >= 3 && (c.phone ?? '').replace(/\D/g, '').includes(digits)) ||
          c.tags.some((t) => t.toLowerCase().includes(needle)),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [s.customers, q, status, tag]);
  const cap = useCapped(rows, 25, `${q}|${status}|${tag}`);

  const openFollowUps = (id: string) => s.tasks.filter((t) => t.customerId === id && !t.done);
  const nextVisit = (id: string) =>
    s.appointments
      .filter((a) => a.customerId === id && a.status !== 'cancelled' && (new Date(a.start) > new Date() || isSameDay(a.start)))
      .sort((a, b) => a.start.localeCompare(b.start))[0];
  const count = (st: Customer['status']) => s.customers.filter((c) => c.status === st).length;
  const filtered = q || status !== 'all' || tag;

  return (
    <Page>
      <PageHeader
        title={cfg.terms.customers}
        description={phase === 'ready' ? `${s.customers.length} ${cfg.terms.customers.toLowerCase()} on file.` : undefined}
        actions={
          canWrite && (
            <Button variant="primary" icon="plus" onClick={() => setParams({ new: '1' })}>
              New {cfg.terms.customer.toLowerCase()}
            </Button>
          )
        }
      />
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-[220px] flex-1">
            <Input aria-label={`Search ${cfg.terms.customers.toLowerCase()}`} placeholder="Search by name, phone, email or tag" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <Select aria-label="Filter by tag" value={tag} onChange={(e) => setTag(e.target.value)} className="w-[180px]">
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>
        <FilterChips
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            { value: 'all', label: 'All', count: s.customers.length },
            { value: 'new', label: 'New', count: count('new') },
            { value: 'active', label: 'Active', count: count('active') },
            { value: 'inactive', label: 'Inactive', count: count('inactive') },
          ]}
        />
      </div>

      <LoadGate phase={phase} retry={retry} label={cfg.terms.customers.toLowerCase()} rows={6}>
        {rows.length === 0 ? (
          filtered ? (
            <EmptyState
              icon="search"
              title="No matches"
              body="Try a different name, the last four digits of a phone number, or clear the filters."
              action={
                <Button
                  onClick={() => {
                    setQ('');
                    setStatus('all');
                    setTag('');
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState icon="users" title={`No ${cfg.terms.customers.toLowerCase()} yet`} body="Create one, or review an inquiry to add the person." />
          )
        ) : (
          <>
            <ul role="list" aria-label={cfg.terms.customers} className="divide-y divide-line border-y border-line">
              {cap.visible.map((c) => {
                const open = openFollowUps(c.id);
                const overdue = open.filter((t) => bucketOf(t) === 'overdue').length;
                const visit = nextVisit(c.id);
                return (
                  <li key={c.id}>
                    <Link to={`/customers/${c.id}`} className="grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 px-1 py-2.5 hover:bg-elevated md:grid-cols-[1.4fr_1fr_1fr_auto]">
                      <span className="min-w-0">
                        <span className="block truncate text-body font-medium text-ink">{c.name}</span>
                        <span className="block truncate text-caption text-muted">{[c.phone, c.email].filter(Boolean).join(' · ')}</span>
                      </span>
                      <span className="hidden text-caption text-ink-strong md:block">
                        {open.length ? `${open.length} open follow-up${open.length === 1 ? '' : 's'}` : 'No open follow-ups'}
                        {overdue > 0 && <span className="text-bad-text"> · {overdue} overdue</span>}
                      </span>
                      <span className="hidden text-caption text-ink-strong md:block">{visit ? `Next: ${fmtDate.format(new Date(visit.start))}${visit.status === 'requested' ? ' (requested)' : ''}` : 'No visit on file'}</span>
                      <span className="flex items-center gap-2">
                        <Status tone={STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Status>
                        <Icon name="chevronRight" size={16} className="text-muted" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <ShowMore cap={cap} noun={cfg.terms.customers.toLowerCase()} />
          </>
        )}
      </LoadGate>

      <CustomerForm
        open={creating}
        onClose={() => setParams({})}
        onSaved={(c) => navigate(`/customers/${c.id}`)}
      />
    </Page>
  );
}
