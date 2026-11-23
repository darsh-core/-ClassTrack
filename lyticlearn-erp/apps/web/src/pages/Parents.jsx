import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import { Plus, UserCheck, Search, Link2, ShieldCheck, Phone, Mail } from 'lucide-react';

export default function Parents() {
  const { user, hasRole } = useAuth();
  const canManage = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL']);
  const isTutor = Boolean(user?.teacher?.isClassTutor || user?.isClassTutor);

  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedSection, setSelectedSection] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [isAddParentOpen, setIsAddParentOpen] = useState(false);
  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState(null);

  // Forms
  const [parentForm, setParentForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    relationship: 'Father',
    studentId: '',
  });

  const [linkForm, setLinkForm] = useState({
    parentId: '',
    studentId: '',
    relationship: 'Guardian',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadStudents();
    loadSections();
  }, []);

  useEffect(() => {
    loadParents();
  }, [search, selectedSection]);

  async function loadSections() {
    try {
      const res = await api.academics.getSections();
      if (res.sections) setSections(res.sections);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadStudents() {
    try {
      const res = await api.students.getAll({ limit: 100 });
      if (res.students) setStudents(res.students);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadParents() {
    try {
      setLoading(true);
      const params = {};
      if (search) params.search = search;
      if (selectedSection) params.sectionId = selectedSection;
      const res = await api.parents.getAll(params);
      if (res.success) {
        setParents(res.parents || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load parents.');
    } finally {
      setLoading(false);
    }
  }

  async function handleViewDetails(id) {
    try {
      const res = await api.parents.getById(id);
      if (res.success) {
        setSelectedParent(res.parent);
      }
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleCreateParent(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.parents.create(parentForm);
      if (res.success) {
        setIsAddParentOpen(false);
        setParentForm({
          fullName: '',
          email: '',
          phone: '',
          relationship: 'Father',
          studentId: '',
        });
        loadParents();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create parent account.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleLinkStudent(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.parents.linkStudent(linkForm.parentId, {
        studentId: linkForm.studentId,
        relationship: linkForm.relationship,
      });
      if (res.success) {
        setIsLinkOpen(false);
        if (selectedParent && selectedParent.id === linkForm.parentId) {
          handleViewDetails(linkForm.parentId);
        }
        loadParents();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to link student.');
    } finally {
      setFormSubmitting(false);
    }
  }

  if (user?.role === 'TEACHER' && !isTutor) {
    return (
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '36px', backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
        <ShieldCheck size={48} color="#D97706" style={{ margin: '0 auto 16px' }} />
        <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
          Tutor-Restricted Parent Directory
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '22px', maxWidth: '580px', margin: '0 auto 16px' }}>
          Parent and guardian contact records (phone numbers, email addresses, and residential contacts) are confidential and accessible only to designated Class Tutors (<strong>Ms. B Narmatha for Section E</strong>) and the Head of Department (<strong>Dr. M. Sangeetha</strong>).
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0 }}>
          For parent communication regarding course matters, please coordinate through the respective Class Tutor.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Parent & Guardian Directory ({parents.length} Records)</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Verified father and mother contact directory, linked enrolled wards, and parental communication
          </p>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setIsAddParentOpen(true)}>
            <Plus size={16} />
            <span>Add Guardian</span>
          </button>
        )}
      </div>

      <ErrorMessage message={error} />

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '14px 20px', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 260 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: 36 }}
              placeholder="Search by student name, parent name, email, phone, or reg no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ minWidth: 160 }}>
            <select
              className="form-control"
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
            >
              <option value="">All Sections</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.class_name ? `${s.class_name} - ${s.section_name}` : s.section_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading guardian accounts..." />
          ) : parents.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
              No parent accounts found.
            </div>
          ) : (
            <div style={{ overflowX: 'auto', width: '100%' }}>
              <table className="data-table" style={{ width: '100%', minWidth: '1280px' }}>
                <thead>
                  <tr>
                    <th style={{ minWidth: '270px', whiteSpace: 'nowrap' }}>Name</th>
                    <th style={{ minWidth: '210px', whiteSpace: 'nowrap' }}>Parent Name</th>
                    <th style={{ minWidth: '120px', whiteSpace: 'nowrap' }}>Relationship</th>
                    <th style={{ minWidth: '220px', whiteSpace: 'nowrap' }}>Father Email ID</th>
                    <th style={{ minWidth: '220px', whiteSpace: 'nowrap' }}>Mother Email ID</th>
                    <th style={{ minWidth: '160px', whiteSpace: 'nowrap' }}>Father Phone Number</th>
                    <th style={{ minWidth: '160px', whiteSpace: 'nowrap' }}>Mother Phone Number</th>
                    <th style={{ minWidth: '110px', whiteSpace: 'nowrap', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {parents.map((p) => (
                    <tr key={p.student_id || p.admission_number}>
                      <td style={{ verticalAlign: 'middle', whiteSpace: 'nowrap', minWidth: '270px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '13.5px', whiteSpace: 'nowrap' }}>
                          {p.student_name}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#64748B',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            marginTop: '3px',
                            whiteSpace: 'nowrap',
                            flexWrap: 'nowrap',
                          }}
                        >
                          <span
                            style={{
                              fontWeight: 800,
                              color: 'var(--brand-l20)',
                              backgroundColor: 'rgba(0, 106, 204, 0.15)',
                              padding: '1px 6px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              flexShrink: 0,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            Roll {p.roll_number || '—'}
                          </span>
                          <span style={{ fontFamily: 'monospace', flexShrink: 0, whiteSpace: 'nowrap' }}>
                            {p.admission_number}
                          </span>
                          <span style={{ flexShrink: 0 }}>•</span>
                          <span style={{ color: 'var(--text-muted)', fontWeight: 600, flexShrink: 0, whiteSpace: 'nowrap' }}>
                            {p.section_name ? (p.section_name.includes('Section') ? p.section_name.replace('Section ', 'Section\u00A0') : `Section\u00A0${p.section_name}`) : 'Section\u00A0E'}
                          </span>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600, color: 'var(--text-primary)', verticalAlign: 'middle', whiteSpace: 'nowrap', minWidth: '210px' }}>
                        <span style={{ whiteSpace: 'nowrap', display: 'inline-block' }}>
                          {p.parent_name ? p.parent_name.replace(/ ([A-Za-z])$/, '\u00A0$1') : '—'}
                        </span>
                      </td>
                      <td style={{ verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                        <span className="badge badge-info" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {p.relationship || 'Father'}
                        </span>
                      </td>
                      <td style={{ fontSize: '12.5px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                        {p.father_email ? (
                          <a href={`mailto:${p.father_email}`} style={{ color: 'var(--brand-l20)', textDecoration: 'none', fontWeight: 600 }}>
                            {p.father_email}
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td style={{ fontSize: '12.5px', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>
                        {p.mother_email ? (
                          <a href={`mailto:${p.mother_email}`} style={{ color: 'var(--brand-l20)', textDecoration: 'none', fontWeight: 600 }}>
                            {p.mother_email}
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td style={{ fontSize: '12.5px', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
                        {p.father_phone ? (
                          <a href={`tel:${p.father_phone}`} style={{ color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={12} color="var(--brand-l20)" /> {p.father_phone}
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td style={{ fontSize: '12.5px', whiteSpace: 'nowrap', verticalAlign: 'middle' }}>
                        {p.mother_phone ? (
                          <a href={`tel:${p.mother_phone}`} style={{ color: 'var(--text-primary)', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Phone size={12} color="var(--brand-l20)" /> {p.mother_phone}
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td style={{ verticalAlign: 'middle', whiteSpace: 'nowrap', textAlign: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedParent(p)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 700, whiteSpace: 'nowrap' }}
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add Parent Modal */}
      <Modal isOpen={isAddParentOpen} onClose={() => setIsAddParentOpen(false)} title="Register Parent / Guardian">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateParent}>
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Meera Patel"
              required
              value={parentForm.fullName}
              onChange={(e) => setParentForm({ ...parentForm, fullName: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-control"
                placeholder="parent@example.com"
                required
                value={parentForm.email}
                onChange={(e) => setParentForm({ ...parentForm, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                placeholder="Phone number"
                value={parentForm.phone}
                onChange={(e) => setParentForm({ ...parentForm, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Relationship to Student</label>
              <select
                className="form-control"
                value={parentForm.relationship}
                onChange={(e) => setParentForm({ ...parentForm, relationship: e.target.value })}
              >
                <option value="Father">Father</option>
                <option value="Mother">Mother</option>
                <option value="Guardian">Guardian</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Link Enrolled Student</label>
              <select
                className="form-control"
                value={parentForm.studentId}
                onChange={(e) => setParentForm({ ...parentForm, studentId: e.target.value })}
              >
                <option value="">Link later</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name} ({s.admission_number})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddParentOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Registering...' : 'Save Guardian'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Link Child Modal */}
      <Modal isOpen={isLinkOpen} onClose={() => setIsLinkOpen(false)} title="Link Ward to Parent">
        <ErrorMessage message={formError} />
        <form onSubmit={handleLinkStudent}>
          <div className="form-group">
            <label className="form-label">Select Student *</label>
            <select
              className="form-control"
              required
              value={linkForm.studentId}
              onChange={(e) => setLinkForm({ ...linkForm, studentId: e.target.value })}
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name} ({s.admission_number})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Relationship</label>
            <select
              className="form-control"
              value={linkForm.relationship}
              onChange={(e) => setLinkForm({ ...linkForm, relationship: e.target.value })}
            >
              <option value="Father">Father</option>
              <option value="Mother">Mother</option>
              <option value="Guardian">Guardian</option>
            </select>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsLinkOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-teal" disabled={formSubmitting}>
              {formSubmitting ? 'Linking...' : 'Confirm Link'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Parent Details Modal */}
      {selectedParent && (
        <Modal
          isOpen={!!selectedParent}
          onClose={() => setSelectedParent(null)}
          title={`Family & Guardian Profile: ${selectedParent.student_name || selectedParent.full_name}`}
          maxWidth={640}
        >
          <div style={{ backgroundColor: 'var(--bg-subtle)', borderRadius: '12px', padding: '16px', marginBottom: '20px', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                  {selectedParent.student_name || selectedParent.full_name}
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '4px 0 0 0' }}>
                  Register No: <strong style={{ color: 'var(--brand-l20)', fontFamily: 'monospace' }}>{selectedParent.admission_number}</strong> • Roll {selectedParent.roll_number || '—'}
                </p>
              </div>
              <span className="badge badge-success" style={{ fontWeight: 800 }}>
                {selectedParent.class_name ? `${selectedParent.class_name} • ${selectedParent.section_name}` : 'III Year IT'}
              </span>
            </div>
            {selectedParent.address && (
              <div style={{ marginTop: '10px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                📍 <strong>Residential Address:</strong> {selectedParent.address}
              </div>
            )}
            {selectedParent.emergency_contact && (
              <div style={{ marginTop: '4px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                🚨 <strong>Emergency Contact:</strong> {selectedParent.emergency_contact}
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            {/* Father Details Card */}
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-color)', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <span style={{ fontSize: '12.5px', fontWeight: '800', color: 'var(--brand-l20)', textTransform: 'uppercase' }}>
                  Father's Details
                </span>
                <span className="badge badge-info" style={{ fontSize: '10px', fontWeight: 800 }}>Primary Guardian</span>
              </div>
              <div style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
                {selectedParent.parent_name || selectedParent.full_name || '—'}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={13} color="var(--brand-l20)" /> <strong>Phone:</strong> {selectedParent.father_phone || selectedParent.phone || 'N/A'}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Mail size={13} color="var(--brand-l20)" /> <strong>Email:</strong> {selectedParent.father_email || selectedParent.email || 'N/A'}
              </div>
            </div>

            {/* Mother Details Card */}
            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-color)', padding: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#A78BFA', textTransform: 'uppercase' }}>
                  Mother's Details
                </span>
                <span className="badge badge-neutral" style={{ fontSize: '10px', fontWeight: 800 }}>Guardian</span>
              </div>
              <div style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
                Mother of {selectedParent.student_name || 'Student'}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={13} color="#A78BFA" /> <strong>Phone:</strong> {selectedParent.mother_phone || 'N/A'}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Mail size={13} color="#A78BFA" /> <strong>Email:</strong> {selectedParent.mother_email || 'N/A'}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
