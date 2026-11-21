import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import { Plus, Search, Eye, Filter, CheckCircle, GraduationCap } from 'lucide-react';

export default function Students() {
  const { hasRole } = useAuth();
  const canEdit = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL']);

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Form State
  const [form, setForm] = useState({
    admissionNumber: '',
    fullName: '',
    dateOfBirth: '',
    gender: 'Male',
    bloodGroup: '',
    motherTongue: '',
    emergencyContact: '',
    pinCode: '',
    address: '',
    admissionDate: new Date().toISOString().split('T')[0],
    academicYearId: '',
    classId: '',
    sectionId: '',
    rollNumber: '',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadMetadata();
    loadStudents();
  }, [search, selectedClass, selectedSection]);

  async function loadMetadata() {
    try {
      const [ayRes, clsRes, secRes] = await Promise.all([
        api.academics.getAcademicYears(),
        api.academics.getClasses(),
        api.academics.getSections(),
      ]);
      if (ayRes.academicYears) setAcademicYears(ayRes.academicYears);
      if (clsRes.classes) setClasses(clsRes.classes);
      if (secRes.sections) setSections(secRes.sections);

      if (ayRes.academicYears?.length > 0 && !form.academicYearId) {
        setForm((f) => ({ ...f, academicYearId: ayRes.academicYears[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadStudents() {
    try {
      setLoading(true);
      const params = { limit: 100 };
      if (search) params.search = search;
      if (selectedClass) params.classId = selectedClass;
      if (selectedSection) params.sectionId = selectedSection;

      const res = await api.students.getAll(params);
      if (res.success) {
        setStudents(res.students || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load students.');
    } finally {
      setLoading(false);
    }
  }

  async function handleViewProfile(id) {
    try {
      setProfileLoading(true);
      const res = await api.students.getById(id);
      if (res.success) {
        setSelectedStudent(res.student);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setProfileLoading(false);
    }
  }

  async function handleCreateStudent(e) {
    e.preventDefault();
    setFormError('');

    try {
      setFormSubmitting(true);
      const res = await api.students.create(form);
      if (res.success) {
        setIsAddOpen(false);
        setForm({
          admissionNumber: '',
          fullName: '',
          dateOfBirth: '',
          gender: 'Male',
          bloodGroup: '',
          motherTongue: '',
          emergencyContact: '',
          pinCode: '',
          address: '',
          admissionDate: new Date().toISOString().split('T')[0],
          academicYearId: academicYears[0]?.id || '',
          classId: '',
          sectionId: '',
          rollNumber: '',
        });
        loadStudents();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create student.');
    } finally {
      setFormSubmitting(false);
    }
  }

  return (
    <div>
      {/* Action Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Student Directory ({students.length} Enrolled)</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage student admissions, academic enrollments, and student profiles • IT Department
          </p>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => setIsAddOpen(true)}>
            <Plus size={16} />
            <span>Admit New Student</span>
          </button>
        )}
      </div>

      <ErrorMessage message={error} />

      {/* Filter and Search Bar */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '16px 20px', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              className="form-control"
              style={{ paddingLeft: 36 }}
              placeholder="Search by student name or admission number..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ minWidth: 160 }}>
            <select
              className="form-control"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                setSelectedSection('');
              }}
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.class_name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: 160 }}>
            <select
              className="form-control"
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              disabled={!selectedClass}
            >
              <option value="">All Sections</option>
              {sections
                .filter((s) => !selectedClass || s.class_id === selectedClass)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.section_name}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading students..." />
          ) : students.length === 0 ? (
            <EmptyState
              title="No students found"
              description="No enrolled students match the search criteria."
              actionText={canEdit ? 'Admit Student' : null}
              onAction={() => setIsAddOpen(true)}
              icon={GraduationCap}
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{ width: 70 }}>Roll No</th>
                  <th>Register / Admission No</th>
                  <th>Student Name</th>
                  <th>Class & Section</th>
                  <th>Institutional Email</th>
                  <th>Gender</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => (
                  <tr key={st.id}>
                    <td>
                      <span style={{ fontWeight: 800, color: 'var(--text-primary)', backgroundColor: 'var(--bg-subtle)', padding: '3px 8px', borderRadius: '6px', fontSize: '13px' }}>
                        {st.roll_number || '-'}
                      </span>
                    </td>
                    <td>
                      <strong style={{ color: 'var(--brand-l20)', fontFamily: 'monospace', fontSize: '13px' }}>
                        {st.admission_number}
                      </strong>
                    </td>
                    <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{st.full_name}</td>
                    <td>{st.class_name ? `${st.class_name} • ${st.section_name}` : 'III Year IT • Section E'}</td>
                    <td style={{ fontSize: '12.5px', color: '#64748B' }}>{st.email || '—'}</td>
                    <td>{st.gender || '-'}</td>
                    <td>
                      <span className={`badge ${st.status === 'ACTIVE' ? 'badge-success' : 'badge-neutral'}`}>
                        {st.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleViewProfile(st.id)}
                        style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        <Eye size={14} />
                        <span>Profile</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add Student Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Admit New Student"
        maxWidth={620}
      >
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateStudent}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Admission Number *</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="e.g. VD2026-042"
                value={form.admissionNumber}
                onChange={(e) => setForm({ ...form, admissionNumber: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-control"
                required
                placeholder="Student full name"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Date of Birth</label>
              <input
                type="date"
                className="form-control"
                value={form.dateOfBirth}
                onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Gender</label>
              <select
                className="form-control"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Blood Group</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. B+ve, A+ve"
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Mother Tongue</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Tamil, English"
                value={form.motherTongue}
                onChange={(e) => setForm({ ...form, motherTongue: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Emergency Contact Number</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 8838489102"
                value={form.emergencyContact}
                onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Pin Code</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 638301"
                value={form.pinCode}
                onChange={(e) => setForm({ ...form, pinCode: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Residential Address</label>
            <textarea
              className="form-control"
              rows="2"
              placeholder="Full address..."
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14, marginTop: 14 }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Initial Enrollment Allocation
            </h4>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Academic Year</label>
                <select
                  className="form-control"
                  value={form.academicYearId}
                  onChange={(e) => setForm({ ...form, academicYearId: e.target.value })}
                >
                  {academicYears.map((ay) => (
                    <option key={ay.id} value={ay.id}>
                      {ay.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Class</label>
                <select
                  className="form-control"
                  value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value, sectionId: '' })}
                >
                  <option value="">Select Class</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.class_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Section</label>
                <select
                  className="form-control"
                  value={form.sectionId}
                  onChange={(e) => setForm({ ...form, sectionId: e.target.value })}
                  disabled={!form.classId}
                >
                  <option value="">Select Section</option>
                  {sections
                    .filter((s) => s.class_id === form.classId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.section_name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Roll Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. 104"
                  value={form.rollNumber}
                  onChange={(e) => setForm({ ...form, rollNumber: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Registering...' : 'Complete Admission'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Student Profile Modal */}
      {selectedStudent && (
        <Modal
          isOpen={!!selectedStudent}
          onClose={() => setSelectedStudent(null)}
          title={`Student Profile: ${selectedStudent.full_name}`}
          maxWidth={600}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16, marginBottom: 20 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Admission Number</div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{selectedStudent.admission_number}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Current Status</div>
              <span className={`badge ${selectedStudent.status === 'ACTIVE' ? 'badge-success' : 'badge-neutral'}`}>
                {selectedStudent.status}
              </span>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Class & Section</div>
              <div style={{ fontWeight: 600 }}>
                {selectedStudent.class_name ? `${selectedStudent.class_name} - ${selectedStudent.section_name}` : 'Not Enrolled'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Roll Number</div>
              <div style={{ fontWeight: 600 }}>{selectedStudent.roll_number || 'None'}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Date of Birth</div>
              <div>{selectedStudent.date_of_birth ? new Date(selectedStudent.date_of_birth).toLocaleDateString() : 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Gender</div>
              <div>{selectedStudent.gender || 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Blood Group</div>
              <div style={{ fontWeight: 600 }}>{selectedStudent.blood_group || 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Mother Tongue</div>
              <div style={{ fontWeight: 600 }}>{selectedStudent.mother_tongue || 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Emergency Contact</div>
              <div style={{ fontWeight: 600 }}>{selectedStudent.emergency_contact || 'N/A'}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Pin Code</div>
              <div style={{ fontWeight: 600 }}>{selectedStudent.pin_code || 'N/A'}</div>
            </div>
          </div>

          {selectedStudent.address && (
            <div style={{ marginBottom: 16, background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Communication Address</div>
              <div style={{ fontSize: 13, lineHeight: 1.5, color: 'var(--text-primary)' }}>{selectedStudent.address}</div>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14, marginBottom: 16 }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
              Attendance Performance
            </h4>
            <div style={{ display: 'flex', gap: 16, background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
              <div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Attendance Rate: </span>
                <strong>{selectedStudent.attendance?.percentage || 100}%</strong>
              </div>
              <div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Present: </span>
                <strong>{selectedStudent.attendance?.presentDays || 0} days</strong>
              </div>
              <div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Absent: </span>
                <strong>{selectedStudent.attendance?.absentDays || 0} days</strong>
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
              Associated Parents / Guardians
            </h4>
            {selectedStudent.parents?.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No parent accounts linked yet.</p>
            ) : (
              selectedStudent.parents?.map((p) => (
                <div key={p.parent_id} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                  <div><strong>{p.parent_name}</strong> ({p.relationship || 'Guardian'})</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{p.email} • {p.phone}</div>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
