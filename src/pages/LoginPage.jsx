import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Leaf, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isValidRVCEEmail } from '../utils/constants';

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from || '/marketplace';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isValidRVCEEmail(email)) {
      setError('Only official @rvce.edu.in email addresses can access EcoSwap RVCE.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email, password });
      if (!user.emailVerified) {
        toast.warning('Please verify your @rvce.edu.in email before accessing the marketplace.');
        navigate('/verify-email', { replace: true });
      } else {
        toast.success('Welcome back to EcoSwap RVCE!');
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <div className="brand-icon" style={{ margin: '0 auto 0.75rem', width: 48, height: 48 }}>
            <Leaf size={24} />
          </div>
          <h1 style={{ fontSize: '1.55rem', marginBottom: '0.25rem' }}>Student Sign In</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
            Access EcoSwap RVCE with your <strong>@rvce.edu.in</strong> email
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">RVCE Email Address</label>
            <input
              id="login-email"
              type="email"
              className="form-control"
              placeholder="yourname@rvce.edu.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="login-password">Password</label>
              <Link to="/forgot-password" style={{ fontSize: '0.82rem', color: 'var(--primary)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              className="form-control"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
            <LogIn size={18} />
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', marginBottom: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          New to EcoSwap RVCE?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Create RVCE Account
          </Link>
        </p>
      </div>
    </div>
  );
}
