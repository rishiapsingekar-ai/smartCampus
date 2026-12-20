import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CheckCircle2,
  XCircle,
  BookOpen,
  ArrowRight,
  Pin,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Spinner from '../../components/ui/Spinner';

export default function StudentDashboard() {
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

  if (loading) return <Spinner label="Loading student dashboard..." />;

  const m = data?.metrics || {};
  const subjects = data?.subjectSummary || [];
  const announcements = data?.recentAnnouncements || [];

  return (
    <div>
      <PageHeader
        title="Student Dashboard"
        subtitle="Track your attendance percentage, subject-wise summary, and campus notices."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Overall Attendance"
          value={`${m.overallPercentage ?? 0}%`}
          icon={CalendarCheck}
          subtitle={`${m.present ?? 0} of ${m.totalClasses ?? 0} counted sessions`}
        />
        <StatCard title="Present" value={m.present ?? 0} icon={CheckCircle2} />
        <StatCard title="Absent" value={m.absent ?? 0} icon={XCircle} />
        <StatCard
          title="Subjects Tracked"
          value={m.subjectsTracked ?? 0}
          icon={BookOpen}
          accent="gold"
          subtitle={`Leave sessions excluded: ${m.leave ?? 0}`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              Subject-wise Attendance
            </h2>
            <Link
              to="/student/attendance"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Details <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {subjects.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">
              No attendance recorded yet.
            </p>
          ) : (
            <div className="space-y-4">
              {subjects.map((s) => (
                <div key={s.subjectId}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">
                      {s.code} – {s.name}
                    </span>
                    <span
                      className={`font-semibold ${
                        s.percentage < 75
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {s.percentage}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className={`h-full rounded-full transition-all ${
                        s.percentage < 75 ? 'bg-rose-500' : 'bg-primary'
                      }`}
                      style={{ width: `${Math.min(100, s.percentage)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    P: {s.present} · A: {s.absent} · Late: {s.late} · Leave:{' '}
                    {s.leave}
                  </p>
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
              to="/student/announcements"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {announcements.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">
              No announcements right now.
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
