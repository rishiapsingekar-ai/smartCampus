const VARIANTS = {
  primary:
    'bg-primary/10 text-primary border-primary/20 dark:bg-primary/20 dark:text-rose-200',
  gold: 'bg-accent-gold/15 text-amber-800 border-accent-gold/30 dark:text-amber-300',
  success:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  warning:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  danger:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  neutral:
    'bg-surface-muted text-ink-muted border-border',
};

export default function Badge({ children, variant = 'neutral', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${VARIANTS[variant] || VARIANTS.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

export const statusBadgeVariant = (status) => {
  switch (String(status || '').toLowerCase()) {
    case 'active':
    case 'enrolled':
    case 'present':
    case 'responded':
      return 'success';
    case 'late':
    case 'pending':
    case 'reviewed':
    case 'leave':
      return 'warning';
    case 'inactive':
    case 'withdrawn':
    case 'absent':
      return 'danger';
    case 'graduated':
      return 'gold';
    default:
      return 'neutral';
  }
};
