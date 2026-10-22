import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import { Plus, Check, X, CalendarDays } from 'lucide-react';

export default function Leaves() {
  const { user, hasRole } = useAuth();
  const canReview = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']);

  const [leaves, setLeaves] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    reason: '',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadStudents();
    loadLeaves();
  }, []);

  async function loadStudents() {
    try {
      const res = await api.students.getAll();
      if (res.students?.length > 0) {
        setStudents(res.students);
        setForm((f) => ({ ...f, studentId: res.students[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadLeaves() {
    try {
      setLoading(true);
      const res = await api.leaves.getAll();
      if (res.success) {
        setLeaves(res.leaveRequests || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load leave requests.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReview(id, status) {
    try {
      const res = await api.leaves.review(id, status);
      if (res.success) {
        loadLeaves();
      }
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleSubmitLeave(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.leaves.submit(form);
      if (res.success) {
        setIsSubmitOpen(false);
        setForm({
          studentId: students[0]?.id || '',
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date().toISOString().split('T')[0],
          reason: '',
        });
        loadLeaves();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to submit leave application.');
    } finally {
      setFormSubmitting(false);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Leave Applications</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage student absence requests, guardian submissions, and faculty approval workflows
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setIsSubmitOpen(true)}>
          <Plus size={16} />
          <span>Apply for Leave</span>
        </button>
      </div>

      <ErrorMessage message={error} />

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading leave applications..." />
          ) : leaves.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
              No leave applications submitted.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Duration</th>
                  <th>Reason</th>
                  <th>Applicant</th>
                  <th>Status</th>
                  {canReview && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {leaves.map((lr) => (
                  <tr key={lr.id}>
                    <td style={{ fontWeight: 600 }}>{lr.student_name}</td>
                    <td>{lr.class_name ? `${lr.class_name} - ${lr.section_name}` : '-'}</td>
                    <td>
                      <div>{new Date(lr.start_date).toLocaleDateString()} to</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {new Date(lr.end_date).toLocaleDateString()}
                      </div>
                    </td>
                    <td style={{ maxWidth: 280 }}>{lr.reason}</td>
                    <td>
                      <div>{lr.parent_name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{lr.parent_phone}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          lr.status === 'APPROVED'
                            ? 'badge-success'
                            : lr.status === 'REJECTED'
                            ? 'badge-danger'
                            : 'badge-warning'
                        }`}
                      >
                        {lr.status}
                      </span>
                    </td>
                    {canReview && (
                      <td>
                        {lr.status === 'SUBMITTED' ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              className="btn btn-sm btn-teal"
                              onClick={() => handleReview(lr.id, 'APPROVED')}
                              title="Approve Leave"
                            >
                              <Check size={14} /> Approve
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => handleReview(lr.id, 'REJECTED')}
                              title="Reject Leave"
                            >
                              <X size={14} /> Reject
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            Reviewed by {lr.reviewer_name || 'Admin'}
                          </span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Submit Leave Modal */}
      <Modal isOpen={isSubmitOpen} onClose={() => setIsSubmitOpen(false)} title="Apply for Leave">
        <ErrorMessage message={formError} />
        <form onSubmit={handleSubmitLeave}>
          <div className="form-group">
            <label className="form-label">Student *</label>
            <select
              className="form-control"
              required
              value={form.studentId}
              onChange={(e) => setForm({ ...form, studentId: e.target.value })}
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.admission_number})
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Reason for Absence *</label>
            <textarea
              className="form-control"
              rows="3"
              placeholder="State the reason for leave (medical, emergency, family event)..."
              required
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsSubmitOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Submitting...' : 'Submit Leave Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
