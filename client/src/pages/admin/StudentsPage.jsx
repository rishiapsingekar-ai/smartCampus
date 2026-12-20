import { useEffect, useState } from 'react';
import { Plus, Pencil, UserX, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import { STUDENT_STATUS } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import Badge, { statusBadgeVariant } from '../../components/ui/Badge';

const EMPTY = {
  studentId: '',
  name: '',
  email: '',
  password: '',
  phone: '',
  departmentId: '',
  classGroup: '',
  section: 'A',
  academicYear: '2025-26',
  batch: '2025-2029',
  status: 'enrolled',
};

export default function StudentsPage() {
  const toast = useToast();
  const [students, setStudents] = useState([]);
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
      const [stuRes, deptRes] = await Promise.all([
        api.get('/admin/students', {
          params: deptFilter ? { departmentId: deptFilter } : {},
        }),
        api.get('/admin/departments'),
      ]);
      setStudents(stuRes.data.data);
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
      studentId: s.studentId,
      name: s.name,
      email: s.email,
      password: '',
      phone: s.phone || '',
      departmentId: s.departmentId?._id || s.departmentId,
      classGroup: s.classGroup,
      section: s.section,
      academicYear: s.academicYear,
      batch: s.batch,
      status: s.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        const { password: _pw, ...updatePayload } = form;
        await api.patch(`/admin/students/${editing._id}`, updatePayload);
        toast.success('Student updated');
      } else {
        await api.post('/admin/students', form);
        toast.success('Student account created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (s) => {
    if (!window.confirm(`Mark student "${s.name}" as withdrawn and disable login?`))
      return;
    try {
      await api.delete(`/admin/students/${s._id}`);
      toast.success('Student deactivated');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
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
    {
      key: 'name',
      label: 'Student',
      render: (r) => (
        <div>
          <p className="font-medium text-ink">{r.name}</p>
          <p className="text-xs text-ink-muted">{r.email}</p>
        </div>
      ),
    },
    {
      key: 'department',
      label: 'Dept',
      render: (r) => r.departmentId?.code || '—',
    },
    {
      key: 'class',
      label: 'Class',
      render: (r) => (
        <span className="text-xs font-medium">
          {r.classGroup}-{r.section} ({r.academicYear})
        </span>
      ),
    },
    { key: 'batch', label: 'Batch' },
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
          {r.status === 'enrolled' && (
            <button
              onClick={() => handleDeactivate(r)}
              className="rounded-lg p-1.5 text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
              title="Withdraw / Deactivate"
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
        title="Students"
        subtitle="Create student login accounts and manage class assignments."
        actions={
          <button onClick={openCreate} className="sc-btn-primary">
            <Plus className="h-4 w-4" /> Add Student
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={students}
        loading={loading}
        searchKeys={['studentId', 'name', 'email', 'classGroup', 'batch']}
        searchPlaceholder="Search by ID, name, email, class..."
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
        title={editing ? 'Edit Student' : 'Add Student Account'}
        subtitle={
          editing
            ? 'Updates both the student profile and linked login email/status.'
            : 'Creates both the User login and Student profile atomically.'
        }
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="sc-label">Student ID *</label>
              <input
                required
                value={form.studentId}
                onChange={(e) =>
                  setForm({ ...form, studentId: e.target.value.toUpperCase() })
                }
                placeholder="e.g. 2025CSE005"
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Rohan Kapoor"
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
                placeholder="student@smartcampus.edu"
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
              <label className="sc-label">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Optional phone number"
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
            <div>
              <label className="sc-label">Class Group *</label>
              <input
                required
                value={form.classGroup}
                onChange={(e) =>
                  setForm({ ...form, classGroup: e.target.value.toUpperCase() })
                }
                placeholder="e.g. CSE"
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
                placeholder="e.g. A"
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
                placeholder="e.g. 2025-26"
                className="sc-input"
              />
            </div>
            <div>
              <label className="sc-label">Batch *</label>
              <input
                required
                value={form.batch}
                onChange={(e) => setForm({ ...form, batch: e.target.value })}
                placeholder="e.g. 2025-2029"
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
                  {STUDENT_STATUS.map((st) => (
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
              {editing ? 'Save Changes' : 'Create Student'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
