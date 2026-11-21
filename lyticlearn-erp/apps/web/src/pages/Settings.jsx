import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { Settings as SettingsIcon, Save, Building, ShieldCheck } from 'lucide-react';

export default function Settings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState({
    schoolName: '',
    schoolCode: '',
    contactEmail: '',
    phone: '',
    address: '',
    affiliationNumber: '',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    async function loadSettings() {
      try {
        setLoading(true);
        const res = await api.settings.get();
        if (res.success && res.settings?.general) {
          setSettings(res.settings.general);
        } else {
          setSettings({
            schoolName: user?.institute?.name || 'ViviDarsh Public School',
            schoolCode: user?.institute?.code || 'VIVIDARSH001',
            contactEmail: user?.email || 'vividarshadmin@example.com',
            phone: '9876543210',
            address: '42 Knowledge Park, Tech Valley',
            affiliationNumber: 'CBSE-2026-9901',
          });
        }
      } catch (err) {
        setError(err.message || 'Failed to load school settings.');
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, [user]);

  async function handleSave(e) {
    e.preventDefault();
    try {
      setSaving(true);
      setError('');
      setSuccessMsg('');
      const res = await api.settings.update('general', settings);
      if (res.success) {
        setSuccessMsg('Institutional settings updated successfully.');
      }
    } catch (err) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSpinner message="Loading institutional configuration..." />;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>School Profile & Configuration</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Manage your institution profile, affiliation numbers, and administrative details
        </p>
      </div>

      <ErrorMessage message={error} />
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <div style={{ maxWidth: 760 }}>
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Building size={18} />
              <span>General Institutional Profile</span>
            </div>
            <span className="badge badge-info">{user?.institute?.code}</span>
          </div>
          <div className="card-body">
            <form onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">School / Institution Name</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={settings.schoolName}
                    onChange={(e) => setSettings({ ...settings, schoolName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">School Code (Immutable Identifier)</label>
                  <input
                    type="text"
                    className="form-control"
                    disabled
                    value={settings.schoolCode}
                    style={{ backgroundColor: 'var(--bg-subtle)', cursor: 'not-allowed' }}
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Administrative Contact Email</label>
                  <input
                    type="email"
                    className="form-control"
                    required
                    value={settings.contactEmail}
                    onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Official Phone</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={settings.phone}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Campus Address</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Education Board Affiliation Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. CBSE-2026-9901"
                  value={settings.affiliationNumber}
                  onChange={(e) => setSettings({ ...settings, affiliationNumber: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={16} />
                  <span>{saving ? 'Saving Changes...' : 'Save Configuration'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} />
              <span>Multi-Tenant SaaS Isolation Details</span>
            </div>
          </div>
          <div className="card-body" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            <div style={{ marginBottom: 8 }}>
              <strong>Platform UUID:</strong> <code>{user?.institute?.id}</code>
            </div>
            <div style={{ marginBottom: 8 }}>
              <strong>Mapped Database Key:</strong> <code>school_erp_template</code> (Single-Tenant Local Dev)
            </div>
            <div>
              <strong>Tenant Security Enforcement:</strong> Active role-based JWT access tokens with parameterized SQL tenant isolation.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
