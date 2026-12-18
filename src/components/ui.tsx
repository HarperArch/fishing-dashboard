import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, Info, TriangleAlert } from 'lucide-react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-card bg-surface p-4 ${className}`}>{children}</div>;
}

export function StatTile({
  icon,
  label,
  value,
  unit,
  sub,
}: {
  icon?: ReactNode;
  label: string;
  value: ReactNode;
  unit?: string;
  sub?: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl bg-surface p-3">
      <div className="flex items-center gap-1.5 text-xs text-ink-muted">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-1.5 text-lg font-semibold leading-tight text-ink">
        {value}
        {unit && <span className="ml-0.5 text-xs font-medium text-ink-muted">{unit}</span>}
      </p>
      {sub && <p className="mt-0.5 text-xs text-ink-muted">{sub}</p>}
    </div>
  );
}

export function Chip({ icon, children, className = '' }: { icon?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${className}`}>
      {icon}
      {children}
    </span>
  );
}

const BUTTON_STYLE = {
  primary: 'bg-accent text-deep-950',
  secondary: 'bg-surface-2 text-ink',
  danger: 'bg-coral text-deep-950',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON_STYLE }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold disabled:opacity-50 ${BUTTON_STYLE[variant]} ${className}`}
    />
  );
}

/** Round icon-only button. The label is required because there's no text. */
export function IconButton({
  label,
  className = 'text-ink-muted',
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & { label: string }) {
  return (
    <button
      type="button"
      title={label}
      {...props}
      aria-label={label}
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full disabled:opacity-50 ${className}`}
    />
  );
}

/** Visible label above a single form control. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 flex-1">
      <span className="mb-1.5 block text-xs text-ink-muted">{label}</span>
      {children}
    </label>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn'; children: ReactNode }) {
  const Icon = tone === 'warn' ? TriangleAlert : Info;
  return (
    <div className={`flex gap-3 rounded-2xl p-4 text-sm text-ink ${tone === 'warn' ? 'bg-coral/15' : 'bg-surface'}`}>
      <Icon size={18} className={`mt-0.5 shrink-0 ${tone === 'warn' ? 'text-coral' : 'text-ink-muted'}`} />
      <div>{children}</div>
    </div>
  );
}

/** Two-line title: a light lead-in above a bold subject. */
export function PageHeader({ lead, title, backTo }: { lead: string; title: string; backTo?: string }) {
  return (
    <div className="flex items-center gap-3">
      {backTo && (
        <Link
          to={backTo}
          aria-label="Back"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface text-ink"
        >
          <ChevronLeft size={20} />
        </Link>
      )}
      <h1 className="text-2xl leading-tight text-ink">
        <span className="block font-light">{lead}</span>
        <span className="block font-bold">{title}</span>
      </h1>
    </div>
  );
}

const SEGMENTS = 24;

export function SegmentMeter({ score, label }: { score: number; label: string }) {
  const filled = Math.round((Math.max(0, Math.min(100, score)) / 100) * SEGMENTS);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(score)}
      className="flex h-6 items-end gap-[3px]"
    >
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <span
          key={i}
          className={`flex-1 rounded-[3px] ${i < filled ? 'bg-mint' : 'bg-white/15'}`}
          style={{ height: `${45 + (i / (SEGMENTS - 1)) * 55}%` }}
        />
      ))}
    </div>
  );
}
