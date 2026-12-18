import { Link } from 'react-router-dom';
import BrandLogo from '../../components/common/BrandLogo';

export default function AuthShell({ title, subtitle, maxWidth = 'max-w-sm', children }) {
  return (
    <section className="flex min-h-[calc(100vh-4rem)] flex-col items-center justify-center bg-surface px-4 pt-20 pb-14 sm:pt-24 sm:pb-16">
      <div className={`w-full ${maxWidth}`}>
        <div className="text-center">
          <Link
            to="/"
            className="mx-auto inline-flex transition-transform hover:scale-105"
            aria-label="EduLearn Home"
          >
            <BrandLogo iconOnly size="lg" />
          </Link>
          {title && (
            <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
          )}
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>

        <div className="mt-6 rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          {children}
        </div>
      </div>
    </section>
  );
}