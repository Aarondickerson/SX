import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table';
import { Page, PageHeader } from '@/components/PageHeader';
import { Avatar, Button, ConfidenceBar, IconButton, Segmented, StatusDot } from '@/components/ui/primitives';
import { Input } from '@/components/ui/primitives';
import { Icon } from '@/components/icons';
import { Drawer } from '@/components/ui/overlay';
import { EmptyState, ErrorState, LoadingRows, PermissionDenied } from '@/components/ui/states';
import { RecordPanel } from '@/components/record/RecordPanel';
import { NewInquiryModal } from '@/components/NewInquiryModal';
import { TypeBadge, sourceLabel } from '@/components/contact-bits';
import { useSession } from '@/lib/session';
import { ROLES } from '@/lib/config';
import { useContactsData } from '@/lib/data';
import { fullName, initials, relTime } from '@/lib/format';
import type { Contact } from '@/lib/types';

const col = createColumnHelper<Contact>();

export default function Patients() {
  const { locationId, user } = useSession();
  const nav = useNavigate();
  const [tab, setTab] = useState<'all' | 'patient' | 'inquiry'>('all');
  const [query, setQuery] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'lastActivityAt', desc: true }]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  const { contacts, isLoading, isError, isPermissionDenied, error, refetch } =
    useContactsData(locationId);

  const data = useMemo(() => {
    if (tab === 'all') return contacts;
    return contacts.filter((c) => c.type === tab);
  }, [contacts, tab]);

  const columns = useMemo(
    () => [
      col.accessor((c) => fullName(c), {
        id: 'name',
        header: 'Name',
        cell: (ctx) => {
          const c = ctx.row.original;
          return (
            <div className="flex items-center gap-3">
              <Avatar initials={initials(c)} size={36} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold text-ink-pri">{fullName(c)}</span>
                  <TypeBadge type={c.type} />
                </div>
                <div className="flex items-center gap-1.5 text-xs text-ink-sec">
                  <StatusDot tone={c.statusNote?.toLowerCase().includes('overdue') ? 'red' : c.type === 'patient' ? 'green' : 'plum'} size={6} />
                  {c.statusNote}
                </div>
              </div>
            </div>
          );
        },
      }),
      col.accessor((c) => sourceLabel(c.source, c.sourceProvenance), {
        id: 'source',
        header: 'Source',
        cell: (ctx) => <span className="text-sm text-ink-sec">{ctx.getValue()}</span>,
      }),
      col.accessor('lastActivityAt', {
        id: 'lastActivityAt',
        header: 'Last activity',
        cell: (ctx) => <span className="text-sm text-ink-sec">{relTime(ctx.getValue())}</span>,
      }),
      col.accessor('confidence', {
        id: 'confidence',
        header: 'Confidence',
        cell: (ctx) => <ConfidenceBar value={ctx.getValue()} />,
      }),
    ],
    [],
  );

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: query },
    onSortingChange: setSorting,
    onGlobalFilterChange: setQuery,
    globalFilterFn: (row, _id, value) => {
      const c = row.original;
      const hay = `${fullName(c)} ${c.phone} ${c.email} ${c.serviceInterest ?? ''}`.toLowerCase();
      return hay.includes(String(value).toLowerCase());
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const rows = table.getRowModel().rows;
  const counts = {
    all: contacts.length,
    patient: contacts.filter((c) => c.type === 'patient').length,
    inquiry: contacts.filter((c) => c.type === 'inquiry').length,
  };

  return (
    <Page className="max-w-[1280px]">
      <PageHeader
        title="People"
        subtitle={`${counts.all} inquiries & patients`}
        actions={
          <>
            <Button variant="secondary" leading={<Icon.growth size={16} />} onClick={() => nav('/pipeline')}>
              Pipeline
            </Button>
            <IconButton label="Filter">
              <Icon.filter size={18} />
            </IconButton>
            <Button leading={<Icon.plus size={17} />} onClick={() => setNewOpen(true)}>
              New inquiry
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Icon.search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-ter" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people…"
            className="w-full pl-10"
          />
        </div>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'all', label: `All ${counts.all}` },
            { value: 'patient', label: `Patients ${counts.patient}` },
            { value: 'inquiry', label: `Inquiries ${counts.inquiry}` },
          ]}
        />
      </div>

      {isPermissionDenied ? (
        <PermissionDenied role={user ? ROLES[user.role]?.label : undefined} />
      ) : isLoading ? (
        <LoadingRows rows={6} />
      ) : isError ? (
        <ErrorState
          body="We couldn’t load people from the server."
          errorRef={error?.name}
          onRetry={refetch}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Icon.search size={24} />}
          title="No people found"
          body="Try a different search or filter, or create a new inquiry."
          action={<Button leading={<Icon.plus size={16} />} onClick={() => setNewOpen(true)}>New inquiry</Button>}
        />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b border-line">
                  {hg.headers.map((h) => (
                    <th
                      key={h.id}
                      onClick={h.column.getToggleSortingHandler()}
                      className="cursor-pointer select-none px-5 py-3 text-left font-mono text-[10px] uppercase tracking-wider text-ink-ter hover:text-ink-sec"
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {{ asc: '↑', desc: '↓' }[h.column.getIsSorted() as string] ?? ''}
                      </span>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.id}
                  onClick={() => setOpenId(r.original.id)}
                  className="cursor-pointer border-b border-line/60 transition-colors last:border-0 hover:bg-elev/40"
                >
                  {r.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-5 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={!!openId}
        onClose={() => setOpenId(null)}
        title={<span className="eyebrow">Record · quick view</span>}
        footer={
          openId && (
            <Button block variant="secondary" trailing={<Icon.external size={16} />} onClick={() => { nav(`/patients/${openId}`); setOpenId(null); }}>
              Open full record
            </Button>
          )
        }
      >
        {openId && <RecordPanel contactId={openId} compact />}
      </Drawer>

      <NewInquiryModal open={newOpen} onClose={() => setNewOpen(false)} />
    </Page>
  );
}
