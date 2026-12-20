import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Users,
  CalendarCheck,
  ClipboardList,
  ArrowRight,
  Pin,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';

export default function FacultyDashboard() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/dashboard');
        setData(res.data.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <Spinner label="Loading faculty dashboard..." />;

  const m = data?.metrics || {};
  const assignments = data?.assignments || [];
  const announcements = data?.recentAnnouncements || [];

  return (
    <div>
      <PageHeader
        title="Faculty Dashboard"
        subtitle="Manage your assigned classes, subjects, and session-wise attendance."
        actions={
          <Link to="/faculty/attendance" className="sc-btn-primary">
            <CalendarCheck className="h-4 w-4" /> Mark Attendance
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Subjects"
          value={m.assignedSubjects ?? 0}
          icon={BookOpen}
        />
        <StatCard
          title="Assigned Classes"
          value={m.assignedClasses ?? 0}
          icon={Users}
          accent="gold"
        />
        <StatCard
          title="Total Students"
          value={m.assignedStudents ?? 0}
          icon={Users}
          subtitle="Across your assigned classes"
        />
        <StatCard
          title="Records Marked"
          value={m.attendanceRecordsMarked ?? 0}
          icon={ClipboardList}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              My Subject Assignments
            </h2>
            <Link
              to="/faculty/subjects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {assignments.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">
              No subjects assigned yet. Contact Admin.
            </p>
          ) : (
            <div className="space-y-2.5">
              {assignments.map((a) => (
                <div
                  key={a._id}
                  className="flex items-center justify-between rounded-xl border border-border bg-bg p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {a.subjectId?.code} – {a.subjectId?.name}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {a.academicYear} · Sem {a.subjectId?.semester} ·{' '}
                      {a.subjectId?.credits} credits
                    </p>
                  </div>
                  <Badge variant="primary">
                    {a.classGroup}-{a.section}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              Recent Announcements
            </h2>
            <Link
              to="/faculty/announcements"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {announcements.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">
              No announcements available.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {announcements.map((a) => (
                <div key={a._id} className="py-3 first:pt-0 last:pb-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                    {a.pinned && <Pin className="h-3.5 w-3.5 text-accent-gold" />}
                    {a.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                    {a.body}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {formatDate(a.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
