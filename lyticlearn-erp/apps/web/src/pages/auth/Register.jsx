import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { Building2, CheckCircle2, ArrowLeft } from 'lucide-react';
import ErrorMessage from '../../components/common/ErrorMessage';
import lyticLogo from '../../assets/LyticLearn.png';
import signupBg from '../../assets/signup-background.avif';

export default function Register() {
  const [formData, setFormData] = useState({
    schoolName: '',
    contactName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successResponse, setSuccessResponse] = useState(null);

  function handleChange(e) {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const { schoolName, contactName, email, phone, password, confirmPassword } = formData;

    if (!schoolName.trim() || !contactName.trim() || !email.trim() || !phone.trim() || !password) {
      setError('All fields are required.');
      return;
    }

    if (password.length < 12) {
      setError('Password must be at least 12 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const res = await api.auth.register({
        schoolName: schoolName.trim(),
        contactName: contactName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });

      if (res.success) {
        setSuccessResponse(res);
      } else {
        setError(res.message || 'Registration failed.');
      }
    } catch (err) {
      setError(err.message || 'Unable to submit registration.');
    } finally {
      setLoading(false);
    }
  }

  if (successResponse) {
    return (
      <div
        className="auth-page auth-page-signup"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.40) 0%, rgba(15, 23, 42, 0.55) 100%), url(${signupBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundAttachment: 'fixed',
        }}
      >
        <div className="auth-card" style={{ maxWidth: 500, textAlign: 'center' }}>
          <div style={{ color: 'var(--brand-teal)', marginBottom: 16 }}>
            <CheckCircle2 size={54} style={{ margin: '0 auto' }} />
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Registration Submitted</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 20 }}>
            Thank you for registering <strong>{formData.schoolName}</strong> with LyticLearn ERP.
          </p>
          <div
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: 16,
              textAlign: 'left',
              fontSize: 13,
              marginBottom: 24,
            }}
          >
            <div><strong>Institute:</strong> {formData.schoolName}</div>
            <div><strong>Administrator:</strong> {formData.contactName}</div>
            <div><strong>Contact Email:</strong> {formData.email}</div>
            <div style={{ marginTop: 8, color: 'var(--status-warning-text)', fontWeight: 600 }}>
              Status: Pending Company Review & Approval
            </div>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
            In accordance with Lytic multi-tenant security protocols, newly registered schools undergo administrative verification before institutional database provisioning is activated.
          </p>
          <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
            Return to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className="auth-page auth-page-signup"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.40) 0%, rgba(15, 23, 42, 0.55) 100%), url(${signupBg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <div className="auth-header">
          <img
            src={lyticLogo}
            alt="LyticLearn"
            style={{
              height: 56,
              maxWidth: '100%',
              objectFit: 'contain',
              margin: '0 auto 12px',
              display: 'block'
            }}
          />
          <h2>Register Institution</h2>
          <p>Onboard your school onto LyticLearn ERP SaaS</p>
        </div>

        <ErrorMessage message={error} />

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">School / Institution Name</label>
            <input
              type="text"
              name="schoolName"
              className="form-control"
              value={formData.schoolName}
              onChange={handleChange}
              placeholder="e.g. Greenwood International Academy"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Administrator Full Name</label>
              <input
                type="text"
                name="contactName"
                className="form-control"
                value={formData.contactName}
                onChange={handleChange}
                placeholder="e.g. Dr. Robert Vance"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Official Phone</label>
              <input
                type="tel"
                name="phone"
                className="form-control"
                value={formData.phone}
                onChange={handleChange}
                placeholder="e.g. 9876543210"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Administrator Official Email</label>
            <input
              type="email"
              name="email"
              className="form-control"
              value={formData.email}
              onChange={handleChange}
              placeholder="admin@greenwood.edu"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password (Min 12 characters)</label>
              <input
                type="password"
                name="password"
                className="form-control"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••••••"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                className="form-control"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-teal"
            style={{ width: '100%', marginTop: 8 }}
            disabled={loading}
          >
            {loading ? 'Submitting Application...' : 'Submit Institutional Registration'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 24, fontSize: 13, color: 'var(--text-muted)' }}>
          Already have an active school account?{' '}
          <Link to="/login" style={{ color: 'var(--brand-blue)', fontWeight: 600 }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
