import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import { Plus, BookOpen, Layers, Users } from 'lucide-react';

export default function Academics() {
  const { hasRole } = useAuth();
  const canEdit = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL']);

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [isAddClassOpen, setIsAddClassOpen] = useState(false);
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);

  // Forms
  const [classForm, setClassForm] = useState({ className: '', academicYearId: '' });
  const [sectionForm, setSectionForm] = useState({ classId: '', sectionName: '', classTeacherId: '' });
  const [subjectForm, setSubjectForm] = useState({ subjectCode: '', subjectName: '', description: '' });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    try {
      setLoading(true);
      const [clsRes, secRes, subRes, ayRes, teaRes] = await Promise.all([
        api.academics.getClasses(),
        api.academics.getSections(),
        api.academics.getSubjects(),
        api.academics.getAcademicYears(),
        api.teachers.getAll(),
      ]);

      if (clsRes.classes) setClasses(clsRes.classes);
      if (secRes.sections) setSections(secRes.sections);
      if (subRes.subjects) setSubjects(subRes.subjects);
      if (ayRes.academicYears) {
        setAcademicYears(ayRes.academicYears);
        if (ayRes.academicYears.length > 0) {
          setClassForm((f) => ({ ...f, academicYearId: ayRes.academicYears[0].id }));
        }
      }
      if (teaRes.teachers) setTeachers(teaRes.teachers);
    } catch (err) {
      setError(err.message || 'Failed to load academic data.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateClass(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.academics.createClass(classForm);
      if (res.success) {
        setIsAddClassOpen(false);
        setClassForm({ className: '', academicYearId: academicYears[0]?.id || '' });
        loadAll();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create class.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleCreateSection(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.academics.createSection(sectionForm);
      if (res.success) {
        setIsAddSectionOpen(false);
        setSectionForm({ classId: '', sectionName: '', classTeacherId: '' });
        loadAll();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create section.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleCreateSubject(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.academics.createSubject(subjectForm);
      if (res.success) {
        setIsAddSubjectOpen(false);
        setSubjectForm({ subjectCode: '', subjectName: '', description: '' });
        loadAll();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create subject.');
    } finally {
      setFormSubmitting(false);
    }
  }

  if (loading) return <LoadingSpinner message="Loading academic structures..." />;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Academic Structure</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage grade levels, sections, assigned class teachers, and curriculum subjects
          </p>
        </div>
        {canEdit && (
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setIsAddSubjectOpen(true)}>
              <Plus size={14} /> Subject
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                if (classes.length > 0) setSectionForm((f) => ({ ...f, classId: classes[0].id }));
                setIsAddSectionOpen(true);
              }}
            >
              <Plus size={14} /> Section
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setIsAddClassOpen(true)}>
              <Plus size={14} /> Class
            </button>
          </div>
        )}
      </div>

      <ErrorMessage message={error} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
        {/* Classes & Sections Card */}
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={18} />
              <span>Classes & Sections</span>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{classes.length} Classes</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class Name</th>
                  <th>Academic Year</th>
                  <th>Sections</th>
                  <th>Students</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.class_name}</strong></td>
                    <td>{c.academic_year_name}</td>
                    <td>
                      <span className="badge badge-info">{c.section_count} Sections</span>
                    </td>
                    <td>{c.student_count} Enrolled</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section List & Class Teachers */}
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} />
              <span>Sections & Class Teachers</span>
            </div>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{sections.length} Sections</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Class</th>
                  <th>Class Teacher</th>
                  <th>Strength</th>
                </tr>
              </thead>
              <tbody>
                {sections.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.section_name}</strong></td>
                    <td>{s.class_name}</td>
                    <td>{s.class_teacher_name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                    <td>{s.student_count} students</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Curriculum Subjects */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <BookOpen size={18} />
            <span>Curriculum Subjects</span>
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subjects.length} Subjects</span>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Subject Code</th>
                <th>Subject Name</th>
                <th>Description</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((sub) => (
                <tr key={sub.id}>
                  <td><code>{sub.subject_code}</code></td>
                  <td style={{ fontWeight: 600 }}>{sub.subject_name}</td>
                  <td>{sub.description || '-'}</td>
                  <td>
                    <span className="badge badge-success">{sub.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Class Modal */}
      <Modal isOpen={isAddClassOpen} onClose={() => setIsAddClassOpen(false)} title="Add Class">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateClass}>
          <div className="form-group">
            <label className="form-label">Class Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Class 11"
              required
              value={classForm.className}
              onChange={(e) => setClassForm({ ...classForm, className: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Academic Year *</label>
            <select
              className="form-control"
              required
              value={classForm.academicYearId}
              onChange={(e) => setClassForm({ ...classForm, academicYearId: e.target.value })}
            >
              {academicYears.map((ay) => (
                <option key={ay.id} value={ay.id}>{ay.name}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddClassOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Saving...' : 'Create Class'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Section Modal */}
      <Modal isOpen={isAddSectionOpen} onClose={() => setIsAddSectionOpen(false)} title="Add Section">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateSection}>
          <div className="form-group">
            <label className="form-label">Select Class *</label>
            <select
              className="form-control"
              required
              value={sectionForm.classId}
              onChange={(e) => setSectionForm({ ...sectionForm, classId: e.target.value })}
            >
              <option value="">Select Class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.class_name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Section Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Section B"
              required
              value={sectionForm.sectionName}
              onChange={(e) => setSectionForm({ ...sectionForm, sectionName: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Class Teacher</label>
            <select
              className="form-control"
              value={sectionForm.classTeacherId}
              onChange={(e) => setSectionForm({ ...sectionForm, classTeacherId: e.target.value })}
            >
              <option value="">No Class Teacher Assigned</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.full_name} ({t.employee_number})</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddSectionOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-teal" disabled={formSubmitting}>
              {formSubmitting ? 'Saving...' : 'Create Section'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Subject Modal */}
      <Modal isOpen={isAddSubjectOpen} onClose={() => setIsAddSubjectOpen(false)} title="Add Curriculum Subject">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateSubject}>
          <div className="form-group">
            <label className="form-label">Subject Code *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. PHY10"
              required
              value={subjectForm.subjectCode}
              onChange={(e) => setSubjectForm({ ...subjectForm, subjectCode: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Subject Name *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Physics"
              required
              value={subjectForm.subjectName}
              onChange={(e) => setSubjectForm({ ...subjectForm, subjectName: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              rows="2"
              placeholder="Subject description or syllabus notes"
              value={subjectForm.description}
              onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddSubjectOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Saving...' : 'Add Subject'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
