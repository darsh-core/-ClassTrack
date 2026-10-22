import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import DashboardCard from '../components/common/DashboardCard';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import EmptyState from '../components/common/EmptyState';
import {
  GraduationCap,
  Users,
  BookOpen,
  CalendarCheck,
  CreditCard,
  CalendarDays,
  Award,
  Bell,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        const res = await api.dashboard.get();
        if (res.success) {
          setData(res);
        } else {
          setError(res.message || 'Unable to load dashboard data.');
        }
      } catch (err) {
        setError(err.message || 'Error communicating with server.');
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  if (loading) return <LoadingSpinner message="Aggregating school operational metrics..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!data) return <EmptyState title="No metrics available" />;

  const { role, metrics } = data;

  return (
    <div>
      {/* Welcome Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--primary-900)' }}>
            Welcome back, {user?.fullName}!
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 2 }}>
            {user?.institute?.name} ({user?.institute?.code}) • Academic Session 2026-2027
          </p>
        </div>
      </div>

      {/* ADMIN & PRINCIPAL VIEW */}
      {(role === 'SCHOOL_ADMIN' || role === 'PRINCIPAL') && metrics && (
        <>
          <div className="stats-grid">
            <DashboardCard
              title="Total Enrolled Students"
              value={metrics.totalStudents}
              subtext="Active students"
              icon={GraduationCap}
              color="blue"
            />
            <DashboardCard
              title="Teaching Staff"
              value={metrics.totalTeachers}
              subtext="Active faculty"
              icon={Users}
              color="teal"
            />
            <DashboardCard
              title="Today's Attendance"
              value={`${metrics.todayAttendance?.percentage || 0}%`}
              subtext={`${metrics.todayAttendance?.presentCount || 0} Present / ${metrics.todayAttendance?.totalMarked || 0} Marked`}
              icon={CalendarCheck}
              color="teal"
            />
            <DashboardCard
              title="Fee Collections"
              value={`₹${(metrics.fees?.totalCollected || 0).toLocaleString()}`}
              subtext={`₹${(metrics.fees?.outstanding || 0).toLocaleString()} Outstanding`}
              icon={CreditCard}
              color="amber"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
            {/* Upcoming Exams Card */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Upcoming Examinations</div>
                <Link to="/examinations" className="btn btn-secondary btn-sm">
                  View All
                </Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.upcomingExams?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No upcoming exams scheduled.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Examination</th>
                        <th>Start Date</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.upcomingExams?.map((e) => (
                        <tr key={e.id}>
                          <td style={{ fontWeight: 600 }}>{e.exam_name}</td>
                          <td>{e.start_date ? new Date(e.start_date).toLocaleDateString() : 'TBA'}</td>
                          <td>
                            <span className="badge badge-info">{e.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* School Bulletins */}
            <div className="card">
              <div className="card-header">
                <div className="card-title">Recent Announcements</div>
                <Link to="/announcements" className="btn btn-secondary btn-sm">
                  View Board
                </Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.recentAnnouncements?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No recent announcements posted.
                  </div>
                ) : (
                  <div style={{ padding: '8px 16px' }}>
                    {data.recentAnnouncements?.map((a) => (
                      <div
                        key={a.id}
                        style={{
                          padding: '12px 8px',
                          borderBottom: '1px solid var(--border-color)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>{a.title}</span>
                          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {new Date(a.created_at).toLocaleDateString()}
                          </span>
                        </div>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                          {a.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* TEACHER VIEW */}
      {role === 'TEACHER' && metrics && (
        <>
          <div className="stats-grid">
            <DashboardCard
              title="Assigned Classes"
              value={metrics.assignedClassesCount}
              subtext="Academic allocations"
              icon={BookOpen}
              color="blue"
            />
            <DashboardCard
              title="Today's Timetable"
              value={`${metrics.todayPeriodsCount} Periods`}
              subtext="Scheduled teaching"
              icon={Clock}
              color="teal"
            />
            <DashboardCard
              title="Active Homework"
              value={metrics.activeHomeworkCount}
              subtext="Pending student submission"
              icon={Award}
              color="amber"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Today's Class Schedule</div>
                <Link to="/timetable" className="btn btn-secondary btn-sm">Full Timetable</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.todayTimetable?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No classes scheduled for today.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Period</th>
                        <th>Time</th>
                        <th>Class & Section</th>
                        <th>Subject</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.todayTimetable?.map((tt) => (
                        <tr key={tt.id}>
                          <td><strong>Period {tt.period_number}</strong></td>
                          <td>{tt.start_time?.slice(0, 5)} - {tt.end_time?.slice(0, 5)}</td>
                          <td>{tt.class_name} - {tt.section_name}</td>
                          <td>{tt.subject_name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Assigned Sections</div>
                <Link to="/attendance" className="btn btn-teal btn-sm">Mark Attendance</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Section</th>
                      <th>Subject</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.assignments?.map((a) => (
                      <tr key={a.id}>
                        <td><strong>{a.class_name}</strong></td>
                        <td>{a.section_name}</td>
                        <td>{a.subject_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {/* PARENT VIEW */}
      {role === 'PARENT' && (
        <>
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <div className="card-title">Linked Wards / Students</div>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Admission No</th>
                    <th>Class</th>
                    <th>Section</th>
                    <th>Roll No</th>
                  </tr>
                </thead>
                <tbody>
                  {data.children?.map((c) => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600 }}>{c.full_name}</td>
                      <td>{c.admission_number}</td>
                      <td>{c.class_name || 'N/A'}</td>
                      <td>{c.section_name || 'N/A'}</td>
                      <td>{c.roll_number || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 24 }}>
            <div className="card">
              <div className="card-header">
                <div className="card-title">Fee Invoices</div>
                <Link to="/fees" className="btn btn-secondary btn-sm">View Fees</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.feeInvoices?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No fee invoices issued.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>Student</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.feeInvoices?.map((inv) => (
                        <tr key={inv.id}>
                          <td>{inv.invoice_number}</td>
                          <td>{inv.student_name}</td>
                          <td>₹{Number(inv.total_amount).toLocaleString()}</td>
                          <td>
                            <span className={`badge ${inv.status === 'PAID' ? 'badge-success' : 'badge-warning'}`}>
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div className="card-title">Upcoming Homework</div>
                <Link to="/homework" className="btn btn-secondary btn-sm">Details</Link>
              </div>
              <div className="card-body" style={{ padding: 0 }}>
                {data.upcomingHomework?.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                    No pending homework.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Subject</th>
                        <th>Due Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.upcomingHomework?.map((hw) => (
                        <tr key={hw.id}>
                          <td style={{ fontWeight: 600 }}>{hw.title}</td>
                          <td>{hw.subject_name}</td>
                          <td>{hw.due_date ? new Date(hw.due_date).toLocaleDateString() : 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ACCOUNTANT VIEW */}
      {role === 'ACCOUNTANT' && metrics && (
        <>
          <div className="stats-grid">
            <DashboardCard
              title="Total Billed"
              value={`₹${metrics.totalInvoiced.toLocaleString()}`}
              subtext={`${metrics.totalInvoices} Invoices`}
              icon={CreditCard}
              color="blue"
            />
            <DashboardCard
              title="Total Collected"
              value={`₹${metrics.totalCollected.toLocaleString()}`}
              subtext={`${metrics.paidInvoices} Fully Settled`}
              icon={CalendarCheck}
              color="teal"
            />
            <DashboardCard
              title="Outstanding Balance"
              value={`₹${metrics.outstandingBalance.toLocaleString()}`}
              subtext={`${metrics.unpaidInvoices} Unpaid Invoices`}
              icon={Users}
              color="rose"
            />
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">Recent Payment Transactions</div>
              <Link to="/fees" className="btn btn-secondary btn-sm">All Invoices</Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {data.recentPayments?.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No payment transactions recorded yet.
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Ref Number</th>
                      <th>Student</th>
                      <th>Invoice</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentPayments?.map((p) => (
                      <tr key={p.id}>
                        <td><code>{p.transaction_reference}</code></td>
                        <td style={{ fontWeight: 600 }}>{p.student_name}</td>
                        <td>{p.invoice_number}</td>
                        <td style={{ fontWeight: 700 }}>₹{Number(p.amount).toLocaleString()}</td>
                        <td>{p.payment_method}</td>
                        <td><span className="badge badge-success">{p.status}</span></td>
                        <td>{new Date(p.paid_at || p.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
