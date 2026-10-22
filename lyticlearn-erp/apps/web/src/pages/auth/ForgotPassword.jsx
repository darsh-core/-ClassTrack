import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, KeyRound } from 'lucide-react';
import lyticLogo from '../../assets/lyticlearn.png';
import classroomBg from '../../assets/classroombackground.jpg';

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
            alt="LyticLearn"
            style={{
              height: 54,
              maxWidth: '100%',
              objectFit: 'contain',
              margin: '0 auto 12px',
              display: 'block'
            }}
          />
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
                placeholder="name@school.edu"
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
