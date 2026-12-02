import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, LogOut, MailCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function VerifyEmailPage() {
  const {
    currentUser,
    isVerifiedRVCE,
    resendVerification,
    refreshVerificationStatus,
    logout,
  } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [emailInput, setEmailInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const hasRedirectedRef = useRef(false);

  useEffect(() => {
    refreshVerificationStatus();
    // Run once when landing on the verification callback page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isVerifiedRVCE && !hasRedirectedRef.current) {
      hasRedirectedRef.current = true;
      toast.success('Email verified! Welcome to EcoSwap RVCE.');
      navigate('/marketplace', { replace: true });
    }
  }, [isVerifiedRVCE, navigate, toast]);

  const handleCheckStatus = async () => {
    setChecking(true);
    try {
      const verified = await refreshVerificationStatus();
      if (verified && !hasRedirectedRef.current) {
        hasRedirectedRef.current = true;
        toast.success('Email verified! Welcome to EcoSwap RVCE.');
        navigate('/marketplace', { replace: true });
      } else if (!verified) {
        toast.info('Not verified yet. Open your @rvce.edu.in inbox and click the verification link.');
      }
    } catch (err) {
      toast.error(err.message || 'Could not check verification status.');
    } finally {
      setChecking(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await resendVerification(emailInput || currentUser?.email);
      toast.success('Verification email sent! Check your @rvce.edu.in inbox and spam folder.');
    } catch (err) {
      toast.error(err.message || 'Failed to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div className="empty-icon" style={{ marginBottom: '1rem' }}>
          <MailCheck size={30} />
        </div>
        <h1 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>Verify Your RVCE Email</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          {currentUser ? (
            <>
              We sent a verification link to:
              <br />
              <strong style={{ color: 'var(--text-main)' }}>{currentUser.email}</strong>
            </>
          ) : (
            'Click the confirmation link sent to your @rvce.edu.in inbox, then sign in.'
          )}
        </p>

        <div className="alert alert-warning" style={{ textAlign: 'left', fontSize: '0.84rem' }}>
          <span>
            You must verify your <strong>@rvce.edu.in</strong> email before browsing products, placing orders, or listing items on EcoSwap RVCE.
          </span>
        </div>

        {!currentUser && (
          <div className="form-group" style={{ textAlign: 'left' }}>
            <label className="form-label" htmlFor="resend-email">RVCE Email (to resend link)</label>
            <input
              id="resend-email"
              type="email"
              className="form-control"
              placeholder="yourname@rvce.edu.in"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
            />
          </div>
        )}

        <div style={{ display: 'grid', gap: '0.7rem' }}>
          {currentUser ? (
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={handleCheckStatus}
              disabled={checking}
            >
              <CheckCircle2 size={18} />
              {checking ? 'Checking Status...' : "I've Verified My Email"}
            </button>
          ) : (
            <Link to="/login" className="btn btn-primary btn-block">
              Go to Sign In
            </Link>
          )}

          <button
            type="button"
            className="btn btn-secondary btn-block"
            onClick={handleResend}
            disabled={resending}
          >
            <RefreshCw size={17} />
            {resending ? 'Sending...' : 'Resend Verification Email'}
          </button>

          {currentUser && (
            <button
              type="button"
              className="btn btn-outline btn-block"
              onClick={handleSignOut}
            >
              <LogOut size={17} />
              Sign Out / Use Another Email
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
