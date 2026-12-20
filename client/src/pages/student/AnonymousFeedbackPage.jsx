import { useState } from 'react';
import { ShieldCheck, Send, Loader2, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/formatters';
import { FEEDBACK_CATEGORIES } from '../../utils/constants';
import PageHeader from '../../components/ui/PageHeader';

export default function AnonymousFeedbackPage() {
  const toast = useToast();
  const [category, setCategory] = useState(FEEDBACK_CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/feedback', { category, message });
      toast.success('Feedback submitted anonymously');
      setMessage('');
      setSubmitted(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Anonymous Feedback"
        subtitle="Share honest suggestions or concerns safely with the administration."
      />

      <div className="max-w-2xl space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
          <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-semibold">100% Anonymous by Design</p>
            <p className="mt-0.5 text-xs opacity-90">
              Your name, email, student ID, user ID, and IP address are{' '}
              <strong>never stored</strong> in the feedback database. Only the
              category, message, and timestamp are saved.
            </p>
          </div>
        </div>

        {submitted && (
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface p-4 text-sm text-ink">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>
              Your anonymous feedback has been received. You can submit another
              message below if needed.
            </span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-xs"
        >
          <div>
            <label className="sc-label">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="sc-input"
              required
            >
              {FEEDBACK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="sc-label">Your Message *</label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={6}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (submitted) setSubmitted(false);
              }}
              placeholder="Write your feedback clearly (minimum 10 characters)..."
              className="sc-input"
            />
            <p className="mt-1 text-right text-xs text-ink-muted">
              {message.length} / 2000
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="sc-btn-primary"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Submit Anonymously
          </button>
        </form>
      </div>
    </div>
  );
}
