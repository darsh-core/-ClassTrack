import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, Building, ArrowRight, ShieldCheck } from 'lucide-react';
import ErrorMessage from '../../components/common/ErrorMessage';
import lyticLogo from '../../assets/lyticlearn.png';
import classroomBg from '../../assets/classroombackground.jpg';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [instituteCode, setInstituteCode] = useState('VIVIDARSH001');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchParams] = useSearchParams();

  const { login } = useAuth();
  const navigate = useNavigate();

  const isExpired = searchParams.get('expired') === 'true';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    try {
      setLoading(true);
      await login(email, password, instituteCode);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid credentials or inactive account.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="auth-page auth-page-signin"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.40) 0%, rgba(15, 23, 42, 0.55) 100%), url(${classroomBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="auth-card">
        <div className="auth-header">
          <img
            src={lyticLogo}
            alt="LyticLearn ERP"
            style={{
              height: 60,
              maxWidth: '100%',
              objectFit: 'contain',
              margin: '0 auto 10px',
              display: 'block'
            }}
          />
          <p style={{ marginTop: 4 }}>Sign in to your educational workspace</p>
        </div>

        {isExpired && (
          <div className="alert alert-warning" style={{ fontSize: 13, marginBottom: 16 }}>
            Your session has expired. Please sign in again.
          </div>
        )}

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Institute Code</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-control"
                value={instituteCode}
                onChange={(e) => setInstituteCode(e.target.value)}
                placeholder="e.g. VIVIDARSH001"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@school.edu"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <label className="form-label" style={{ margin: 0 }}>Password</label>
              <Link to="/forgot-password" style={{ fontSize: 12, color: 'var(--brand-blue)', fontWeight: 600 }}>
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 8 }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : (
              <>
                <span>Sign In</span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: 'var(--text-muted)' }}>
          Need a school account?{' '}
          <Link to="/register" style={{ color: 'var(--brand-blue)', fontWeight: 600 }}>
            Register your institution
          </Link>
        </div>
      </div>
    </div>
  );
}
