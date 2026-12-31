import { Button, DeferredNote, Icon, Page, PageHeader, useAnnouncer } from '@px/design-system';
import { DOMAINS } from '../../config/nav';
import { ROLES, canSee } from '../../config/roles';
import { businessStore } from '../../data/store';
import { useRole } from '../../hooks/access';

const PERMS: { key: string; label: string }[] = [
  { key: 'customers.write', label: 'Create and edit people' },
  { key: 'inquiries.review', label: 'Review inquiries' },
  { key: 'tasks.write', label: 'Create and complete follow-ups' },
  { key: 'schedule.request', label: 'Request appointments' },
  { key: 'schedule.confirm', label: 'Record practice-system confirmations' },
  { key: 'reports.read', label: 'View reports' },
  { key: 'config.write', label: 'Change configuration' },
];

const has = (perms: string[] | '*', p: string) => perms === '*' || perms.includes(p);

function Mark({ on }: { on: boolean }) {
  return on ? <Icon name="check" size={16} className="text-good-text" aria-label="Yes" /> : <span className="text-muted" aria-label="No">—</span>;
}

export function RolesPage() {
  const current = useRole();
  const { announce } = useAnnouncer();
  const leaves = DOMAINS.flatMap((d) => d.items).filter((l) => l.module !== 'data');

  return (
    <Page>
      <PageHeader title="Roles & access" description="What each role sees and can do. Hidden means hidden: people never see controls they can't use." />
      <DeferredNote feature="Editing role permissions" phase="a later phase. PX-01 uses the fixed WFD role set" />

      <div role="region" aria-label="Role access matrix, scrolls sideways" tabIndex={0} className="overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[720px] text-body">
          <caption className="sr-only">Role access matrix</caption>
          <thead>
            <tr className="border-b border-line text-left text-caption text-muted">
              <th scope="col" className="px-3 py-2 font-medium">
                Access
              </th>
              {ROLES.map((r) => (
                <th key={r.key} scope="col" className="px-2 py-2 text-center font-medium">
                  {r.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="rowgroup" colSpan={ROLES.length + 1} className="bg-elevated px-3 py-1.5 text-left text-caption font-semibold text-ink-strong">
                Pages
              </th>
            </tr>
            {leaves.map((l) => (
              <tr key={l.path} className="border-b border-line">
                <th scope="row" className="px-3 py-1.5 text-left font-normal">
                  {l.label}
                </th>
                {ROLES.map((r) => (
                  <td key={r.key} className="px-2 py-1.5 text-center">
                    <Mark on={canSee(r, l.module)} />
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="rowgroup" colSpan={ROLES.length + 1} className="bg-elevated px-3 py-1.5 text-left text-caption font-semibold text-ink-strong">
                Actions
              </th>
            </tr>
            {PERMS.map((p) => (
              <tr key={p.key} className="border-b border-line">
                <th scope="row" className="px-3 py-1.5 text-left font-normal">
                  {p.label}
                </th>
                {ROLES.map((r) => (
                  <td key={r.key} className="px-2 py-1.5 text-center">
                    <Mark on={has(r.permissions, p.key)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section aria-labelledby="viewas" className="flex flex-col gap-2">
        <h2 id="viewas" className="text-h3 text-ink">
          View as
        </h2>
        <p className="text-body text-muted">Switch role to check what each person sees. This only changes the prototype view.</p>
        <ul className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <li key={r.key}>
              <Button
                size="sm"
                variant={r.key === current.key ? 'primary' : 'secondary'}
                aria-pressed={r.key === current.key}
                onClick={() => {
                  businessStore.setState((s) => ({ ...s, roleKey: r.key }));
                  announce(`Viewing as ${r.label} (${r.person})`);
                }}
              >
                {r.label}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
