import { Link, useParams } from 'react-router-dom';
import { Page } from '@/components/PageHeader';
import { Icon } from '@/components/icons';
import { RecordPanel } from '@/components/record/RecordPanel';
import { AssociationBadges } from '@/components/record/AssociationBadge';

export default function Record() {
  const { id = '' } = useParams();

  return (
    <Page className="max-w-[760px]">
      <nav className="mb-5 flex items-center gap-2 text-sm">
        <Link to="/patients" className="flex items-center gap-1.5 text-ink-sec hover:text-ink-pri">
          <Icon.back size={16} /> People
        </Link>
        <Icon.chevRight size={13} className="text-ink-ter" />
        <span className="font-semibold text-ink-pri">Record</span>
      </nav>
      <RecordPanel contactId={id} association={<AssociationBadges contactId={id} />} />
    </Page>
  );
}
