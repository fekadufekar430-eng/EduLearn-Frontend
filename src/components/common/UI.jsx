import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  ...props
}) {
  const variants = {
    primary:
      'bg-brand-600 text-white hover:bg-brand-700 border border-transparent shadow-2xs',
    secondary:
      'bg-white text-slate-700 border border-slate-200/90 hover:bg-slate-50 hover:border-slate-300 shadow-2xs',
    ghost:
      'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-slate-900',
    danger:
      'bg-red-600 text-white hover:bg-red-700 border border-transparent shadow-2xs',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/30 active:translate-y-[0.5px] disabled:pointer-events-none disabled:opacity-50 cursor-pointer ${
        variants[variant] || variants.primary
      } ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Badge({ children, color = 'blue', className = '' }) {
  const colors = {
    blue: 'bg-blue-50/80 text-blue-700 ring-blue-600/15',
    green: 'bg-emerald-50/80 text-emerald-700 ring-emerald-600/15',
    yellow: 'bg-amber-50/80 text-amber-700 ring-amber-600/15',
    red: 'bg-red-50/80 text-red-700 ring-red-600/15',
    slate: 'bg-slate-100/90 text-slate-600 ring-slate-500/15',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
        colors[color] || colors.slate
      } ${className}`}
    >
      {children}
    </span>
  );
}

const STAT_TONES = {
  default: 'border-slate-200/70 bg-slate-50 text-slate-600',
  brand: 'border-blue-200/70 bg-blue-50 text-brand-600',
  success: 'border-emerald-200/70 bg-emerald-50 text-emerald-600',
  warning: 'border-amber-200/80 bg-amber-50 text-amber-600',
  danger: 'border-red-200/80 bg-red-50 text-red-600',
};

export function StatCard({
  icon: Icon,
  value,
  label,
  title,
  subtitle,
  badge,
  to,
  tone = 'default',
  iconBg,
}) {
  const heading = title || label;
  const iconToneClass = iconBg || STAT_TONES[tone] || STAT_TONES.default;

  const content = (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500">{heading}</p>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
            <p className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {value}
            </p>
            {badge}
          </div>
        </div>
        {Icon && (
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${iconToneClass}`}
          >
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>

      {subtitle && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
          <span className="truncate">{subtitle}</span>
          {to && (
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand-600" />
          )}
        </div>
      )}
    </div>
  );

  const cardClasses =
    'group block rounded-xl border border-slate-200/80 bg-white p-4 transition-all hover:border-slate-300';

  if (to) {
    return (
      <Link to={to} className={`${cardClasses} hover:shadow-xs`}>
        {content}
      </Link>
    );
  }

  return <div className={cardClasses}>{content}</div>;
}

export function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/90 bg-white px-6 py-12 text-center">
      {Icon && (
        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}