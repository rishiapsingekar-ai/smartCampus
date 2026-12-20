import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';

export default function MySubjectsPage() {
  const toast = useToast();
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/faculty/my-subjects');
        setAssignments(data.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div>
      <PageHeader
        title="My Assigned Subjects"
        subtitle="Subjects allocated to you by the College Administrator."
      />

      {loading ? (
        <Spinner />
      ) : assignments.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-ink-muted">
          No subjects have been assigned to you yet.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {assignments.map((a) => (
            <div
              key={a._id}
              className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {a.subjectId?.code}
                  </span>
                  <Badge variant={a.subjectId?.type === 'lab' ? 'gold' : 'neutral'}>
                    {a.subjectId?.type}
                  </Badge>
                </div>
                <h3 className="mt-2 text-base font-semibold text-ink">
                  {a.subjectId?.name}
                </h3>
                <p className="mt-1 text-xs text-ink-muted">
                  Dept: {a.subjectId?.departmentId?.name || '—'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge variant="primary">
                    {a.classGroup}-{a.section}
                  </Badge>
                  <Badge>{a.academicYear}</Badge>
                  <Badge>Sem {a.subjectId?.semester}</Badge>
                  <Badge>{a.subjectId?.credits} credits</Badge>
                </div>
              </div>
              <Link
                to={`/faculty/attendance?assignmentId=${a._id}`}
                className="sc-btn-secondary mt-5 w-full text-xs"
              >
                <CalendarCheck className="h-3.5 w-3.5 text-primary" />
                Mark Attendance
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
