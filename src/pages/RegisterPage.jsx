import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Leaf, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isValidPhone, isValidRVCEEmail } from '../utils/constants';

export default function RegisterPage() {
  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidRVCEEmail(email)) {
      setError('Registration restricted: You must use an official @rvce.edu.in email address.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid 10-digit phone number.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, email, phone, password });
      toast.success('Account created! Please check your @rvce.edu.in inbox to verify your email.');
      navigate('/verify-email', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '1.35rem' }}>
          <div className="brand-icon" style={{ margin: '0 auto 0.75rem', width: 48, height: 48 }}>
            <Leaf size={24} />
          </div>
          <h1 style={{ fontSize: '1.55rem', marginBottom: '0.25rem' }}>Join EcoSwap RVCE</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
            Exclusively for RV College of Engineering students
          </p>
        </div>

        <div className="alert alert-info" style={{ fontSize: '0.82rem' }}>
          <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Only <strong>@rvce.edu.in</strong> emails are accepted. You will need to click the verification link before buying or selling.
          </span>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              className="form-control"
              placeholder="e.g., Ananya Rao"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Official RVCE Email</label>
            <input
              id="reg-email"
              type="email"
              className="form-control"
              placeholder="usn.dept@rvce.edu.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <div className="form-hint">Must end with @rvce.edu.in</div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">Phone / WhatsApp Number</label>
            <input
              id="reg-phone"
              type="tel"
              className="form-control"
              placeholder="10-digit mobile number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              className="form-control"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
            <input
              id="reg-confirm"
              type="password"
              className="form-control"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
            <UserPlus size={18} />
            {submitting ? 'Creating Account...' : 'Create RVCE Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.25rem', marginBottom: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
