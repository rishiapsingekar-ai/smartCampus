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

export default function AdminAttendancePage() {
  const toast = useToast();
  const [report, setReport] = useState({ summary: {}, records: [] });
  const [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState({ subjectId: '', status: '', classGroup: '' });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.subjectId) params.subjectId = filters.subjectId;
      if (filters.status) params.status = filters.status;
      if (filters.classGroup) params.classGroup = filters.classGroup;

      const [repRes, subRes] = await Promise.all([
        api.get('/attendance/report', { params }),
        api.get('/admin/subjects'),
      ]);
      setReport(repRes.data.data);
      setSubjects(subRes.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filters.subjectId, filters.status, filters.classGroup]);

  const s = report.summary || {};

  const columns = [
    {
      key: 'student',
      label: 'Student',
      render: (r) => (
        <div>
          <p className="font-medium text-ink">{r.studentId?.name}</p>
          <p className="text-xs text-ink-muted">{r.studentId?.studentId}</p>
        </div>
      ),
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => `${r.subjectId?.code || ''} – ${r.subjectId?.name || ''}`,
    },
    {
      key: 'class',
      label: 'Class',
      render: (r) => `${r.classGroup}-${r.section}`,
    },
    {
      key: 'sessionDateTime',
      label: 'Session Time',
      render: (r) => (
        <span className="text-xs whitespace-nowrap">
          {formatDateTime(r.sessionDateTime)} ({r.session})
        </span>
      ),
    },
    {
      key: 'markedBy',
      label: 'Marked By',
      render: (r) => r.markedBy?.name || '—',
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge>
      ),
    },
    {
      key: 'edits',
      label: 'Edits',
      render: (r) => (
        <span className="text-xs text-ink-muted">{r.editCount || 0}</span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Attendance Monitoring"
        subtitle="Read-only institution-wide view of marked attendance records."
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Attendance Rate"
          value={`${s.percentage ?? 0}%`}
          icon={CalendarCheck}
          subtitle="Leave excluded from denominator"
        />
        <StatCard title="Present" value={s.present ?? 0} icon={CheckCircle2} />
        <StatCard title="Absent" value={s.absent ?? 0} icon={XCircle} />
        <StatCard title="Late" value={s.late ?? 0} icon={Clock} accent="gold" />
      </div>

      <DataTable
        columns={columns}
        data={report.records}
        loading={loading}
        searchKeys={['studentId.name', 'studentId.studentId', 'subjectId.code', 'markedBy.name']}
        searchPlaceholder="Search student, subject, faculty..."
        filters={
          <>
            <select
              value={filters.subjectId}
              onChange={(e) =>
                setFilters({ ...filters, subjectId: e.target.value })
              }
              className="sc-input !w-auto"
            >
              <option value="">All Subjects</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.code}
                </option>
              ))}
            </select>
            <select
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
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
