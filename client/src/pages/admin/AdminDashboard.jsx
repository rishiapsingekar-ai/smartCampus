import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Building2,
  BookOpen,
  MessageSquareLock,
  CalendarCheck,
  ArrowRight,
  Pin,
  Link2,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';

export default function AdminDashboard() {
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

  if (loading) return <Spinner label="Loading admin overview..." />;

  const m = data?.metrics || {};
  const announcements = data?.recentAnnouncements || [];

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        subtitle="Institution-wide overview of students, faculty, academics, and operations."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <StatCard
          title="Enrolled Students"
          value={m.totalStudents ?? 0}
          icon={Users}
          subtitle="Active student accounts"
        />
        <StatCard
          title="Active Faculty"
          value={m.totalFaculty ?? 0}
          icon={UserCheck}
          subtitle="Teaching staff"
        />
        <StatCard
          title="Departments"
          value={m.totalDepartments ?? 0}
          icon={Building2}
          accent="gold"
        />
        <StatCard
          title="Subjects"
          value={m.totalSubjects ?? 0}
          icon={BookOpen}
        />
        <StatCard
          title="Subject Assignments"
          value={m.totalAssignments ?? 0}
          icon={Link2}
          subtitle="Active faculty mappings"
        />
        <StatCard
          title="Overall Attendance"
          value={`${m.overallAttendanceRate ?? 0}%`}
          icon={CalendarCheck}
          subtitle="Present vs counted sessions"
        />
        <StatCard
          title="Pending Feedback"
          value={m.pendingFeedback ?? 0}
          icon={MessageSquareLock}
          accent="gold"
          subtitle="Anonymous submissions awaiting review"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Recent Announcements */}
        <div className="lg:col-span-2 rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">
              Recent Announcements
            </h2>
            <Link
              to="/admin/announcements"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {announcements.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-muted">
              No announcements posted yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {announcements.map((a) => (
                <div key={a._id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                        {a.pinned && (
                          <Pin className="h-3.5 w-3.5 text-accent-gold shrink-0" />
                        )}
                        <span className="truncate">{a.title}</span>
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs text-ink-muted">
                        {a.body}
                      </p>
                    </div>
                    <Badge variant="primary" className="shrink-0">
                      {a.audience}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-[11px] text-ink-muted">
                    Posted {formatDate(a.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
          <h2 className="mb-4 text-base font-semibold text-ink">
            Quick Actions
          </h2>
          <div className="space-y-2.5">
            {[
              { to: '/admin/students', label: 'Manage Students', desc: 'Add or update student profiles' },
              { to: '/admin/faculty', label: 'Manage Faculty', desc: 'Create faculty login accounts' },
              { to: '/admin/assignments', label: 'Assign Subjects', desc: 'Map faculty to classes' },
              { to: '/admin/attendance', label: 'Monitor Attendance', desc: 'View institution-wide records' },
              { to: '/admin/feedback', label: 'Review Feedback', desc: 'Respond to anonymous submissions' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center justify-between rounded-xl border border-border bg-bg p-3 transition-colors hover:border-primary/40 hover:bg-primary/5"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">{item.label}</p>
                  <p className="text-xs text-ink-muted">{item.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-primary" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
