import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Pin, Loader2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import { ANNOUNCEMENT_AUDIENCE } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';

const EMPTY = {
  title: '',
  body: '',
  audience: 'all',
  targetIdsText: '',
  pinned: false,
  expiresAt: '',
};

export default function AdminAnnouncementsPage() {
  const toast = useToast();
  const [announcements, setAnnouncements] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [annRes, deptRes] = await Promise.all([
        api.get('/announcements'),
        api.get('/admin/departments'),
      ]);
      setAnnouncements(annRes.data.data);
      setDepartments(deptRes.data.data);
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

  const openEdit = (a) => {
    setEditing(a);
    setForm({
      title: a.title,
      body: a.body,
      audience: a.audience,
      targetIdsText: (a.targetIds || []).join(', '),
      pinned: Boolean(a.pinned),
      expiresAt: a.expiresAt ? a.expiresAt.slice(0, 10) : '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const targetIds =
        form.audience === 'all'
          ? []
          : form.targetIdsText
              .split(',')
              .map((x) => x.trim())
              .filter(Boolean);

      const payload = {
        title: form.title,
        body: form.body,
        audience: form.audience,
        targetIds,
        pinned: form.pinned,
        expiresAt: form.expiresAt || null,
      };

      if (editing) {
        await api.patch(`/announcements/${editing._id}`, payload);
        toast.success('Announcement updated');
      } else {
        await api.post('/announcements', payload);
        toast.success('Announcement published');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a) => {
    if (!window.confirm(`Delete announcement "${a.title}"?`)) return;
    try {
      await api.delete(`/announcements/${a._id}`);
      toast.success('Announcement deleted');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="Publish notices to all users, specific departments, or class groups."
        actions={
          <button onClick={openCreate} className="sc-btn-primary">
            <Plus className="h-4 w-4" /> New Announcement
          </button>
        }
      />

      {loading ? (
        <Spinner />
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-ink-muted">
          No announcements published yet.
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((a) => (
            <div
              key={a._id}
              className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {a.pinned && <Pin className="h-4 w-4 text-accent-gold" />}
                    <h3 className="text-base font-semibold text-ink">
                      {a.title}
                    </h3>
                    <Badge variant="primary">{a.audience}</Badge>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-ink-muted">
                    {a.body}
                  </p>
                  <p className="mt-3 text-xs text-ink-muted">
                    Posted {formatDate(a.createdAt)}
                    {a.expiresAt ? ` · Expires ${formatDate(a.expiresAt)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEdit(a)}
                    className="rounded-lg p-2 text-ink-muted hover:bg-surface-muted hover:text-primary cursor-pointer"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(a)}
                    className="rounded-lg p-2 text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Announcement' : 'Publish Announcement'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="sc-label">Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="sc-input"
              placeholder="Notice heading"
            />
          </div>
          <div>
            <label className="sc-label">Message *</label>
            <textarea
              required
              rows={4}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className="sc-input"
              placeholder="Write announcement details..."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="sc-label">Audience</label>
              <select
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
                className="sc-input"
              >
                {ANNOUNCEMENT_AUDIENCE.map((aud) => (
                  <option key={aud} value={aud}>
                    {aud}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="sc-label">Expiry Date (optional)</label>
              <input
                type="date"
                value={form.expiresAt}
                onChange={(e) =>
                  setForm({ ...form, expiresAt: e.target.value })
                }
                className="sc-input"
              />
            </div>
          </div>

          {form.audience === 'department' && (
            <div>
              <label className="sc-label">Target Department IDs (comma-separated)</label>
              <select
                value=""
                onChange={(e) => {
                  const id = e.target.value;
                  if (!id) return;
                  const existing = form.targetIdsText
                    ? form.targetIdsText.split(',').map((s) => s.trim())
                    : [];
                  if (!existing.includes(id)) {
                    setForm({
                      ...form,
                      targetIdsText: [...existing, id].join(', '),
                    });
                  }
                }}
                className="sc-input mb-2"
              >
                <option value="">+ Quick-add department</option>
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.code} – {d.name}
                  </option>
                ))}
              </select>
              <input
                value={form.targetIdsText}
                onChange={(e) =>
                  setForm({ ...form, targetIdsText: e.target.value })
                }
                placeholder="Paste department ObjectId(s)"
                className="sc-input"
              />
            </div>
          )}

          {form.audience === 'classGroup' && (
            <div>
              <label className="sc-label">
                Target Class Groups (e.g. CSE, CSE-A)
              </label>
              <input
                value={form.targetIdsText}
                onChange={(e) =>
                  setForm({ ...form, targetIdsText: e.target.value })
                }
                placeholder="CSE-A, ECE-B"
                className="sc-input"
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              className="h-4 w-4 accent-[#8f1838]"
            />
            Pin this announcement to the top
          </label>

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
              {editing ? 'Update' : 'Publish'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
