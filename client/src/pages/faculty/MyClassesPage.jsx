import { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';
import DataTable from '../../components/ui/DataTable';
import Spinner from '../../components/ui/Spinner';

export default function MyClassesPage() {
  const toast = useToast();
  const [classes, setClasses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/faculty/my-classes');
        setClasses(data.data);
        if (data.data.length > 0) {
          selectClass(data.data[0]);
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const selectClass = async (cls) => {
    setSelected(cls);
    setLoadingStudents(true);
    try {
      const { data } = await api.get('/faculty/class-students', {
        params: {
          classGroup: cls.classGroup,
          section: cls.section,
          academicYear: cls.academicYear,
        },
      });
      setStudents(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingStudents(false);
    }
  };

  const columns = [
    {
      key: 'studentId',
      label: 'Roll / ID',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-primary">
          {r.studentId}
        </span>
      ),
    },
    { key: 'name', label: 'Student Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone', render: (r) => r.phone || '—' },
    { key: 'batch', label: 'Batch' },
  ];

  return (
    <div>
      <PageHeader
        title="My Classes"
        subtitle="View students enrolled in classes assigned to you."
      />

      {loading ? (
        <Spinner />
      ) : classes.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-ink-muted">
          No classes assigned yet.
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((cls) => {
              const isSelected =
                selected &&
                selected.classGroup === cls.classGroup &&
                selected.section === cls.section &&
                selected.academicYear === cls.academicYear;
              return (
                <button
                  key={`${cls.classGroup}-${cls.section}-${cls.academicYear}`}
                  onClick={() => selectClass(cls)}
                  className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                    isSelected
                      ? 'border-primary bg-primary/5 ring-2 ring-primary/15'
                      : 'border-border bg-surface hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base font-bold text-ink">
                      {cls.classGroup}-{cls.section}
                    </span>
                    <Badge variant="primary">
                      <Users className="h-3 w-3" /> {cls.studentCount}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    Academic Year: {cls.academicYear}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {cls.subjects.map((s) => (
                      <Badge key={s.assignmentId} variant="neutral">
                        {s.subject?.code}
                      </Badge>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {selected && (
            <div>
              <h2 className="mb-3 text-base font-semibold text-ink">
                Roster: {selected.classGroup}-{selected.section} ({selected.academicYear})
              </h2>
              <DataTable
                columns={columns}
                data={students}
                loading={loadingStudents}
                searchKeys={['studentId', 'name', 'email']}
                searchPlaceholder="Search students in this class..."
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
