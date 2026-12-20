import { useEffect, useState } from 'react';
import { Plus, Pencil, UserX, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import { USER_STATUS } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Badge, { statusBadgeVariant } from '../../components/ui/Badge';

const EMPTY = {
  facultyId: '',
  name: '',
  email: '',
  password: '',
  phone: '',
  departmentId: '',
  designation: 'Assistant Professor',
  status: 'active',
};

export default function FacultyPage() {
  const toast = useToast();
  const [faculty, setFaculty] = useState([]);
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
      const [facRes, deptRes] = await Promise.all([
        api.get('/admin/faculty', {
          params: deptFilter ? { departmentId: deptFilter } : {},
        }),
        api.get('/admin/departments'),
      ]);
      setFaculty(facRes.data.data);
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

  const openEdit = (f) => {
    setEditing(f);
    setForm({
      facultyId: f.facultyId,
      name: f.name,
      email: f.email,
      password: '',
      phone: f.phone || '',
      departmentId: f.departmentId?._id || f.departmentId,
      designation: f.designation || 'Assistant Professor',
      status: f.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const { password: _pw, ...updatePayload } = form;
        await api.patch(`/admin/faculty/${editing._id}`, updatePayload);
        toast.success('Faculty updated');
      } else {
        await api.post('/admin/faculty', form);
        toast.success('Faculty account created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (f) => {
    if (!window.confirm(`Deactivate faculty "${f.name}"?`)) return;
    try {
      await api.delete(`/admin/faculty/${f._id}`);
      toast.success('Faculty deactivated');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const columns = [
    {
      key: 'facultyId',
      label: 'Faculty ID',
      render: (r) => (
        <span className="font-mono text-xs font-semibold text-primary">
          {r.facultyId}
        </span>
      ),
    },
    {
      key: 'name',
      label: 'Faculty',
      render: (r) => (
        <div>
          <p className="font-medium text-ink">{r.name}</p>
          <p className="text-xs text-ink-muted">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'department',
      label: 'Department',
      render: (r) => r.departmentId?.code || '—',
    },
    { key: 'designation', label: 'Designation' },
    {
      key: 'phone',
      label: 'Phone',
      render: (r) => r.phone || '—',
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => (
        <Badge variant={statusBadgeVariant(r.status)}>{r.status}</Badge>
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
            title="Edit"
          >
            <Pencil className="h-4 w-4" />
          </button>
          {r.status === 'active' && (
            <button
              onClick={() => handleDeactivate(r)}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
              title="Deactivate"
            >
              <UserX className="h-4 w-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Faculty"
        subtitle="Create faculty login accounts and manage departmental staff."
        actions={
          <button onClick={openCreate} className="sc-btn-primary">
            <Plus className="h-4 w-4" /> Add Faculty
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={faculty}
        loading={loading}
        searchKeys={['facultyId', 'name', 'email', 'designation']}
        searchPlaceholder="Search faculty..."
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
        title={editing ? 'Edit Faculty' : 'Add Faculty Account'}
        subtitle={
          editing
            ? 'Updates both the faculty profile and linked login record.'
            : 'Only Administrators can create Faculty accounts.'
        }
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="sc-label">Faculty ID *</label>
              <input
                required
                value={form.facultyId}
                onChange={(e) =>
                  setForm({ ...form, facultyId: e.target.value.toUpperCase() })
                }
                placeholder="e.g. FAC-103"
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Dr. Priya Menon"
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="faculty@smartcampus.edu"
                className="sc-input"
              />
            </div>
            {!editing && (
              <div>
                <label className="sc-label">Initial Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder="Min 6 characters"
                  className="sc-input"
                />
              </div>
            )}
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
            <div>
              <label className="sc-label">Designation</label>
              <input
                value={form.designation}
                onChange={(e) =>
                  setForm({ ...form, designation: e.target.value })
                }
                placeholder="e.g. Associate Professor"
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="sc-input"
              />
            </div>
            {editing && (
              <div>
                <label className="sc-label">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                  className="sc-input capitalize"
                >
                  {USER_STATUS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            )}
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
              {editing ? 'Save Changes' : 'Create Faculty'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
