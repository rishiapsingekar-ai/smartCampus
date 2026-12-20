import { useAuth } from '../../context/AuthContext';
import PageHeader from '../../components/ui/PageHeader';
import Badge, { statusBadgeVariant } from '../../components/ui/Badge';

export default function StudentProfilePage() {
  const { user } = useAuth();
  const p = user?.profile;

  const fields = [
    { label: 'Student ID', value: p?.studentId },
    { label: 'Full Name', value: p?.name || user?.name },
    { label: 'Email', value: p?.email || user?.email },
    { label: 'Phone', value: p?.phone || 'Not provided' },
    {
      label: 'Department',
      value: p?.departmentId
        ? `${p.departmentId.code} – ${p.departmentId.name}`
        : '—',
    },
    {
      label: 'Class & Section',
      value: p ? `${p.classGroup}-${p.section}` : '—',
    },
    { label: 'Academic Year', value: p?.academicYear },
    { label: 'Batch', value: p?.batch },
  ];

  return (
    <div>
      <PageHeader
        title="My Profile"
        subtitle="Your official institutional enrollment details."
      />

      <div className="max-w-3xl rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <div className="mb-6 flex items-center gap-4 border-b border-border pb-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-white">
            {user?.name?.charAt(0)?.toUpperCase() || 'S'}
          </div>
          <div>
            <h2 className="text-xl font-bold text-ink">{user?.name}</h2>
            <div className="mt-1 flex items-center gap-2">
              <Badge variant="primary">Student</Badge>
              {p?.status && (
                <Badge variant={statusBadgeVariant(p.status)}>{p.status}</Badge>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => (
            <div
              key={f.label}
              className="rounded-xl border border-border bg-bg p-4"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                {f.label}
              </p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {f.value || '—'}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
