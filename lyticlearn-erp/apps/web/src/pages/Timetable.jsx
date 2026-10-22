import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import { Plus, Trash2, Clock, Calendar } from 'lucide-react';

export default function Timetable() {
  const { hasRole } = useAuth();
  const canEdit = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL']);

  const [timetable, setTimetable] = useState([]);
  const [sections, setSections] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedSection, setSelectedSection] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [form, setForm] = useState({
    teacherAssignmentId: '',
    dayOfWeek: 1, // 1 = Monday
    periodNumber: 1,
    startTime: '09:00',
    endTime: '09:45',
    roomName: 'Room 101',
  });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const days = [
    { id: 1, name: 'Monday' },
    { id: 2, name: 'Tuesday' },
    { id: 3, name: 'Wednesday' },
    { id: 4, name: 'Thursday' },
    { id: 5, name: 'Friday' },
    { id: 6, name: 'Saturday' },
  ];

  useEffect(() => {
    loadMetadata();
  }, []);

  useEffect(() => {
    loadTimetable();
  }, [selectedSection]);

  async function loadMetadata() {
    try {
      const [secRes, teaRes, assRes] = await Promise.all([
        api.academics.getSections(),
        api.teachers.getAll(),
        api.teachers.getAssignments(),
      ]);
      if (secRes.sections?.length > 0) {
        setSections(secRes.sections);
        setSelectedSection(secRes.sections[0].id);
      }
      if (teaRes.teachers) setTeachers(teaRes.teachers);
      if (assRes.assignments?.length > 0) {
        setAssignments(assRes.assignments);
        setForm((f) => ({ ...f, teacherAssignmentId: assRes.assignments[0].id }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load timetable metadata.');
    }
  }

  async function loadTimetable() {
    if (!selectedSection) return;
    try {
      setLoading(true);
      const res = await api.timetable.get({ sectionId: selectedSection });
      if (res.success) {
        setTimetable(res.timetable || []);
      }
    } catch (err) {
      setError(err.message || 'Failed to load timetable entries.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateEntry(e) {
    e.preventDefault();
    setFormError('');
    try {
      setFormSubmitting(true);
      const res = await api.timetable.create({
        ...form,
        dayOfWeek: parseInt(form.dayOfWeek, 10),
        periodNumber: parseInt(form.periodNumber, 10),
        startTime: form.startTime + ':00',
        endTime: form.endTime + ':00',
      });
      if (res.success) {
        setIsAddOpen(false);
        loadTimetable();
      }
    } catch (err) {
      setFormError(err.message || 'Failed to save timetable period.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this timetable entry?')) return;
    try {
      await api.timetable.delete(id);
      loadTimetable();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Class Timetable</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Manage daily periods, room allocations, and instructor schedules with conflict detection
          </p>
        </div>
        {canEdit && (
          <button className="btn btn-primary" onClick={() => setIsAddOpen(true)}>
            <Plus size={16} />
            <span>Add Period Entry</span>
          </button>
        )}
      </div>

      <ErrorMessage message={error} />

      {/* Section Filter */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '14px 20px', display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Select Section:</span>
          <select
            className="form-control"
            style={{ maxWidth: 220 }}
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.class_name} - {s.section_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Weekly Schedule View */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">Weekly Schedule Overview</div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading timetable..." />
          ) : timetable.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              No periods scheduled for this section yet.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, padding: 20 }}>
              {days.map((day) => {
                const dayEntries = timetable.filter((t) => t.day_of_week === day.id);
                return (
                  <div
                    key={day.id}
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-sm)',
                      background: '#ffffff',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        padding: '10px 14px',
                        background: 'var(--primary-900)',
                        color: 'white',
                        fontWeight: 700,
                        fontSize: 13,
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{day.name}</span>
                      <span style={{ fontSize: 11, color: '#94a3b8' }}>{dayEntries.length} periods</span>
                    </div>

                    <div style={{ padding: 12 }}>
                      {dayEntries.length === 0 ? (
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', padding: '16px 0' }}>
                          No classes scheduled
                        </p>
                      ) : (
                        dayEntries.map((e) => (
                          <div
                            key={e.id}
                            style={{
                              padding: '10px 12px',
                              marginBottom: 8,
                              backgroundColor: '#f8fafc',
                              border: '1px solid var(--border-color)',
                              borderRadius: 'var(--radius-sm)',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <strong style={{ fontSize: 13, color: 'var(--text-primary)' }}>
                                Period {e.period_number}
                              </strong>
                              <span style={{ fontSize: 11, color: 'var(--brand-blue)', fontWeight: 600 }}>
                                {e.start_time?.slice(0, 5)} - {e.end_time?.slice(0, 5)}
                              </span>
                            </div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--brand-teal)', marginTop: 2 }}>
                              {e.subject_name}
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                {e.teacher_name} • {e.room_name || 'Standard Room'}
                              </span>
                              {canEdit && (
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => handleDelete(e.id)}
                                  style={{ padding: '2px 6px' }}
                                  title="Delete period"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add Period Modal */}
      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Schedule New Period">
        <ErrorMessage message={formError} />
        <form onSubmit={handleCreateEntry}>
          <div className="form-group">
            <label className="form-label">Subject & Instructor Allocation *</label>
            <select
              className="form-control"
              required
              value={form.teacherAssignmentId}
              onChange={(e) => setForm({ ...form, teacherAssignmentId: e.target.value })}
            >
              {assignments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.class_name} - {a.section_name} | {a.subject_name} ({a.teacher_name})
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Day of Week *</label>
              <select
                className="form-control"
                required
                value={form.dayOfWeek}
                onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
              >
                {days.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Period Number *</label>
              <input
                type="number"
                min="1"
                max="12"
                className="form-control"
                required
                value={form.periodNumber}
                onChange={(e) => setForm({ ...form, periodNumber: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Start Time *</label>
              <input
                type="time"
                className="form-control"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">End Time *</label>
              <input
                type="time"
                className="form-control"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Classroom / Hall Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Science Lab 2"
              value={form.roomName}
              onChange={(e) => setForm({ ...form, roomName: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsAddOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={formSubmitting}>
              {formSubmitting ? 'Verifying & Saving...' : 'Save Period'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
