import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';

const EMPTY = { code: '', name: '', description: '' };

export default function DepartmentsPage() {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/departments');
      setDepartments(data.data);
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
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditing(dept);
    setForm({
      code: dept.code,
      name: dept.name,
      description: dept.description || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.patch(`/admin/departments/${editing._id}`, form);
        toast.success('Department updated');
      } else {
        await api.post('/admin/departments', form);
        toast.success('Department created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"?`)) return;
    try {
      await api.delete(`/admin/departments/${dept._id}`);
      toast.success('Department deleted');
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
    { key: 'name', label: 'Department Name' },
    {
      key: 'description',
      label: 'Description',
      render: (r) => (
        <span className="text-ink-muted text-xs">{r.description || '—'}</span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Created',
      render: (r) => <span className="text-xs">{formatDate(r.createdAt)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => openEdit(r)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-primary cursor-pointer"
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            onClick={() => handleDelete(r)}
            className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
            title="Delete"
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
        title="Departments"
        subtitle="Manage academic departments across the institution."
        actions={
          <button onClick={openCreate} className="sc-btn-primary">
            <Plus className="h-4 w-4" /> Add Department
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={departments}
        loading={loading}
        searchKeys={['code', 'name', 'description']}
        searchPlaceholder="Search departments..."
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Department' : 'Add Department'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="sc-label">Department Code *</label>
            <input
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="e.g. CSE"
              className="sc-input"
            />
          </div>
          <div>
            <label className="sc-label">Department Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Computer Science & Engineering"
              className="sc-input"
            />
          </div>
          <div>
            <label className="sc-label">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="sc-input"
              placeholder="Optional department overview"
            />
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
              {editing ? 'Save Changes' : 'Create Department'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
