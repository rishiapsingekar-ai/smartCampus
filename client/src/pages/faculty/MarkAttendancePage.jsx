import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, Clock } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import { ATTENDANCE_STATUS, SESSIONS } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';
import Spinner from '../../components/ui/Spinner';

const toLocalDatetimeInput = (d = new Date()) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export default function MarkAttendancePage() {
  const toast = useToast();
  const [searchParams] = useSearchParams();

  const [assignments, setAssignments] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [sessionDateTime, setSessionDateTime] = useState(toLocalDatetimeInput());
  const [session, setSession] = useState('FN');
  const [students, setStudents] = useState([]);
  const [statuses, setStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/faculty/my-subjects');
        const list = data.data || [];
        setAssignments(list);
        const paramId = searchParams.get('assignmentId');
        const initial = list.find((a) => a._id === paramId) || list[0];
        if (initial) setSelectedId(initial._id);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const selectedAssignment = assignments.find((a) => a._id === selectedId);

  useEffect(() => {
    if (!selectedAssignment) return;
    const loadStudents = async () => {
      setLoadingStudents(true);
      try {
        const { data } = await api.get('/faculty/class-students', {
          params: {
            classGroup: selectedAssignment.classGroup,
            section: selectedAssignment.section,
            academicYear: selectedAssignment.academicYear,
          },
        });
        const list = data.data || [];
        setStudents(list);
        const defaults = {};
        list.forEach((st) => {
          defaults[st._id] = 'present';
        });
        setStatuses(defaults);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoadingStudents(false);
      }
    };
    loadStudents();
  }, [selectedId]);

  const markAll = (status) => {
    const next = {};
    students.forEach((st) => {
      next[st._id] = status;
    });
    setStatuses(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAssignment || students.length === 0) return;

    setSubmitting(true);
    try {
      const utcIso = new Date(sessionDateTime).toISOString();
      const payload = {
        subjectId: selectedAssignment.subjectId._id,
        classGroup: selectedAssignment.classGroup,
        section: selectedAssignment.section,
        academicYear: selectedAssignment.academicYear,
        sessionDateTime: utcIso,
        session,
        records: students.map((st) => ({
          studentId: st._id,
          status: statuses[st._id] || 'present',
        })),
      };
      const res = await api.post('/attendance', payload);
      toast.success(res.data.message || 'Attendance marked successfully');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const STATUS_STYLE = {
    present: 'bg-emerald-600 text-white border-emerald-600',
    absent: 'bg-rose-600 text-white border-rose-600',
    late: 'bg-amber-500 text-white border-amber-500',
    leave: 'bg-slate-600 text-white border-slate-600',
  };

  return (
    <div>
      <PageHeader
        title="Mark Attendance"
        subtitle="Record subject-wise, session-wise attendance. Duplicates are rejected and edits are locked 48 hours after the session."
      />

      {loading ? (
        <Spinner />
      ) : assignments.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-ink-muted">
          No subject assignments found. Ask Admin to assign you a subject & class.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="sc-label">Subject & Class *</label>
                <select
                  value={selectedId}
                  onChange={(e) => setSelectedId(e.target.value)}
                  className="sc-input"
                  required
                >
                  {assignments.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.subjectId?.code} – {a.subjectId?.name} ({a.classGroup}-
                      {a.section})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="sc-label">Session Date & Time *</label>
                <input
                  type="datetime-local"
                  value={sessionDateTime}
                  onChange={(e) => setSessionDateTime(e.target.value)}
                  className="sc-input"
                  required
                />
              </div>
              <div>
                <label className="sc-label">Session Slot *</label>
                <select
                  value={session}
                  onChange={(e) => setSession(e.target.value)}
                  className="sc-input"
                >
                  {SESSIONS.map((s) => (
                    <option key={s} value={s}>
                      {s === 'FN' ? 'FN (Forenoon)' : 'AN (Afternoon)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-ink-muted">
              <Clock className="h-3.5 w-3.5 text-accent-gold" />
              <span>
                The 48-hour edit window is calculated on the server from this
                session timestamp (stored in UTC).
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface shadow-xs overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
              <p className="text-sm font-semibold text-ink">
                Student Roster ({students.length})
              </p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-ink-muted">Mark all:</span>
                {ATTENDANCE_STATUS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => markAll(st)}
                    className="rounded-lg border border-border bg-bg px-2.5 py-1 font-medium capitalize text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {loadingStudents ? (
              <Spinner label="Loading class roster..." />
            ) : students.length === 0 ? (
              <p className="p-8 text-center text-sm text-ink-muted">
                No enrolled students found in {selectedAssignment?.classGroup}-
                {selectedAssignment?.section} ({selectedAssignment?.academicYear}).
              </p>
            ) : (
              <div className="divide-y divide-border">
                {students.map((st) => {
                  const current = statuses[st._id] || 'present';
                  return (
                    <div
                      key={st._id}
                      className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-ink">
                          {st.name}
                        </p>
                        <p className="font-mono text-xs text-ink-muted">
                          {st.studentId}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ATTENDANCE_STATUS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setStatuses((prev) => ({
                                ...prev,
                                [st._id]: opt,
                              }))
                            }
                            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer ${
                              current === opt
                                ? STATUS_STYLE[opt]
                                : 'border-border bg-bg text-ink-muted hover:text-ink'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {students.length > 0 && (
              <div className="flex justify-end border-t border-border bg-surface-muted/40 px-5 py-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="sc-btn-primary"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Submit Attendance
                </button>
              </div>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
