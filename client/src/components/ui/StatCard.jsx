export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'primary',
}) {
  const accentStyles =
    accent === 'gold'
      ? 'bg-accent-gold/15 text-amber-700 dark:text-amber-300'
      : 'bg-primary/10 text-primary dark:bg-primary/25 dark:text-rose-200';

  return (
    <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs transition-shadow hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accentStyles}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
