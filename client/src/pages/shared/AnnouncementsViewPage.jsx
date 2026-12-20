import { useEffect, useState } from 'react';
import { Pin, Megaphone } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDate, getErrorMessage } from '../../utils/formatters';
import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';

export default function AnnouncementsViewPage() {
  const toast = useToast();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/announcements');
        setAnnouncements(data.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div>
      <PageHeader
        title="Announcements"
        subtitle="Institutional and department notices relevant to you."
      />

      {loading ? (
        <Spinner />
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center">
          <Megaphone className="mx-auto mb-3 h-8 w-8 text-ink-muted/60" />
          <p className="text-sm text-ink-muted">No announcements right now.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((a) => (
            <div
              key={a._id}
              className={`rounded-2xl border bg-surface p-5 shadow-xs ${
                a.pinned ? 'border-accent-gold/50' : 'border-border'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                {a.pinned && <Pin className="h-4 w-4 text-accent-gold" />}
                <h3 className="text-base font-semibold text-ink">{a.title}</h3>
                <Badge variant="primary">{a.audience}</Badge>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-ink-muted">
                {a.body}
              </p>
              <p className="mt-3 text-xs text-ink-muted">
                Posted by {a.createdBy?.name || 'Admin'} · {formatDate(a.createdAt)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
