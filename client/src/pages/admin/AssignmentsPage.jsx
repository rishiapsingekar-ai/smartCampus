import { useEffect, useState } from 'react';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';

const EMPTY = {
  facultyId: '',
  subjectId: '',
  classGroup: 'CSE',
  section: 'A',
  academicYear: '2025-26',
};

export default function AssignmentsPage() {
  const toast = useToast();
  const [assignments, setAssignments] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, fRes, sRes] = await Promise.all([
        api.get('/admin/subject-assignments'),
        api.get('/admin/faculty'),
        api.get('/admin/subjects'),
      ]);
      setAssignments(aRes.data.data);
      setFaculty(fRes.data.data);
      setSubjects(sRes.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setForm({
      ...EMPTY,
      facultyId: faculty[0]?._id || '',
      subjectId: subjects[0]?._id || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/subject-assignments', form);
      toast.success('Faculty assigned to subject & class');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a) => {
    if (!window.confirm('Remove this faculty subject assignment?')) return;
    try {
      await api.delete(`/admin/subject-assignments/${a._id}`);
      toast.success('Assignment removed');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'subject',
      label: 'Subject',
      render: (r) => (
        <div>
          <p className="font-medium text-ink">
            {r.subjectId?.code} – {r.subjectId?.name}
          </p>
          <p className="text-xs text-ink-muted">
            {r.subjectId?.departmentId?.code || '—'} · Sem {r.subjectId?.semester}
          </p>
        </div>
      ),
    },
    {
      key: 'faculty',
      label: 'Assigned Faculty',
      render: (r) => (
        <div>
          <p className="font-medium text-ink">{r.facultyId?.name}</p>
          <p className="text-xs text-ink-muted">{r.facultyId?.facultyId}</p>
        </div>
      ),
    },
    {
      key: 'class',
      label: 'Class Group',
      render: (r) => (
        <Badge variant="primary">
          {r.classGroup}-{r.section}
        </Badge>
      ),
    },
    { key: 'academicYear', label: 'Academic Year' },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <button
          onClick={() => handleDelete(r)}
          className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
          title="Remove Assignment"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Subject Assignments"
        subtitle="Each subject & class group maps to exactly one faculty member (MVP rule)."
        actions={
          <button onClick={openCreate} className="sc-btn-primary">
            <Plus className="h-4 w-4" /> Assign Faculty
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={assignments}
        loading={loading}
        searchKeys={[
          'facultyId.name',
          'subjectId.code',
          'subjectId.name',
          'classGroup',
          'academicYear',
        ]}
        searchPlaceholder="Search assignments..."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Assign Faculty to Subject"
        subtitle="Duplicate assignments for the same subject, class group, section, and year are rejected."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="sc-label">Faculty *</label>
            <select
              required
              value={form.facultyId}
              onChange={(e) => setForm({ ...form, facultyId: e.target.value })}
              className="sc-input"
            >
              <option value="">Select faculty</option>
              {faculty.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.facultyId} – {f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="sc-label">Subject *</label>
            <select
              required
              value={form.subjectId}
              onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              className="sc-input"
            >
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.code} – {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="sc-label">Class Group *</label>
              <input
                required
                value={form.classGroup}
                onChange={(e) =>
                  setForm({ ...form, classGroup: e.target.value.toUpperCase() })
                }
                placeholder="CSE"
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Section *</label>
              <input
                required
                value={form.section}
                onChange={(e) =>
                  setForm({ ...form, section: e.target.value.toUpperCase() })
                }
                placeholder="A"
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Academic Year *</label>
              <input
                required
                value={form.academicYear}
                onChange={(e) =>
                  setForm({ ...form, academicYear: e.target.value })
                }
                placeholder="2025-26"
                className="sc-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="sc-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="sc-btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Assignment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
