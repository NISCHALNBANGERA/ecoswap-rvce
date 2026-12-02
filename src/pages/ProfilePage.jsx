import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Mail, Save, ShieldCheck, Trophy, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getEcoImpactData } from '../services/ecoService';
import EcoBadgeCard from '../components/EcoBadgeCard';
import { formatDate, isValidPhone } from '../utils/constants';

export default function ProfilePage() {
  const { currentUser, userProfile, isAdmin, updateUserProfile } = useAuth();
  const { toast } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [ecoStats, setEcoStats] = useState({ soldCount: 0, boughtCount: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name || '');
      setPhone(userProfile.phone || '');
    }
  }, [userProfile]);

  useEffect(() => {
    let active = true;
    getEcoImpactData().then((res) => {
      if (active && res?.myStats) {
        setEcoStats(res.myStats);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile({ name, phone });
      toast.success('Profile updated successfully!');
    } catch (err) {
      setError(err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="section-sm">
      <div className="container" style={{ maxWidth: 640 }}>
        <h1 className="section-title" style={{ marginBottom: '0.35rem' }}>Student Profile</h1>
        <p className="section-subtitle" style={{ marginBottom: '1.5rem' }}>
          Manage your EcoSwap RVCE account information.
        </p>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1.25rem', borderBottom: '1px solid var(--border-color)' }}>
            <div className="empty-icon" style={{ margin: 0, width: 56, height: 56 }}>
              <User size={26} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>
                {userProfile?.name || currentUser?.displayName}
              </h2>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span className="badge badge-green">
                  <ShieldCheck size={13} /> Verified RVCE Student
                </span>
                {isAdmin && (
                  <span className="badge badge-blue">Administrator</span>
                )}
              </div>
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="prof-email">
                <Mail size={14} style={{ display: 'inline', verticalAlign: 'middle' }} /> Official RVCE Email
              </label>
              <input
                id="prof-email"
                type="email"
                className="form-control"
                value={currentUser?.email || ''}
                disabled
                style={{ background: 'var(--bg-page)', cursor: 'not-allowed' }}
              />
              <div className="form-hint">Your @rvce.edu.in email cannot be changed.</div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-name">Full Name</label>
              <input
                id="prof-name"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-phone">Contact Phone Number</label>
              <input
                id="prof-phone"
                type="tel"
                className="form-control"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              <Calendar size={15} />
              <span>
                Account Created:{' '}
                <strong>
                  {formatDate(userProfile?.createdAt)}
                </strong>
              </span>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
              <Save size={17} />
              {saving ? 'Saving Profile...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div style={{ marginTop: '1.5rem' }}>
          <EcoBadgeCard
            soldCount={ecoStats.soldCount}
            boughtCount={ecoStats.boughtCount}
          />
          <div style={{ textAlign: 'center', marginTop: '0.85rem' }}>
            <Link to="/leaderboard" className="btn btn-outline btn-sm">
              <Trophy size={15} /> View Campus Eco-Leaderboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
