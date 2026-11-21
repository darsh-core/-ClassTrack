import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import {
  Plus,
  Check,
  X,
  CalendarDays,
  FileText,
  Award,
  Sparkles,
  ExternalLink,
  Clock,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export default function Leaves() {
  const { user, hasRole } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const isTutor = Boolean(user?.teacher?.isClassTutor || user?.isClassTutor);
  const canReview = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'HOD']) || (hasRole(['TEACHER']) && isTutor);

  const [leaves, setLeaves] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals & Application state
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [form, setForm] = useState({
    studentId: '',
    leaveType: 'LEAVE', // 'LEAVE' | 'OD'
    eventName: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    reason: '',
    proofUrl: '',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Review modal
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('APPROVED');
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  useEffect(() => {
    if (!isStudent) {
      loadStudents();
    }
    loadLeaves();
  }, [isStudent]);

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

  function handleOpenApply(type = 'LEAVE') {
    setForm({
      studentId: isStudent ? (user?.studentId || '') : (students[0]?.id || ''),
      leaveType: type,
      eventName: type === 'OD' ? 'Inter-College Hackathon / Technical Symposium' : '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
      reason: '',
      proofUrl: '',
    });
    setFormError('');
    setIsSubmitOpen(true);
  }

  async function handleSubmitLeave(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.leaves.submit(form);
      if (res.success) {
        setIsSubmitOpen(false);
        setSuccessMsg(
          form.leaveType === 'OD'
            ? 'On-Duty (OD) application submitted to Head of Department for endorsement.'
            : 'Leave application submitted successfully.'
        );
        setTimeout(() => setSuccessMsg(''), 4000);
        loadLeaves();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to submit application.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!reviewingId) return;
    try {
      setReviewSubmitting(true);
      const res = await api.leaves.review(reviewingId, reviewStatus, reviewRemarks);
      if (res.success) {
        setReviewingId(null);
        setReviewRemarks('');
        loadLeaves();
      }
    } catch (err) {
      alert(err.message || 'Failed to review request.');
    } finally {
      setReviewSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
            Leave & On-Duty (OD) Portal
          </h1>
          <p style={{ color: '#64748B', fontSize: '14px', marginTop: '4px' }}>
            {isStudent
              ? 'Apply for Medical/Personal Leave or Academic On-Duty (OD) with proof attachments'
              : 'Endorse and sanction student leave applications and inter-college OD permits'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => handleOpenApply('LEAVE')}
            style={{ fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <CalendarDays size={16} />
            <span>Apply for Leave</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => handleOpenApply('OD')}
            style={{ fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px', background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)' }}
          >
            <Award size={16} />
            <span>Apply for OD (On Duty)</span>
          </button>
        </div>
      </div>

      <ErrorMessage message={error} />
      {successMsg && (
        <div style={{ backgroundColor: '#DCFCE7', color: '#166534', padding: '12px 18px', borderRadius: '10px', fontWeight: '700', fontSize: '13.5px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {user?.role === 'TEACHER' && !isTutor && (
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px 18px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertCircle size={20} color="var(--text-muted)" />
          <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            <strong>Tutor-Managed Workflow:</strong> Leave and On-Duty (OD) applications are reviewed and sanctioned by the designated Section Tutor (<strong>Ms. B Narmatha for Section E</strong>) and the Head of Department (<strong>Dr. M. Sangeetha</strong>). You have view-only access to leave statuses.
          </div>
        </div>
      )}

      {/* Main Table Card */}
      <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
            {isStudent ? 'My Leave & OD Applications' : 'Departmental Leave & OD Requests'} ({leaves.length})
          </h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600' }}>
            Academic Session 2026–2027
          </span>
        </div>

        <div style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading leave records..." />
          ) : leaves.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <CalendarDays size={36} color="var(--text-muted)" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)' }}>No applications on file</div>
              <div style={{ fontSize: '13px', marginTop: '4px' }}>
                Click "Apply for Leave" or "Apply for OD" above to submit an absence request.
              </div>
            </div>
          ) : (
            <div style={{ overflowX: 'auto', width: '100%' }}>
              <table style={{ width: '100%', minWidth: '1200px', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '12px 18px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', minWidth: '140px' }}>TYPE</th>
                    {!isStudent && <th style={{ padding: '12px 18px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', minWidth: '190px' }}>STUDENT</th>}
                    <th style={{ padding: '12px 18px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', minWidth: '190px' }}>DATES & DURATION</th>
                    <th style={{ padding: '12px 18px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em', minWidth: '260px', maxWidth: '340px' }}>REASON / EVENT</th>
                    <th style={{ padding: '12px 18px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', minWidth: '120px' }}>PROOF LINK</th>
                    <th style={{ padding: '12px 18px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em', whiteSpace: 'nowrap', minWidth: '140px' }}>STATUS</th>
                    <th style={{ padding: '12px 18px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em', minWidth: '240px' }}>REVIEW REMARKS</th>
                    {canReview && !isStudent && <th style={{ padding: '12px 18px', fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.04em', textAlign: 'center', whiteSpace: 'nowrap', minWidth: '140px' }}>ACTION</th>}
                  </tr>
                </thead>
                <tbody>
                  {leaves.map((lr) => {
                    const isOD = (lr.leave_type || '').toUpperCase() === 'OD' || (lr.event_name && lr.event_name.length > 0);
                    return (
                      <tr key={lr.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '14px 18px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor: isOD ? 'rgba(37, 99, 235, 0.15)' : 'rgba(124, 58, 237, 0.15)',
                              color: isOD ? '#60A5FA' : '#C084FC',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {isOD ? <Award size={13} /> : <CalendarDays size={13} />}
                            <span>{isOD ? 'ON DUTY (OD)' : 'LEAVE'}</span>
                          </span>
                        </td>

                        {!isStudent && (
                          <td style={{ padding: '14px 18px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '13.5px', whiteSpace: 'nowrap' }}>
                              {lr.student_name}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--brand-l20)', fontWeight: '700', marginTop: '2px', whiteSpace: 'nowrap' }}>
                              {lr.admission_number || lr.class_name}
                            </div>
                          </td>
                        )}

                        <td style={{ padding: '14px 18px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                          <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                            {new Date(lr.start_date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })} to {new Date(lr.end_date).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px', verticalAlign: 'middle', minWidth: '260px', maxWidth: '340px' }}>
                          {lr.event_name && (
                            <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--brand-l20)', marginBottom: '3px', lineHeight: '18px' }}>
                              {lr.event_name}
                            </div>
                          )}
                          <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: '18px' }}>
                            {lr.reason}
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                          {lr.proof_url ? (
                            <a
                              href={lr.proof_url}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                fontSize: '12px',
                                fontWeight: '700',
                                color: 'var(--brand-l20)',
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                backgroundColor: 'rgba(37, 99, 235, 0.12)',
                                padding: '5px 10px',
                                borderRadius: '6px',
                                border: '1px solid rgba(37, 99, 235, 0.25)',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <ExternalLink size={12} />
                              <span>Proof Doc</span>
                            </a>
                          ) : (
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>None</span>
                          )}
                        </td>

                        <td style={{ padding: '14px 18px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor:
                                lr.status === 'APPROVED' ? '#DCFCE7' : lr.status === 'REJECTED' ? '#FEE2E2' : '#FEF3C7',
                              color:
                                lr.status === 'APPROVED' ? '#166534' : lr.status === 'REJECTED' ? '#991B1B' : '#92400E',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {lr.status === 'APPROVED' ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                            <span>{lr.status}</span>
                          </span>
                        </td>

                        <td style={{ padding: '14px 18px', verticalAlign: 'middle', fontSize: '12.5px', color: '#64748B', minWidth: '240px' }}>
                          {lr.reviewer_remarks ? (
                            <span style={{ color: 'var(--text-primary)', fontWeight: '600', fontStyle: 'italic', lineHeight: '18px', display: 'block' }}>
                              "{lr.reviewer_remarks}"
                            </span>
                          ) : lr.status === 'APPROVED' ? (
                            <span style={{ color: '#166534', fontWeight: '600' }}>Endorsed by HOD</span>
                          ) : (
                            <span style={{ color: '#94A3B8' }}>Awaiting Review</span>
                          )}
                        </td>

                        {canReview && !isStudent && (
                          <td style={{ padding: '14px 18px', verticalAlign: 'middle', textAlign: 'center', whiteSpace: 'nowrap' }}>
                            {lr.status === 'SUBMITTED' ? (
                              <div style={{ display: 'inline-flex', gap: '6px', whiteSpace: 'nowrap' }}>
                                <button
                                  type="button"
                                  className="btn btn-teal btn-sm"
                                  onClick={() => {
                                    setReviewingId(lr.id);
                                    setReviewStatus('APPROVED');
                                    setReviewRemarks('Approved for university attendance endorsement.');
                                  }}
                                  style={{ fontWeight: 700, padding: '4px 10px', fontSize: '11.5px' }}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={() => {
                                    setReviewingId(lr.id);
                                    setReviewStatus('REJECTED');
                                    setReviewRemarks('Insufficient documentation or exam conflict.');
                                  }}
                                  style={{ fontWeight: 700, padding: '4px 10px', fontSize: '11.5px' }}
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontWeight: '600', backgroundColor: 'var(--bg-subtle)', padding: '3px 8px', borderRadius: '4px' }}>
                                Reviewed
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Apply Leave / OD Modal */}
      <Modal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
        title={form.leaveType === 'OD' ? 'Apply for On-Duty (OD) Permit' : 'Apply for Student Leave'}
        maxWidth={560}
      >
        <ErrorMessage message={formError} />
        <form onSubmit={handleSubmitLeave}>
          {/* Toggle Type */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '16px' }}>
            <button
              type="button"
              onClick={() => setForm({ ...form, leaveType: 'LEAVE' })}
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: form.leaveType === 'LEAVE' ? '2px solid var(--brand-d20)' : '1px solid var(--border-color)',
                backgroundColor: form.leaveType === 'LEAVE' ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-card)',
                color: form.leaveType === 'LEAVE' ? 'var(--brand-l20)' : 'var(--text-muted)',
                fontWeight: '700',
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <CalendarDays size={16} />
              <span>General Leave</span>
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, leaveType: 'OD' })}
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: form.leaveType === 'OD' ? '2px solid var(--brand-d20)' : '1px solid var(--border-color)',
                backgroundColor: form.leaveType === 'OD' ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-card)',
                color: form.leaveType === 'OD' ? 'var(--brand-l20)' : 'var(--text-muted)',
                fontWeight: '700',
                fontSize: '13px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Award size={16} />
              <span>On-Duty (OD)</span>
            </button>
          </div>

          {!isStudent && (
            <div className="form-group" style={{ marginBottom: '14px' }}>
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
          )}

          {form.leaveType === 'OD' && (
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label">Event / Activity Name *</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="e.g. Smart India Hackathon / Inter-College Symposium"
                value={form.eventName}
                onChange={(e) => setForm({ ...form, eventName: e.target.value })}
              />
            </div>
          )}

          <div className="form-row" style={{ marginBottom: '14px' }}>
            <div className="form-group">
              <label className="form-label">From Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">To Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '14px' }}>
            <label className="form-label">Reason / Academic Purpose *</label>
            <textarea
              className="form-control"
              rows="3"
              required
              placeholder={
                form.leaveType === 'OD'
                  ? 'Describe the event, team members, and faculty recommendation...'
                  : 'State the medical or personal reason for absence...'
              }
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '20px' }}>
            <label className="form-label">Proof Document / Invitation URL (Optional)</label>
            <input
              type="url"
              className="form-control"
              placeholder="https://drive.google.com/file/... or acceptance letter link"
              value={form.proofUrl}
              onChange={(e) => setForm({ ...form, proofUrl: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsSubmitOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Submitting...' : form.leaveType === 'OD' ? 'Submit OD Request' : 'Submit Leave Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      {reviewingId && (
        <Modal
          isOpen={!!reviewingId}
          onClose={() => setReviewingId(null)}
          title={`Review Application (${reviewStatus})`}
          maxWidth={480}
        >
          <form onSubmit={handleReviewSubmit}>
            <div className="form-group" style={{ marginBottom: '16px' }}>
              <label className="form-label">Decision</label>
              <select
                className="form-control"
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value)}
              >
                <option value="APPROVED">Approve (Endorse Attendance)</option>
                <option value="REJECTED">Reject Application</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label">Reviewer Remarks / Condition</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Approved. Submit certificate of participation upon return."
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setReviewingId(null)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-teal" disabled={reviewSubmitting}>
                {reviewSubmitting ? 'Recording...' : 'Confirm Decision'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
