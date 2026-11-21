import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, KeyRound } from 'lucide-react';
import skctLogo from '../../assets/skct_logo.jpeg';
import skctCampusBg from '../../assets/SKCT-College-background.webp';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    if (email.trim()) {
      setSubmitted(true);
    }
  }

  return (
    <div
      className="auth-page auth-page-signin"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.25) 0%, rgba(15, 23, 42, 0.40) 100%), url(${skctCampusBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="auth-card">
        <div className="auth-header">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', marginBottom: '10px' }}>
            <div
              style={{
                height: 54,
                width: 54,
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.85)',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
                padding: '4px',
                boxShadow: '0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 1)',
                border: '1px solid rgba(255, 255, 255, 0.9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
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
              <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                SKCT CLASSTRACK
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', fontStyle: 'italic', fontWeight: '600' }}>
                "Your Path to Excellence."
              </div>
            </div>
          </div>
          <h2>Reset Password</h2>
          <p>Institutional credential recovery</p>
        </div>

        {submitted ? (
          <div style={{ textAlign: 'center' }}>
            <div className="alert alert-success" style={{ marginBottom: 20 }}>
              Password reset link has been dispatched to <strong>{email}</strong> if an active user account exists.
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
              Follow the instructions in the email to configure your new secure institutional password.
            </p>
            <Link to="/login" className="btn btn-secondary" style={{ width: '100%' }}>
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Registered Institutional Email</label>
              <input
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. 727824tuit001@skct.edu.in"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }}>
              Send Recovery Instructions
            </button>

            <div style={{ textAlign: 'center', marginTop: 24 }}>
              <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)' }}>
                <ArrowLeft size={14} />
                <span>Return to Sign In</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
