import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, Building, ArrowRight, ShieldCheck } from 'lucide-react';
import ErrorMessage from '../../components/common/ErrorMessage';
import skctLogo from '../../assets/skct_logo.jpeg';
import skctCampusBg from '../../assets/SKCT-College-background.webp';

export default function Login() {
  const [email, setEmail] = useState('727824tuit001@skct.edu.in');
  const [password, setPassword] = useState('Admin@Lytic2026!');
  const [instituteCode, setInstituteCode] = useState('SKCT26');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchParams] = useSearchParams();

  const { login } = useAuth();
  const navigate = useNavigate();

  const isExpired = searchParams.get('expired') === 'true';

  const setPreset = (code, em) => {
    setInstituteCode(code);
    setEmail(em);
    setPassword('Admin@Lytic2026!');
    setError('');
  };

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
        backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.12) 0%, rgba(15, 23, 42, 0.26) 100%), url(${skctCampusBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="auth-card">
        <div className="auth-header" style={{ marginBottom: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', marginBottom: '10px' }}>
            <div
              style={{
                height: 56,
                width: 56,
                borderRadius: 16,
                backgroundColor: 'rgba(255, 255, 255, 0.65)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                padding: '4px',
                boxShadow: '0 6px 18px rgba(0, 0, 0, 0.08), inset 0 2px 4px rgba(255, 255, 255, 0.95)',
                border: '1.5px solid rgba(255, 255, 255, 0.85)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <img
                src={skctLogo}
                alt="SKCT Logo"
                style={{
                  height: '100%',
                  width: '100%',
                  objectFit: 'contain',
                }}
              />
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '21px', fontWeight: '900', color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: '25px', textShadow: '0 1px 2px rgba(255, 255, 255, 0.8)' }}>
                SKCT CLASSTRACK
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-primary)', fontStyle: 'italic', fontWeight: '700', marginTop: '2px', textShadow: '0 1px 2px rgba(255, 255, 255, 0.6)' }}>
                "Your Path to Excellence."
              </div>
            </div>
          </div>
          <p style={{ marginTop: 6, color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '600' }}>Sign in to your educational workspace</p>
        </div>

        {isExpired && (
          <div className="alert alert-warning" style={{ fontSize: 13, marginBottom: 16 }}>
            Your session has expired. Please sign in again.
          </div>
        )}

        <ErrorMessage message={error} />

        {/* Quick Demo Role Selector */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8, textAlign: 'center', textShadow: '0 1px 1px rgba(255, 255, 255, 0.9)' }}>
            Quick Demo Logins (SKCT Autonomous)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            <button
              type="button"
              onClick={() => setPreset('SKCT26', 'narmadha@skct.edu.in')}
              style={{
                padding: '9px 10px',
                borderRadius: 16,
                border: email.includes('narmadha') ? '1.5px solid rgba(37, 99, 235, 0.90)' : '1.5px solid rgba(255, 255, 255, 0.88)',
                background: email.includes('narmadha')
                  ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.28) 0%, rgba(37, 99, 235, 0.14) 100%)'
                  : 'linear-gradient(135deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.22) 100%)',
                backdropFilter: 'blur(16px) saturate(190%)',
                WebkitBackdropFilter: 'blur(16px) saturate(190%)',
                color: email.includes('narmadha') ? '#1D4ED8' : '#0F172A',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'all 0.18s ease',
                textShadow: '0 1px 1px rgba(255, 255, 255, 0.9)',
                boxShadow: email.includes('narmadha')
                  ? '0 6px 16px rgba(37, 99, 235, 0.25), inset 0 2px 3px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(37, 99, 235, 0.3)'
                  : '0 3px 8px rgba(0, 0, 0, 0.04), inset 0 2px 3px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(255, 255, 255, 0.35)',
              }}
            >
              👩‍🏫 Class Tutor (Narmatha)
            </button>
            <button
              type="button"
              onClick={() => setPreset('SKCT26', 'edwinpremkumar.it@skct.edu.in')}
              style={{
                padding: '9px 10px',
                borderRadius: 16,
                border: email.includes('edwin') ? '1.5px solid rgba(37, 99, 235, 0.90)' : '1.5px solid rgba(255, 255, 255, 0.88)',
                background: email.includes('edwin')
                  ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.28) 0%, rgba(37, 99, 235, 0.14) 100%)'
                  : 'linear-gradient(135deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.22) 100%)',
                backdropFilter: 'blur(16px) saturate(190%)',
                WebkitBackdropFilter: 'blur(16px) saturate(190%)',
                color: email.includes('edwin') ? '#1D4ED8' : '#0F172A',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'all 0.18s ease',
                textShadow: '0 1px 1px rgba(255, 255, 255, 0.9)',
                boxShadow: email.includes('edwin')
                  ? '0 6px 16px rgba(37, 99, 235, 0.25), inset 0 2px 3px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(37, 99, 235, 0.3)'
                  : '0 3px 8px rgba(0, 0, 0, 0.04), inset 0 2px 3px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(255, 255, 255, 0.35)',
              }}
            >
              👨‍🏫 Subject Faculty (Edwin)
            </button>
            <button
              type="button"
              onClick={() => setPreset('SKCT26', 'sangeetha.it@skct.edu.in')}
              style={{
                padding: '9px 10px',
                borderRadius: 16,
                border: email.includes('sangeetha') ? '1.5px solid rgba(37, 99, 235, 0.90)' : '1.5px solid rgba(255, 255, 255, 0.88)',
                background: email.includes('sangeetha')
                  ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.28) 0%, rgba(37, 99, 235, 0.14) 100%)'
                  : 'linear-gradient(135deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.22) 100%)',
                backdropFilter: 'blur(16px) saturate(190%)',
                WebkitBackdropFilter: 'blur(16px) saturate(190%)',
                color: email.includes('sangeetha') ? '#1D4ED8' : '#0F172A',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'all 0.18s ease',
                textShadow: '0 1px 1px rgba(255, 255, 255, 0.9)',
                boxShadow: email.includes('sangeetha')
                  ? '0 6px 16px rgba(37, 99, 235, 0.25), inset 0 2px 3px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(37, 99, 235, 0.3)'
                  : '0 3px 8px rgba(0, 0, 0, 0.04), inset 0 2px 3px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(255, 255, 255, 0.35)',
              }}
            >
              🏛️ HOD (Dr. M Sangeetha)
            </button>
            <button
              type="button"
              onClick={() => setPreset('SKCT26', '727824tuit001@skct.edu.in')}
              style={{
                padding: '9px 10px',
                borderRadius: 16,
                border: email.includes('727824tuit001') ? '1.5px solid rgba(37, 99, 235, 0.90)' : '1.5px solid rgba(255, 255, 255, 0.88)',
                background: email.includes('727824tuit001')
                  ? 'linear-gradient(135deg, rgba(37, 99, 235, 0.28) 0%, rgba(37, 99, 235, 0.14) 100%)'
                  : 'linear-gradient(135deg, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0.22) 100%)',
                backdropFilter: 'blur(16px) saturate(190%)',
                WebkitBackdropFilter: 'blur(16px) saturate(190%)',
                color: email.includes('727824tuit001') ? '#1D4ED8' : '#0F172A',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                textAlign: 'center',
                transition: 'all 0.18s ease',
                textShadow: '0 1px 1px rgba(255, 255, 255, 0.9)',
                boxShadow: email.includes('727824tuit001')
                  ? '0 6px 16px rgba(37, 99, 235, 0.25), inset 0 2px 3px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(37, 99, 235, 0.3)'
                  : '0 3px 8px rgba(0, 0, 0, 0.04), inset 0 2px 3px rgba(255, 255, 255, 0.95), inset 0 -1px 2px rgba(255, 255, 255, 0.35)',
              }}
            >
              🎓 Student (727824TUIT001)
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Institute Code</label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                className="form-control"
                value={instituteCode}
                onChange={(e) => setInstituteCode(e.target.value)}
                placeholder="e.g. SKCT26"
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
              placeholder="e.g. 727824tuit001@skct.edu.in"
              required
              autoFocus
            />
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <label className="form-label" style={{ margin: 0 }}>Password</label>
              <Link to="/forgot-password" style={{ fontSize: 12, color: '#1D4ED8', fontWeight: 700, textShadow: '0 1px 1px rgba(255, 255, 255, 0.8)' }}>
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="•••••••••••• (Institutional Password)"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{
              width: '100%',
              marginTop: 18,
              height: '48px',
              borderRadius: '24px',
              background: 'linear-gradient(180deg, rgba(37, 99, 235, 0.92) 0%, rgba(29, 78, 216, 0.98) 100%)',
              border: '1.5px solid rgba(255, 255, 255, 0.7)',
              boxShadow: '0 10px 25px rgba(37, 99, 235, 0.45), inset 0 2px 3px rgba(255, 255, 255, 0.7), inset 0 -1.5px 2px rgba(0, 0, 0, 0.25)',
              fontSize: '15px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              transition: 'all 0.2s ease',
              cursor: 'pointer',
            }}
            disabled={loading}
          >
            {loading ? 'Authenticating...' : (
              <>
                <span>Sign In</span>
                <ArrowRight size={17} />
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
