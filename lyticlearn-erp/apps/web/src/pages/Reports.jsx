import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import { BarChart3, Users, CalendarCheck, CreditCard } from 'lucide-react';

export default function Reports() {
  const [studentReport, setStudentReport] = useState(null);
  const [attendanceReport, setAttendanceReport] = useState(null);
  const [feeReport, setFeeReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadReports() {
      try {
        setLoading(true);
        const [studRes, attRes, feeRes] = await Promise.all([
          api.reports.getStudents(),
          api.reports.getAttendance(),
          api.reports.getFees(),
        ]);
        if (studRes.report) setStudentReport(studRes.report);
        if (attRes.report) setAttendanceReport(attRes.report);
        if (feeRes.report) setFeeReport(feeRes.report);
      } catch (err) {
        setError(err.message || 'Failed to generate institutional reports.');
      } finally {
        setLoading(false);
      }
    }

    loadReports();
  }, []);

  if (loading) return <LoadingSpinner message="Calculating institutional intelligence reports..." />;

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700 }}>Institutional Reports</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
          Analytical breakdowns of student enrollment, section attendance metrics, and revenue collections
        </p>
      </div>

      <ErrorMessage message={error} />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24, marginBottom: 24 }}>
        {/* Class Strength Report */}
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} />
              <span>Enrolled Strength by Class</span>
            </div>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class Grade</th>
                  <th>Enrolled Students</th>
                </tr>
              </thead>
              <tbody>
                {studentReport?.classDistribution?.map((c, i) => (
                  <tr key={i}>
                    <td><strong>{c.class_name}</strong></td>
                    <td>{c.student_count} students</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Gender Breakdown */}
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={18} />
              <span>Student Gender Diversity</span>
            </div>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Gender Category</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {studentReport?.genderDistribution?.map((g, i) => (
                  <tr key={i}>
                    <td><strong>{g.gender}</strong></td>
                    <td>{g.count} students</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Class Fee Breakdown Report */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CreditCard size={18} />
            <span>Class-wise Fee Collection Status</span>
          </div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Total Invoiced</th>
                <th>Total Collected</th>
                <th>Outstanding Balance</th>
                <th>Collection Rate</th>
              </tr>
            </thead>
            <tbody>
              {feeReport?.classFeeBreakdown?.map((f, i) => {
                const rate = f.invoiced > 0 ? Math.round((f.collected / f.invoiced) * 100) : 0;
                return (
                  <tr key={i}>
                    <td><strong>{f.className}</strong></td>
                    <td>₹{f.invoiced.toLocaleString()}</td>
                    <td style={{ color: 'var(--brand-teal)', fontWeight: 600 }}>₹{f.collected.toLocaleString()}</td>
                    <td style={{ color: f.outstanding > 0 ? 'var(--status-danger)' : 'inherit', fontWeight: 600 }}>
                      ₹{f.outstanding.toLocaleString()}
                    </td>
                    <td>
                      <span className={`badge ${rate >= 80 ? 'badge-success' : rate > 0 ? 'badge-warning' : 'badge-neutral'}`}>
                        {rate}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Attendance by Section */}
      <div className="card">
        <div className="card-header">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <CalendarCheck size={18} />
            <span>Attendance Rate by Section</span>
          </div>
        </div>
        <div className="card-body" style={{ padding: 0 }}>
          {attendanceReport?.sectionAttendance?.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
              No attendance records available to compile.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class & Section</th>
                  <th>Total Marked Sessions</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Attendance Rate</th>
                </tr>
              </thead>
              <tbody>
                {attendanceReport?.sectionAttendance?.map((s, i) => (
                  <tr key={i}>
                    <td><strong>{s.class_name} - {s.section_name}</strong></td>
                    <td>{s.total_records} student marks</td>
                    <td>{s.present_count}</td>
                    <td>{s.absent_count}</td>
                    <td>
                      <span className="badge badge-success">{s.percentage}%</span>
                    </td>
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
