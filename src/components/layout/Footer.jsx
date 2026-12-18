import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import BrandLogo from '../common/BrandLogo';
import Modal from '../common/Modal';
import { Button } from '../common/UI';

const PLATFORM_LINKS = [
  { label: 'Courses', to: '/courses' },
  { label: 'Categories', to: '/categories' },
  { label: 'Code Playground', to: '/playground' },
  { label: 'Verify Certificate', to: '/verify' },
];

const RESOURCE_LINKS = [
  { label: 'Learning Resources', to: '/resources' },
  { label: 'About EduLearn', to: '/about#story' },
  { label: 'Team', to: '/about#team' },
  { label: 'Methodology', to: '/about#why-us' },
];

const LEGAL_CONTENT = {
  privacy: {
    title: 'Privacy Policy',
    body: 'EduLearn collects only the account information needed to deliver courses, track lesson progress, evaluate coding exercises and quizzes, and issue verifiable certificates. Learner data is never sold to third parties.',
  },
  terms: {
    title: 'Terms of Service',
    body: 'By using EduLearn, learners and instructors agree to uphold academic integrity, follow community guidelines, and execute code solely within the provided browser sandbox environment.',
  },
};

export default function Footer() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [legalModal, setLegalModal] = useState(null);

  const handleSubscribe = (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    toast.success(`Subscribed ${trimmed} to EduLearn updates.`);
    setEmail('');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-slate-800 bg-navy-950 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand */}
          <div className="space-y-4 lg:col-span-4">
            <Link to="/" aria-label="EduLearn Home">
              <BrandLogo theme="dark" />
            </Link>

            <p className="max-w-xs text-xs leading-relaxed text-slate-400">
              Interactive programming education with structured curricula, live code execution, and
              verifiable completion certificates.
            </p>
          </div>

          {/* Platform */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Platform
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.label}>
                  <Link to={item.to} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources & Legal */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Resources
            </h3>
            <ul className="mt-3.5 space-y-2 text-xs">
              {RESOURCE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link to={item.to} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="transition-colors hover:text-white cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="transition-colors hover:text-white cursor-pointer"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>

          {/* Updates */}
          <div className="lg:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Updates
            </h3>
            <p className="mt-3.5 text-xs leading-relaxed text-slate-400">
              Get notified when new courses and interactive tracks are published.
            </p>

            <form
              onSubmit={handleSubscribe}
              className="mt-3.5 flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 p-1 focus-within:border-brand-600"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email address for updates"
                className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-xs text-white placeholder-slate-500 outline-none"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-600 text-white transition hover:bg-brand-700 cursor-pointer"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} EduLearn</p>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Back to top"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white cursor-pointer"
          >
            Top <ArrowUp className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Legal Modal */}
      <Modal
        open={Boolean(legalModal)}
        onClose={() => setLegalModal(null)}
        title={legalModal ? LEGAL_CONTENT[legalModal].title : ''}
        size="sm"
        footer={
          <Button size="sm" onClick={() => setLegalModal(null)}>
            Close
          </Button>
        }
      >
        {legalModal && (
          <p className="text-xs leading-relaxed text-slate-600">
            {LEGAL_CONTENT[legalModal].body}
          </p>
        )}
      </Modal>
    </footer>
  );
}