import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <div className="font-display text-6xl font-bold text-plum-bright">404</div>
      <p className="text-ink-sec">That page isn’t here.</p>
      <Link to="/home">
        <Button>Back to Home</Button>
      </Link>
    </div>
  );
}
