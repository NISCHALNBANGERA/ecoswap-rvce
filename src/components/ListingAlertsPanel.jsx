import { useCallback, useEffect, useState } from 'react';
import { BellRing, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { createAlert, deleteAlert, getMyAlerts } from '../services/alertService';
import { CATEGORIES } from '../utils/constants';

const QUICK_KEYWORDS = ['fx-991EX', 'Arduino', 'Drafter', 'Lab Coat', 'Raspberry Pi'];

export default function ListingAlertsPanel({
  suggestedKeyword = '',
  suggestedCategory = 'All',
  compact = false,
}) {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [alerts, setAlerts] = useState([]);
  const [keyword, setKeyword] = useState(suggestedKeyword);
  const [category, setCategory] = useState(suggestedCategory || 'All');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (suggestedKeyword) {
      setKeyword(suggestedKeyword);
    }
  }, [suggestedKeyword]);

  useEffect(() => {
    if (suggestedCategory) {
      setCategory(suggestedCategory);
    }
  }, [suggestedCategory]);

  const loadAlerts = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const items = await getMyAlerts(currentUser.uid);
      setAlerts(items);
    } catch {
      // Silently ignore if table not yet migrated
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts]);

  const handleAddAlert = async (customKeyword) => {
    const targetKeyword = (typeof customKeyword === 'string' ? customKeyword : keyword).trim();
    if (!targetKeyword || !currentUser) {
      toast.error('Enter a keyword like fx-991EX, Arduino, or Drafter.');
      return;
    }

    setSaving(true);
    try {
      const created = await createAlert({
        userId: currentUser.uid,
        keyword: targetKeyword,
        category,
      });
      setAlerts((prev) => [created, ...prev]);
      if (typeof customKeyword !== 'string') {
        setKeyword('');
      }
      toast.success(`Alert set for "${created.keyword}"! We'll notify you the moment it's listed.`);
    } catch (err) {
      toast.error(err.message || 'Could not create alert.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (alert) => {
    try {
      await deleteAlert(alert.id);
      setAlerts((prev) => prev.filter((a) => a.id !== alert.id));
      toast.info(`Removed alert for "${alert.keyword}".`);
    } catch (err) {
      toast.error(err.message || 'Failed to remove alert.');
    }
  };

  return (
    <div
      className="card"
      style={{
        background: 'linear-gradient(135deg, #f0fdf4 0%, #ffffff 70%)',
        borderColor: '#bbf7d0',
        padding: compact ? '1.15rem' : '1.4rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary-dark)' }}>
            <BellRing size={18} color="var(--primary)" />
            Notify Me When Listed (Exam &amp; Lab Alerts)
          </div>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
            Subscribe to keywords like <strong>fx-991EX</strong>, <strong>Arduino</strong>, or <strong>Drafter</strong> to get an automatic in-app alert when an RVCE student lists a matching item.
          </p>
        </div>
        <span className="badge badge-green">
          <Sparkles size={12} /> {alerts.length} Active Alert{alerts.length === 1 ? '' : 's'}
        </span>
      </div>

      <form
        className="alert-form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          handleAddAlert();
        }}
      >
        <input
          type="text"
          className="form-control"
          placeholder="Keyword (e.g., fx-991EX, Arduino, Drafter)"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          maxLength={60}
        />
        <select
          className="form-control"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Alert category"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat.id} value={cat.id}>{cat.label}</option>
          ))}
        </select>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          <Plus size={16} />
          {saving ? 'Saving...' : 'Notify Me'}
        </button>
      </form>

      {/* Quick Suggestions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: alerts.length > 0 ? '0.9rem' : 0 }}>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Quick add:</span>
        {QUICK_KEYWORDS.map((item) => (
          <button
            key={item}
            type="button"
            className="btn btn-outline btn-sm"
            style={{ padding: '0.22rem 0.6rem', fontSize: '0.76rem', borderRadius: 'var(--radius-full)' }}
            onClick={() => handleAddAlert(item)}
            disabled={saving}
          >
            + {item}
          </button>
        ))}
      </div>

      {/* Saved Alerts */}
      {!loading && alerts.length > 0 && (
        <div style={{ borderTop: '1px solid #dcfce7', paddingTop: '0.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {alerts.map((alert) => (
            <span
              key={alert.id}
              className="badge badge-green"
              style={{ padding: '0.35rem 0.7rem', fontSize: '0.8rem', gap: '0.45rem' }}
            >
              <span>
                <strong>{alert.keyword}</strong>
                {alert.category && alert.category !== 'All' ? ` • ${alert.category}` : ''}
              </span>
              <button
                type="button"
                onClick={() => handleDelete(alert)}
                aria-label={`Remove alert for ${alert.keyword}`}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--primary-dark)',
                  padding: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <Trash2 size={13} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
