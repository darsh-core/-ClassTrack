import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import { CalendarCheck, Check, X, Clock as ClockIcon, Save } from 'lucide-react';

export default function Attendance() {
  const { user, hasRole } = useAuth();
  const canMark = hasRole(['SCHOOL_ADMIN', 'PRINCIPAL', 'TEACHER']);

  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState({}); // { studentId: 'PRESENT' | 'ABSENT' | 'LATE' }
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Past sessions
  const [sessions, setSessions] = useState([]);

  useEffect(() => {
    loadClassesAndSections();
  }, []);

  useEffect(() => {
    if (selectedSection) {
      loadRosterAndSessions();
    }
  }, [selectedSection, selectedDate]);

  async function loadClassesAndSections() {
    try {
      const [clsRes, secRes] = await Promise.all([
        api.academics.getClasses(),
        api.academics.getSections(),
      ]);
      if (clsRes.classes?.length > 0) {
        setClasses(clsRes.classes);
        setSelectedClass(clsRes.classes[0].id);
      }
      if (secRes.sections?.length > 0) {
        setSections(secRes.sections);
        const firstSec = secRes.sections.find((s) => s.class_id === clsRes.classes[0]?.id) || secRes.sections[0];
        if (firstSec) setSelectedSection(firstSec.id);
      }
    } catch (err) {
      setError(err.message || 'Failed to load class configuration.');
    }
  }

  async function loadRosterAndSessions() {
    if (!selectedSection) return;
    try {
      setLoading(true);
      setError('');
      setSuccessMsg('');

      // Fetch enrolled students
      const studRes = await api.students.getAll({ sectionId: selectedSection });
      const enrolled = studRes.students || [];
      setStudents(enrolled);

      // Fetch existing session for today if already marked
      const sessRes = await api.attendance.getSessions({ sectionId: selectedSection, date: selectedDate });
      const existingSession = sessRes.sessions?.[0];

      if (existingSession) {
        const detailsRes = await api.attendance.getSession(existingSession.id);
        const map = {};
        detailsRes.records?.forEach((r) => {
          map[r.student_id] = r.status;
        });
        setAttendanceRecords(map);
      } else {
        // Default everyone to PRESENT
        const defaultMap = {};
        enrolled.forEach((s) => {
          defaultMap[s.id] = 'PRESENT';
        });
        setAttendanceRecords(defaultMap);
      }

      // Fetch past sessions for section
      const pastRes = await api.attendance.getSessions({ sectionId: selectedSection });
      if (pastRes.sessions) setSessions(pastRes.sessions);
    } catch (err) {
      setError(err.message || 'Failed to load attendance.');
    } finally {
      setLoading(false);
    }
  }

  function handleStatusChange(studentId, status) {
    setAttendanceRecords((prev) => ({ ...prev, [studentId]: status }));
  }

  function setAll(status) {
    const map = {};
    students.forEach((s) => {
      map[s.id] = status;
    });
    setAttendanceRecords(map);
  }

  async function handleSaveAttendance() {
    try {
      setSaving(true);
      setError('');
      setSuccessMsg('');

      const recordsArray = Object.keys(attendanceRecords).map((studentId) => ({
        studentId,
        status: attendanceRecords[studentId],
      }));

      const res = await api.attendance.mark({
        sectionId: selectedSection,
        date: selectedDate,
        records: recordsArray,
      });

      if (res.success) {
        setSuccessMsg(`Attendance saved successfully for ${recordsArray.length} students.`);
        // Reload past sessions
        const pastRes = await api.attendance.getSessions({ sectionId: selectedSection });
        if (pastRes.sessions) setSessions(pastRes.sessions);
      }
    } catch (err) {
      setError(err.message || 'Failed to record attendance.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Attendance System</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Record and review daily attendance logs and institutional attendance percentages
          </p>
        </div>
      </div>

      <ErrorMessage message={error} />
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {/* Selector Controls */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body" style={{ padding: '16px 20px', display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ minWidth: 160 }}>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4 }}>Class</label>
            <select
              className="form-control"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                const first = sections.find((s) => s.class_id === e.target.value);
                if (first) setSelectedSection(first.id);
              }}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.class_name}</option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: 160 }}>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4 }}>Section</label>
            <select
              className="form-control"
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
            >
              {sections
                .filter((s) => s.class_id === selectedClass)
                .map((s) => (
                  <option key={s.id} value={s.id}>{s.section_name}</option>
                ))}
            </select>
          </div>

          <div style={{ minWidth: 160 }}>
            <label className="form-label" style={{ fontSize: 12, marginBottom: 4 }}>Date</label>
            <input
              type="date"
              className="form-control"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          {canMark && students.length > 0 && (
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'flex-end', paddingTop: 18 }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setAll('PRESENT')}>
                Mark All Present
              </button>
              <button className="btn btn-primary" onClick={handleSaveAttendance} disabled={saving}>
                <Save size={15} />
                <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Attendance Roster Table */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            Student Roster ({students.length} students) • {selectedDate}
          </div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {loading ? (
            <LoadingSpinner message="Loading section roster..." />
          ) : students.length === 0 ? (
            <EmptyState
              title="No students in this section"
              description="Enroll students in this class and section to begin tracking daily attendance."
              icon={CalendarCheck}
            />
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th>Admission Number</th>
                  <th>Attendance Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st) => {
                  const currentStatus = attendanceRecords[st.id] || 'PRESENT';
                  return (
                    <tr key={st.id}>
                      <td><strong>{st.roll_number || '-'}</strong></td>
                      <td style={{ fontWeight: 600 }}>{st.full_name}</td>
                      <td>{st.admission_number}</td>
                      <td>
                        {canMark ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'PRESENT' ? 'btn-primary' : 'btn-secondary'}`}
                              onClick={() => handleStatusChange(st.id, 'PRESENT')}
                              style={{ padding: '4px 10px', fontSize: 12 }}
                            >
                              <Check size={13} /> Present
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'ABSENT' ? 'btn-danger' : 'btn-secondary'}`}
                              onClick={() => handleStatusChange(st.id, 'ABSENT')}
                              style={{ padding: '4px 10px', fontSize: 12 }}
                            >
                              <X size={13} /> Absent
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${currentStatus === 'LATE' ? 'btn-teal' : 'btn-secondary'}`}
                              onClick={() => handleStatusChange(st.id, 'LATE')}
                              style={{ padding: '4px 10px', fontSize: 12 }}
                            >
                              <ClockIcon size={13} /> Late
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`badge ${
                              currentStatus === 'PRESENT'
                                ? 'badge-success'
                                : currentStatus === 'ABSENT'
                                ? 'badge-danger'
                                : 'badge-warning'
                            }`}
                          >
                            {currentStatus}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Attendance History for Section */}
      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <div className="card-title">Past Attendance Sessions for this Section</div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {sessions.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No previous attendance sessions recorded.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Recorded By</th>
                  <th>Total Marked</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Late</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((sess) => (
                  <tr key={sess.id}>
                    <td><strong>{new Date(sess.attendance_date).toLocaleDateString()}</strong></td>
                    <td>{sess.marked_by_teacher_name || 'Staff'}</td>
                    <td>{sess.total_records}</td>
                    <td><span className="badge badge-success">{sess.present_count} Present</span></td>
                    <td><span className="badge badge-danger">{sess.absent_count} Absent</span></td>
                    <td><span className="badge badge-warning">{sess.late_count} Late</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
