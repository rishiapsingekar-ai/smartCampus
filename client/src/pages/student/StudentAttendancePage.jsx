import { useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2, XCircle, Clock } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';
import { ATTENDANCE_STATUS } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import DataTable from '../../components/ui/DataTable';
import Badge, { statusBadgeVariant } from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';

export default function StudentAttendancePage() {
  const toast = useToast();
  const [summary, setSummary] = useState(null);
  const [detail, setDetail] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const detailParams = {};
      if (subjectFilter) detailParams.subjectId = subjectFilter;
      if (statusFilter) detailParams.status = statusFilter;

      const [sumRes, detRes] = await Promise.all([
        api.get('/attendance/my-attendance'),
        api.get('/attendance/my-attendance/detail', { params: detailParams }),
      ]);
      setSummary(sumRes.data.data);
      setDetail(detRes.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [subjectFilter, statusFilter]);

  if (loading && !summary) return <Spinner label="Loading attendance..." />;

  const overall = summary?.overall || {};
  const subjectWise = summary?.subjectWise || [];

  const columns = [
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => (
        <div>
          <p className="font-medium text-ink">{r.subjectId?.name}</p>
          <p className="font-mono text-xs text-ink-muted">
            {r.subjectId?.code}
          </p>
        </div>
      ),
    },
    {
      key: 'sessionDateTime',
      label: 'Session Date & Time',
      render: (r) => (
        <span className="text-xs whitespace-nowrap">
          {formatDateTime(r.sessionDateTime)} ({r.session})
        </span>
      ),
    },
    {
      key: 'markedBy',
      label: 'Faculty',
      render: (r) => r.markedBy?.name || '—',
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="My Attendance"
        subtitle="Your overall and subject-wise attendance percentage. Leave is excluded from the denominator."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Overall %"
          value={`${overall.percentage ?? 0}%`}
          icon={CalendarCheck}
          subtitle={`${overall.present ?? 0} / ${overall.totalCounted ?? 0} sessions`}
        />
        <StatCard title="Present" value={overall.present ?? 0} icon={CheckCircle2} />
        <StatCard title="Absent" value={overall.absent ?? 0} icon={XCircle} />
        <StatCard
          title="Late / Leave"
          value={`${overall.late ?? 0} / ${overall.leave ?? 0}`}
          icon={Clock}
          accent="gold"
        />
      </div>

      {subjectWise.length > 0 && (
        <div className="mb-6 rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-ink">
            Subject-wise Breakdown
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {subjectWise.map((s) => (
              <div
                key={s.subjectId}
                className="rounded-xl border border-border bg-bg p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold text-primary">
                      {s.code}
                    </p>
                    <p className="text-sm font-semibold text-ink">{s.name}</p>
                  </div>
                  <span
                    className={`text-lg font-bold ${
                      s.percentage < 75
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {s.percentage}%
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={`h-full rounded-full ${
                      s.percentage < 75 ? 'bg-rose-500' : 'bg-primary'
                    }`}
                    style={{ width: `${Math.min(100, s.percentage)}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-ink-muted">
                  Present: {s.present} · Absent: {s.absent} · Late: {s.late} ·
                  Leave: {s.leave}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={detail}
        loading={loading}
        searchKeys={['subjectId.code', 'subjectId.name', 'markedBy.name']}
        searchPlaceholder="Search sessions..."
        filters={
          <>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="sc-input !w-auto"
            >
              <option value="">All Subjects</option>
              {subjectWise.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.code} – {s.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="sc-input !w-auto capitalize"
            >
              <option value="">All Statuses</option>
              {ATTENDANCE_STATUS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </>
        }
      />
    </div>
  );
}
