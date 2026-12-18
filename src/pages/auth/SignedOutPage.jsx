import { Link } from 'react-router-dom';
import { CheckCircle2, Home, LogIn } from 'lucide-react';
import AuthShell from './AuthShell';
import { Button } from '../../components/common/UI';

export default function SignedOutPage() {
  return (
    <AuthShell
      title="Signed out"
      subtitle="Your EduLearn session has ended safely."
    >
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Link to="/login" className="flex-1">
            <Button className="w-full" size="sm">
              <LogIn className="h-3.5 w-3.5" /> Sign in
            </Button>
          </Link>
          <Link to="/" className="flex-1">
            <Button variant="secondary" className="w-full" size="sm">
              <Home className="h-3.5 w-3.5" /> Home
            </Button>
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}