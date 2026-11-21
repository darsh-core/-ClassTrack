import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import { Plus, Search, BookOpen, Trash2, Users } from 'lucide-react';

export default function Teachers() {
  const { user, hasRole } = useAuth();
  const canEdit = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL']);
  const isTeacher = user?.role === 'TEACHER';

  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  // Modals
  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  // Forms
  const [teacherForm, setTeacherForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    employeeNumber: '',
    department: 'Science & Mathematics',
    joiningDate: new Date().toISOString().split('T')[0],
  });
  const [assignForm, setAssignForm] = useState({
    teacherId: '',
    classId: '',
    sectionId: '',
    subjectId: '',
    academicYearId: '',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadMetadata();
    loadTeachers();
  }, [search]);

  async function loadMetadata() {
    try {
      const [ayRes, clsRes, secRes, subRes] = await Promise.all([
        api.academics.getAcademicYears(),
        api.academics.getClasses(),
        api.academics.getSections(),
        api.academics.getSubjects(),
      ]);
      if (ayRes.academicYears) setAcademicYears(ayRes.academicYears);
      if (clsRes.classes) setClasses(clsRes.classes);
      if (secRes.sections) setSections(secRes.sections);
      if (subRes.subjects) setSubjects(subRes.subjects);

      if (ayRes.academicYears?.length > 0) {
        setAssignForm((f) => ({ ...f, academicYearId: ayRes.academicYears[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadTeachers() {
    try {
      setLoading(true);
      const res = await api.teachers.getAll({ search });
      if (res.success) {
        setTeachers(res.teachers || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load faculty records.');
    } finally {
      setLoading(false);
    }
  }

  async function handleViewAssignments(teacher) {
    try {
      const res = await api.teachers.getById(teacher.id);
      if (res.success) {
        setSelectedTeacher(res.teacher);
      }
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleCreateTeacher(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.teachers.create(teacherForm);
      if (res.success) {
        setIsAddTeacherOpen(false);
        setTeacherForm({
          fullName: '',
          email: '',
          phone: '',
          employeeNumber: '',
          department: 'Science & Mathematics',
          joiningDate: new Date().toISOString().split('T')[0],
        });
        loadTeachers();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create teacher.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleCreateAssignment(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.teachers.createAssignment(assignForm);
      if (res.success) {
        setIsAssignOpen(false);
        if (selectedTeacher) {
          handleViewAssignments(selectedTeacher);
        }
        loadTeachers();
      }
    } catch (err) {
      setFormError(err.message || 'Assignment failed.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleDeleteAssignment(id) {
    if (!window.confirm('Remove this academic teaching allocation?')) return;
    try {
      await api.teachers.deleteAssignment(id);
      if (selectedTeacher) {
        handleViewAssignments(selectedTeacher);
      }
      loadTeachers();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>
            {isTeacher ? 'My Faculty Profile & Allocations' : 'Faculty & Teachers'}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            {isTeacher
              ? 'Institutional faculty record, department appointment, and teaching assignments'
              : 'Manage instructors, subject specializations, and class assignments'}
          </p>
        </div>
        {canEdit && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              className="btn btn-secondary"
              onClick={() => {
                if (teachers.length > 0) {
                  setAssignForm((f) => ({ ...f, teacherId: teachers[0].id }));
                }
                setIsAssignOpen(true);
              }}
            >
              <BookOpen size={16} />
              <span>Assign Subject</span>
            </button>
            <button className="btn btn-primary" onClick={() => setIsAddTeacherOpen(true)}>
              <Plus size={16} />
              <span>Add Faculty</span>
            </button>
          </div>
        )}
      </div>

      <ErrorMessage message={error} />

      {!isTeacher && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-body" style={{ padding: '16px 20px' }}>
            <div style={{ position: 'relative', maxWidth: 360 }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: 'var(--text-muted)' }} />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: 36 }}
                placeholder="Search faculty by name, employee code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading faculty members..." />
          ) : teachers.length === 0 ? (
            <EmptyState
              title="No faculty found"
              description="No teachers match your search."
              actionText={canEdit ? 'Add Faculty' : null}
              onAction={() => setIsAddTeacherOpen(true)}
              icon={Users}
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Emp No</th>
                  <th>Faculty Name</th>
                  <th>Department</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Allocations</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.employee_number}</strong></td>
                    <td style={{ fontWeight: 600 }}>{t.full_name}</td>
                    <td>{t.department || '-'}</td>
                    <td>{t.email}</td>
                    <td>{t.phone || '-'}</td>
                    <td>
                      <span className="badge badge-info">{t.assignments_count || 0} classes</span>
                    </td>
                    <td>
                      <span className={`badge ${t.status === 'ACTIVE' ? 'badge-success' : 'badge-neutral'}`}>
                        {t.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <Link
                          to={`/teachers/${t.id}`}
                          className="btn btn-primary btn-sm"
                          style={{ fontSize: '11.5px', padding: '3px 8px', fontWeight: '700' }}
                        >
                          Full Profile
                        </Link>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ fontSize: '11.5px', padding: '3px 8px' }}
                          onClick={() => handleViewAssignments(t)}
                        >
                          Assignments
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add Teacher Modal */}
      <Modal
        isOpen={isAddTeacherOpen}
        onClose={() => setIsAddTeacherOpen(false)}
        title="Add Faculty Member"
        maxWidth={580}
      >
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateTeacher}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Employee Number *</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. EMP002"
                required
                value={teacherForm.employeeNumber}
                onChange={(e) => setTeacherForm({ ...teacherForm, employeeNumber: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input
                type="text"
                className="form-control"
                placeholder="Faculty full name"
                required
                value={teacherForm.fullName}
                onChange={(e) => setTeacherForm({ ...teacherForm, fullName: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input
                type="email"
                className="form-control"
                placeholder="faculty@school.edu"
                required
                value={teacherForm.email}
                onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                type="tel"
                className="form-control"
                placeholder="Contact number"
                value={teacherForm.phone}
                onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Science, Mathematics"
                value={teacherForm.department}
                onChange={(e) => setTeacherForm({ ...teacherForm, department: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Joining Date</label>
              <input
                type="date"
                className="form-control"
                value={teacherForm.joiningDate}
                onChange={(e) => setTeacherForm({ ...teacherForm, joiningDate: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddTeacherOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Creating...' : 'Register Teacher'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Teacher Modal */}
      <Modal
        isOpen={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        title="Assign Teacher to Subject & Section"
        maxWidth={540}
      >
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateAssignment}>
          <div className="form-group">
            <label className="form-label">Teacher *</label>
            <select
              className="form-control"
              required
              value={assignForm.teacherId}
              onChange={(e) => setAssignForm({ ...assignForm, teacherId: e.target.value })}
            >
              <option value="">Select Faculty</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name} ({t.employee_number})
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Class *</label>
              <select
                className="form-control"
                required
                value={assignForm.classId}
                onChange={(e) => setAssignForm({ ...assignForm, classId: e.target.value, sectionId: '' })}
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
              <label className="form-label">Section *</label>
              <select
                className="form-control"
                required
                value={assignForm.sectionId}
                onChange={(e) => setAssignForm({ ...assignForm, sectionId: e.target.value })}
                disabled={!assignForm.classId}
              >
                <option value="">Select Section</option>
                {sections
                  .filter((s) => s.class_id === assignForm.classId)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.section_name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <select
                className="form-control"
                required
                value={assignForm.subjectId}
                onChange={(e) => setAssignForm({ ...assignForm, subjectId: e.target.value })}
              >
                <option value="">Select Subject</option>
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.subject_name} ({sub.subject_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Academic Year *</label>
              <select
                className="form-control"
                required
                value={assignForm.academicYearId}
                onChange={(e) => setAssignForm({ ...assignForm, academicYearId: e.target.value })}
              >
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>
                    {ay.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAssignOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-teal" disabled={formSubmitting}>
              {formSubmitting ? 'Assigning...' : 'Save Assignment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Teacher Details Modal */}
      {selectedTeacher && (
        <Modal
          isOpen={!!selectedTeacher}
          onClose={() => setSelectedTeacher(null)}
          title={`Teaching Allocations: ${selectedTeacher.full_name}`}
          maxWidth={620}
        >
          <div style={{ marginBottom: 16 }}>
            <div><strong>Employee:</strong> {selectedTeacher.employee_number} | {selectedTeacher.department}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{selectedTeacher.email} • {selectedTeacher.phone}</div>
          </div>

          <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 10 }}>
            Assigned Subjects & Sections
          </h4>

          {selectedTeacher.assignments?.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: 12, background: 'var(--bg-subtle)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
              No subject allocations assigned yet.
            </p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Section</th>
                  <th>Subject</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {selectedTeacher.assignments?.map((a) => (
                  <tr key={a.id}>
                    <td>{a.class_name}</td>
                    <td>{a.section_name}</td>
                    <td><strong>{a.subject_name}</strong> ({a.subject_code})</td>
                    <td>
                      {canEdit && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDeleteAssignment(a.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Modal>
      )}
    </div>
  );
}
