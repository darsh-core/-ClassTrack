import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import { Plus, Bell, Megaphone, Users, Calendar } from 'lucide-react';

export default function Announcements() {
  const { hasRole } = useAuth();
  const canPublish = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER', 'HOD']);

  const [announcements, setAnnouncements] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isPublishOpen, setIsPublishOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    message: '',
    targetType: 'SCHOOL',
    sectionId: '',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadMetadata();
    loadAnnouncements();
  }, []);

  async function loadMetadata() {
    try {
      const res = await api.academics.getSections();
      if (res.sections) setSections(res.sections);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadAnnouncements() {
    try {
      setLoading(true);
      const res = await api.announcements.getAll();
      if (res.success) {
        setAnnouncements(res.announcements || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load announcements.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePublish(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.announcements.create(form);
      if (res.success) {
        setIsPublishOpen(false);
        setForm({
          title: '',
          message: '',
          targetType: 'SCHOOL',
          sectionId: '',
        });
        loadAnnouncements();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to publish announcement.');
    } finally {
      setFormSubmitting(false);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>School Bulletins & Notices</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Campus-wide notices, academic calendar events, and classroom circulars
          </p>
        </div>
        {canPublish && (
          <button className="btn btn-primary" onClick={() => setIsPublishOpen(true)}>
            <Plus size={16} />
            <span>Publish Notice</span>
          </button>
        )}
      </div>

      <ErrorMessage message={error} />

      {loading ? (
        <LoadingSpinner message="Loading bulletins..." />
      ) : announcements.length === 0 ? (
        <div className="card">
          <div className="card-body" style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
            <Megaphone size={40} style={{ color: '#94a3b8', margin: '0 auto 12px' }} />
            <h4>No notices published</h4>
            <p style={{ fontSize: 13 }}>The school noticeboard is currently empty.</p>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {announcements.map((a) => (
            <div key={a.id} className="card" style={{ marginBottom: 0 }}>
              <div className="card-body" style={{ padding: '20px 24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--primary-900)' }}>
                      {a.title}
                    </h3>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      Posted by <strong>{a.created_by_name}</strong> on {new Date(a.created_at).toLocaleDateString()} at{' '}
                      {new Date(a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <span
                    className={`badge ${a.target_type === 'SCHOOL' ? 'badge-info' : 'badge-neutral'}`}
                  >
                    {a.target_type === 'SCHOOL' ? 'All Campus' : `${a.class_name} - ${a.section_name}`}
                  </span>
                </div>

                <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {a.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Publish Notice Modal */}
      <Modal isOpen={isPublishOpen} onClose={() => setIsPublishOpen(false)} title="Publish School Notice">
        <ErrorMessage message={formError} />
        <form onSubmit={handlePublish}>
          <div className="form-group">
            <label className="form-label">Notice Headline *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Schedule for Annual Sports Meet 2026"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Audience Scope *</label>
              <select
                className="form-control"
                value={form.targetType}
                onChange={(e) => {
                  setForm({ ...form, targetType: e.target.value, sectionId: '' });
                }}
              >
                <option value="SCHOOL">Whole School Campus</option>
                <option value="SECTION">Specific Class Section</option>
              </select>
            </div>

            {form.targetType === 'SECTION' && (
              <div className="form-group">
                <label className="form-label">Select Section *</label>
                <select
                  className="form-control"
                  required
                  value={form.sectionId}
                  onChange={(e) => setForm({ ...form, sectionId: e.target.value })}
                >
                  <option value="">Choose section</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.class_name} - {s.section_name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Notice Message *</label>
            <textarea
              className="form-control"
              rows="4"
              placeholder="Type the full announcement content..."
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsPublishOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Publishing...' : 'Publish to Board'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
