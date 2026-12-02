import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabase } from '../lib/supabaseClient';
import { isValidRVCEEmail } from '../utils/constants';

export default function ForgotPasswordPage() {
  const { resetPassword, completePasswordReset } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidRVCEEmail(email)) {
      setError('Please enter a valid @rvce.edu.in email address.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.message || 'Could not send password reset email.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await completePasswordReset(newPassword);
      toast.success('Password updated successfully!');
      navigate('/marketplace', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
          <div className="empty-icon" style={{ marginBottom: '0.75rem' }}>
            <KeyRound size={26} />
          </div>
          <h1 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>
            {recoveryMode ? 'Set New Password' : 'Reset Password'}
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
            {recoveryMode
              ? 'Choose a new password for your RVCE account.'
              : 'Enter your registered @rvce.edu.in email to receive a reset link.'}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {sent && !recoveryMode && (
          <div className="alert alert-success">
            Password reset email sent to <strong>{email}</strong>. Click the link in your inbox to set a new password.
          </div>
        )}

        {recoveryMode ? (
          <form onSubmit={handleUpdatePassword}>
            <div className="form-group">
              <label className="form-label" htmlFor="new-pw">New Password</label>
              <input
                id="new-pw"
                type="password"
                className="form-control"
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequestSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="reset-email">RVCE Email Address</label>
              <input
                id="reset-email"
                type="email"
                className="form-control"
                placeholder="yourname@rvce.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p style={{ textAlign: 'center', marginTop: '1.25rem', marginBottom: 0, fontSize: '0.88rem' }}>
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
