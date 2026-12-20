import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import { SUBJECT_TYPES } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';

const EMPTY = {
  code: '',
  name: '',
  departmentId: '',
  credits: 3,
  semester: 1,
  type: 'theory',
};

export default function SubjectsPage() {
  const toast = useToast();
  const [subjects, setSubjects] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [subRes, deptRes] = await Promise.all([
        api.get('/admin/subjects', {
          params: deptFilter ? { departmentId: deptFilter } : {},
        }),
        api.get('/admin/departments'),
      ]);
      setSubjects(subRes.data.data);
      setDepartments(deptRes.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [deptFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, departmentId: departments[0]?._id || '' });
    setModalOpen(true);
  };

  const openEdit = (s) => {
    setEditing(s);
    setForm({
      code: s.code,
      name: s.name,
      departmentId: s.departmentId?._id || s.departmentId,
      credits: s.credits,
      semester: s.semester || 1,
      type: s.type || 'theory',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        credits: Number(form.credits),
        semester: Number(form.semester),
      };
      if (editing) {
        await api.patch(`/admin/subjects/${editing._id}`, payload);
        toast.success('Subject updated');
      } else {
        await api.post('/admin/subjects', payload);
        toast.success('Subject created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (s) => {
    if (!window.confirm(`Delete subject "${s.code} - ${s.name}"?`)) return;
    try {
      await api.delete(`/admin/subjects/${s._id}`);
      toast.success('Subject deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'code',
      label: 'Code',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-primary">
          {r.code}
        </span>
      ),
    },
    { key: 'name', label: 'Subject Name' },
    {
      key: 'department',
      label: 'Department',
      render: (r) => r.departmentId?.code || '—',
    },
    { key: 'semester', label: 'Sem' },
    { key: 'credits', label: 'Credits' },
    {
      key: 'type',
      label: 'Type',
      render: (r) => (
        <Badge variant={r.type === 'lab' ? 'gold' : 'neutral'}>{r.type}</Badge>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => openEdit(r)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-primary cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDelete(r)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Subjects"
        subtitle="Manage curriculum subjects across departments and semesters."
        actions={
          <button onClick={openCreate} className="sc-btn-primary">
            <Plus className="h-4 w-4" /> Add Subject
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={subjects}
        loading={loading}
        searchKeys={['code', 'name', 'departmentId.code']}
        searchPlaceholder="Search subjects..."
        filters={
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="sc-input !w-auto"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d._id} value={d._id}>
                {d.code} – {d.name}
              </option>
            ))}
          </select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Subject' : 'Add Subject'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="sc-label">Subject Code *</label>
              <input
                required
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="e.g. CS301"
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Department *</label>
              <select
                required
                value={form.departmentId}
                onChange={(e) =>
                  setForm({ ...form, departmentId: e.target.value })
                }
                className="sc-input"
              >
                <option value="">Select department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.code} – {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="sc-label">Subject Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Data Structures & Algorithms"
              className="sc-input"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="sc-label">Credits *</label>
              <input
                type="number"
                min={1}
                max={10}
                required
                value={form.credits}
                onChange={(e) => setForm({ ...form, credits: e.target.value })}
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Semester *</label>
              <input
                type="number"
                min={1}
                max={8}
                required
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Type *</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="sc-input capitalize"
              >
                {SUBJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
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
              {editing ? 'Save Changes' : 'Create Subject'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
