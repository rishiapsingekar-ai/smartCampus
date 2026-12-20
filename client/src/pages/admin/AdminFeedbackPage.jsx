import { useEffect, useState } from 'react';
import { ShieldAlert, Loader2, MessageSquare } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, getErrorMessage } from '../../utils/formatters';
import { FEEDBACK_STATUS } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';
import Badge, { statusBadgeVariant } from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';

export default function AdminFeedbackPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState('reviewed');
  const [adminResponse, setAdminResponse] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/feedback', {
        params: statusFilter ? { status: statusFilter } : {},
      });
      setItems(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const openManage = (item) => {
    setSelected(item);
    setStatus(item.status);
    setAdminResponse(item.adminResponse || '');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/admin/feedback/${selected._id}`, {
        status,
        adminResponse,
      });
      toast.success('Feedback updated');
      setSelected(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Anonymous Feedback"
        subtitle="Review student feedback submissions. Submitter identities are structurally never stored."
        actions={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="sc-input !w-auto capitalize"
          >
            <option value="">All Statuses</option>
            {FEEDBACK_STATUS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        }
      />

      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-accent-gold/30 bg-accent-gold/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
        <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-accent-gold" />
        <span>
          <strong>Privacy Guarantee:</strong> Feedback documents contain zero
          student ID, user ID, email, or IP address fields.
        </span>
      </div>

      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-ink-muted">
          No feedback entries found.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item._id}
              className="rounded-2xl border border-border bg-surface p-5 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="primary">{item.category}</Badge>
                    <Badge variant={statusBadgeVariant(item.status)}>
                      {item.status}
                    </Badge>
                    <span className="text-xs text-ink-muted">
                      Submitted {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-ink whitespace-pre-line">
                    {item.message}
                  </p>
                  {item.adminResponse && (
                    <div className="rounded-xl border border-border bg-surface-muted p-3 text-xs text-ink">
                      <p className="font-semibold text-primary mb-1">
                        Admin Response
                      </p>
                      <p>{item.adminResponse}</p>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => openManage(item)}
                  className="sc-btn-secondary !py-1.5 !px-3 text-xs"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Manage
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Review Feedback"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="rounded-xl border border-border bg-surface-muted p-3 text-sm text-ink">
            {selected?.message}
          </div>
          <div>
            <label className="sc-label">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="sc-input capitalize"
            >
              {FEEDBACK_STATUS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="sc-label">Admin Response</label>
            <textarea
              rows={4}
              value={adminResponse}
              onChange={(e) => setAdminResponse(e.target.value)}
              className="sc-input"
              placeholder="Document the action taken or response..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="sc-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="sc-btn-primary">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Update
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
