import { useEffect, useState } from 'react';
import { Pencil, Lock, Loader2, Clock } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  formatDateTime,
  formatRemainingHours,
  getErrorMessage,
} from '../../utils/formatters';
import { ATTENDANCE_STATUS } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Badge, { statusBadgeVariant } from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';

export default function AttendanceHistoryPage() {
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [newStatus, setNewStatus] = useState('present');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (subjectFilter) params.subjectId = subjectFilter;
      if (statusFilter) params.status = statusFilter;

      const [histRes, subRes] = await Promise.all([
        api.get('/attendance/history', { params }),
        api.get('/faculty/my-subjects'),
      ]);
      setRecords(histRes.data.data);
      const uniqueSubjects = [];
      const seen = new Set();
      for (const a of subRes.data.data || []) {
        if (a.subjectId && !seen.has(a.subjectId._id)) {
          seen.add(a.subjectId._id);
          uniqueSubjects.push(a.subjectId);
        }
      }
      setSubjects(uniqueSubjects);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [subjectFilter, statusFilter]);

  const openEdit = (r) => {
    setEditing(r);
    setNewStatus(r.status);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/attendance/${editing._id}`, { status: newStatus });
      toast.success('Attendance updated');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'student',
      label: 'Student',
      render: (r) => (
        <div>
          <p className="font-medium text-ink">{r.studentId?.name}</p>
          <p className="font-mono text-xs text-ink-muted">
            {r.studentId?.studentId}
          </p>
        </div>
      ),
    },
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => `${r.subjectId?.code || ''} – ${r.classGroup}-${r.section}`,
    },
    {
      key: 'sessionDateTime',
      label: 'Session',
      render: (r) => (
        <span className="text-xs whitespace-nowrap">
          {formatDateTime(r.sessionDateTime)} ({r.session})
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge>
      ),
    },
    {
      key: 'window',
      label: 'Edit Window (48h)',
      render: (r) =>
        r.isEditable ? (
          <Badge variant="gold">
            <Clock className="h-3 w-3" /> {formatRemainingHours(r.remainingMs)}
          </Badge>
        ) : (
          <Badge variant="neutral">
            <Lock className="h-3 w-3" /> Locked
          </Badge>
        ),
    },
    {
      key: 'edits',
      label: 'Edits',
      render: (r) => <span className="text-xs text-ink-muted">{r.editCount}</span>,
    },
    {
      key: 'actions',
      label: 'Action',
      render: (r) =>
        r.isEditable ? (
          <button
            onClick={() => openEdit(r)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/5 cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" /> Edit
          </button>
        ) : (
          <span className="text-xs text-ink-muted">Expired</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Attendance History & Edit"
        subtitle="Only sessions marked by you can be edited, strictly within 48 hours of the session timestamp."
      />

      <DataTable
        columns={columns}
        data={records}
        loading={loading}
        searchKeys={['studentId.name', 'studentId.studentId', 'subjectId.code']}
        searchPlaceholder="Search history..."
        filters={
          <>
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="sc-input !w-auto"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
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

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Attendance Record"
        subtitle="Enforced server-side: deadline is sessionDateTime + 48 hours (UTC)."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="rounded-xl border border-border bg-surface-muted p-3 text-sm">
            <p className="font-semibold text-ink">
              {editing?.studentId?.name} ({editing?.studentId?.studentId})
            </p>
            <p className="text-xs text-ink-muted mt-0.5">
              {editing?.subjectId?.code} · {formatDateTime(editing?.sessionDateTime)}{' '}
              ({editing?.session})
            </p>
          </div>
          <div>
            <label className="sc-label">Updated Status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="sc-input capitalize"
            >
              {ATTENDANCE_STATUS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="sc-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="sc-btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Status
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
