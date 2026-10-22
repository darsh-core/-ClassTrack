import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import { Plus, Award, CheckCircle, Edit3, Eye } from 'lucide-react';

export default function Examinations() {
  const { hasRole } = useAuth();
  const canManage = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL']);
  const canGrade = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']);

  const [exams, setExams] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Active Selected Exam & Subject for Marks Entry
  const [selectedExam, setSelectedExam] = useState(null);
  const [examSubjects, setExamSubjects] = useState([]);
  const [activeExamSubject, setActiveExamSubject] = useState(null);
  const [marksData, setMarksData] = useState([]);
  const [marksSaving, setMarksSaving] = useState(false);
  const [marksSuccess, setMarksSuccess] = useState('');

  // Modals
  const [isCreateExamOpen, setIsCreateExamOpen] = useState(false);
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);

  // Forms
  const [examForm, setExamForm] = useState({
    examName: '',
    academicYearId: '',
    startDate: '',
    endDate: '',
    status: 'PLANNED',
  });
  const [examSubForm, setExamSubForm] = useState({
    sectionId: '',
    subjectId: '',
    maxMarks: 100,
    passMarks: 40,
    examDate: '',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadMetadata();
    loadExams();
  }, []);

  async function loadMetadata() {
    try {
      const [ayRes, secRes, subRes] = await Promise.all([
        api.academics.getAcademicYears(),
        api.academics.getSections(),
        api.academics.getSubjects(),
      ]);
      if (ayRes.academicYears?.length > 0) {
        setAcademicYears(ayRes.academicYears);
        setExamForm((f) => ({ ...f, academicYearId: ayRes.academicYears[0].id }));
      }
      if (secRes.sections) setSections(secRes.sections);
      if (subRes.subjects) setSubjects(subRes.subjects);
    } catch (err) {
      console.error(err);
    }
  }

  async function loadExams() {
    try {
      setLoading(true);
      const res = await api.examinations.getExams();
      if (res.success) {
        setExams(res.exams || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load examinations.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectExam(exam) {
    setSelectedExam(exam);
    setActiveExamSubject(null);
    setMarksData([]);
    try {
      const res = await api.examinations.getExamSubjects(exam.id);
      if (res.success) {
        setExamSubjects(res.examSubjects || []);
      }
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleOpenMarksEntry(examSubject) {
    setActiveExamSubject(examSubject);
    setMarksSuccess('');
    try {
      const res = await api.examinations.getSubjectMarks(examSubject.id);
      if (res.success) {
        setMarksData(
          res.students.map((s) => ({
            studentId: s.student_id,
            fullName: s.full_name,
            rollNumber: s.roll_number,
            admissionNumber: s.admission_number,
            marksObtained: s.marks_obtained !== null && s.marks_obtained !== undefined ? s.marks_obtained : '',
            remarks: s.remarks || '',
          }))
        );
      }
    } catch (err) {
      alert(err.message);
    }
  }

  function handleMarkChange(studentId, val) {
    setMarksData((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, marksObtained: val } : item))
    );
  }

  function handleRemarkChange(studentId, val) {
    setMarksData((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, remarks: val } : item))
    );
  }

  async function handleSaveMarks() {
    if (!activeExamSubject) return;
    try {
      setMarksSaving(true);
      setMarksSuccess('');
      setError('');

      const payload = marksData
        .filter((item) => item.marksObtained !== '')
        .map((item) => ({
          studentId: item.studentId,
          marksObtained: Number(item.marksObtained),
          remarks: item.remarks,
        }));

      const res = await api.examinations.recordMarks(activeExamSubject.id, { marks: payload });
      if (res.success) {
        setMarksSuccess('Marks recorded successfully.');
      }
    } catch (err) {
      setError(err.message || 'Failed to save marks.');
    } finally {
      setMarksSaving(false);
    }
  }

  async function handleCreateExam(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.examinations.createExam(examForm);
      if (res.success) {
        setIsCreateExamOpen(false);
        loadExams();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to create examination.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleAddSubject(e) {
    e.preventDefault();
    if (!selectedExam) return;
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.examinations.addExamSubject(selectedExam.id, examSubForm);
      if (res.success) {
        setIsAddSubjectOpen(false);
        handleSelectExam(selectedExam);
      }
    } catch (err) {
      setFormError(err.message || 'Failed to add exam paper.');
    } finally {
      setFormSubmitting(false);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Examinations & Marks</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage exam terms, subject papers, mark evaluations, and institutional grading
          </p>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setIsCreateExamOpen(true)}>
            <Plus size={16} />
            <span>Create Examination</span>
          </button>
        )}
      </div>

      <ErrorMessage message={error} />
      {marksSuccess && <div className="alert alert-success">{marksSuccess}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24, marginBottom: 24 }}>
        {/* Exam Selection Card */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">Select Examination Term</div>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {loading ? (
              <LoadingSpinner message="Loading exams..." />
            ) : exams.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                No exams created yet.
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Exam Name</th>
                    <th>Dates</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((e) => (
                    <tr
                      key={e.id}
                      style={{
                        backgroundColor: selectedExam?.id === e.id ? '#f0f9ff' : 'transparent',
                        cursor: 'pointer',
                      }}
                      onClick={() => handleSelectExam(e)}
                    >
                      <td><strong>{e.exam_name}</strong></td>
                      <td>{e.start_date ? new Date(e.start_date).toLocaleDateString() : 'TBA'}</td>
                      <td><span className="badge badge-info">{e.status}</span></td>
                      <td>
                        <button
                          className={`btn btn-sm ${selectedExam?.id === e.id ? 'btn-primary' : 'btn-secondary'}`}
                        >
                          Select
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Papers for Selected Exam */}
        {selectedExam && (
          <div className="card">
            <div className="card-header">
              <div className="card-title">
                Papers: {selectedExam.exam_name}
              </div>
              {canManage && (
                <button
                  className="btn btn-teal btn-sm"
                  onClick={() => {
                    if (sections.length > 0 && subjects.length > 0) {
                      setExamSubForm((f) => ({
                        ...f,
                        sectionId: sections[0].id,
                        subjectId: subjects[0].id,
                      }));
                    }
                    setIsAddSubjectOpen(true);
                  }}
                >
                  <Plus size={14} /> Add Paper
                </button>
              )}
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {examSubjects.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No subject papers configured for this examination. Click "Add Paper" to schedule.
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Class/Section</th>
                      <th>Max Marks</th>
                      <th>Pass Marks</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {examSubjects.map((es) => (
                      <tr key={es.id}>
                        <td><strong>{es.subject_name}</strong></td>
                        <td>{es.class_name} - {es.section_name}</td>
                        <td>{es.max_marks}</td>
                        <td>{es.pass_marks}</td>
                        <td>
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleOpenMarksEntry(es)}
                          >
                            <Edit3 size={13} /> Marks
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Marks Entry Sheet */}
      {activeExamSubject && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">
                Evaluation: {activeExamSubject.subject_name} ({activeExamSubject.class_name} - {activeExamSubject.section_name})
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                Maximum Marks: <strong>{activeExamSubject.max_marks}</strong> | Passing Marks: <strong>{activeExamSubject.pass_marks}</strong>
              </p>
            </div>
            {canGrade && (
              <button className="btn btn-primary btn-sm" onClick={handleSaveMarks} disabled={marksSaving}>
                {marksSaving ? 'Saving...' : 'Save All Marks'}
              </button>
            )}
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {marksData.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>
                No students enrolled in this section.
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>Admission No</th>
                    <th style={{ width: 140 }}>Marks (Max: {activeExamSubject.max_marks})</th>
                    <th>Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {marksData.map((m) => (
                    <tr key={m.studentId}>
                      <td><strong>{m.rollNumber || '-'}</strong></td>
                      <td style={{ fontWeight: 600 }}>{m.fullName}</td>
                      <td>{m.admissionNumber}</td>
                      <td>
                        <input
                          type="number"
                          className="form-control"
                          style={{ width: 120, padding: '4px 8px' }}
                          min="0"
                          max={activeExamSubject.max_marks}
                          value={m.marksObtained}
                          onChange={(e) => handleMarkChange(m.studentId, e.target.value)}
                          placeholder="Marks"
                          disabled={!canGrade}
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="form-control"
                          style={{ padding: '4px 8px' }}
                          value={m.remarks}
                          onChange={(e) => handleRemarkChange(m.studentId, e.target.value)}
                          placeholder="Teacher remarks..."
                          disabled={!canGrade}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Create Exam Modal */}
      <Modal isOpen={isCreateExamOpen} onClose={() => setIsCreateExamOpen(false)} title="Create Examination">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateExam}>
          <div className="form-group">
            <label className="form-label">Exam Title *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Annual Final Examination 2026"
              required
              value={examForm.examName}
              onChange={(e) => setExamForm({ ...examForm, examName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Academic Year *</label>
            <select
              className="form-control"
              required
              value={examForm.academicYearId}
              onChange={(e) => setExamForm({ ...examForm, academicYearId: e.target.value })}
            >
              {academicYears.map((ay) => (
                <option key={ay.id} value={ay.id}>{ay.name}</option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-control"
                value={examForm.startDate}
                onChange={(e) => setExamForm({ ...examForm, startDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-control"
                value={examForm.endDate}
                onChange={(e) => setExamForm({ ...examForm, endDate: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsCreateExamOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Creating...' : 'Create Examination'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Exam Subject Modal */}
      <Modal isOpen={isAddSubjectOpen} onClose={() => setIsAddSubjectOpen(false)} title="Add Paper to Exam">
        <ErrorMessage message={formError} />
        <form onSubmit={handleAddSubject}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Section *</label>
              <select
                className="form-control"
                required
                value={examSubForm.sectionId}
                onChange={(e) => setExamSubForm({ ...examSubForm, sectionId: e.target.value })}
              >
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>{s.class_name} - {s.section_name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Subject *</label>
              <select
                className="form-control"
                required
                value={examSubForm.subjectId}
                onChange={(e) => setExamSubForm({ ...examSubForm, subjectId: e.target.value })}
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>{sub.subject_name} ({sub.subject_code})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Maximum Marks *</label>
              <input
                type="number"
                min="1"
                className="form-control"
                required
                value={examSubForm.maxMarks}
                onChange={(e) => setExamSubForm({ ...examSubForm, maxMarks: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Pass Marks *</label>
              <input
                type="number"
                min="0"
                className="form-control"
                required
                value={examSubForm.passMarks}
                onChange={(e) => setExamSubForm({ ...examSubForm, passMarks: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddSubjectOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-teal" disabled={formSubmitting}>
              {formSubmitting ? 'Adding...' : 'Add Paper'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
