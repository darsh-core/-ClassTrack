import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';
import { Plus, FileText, Calendar, Trash2 } from 'lucide-react';

export default function Homework() {
  const { hasRole } = useAuth();
  const canAssign = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']);

  const [homeworkList, setHomeworkList] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedHw, setSelectedHw] = useState(null);

  const [form, setForm] = useState({
    teacherAssignmentId: '',
    title: '',
    description: '',
    assignedDate: new Date().toISOString().split('T')[0],
    dueDate: '',
  });

  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadMetadata();
    loadHomework();
  }, []);

  async function loadMetadata() {
    try {
      const res = await api.teachers.getAssignments();
      if (res.assignments?.length > 0) {
        setAssignments(res.assignments);
        setForm((f) => ({ ...f, teacherAssignmentId: res.assignments[0].id }));
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadHomework() {
    try {
      setLoading(true);
      const res = await api.homework.getAll();
      if (res.success) {
        setHomeworkList(res.homework || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load homework assignments.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.homework.create(form);
      if (res.success) {
        setIsAddOpen(false);
        setForm({
          teacherAssignmentId: assignments[0]?.id || '',
          title: '',
          description: '',
          assignedDate: new Date().toISOString().split('T')[0],
          dueDate: '',
        });
        loadHomework();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to assign homework.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this homework assignment?')) return;
    try {
      await api.homework.delete(id);
      loadHomework();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Homework & Assignments</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Coursework tasks, submission deadlines, and curriculum exercises
          </p>
        </div>
        {canAssign && (
          <button className="btn btn-primary" onClick={() => setIsAddOpen(true)}>
            <Plus size={16} />
            <span>Assign Homework</span>
          </button>
        )}
      </div>

      <ErrorMessage message={error} />

      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading coursework tasks..." />
          ) : homeworkList.length === 0 ? (
            <EmptyState
              title="No homework assignments"
              description="No homework tasks have been assigned yet."
              actionText={canAssign ? 'Assign Homework' : null}
              onAction={() => setIsAddOpen(true)}
              icon={FileText}
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Assignment Title</th>
                  <th>Class & Section</th>
                  <th>Subject</th>
                  <th>Assigned Date</th>
                  <th>Due Date</th>
                  <th>Teacher</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {homeworkList.map((hw) => (
                  <tr key={hw.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{hw.title}</div>
                      {hw.description && (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 280, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {hw.description}
                        </div>
                      )}
                    </td>
                    <td>{hw.class_name} - {hw.section_name}</td>
                    <td><strong>{hw.subject_name}</strong></td>
                    <td>{new Date(hw.assigned_date).toLocaleDateString()}</td>
                    <td>
                      <span style={{ fontWeight: 600, color: hw.due_date ? 'var(--brand-blue)' : 'inherit' }}>
                        {hw.due_date ? new Date(hw.due_date).toLocaleDateString() : 'No Deadline'}
                      </span>
                    </td>
                    <td>{hw.teacher_name}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedHw(hw)}
                        >
                          View
                        </button>
                        {canAssign && (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(hw.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add Homework Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Assign New Homework">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreate}>
          <div className="form-group">
            <label className="form-label">Select Class, Section & Subject *</label>
            <select
              className="form-control"
              required
              value={form.teacherAssignmentId}
              onChange={(e) => setForm({ ...form, teacherAssignmentId: e.target.value })}
            >
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.class_name} - {a.section_name} • {a.subject_name} ({a.teacher_name})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Homework Title *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Chapter 4 Practice Questions"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Instructions / Description</label>
            <textarea
              className="form-control"
              rows="3"
              placeholder="Provide assignment guidelines, questions, or textbook references..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Assigned Date *</label>
              <input
                type="date"
                className="form-control"
                required
                value={form.assignedDate}
                onChange={(e) => setForm({ ...form, assignedDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="form-control"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Assigning...' : 'Publish Homework'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Homework Modal */}
      {selectedHw && (
        <Modal
          isOpen={!!selectedHw}
          onClose={() => setSelectedHw(null)}
          title={`Homework: ${selectedHw.title}`}
          maxWidth={560}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Class & Subject</div>
              <strong>{selectedHw.class_name} - {selectedHw.section_name} • {selectedHw.subject_name}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Instructor</div>
              <div>{selectedHw.teacher_name}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Assigned Date</div>
              <div>{new Date(selectedHw.assigned_date).toLocaleDateString()}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Due Date</div>
              <div style={{ fontWeight: 600, color: 'var(--brand-blue)' }}>
                {selectedHw.due_date ? new Date(selectedHw.due_date).toLocaleDateString() : 'No deadline'}
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 14 }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 8 }}>
              Assignment Guidelines
            </h4>
            <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
              {selectedHw.description || 'No detailed instructions provided.'}
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}
