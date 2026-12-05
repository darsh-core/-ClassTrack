import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import {
  Award,
  Search,
  CheckCircle2,
  FileSpreadsheet,
  Download,
  Printer,
  ShieldCheck,
  Check
} from 'lucide-react';

export default function Results() {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';
  const isTutor = Boolean(user?.teacher?.isClassTutor || user?.isClassTutor);
  const isHODOrAdmin = user?.role === 'HOD' || user?.role === 'SCHOOL_ADMIN' || user?.role === 'PRINCIPAL';
  const canViewClassResults = isHODOrAdmin || (user?.role === 'TEACHER' && isTutor);

  // Student-specific state
  const [studentResults, setStudentResults] = useState(null);
  const [studentLoading, setStudentLoading] = useState(true);
  const [studentError, setStudentError] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');

  // Staff / Admin state
  const [classResults, setClassResults] = useState([]);
  const [resultSubjects, setResultSubjects] = useState([]);
  const [sectionInfo, setSectionInfo] = useState(null);
  const [sections, setSections] = useState([]);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [exams, setExams] = useState([]);
  const [selectedStaffExamId, setSelectedStaffExamId] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (isStudent) {
      loadStudentResults();
    } else if (canViewClassResults) {
      loadStaffFilters();
    }
  }, [isStudent, canViewClassResults]);

  useEffect(() => {
    if (!isStudent && canViewClassResults) {
      loadClassResults();
    }
  }, [isStudent, canViewClassResults, selectedSectionId, selectedStaffExamId]);

  async function loadStudentResults() {
    try {
      setStudentLoading(true);
      setStudentError('');
      const res = await api.examinations.getMyResults();
      if (res.success) {
        setStudentResults(res);
        if (res.results?.length > 0) {
          setSelectedExamId(res.results[0].examId);
        }
      } else {
        setStudentError(res.message || 'Failed to load examination results.');
      }
    } catch (err) {
      setStudentError(err.message || 'Error communicating with results server.');
    } finally {
      setStudentLoading(false);
    }
  }

  async function loadStaffFilters() {
    try {
      const [secRes, exRes] = await Promise.all([
        api.academics.getSections().catch(() => ({ sections: [] })),
        api.examinations.getExams().catch(() => ({ exams: [] })),
      ]);
      if (secRes.sections?.length > 0) {
        setSections(secRes.sections);
      }
      if (exRes.exams?.length > 0) {
        setExams(exRes.exams);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadClassResults() {
    try {
      setAdminLoading(true);
      setAdminError('');
      const params = {};
      if (selectedSectionId) params.sectionId = selectedSectionId;
      if (selectedStaffExamId) params.examId = selectedStaffExamId;
      const res = await api.examinations.getClassResults(params);
      if (res.success) {
        setClassResults(res.results || []);
        setResultSubjects(res.subjects || []);
        setSectionInfo(res.section || null);
      } else {
        setAdminError(res.message || 'Failed to load class results.');
      }
    } catch (err) {
      setAdminError(err.message || 'Failed to load class results.');
    } finally {
      setAdminLoading(false);
    }
  }

  function handlePrintOrDownloadPDF() {
    window.print();
  }

  // ==========================================
  // 1. STUDENT VIEW: Official Marksheet & PDF Download
  // ==========================================
  if (isStudent) {
    if (studentLoading) return <LoadingSpinner message="Generating autonomous examination grade sheet..." />;
    if (studentError) return <ErrorMessage message={studentError} onRetry={loadStudentResults} />;

    const examsList = studentResults?.results || [];
    const activeExam = examsList.find((e) => e.examId === selectedExamId) || examsList[0];
    const studentInfo = studentResults?.student || {};

    return (
      <div style={{ maxWidth: '960px', margin: '0 auto', paddingBottom: '40px' }}>
        {/* Print Stylesheet */}
        <style>{`
          @media print {
            body * {
              visibility: hidden;
            }
            #printable-marksheet, #printable-marksheet * {
              visibility: visible;
            }
            #printable-marksheet {
              position: absolute;
              left: 0;
              top: 0;
              width: 100%;
              margin: 0;
              padding: 20px;
              box-shadow: none !important;
              border: 2px solid #000 !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}</style>

        {/* Top Control Bar */}
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
              Autonomous Grade Report & Marksheet
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
              Official End-Semester Statement of Grades verified by Office of Controller of Examinations
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
            {examsList.length > 1 && (
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                style={{
                  padding: '9px 14px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13.5px',
                  fontWeight: '600',
                  backgroundColor: 'var(--bg-card)',
                  outline: 'none'
                }}
              >
                {examsList.map((ex) => (
                  <option key={ex.examId} value={ex.examId}>
                    {ex.examName}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              className="btn btn-primary"
              onClick={handlePrintOrDownloadPDF}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', fontWeight: '700' }}
            >
              <Download size={16} />
              <span>Download Marksheet (PDF)</span>
            </button>
          </div>
        </div>

        {!activeExam ? (
          <div style={{ padding: '48px', textAlign: 'center', backgroundColor: 'var(--bg-card)', borderRadius: '12px', border: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
            No examination marks recorded for your register number yet.
          </div>
        ) : (
          /* Official Printable Marksheet Document */
          <div
            id="printable-marksheet"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '2px solid var(--border-color)',
              padding: '36px 40px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
              position: 'relative'
            }}
          >
            {/* Institution Letterhead */}
            <div style={{ textAlign: 'center', borderBottom: '2px solid var(--border-color)', paddingBottom: '16px', marginBottom: '20px' }}>
              <h1 style={{ fontSize: '22px', fontWeight: '900', color: 'var(--text-primary)', margin: '4px 0', letterSpacing: '-0.3px', textTransform: 'uppercase' }}>
                {user?.institute?.name || 'Institution'}
              </h1>
              <div style={{ marginTop: '12px', display: 'inline-block', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)', padding: '4px 16px', borderRadius: '4px', fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '0.5px' }}>
                OFFICE OF THE CONTROLLER OF EXAMINATIONS • STATEMENT OF GRADES
              </div>
            </div>

            {/* Student & Examination Metadata Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '12px 24px',
                fontSize: '13px',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-color)',
                padding: '16px 20px',
                borderRadius: '8px',
                marginBottom: '20px'
              }}
            >
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Student Name:</span>{' '}
                <strong style={{ color: 'var(--text-primary)', fontSize: '14px' }}>{studentInfo.full_name || '—'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Register Number:</span>{' '}
                <strong style={{ color: '#2563EB', fontSize: '14px' }}>{studentInfo.admission_number || '—'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Class / Program:</span>{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{studentInfo.class_name || '—'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Section:</span>{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{studentInfo.section_name || '—'}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Examination Term:</span>{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{activeExam.examName}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Exam Dates:</span>{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{activeExam.startDate ? `${activeExam.startDate}${activeExam.endDate ? ` to ${activeExam.endDate}` : ''}` : '—'}</strong>
              </div>
            </div>

            {/* Official Grades Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', marginBottom: '24px' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)', borderBottom: '1px solid var(--border-color)' }}>
                  <th style={{ padding: '10px 14px', fontSize: '11.5px', fontWeight: '800', width: '40px', textAlign: 'center' }}>S.NO</th>
                  <th style={{ padding: '10px 14px', fontSize: '11.5px', fontWeight: '800', width: '120px' }}>COURSE CODE</th>
                  <th style={{ padding: '10px 14px', fontSize: '11.5px', fontWeight: '800' }}>COURSE TITLE</th>
                  <th style={{ padding: '10px 14px', fontSize: '11.5px', fontWeight: '800', textAlign: 'center', width: '70px' }}>MARKS</th>
                  <th style={{ padding: '10px 14px', fontSize: '11.5px', fontWeight: '800', textAlign: 'center', width: '70px' }}>CREDITS</th>
                  <th style={{ padding: '10px 14px', fontSize: '11.5px', fontWeight: '800', textAlign: 'center', width: '80px' }}>GRADE</th>
                  <th style={{ padding: '10px 14px', fontSize: '11.5px', fontWeight: '800', textAlign: 'center', width: '80px' }}>POINTS</th>
                  <th style={{ padding: '10px 14px', fontSize: '11.5px', fontWeight: '800', textAlign: 'center', width: '80px' }}>RESULT</th>
                </tr>
              </thead>
              <tbody>
                {(activeExam.courses || []).map((m, idx) => (
                  <tr key={m.subjectCode} style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: idx % 2 === 0 ? 'var(--bg-card)' : 'var(--bg-subtle)' }}>
                    <td style={{ padding: '11px 14px', fontSize: '12.5px', textAlign: 'center', color: 'var(--text-muted)' }}>{idx + 1}</td>
                    <td style={{ padding: '11px 14px', fontSize: '12.5px', fontWeight: '800', color: 'var(--brand-l20)' }}>{m.subjectCode}</td>
                    <td style={{ padding: '11px 14px', fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>{m.subjectName}</td>
                    <td style={{ padding: '11px 14px', fontSize: '13px', textAlign: 'center', fontWeight: '600', color: 'var(--text-primary)' }}>{m.marksObtained} / {m.maxMarks}</td>
                    <td style={{ padding: '11px 14px', fontSize: '13px', textAlign: 'center', fontWeight: '600', color: 'var(--text-primary)' }}>{m.credit}</td>
                    <td style={{ padding: '11px 14px', fontSize: '13px', textAlign: 'center', fontWeight: '800', color: m.grade === 'O' ? '#16A34A' : m.grade === 'A+' ? 'var(--brand-l20)' : 'var(--text-primary)' }}>
                      {m.grade}
                    </td>
                    <td style={{ padding: '11px 14px', fontSize: '13px', textAlign: 'center', fontWeight: '700', color: 'var(--text-primary)' }}>{m.gradePoint}</td>
                    <td style={{ padding: '11px 14px', textAlign: 'center' }}>
                      <span style={{ backgroundColor: m.result === 'PASS' ? '#DCFCE7' : '#FEE2E2', color: m.result === 'PASS' ? '#166534' : '#991B1B', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '800' }}>
                        {m.result}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* GPA & Performance Summary Card */}
            <div
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border: '1.5px solid var(--border-color)',
                borderRadius: '8px',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
                marginBottom: '32px'
              }}
            >
              <div style={{ display: 'flex', gap: '28px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Credits Registered</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', marginTop: '2px' }}>{activeExam.totalCredits}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Total Marks</div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: '#16A34A', marginTop: '2px' }}>{activeExam.totalObtained} / {activeExam.totalMax}</div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>Semester GPA (SGPA)</div>
                  <div style={{ fontSize: '20px', fontWeight: '900', color: 'var(--brand-l20)', marginTop: '2px' }}>{activeExam.gpa}</div>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>FINAL RESULT STATUS</div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: activeExam.overallResult === 'PASS' ? '#DCFCE7' : '#FEE2E2', color: activeExam.overallResult === 'PASS' ? '#166534' : '#991B1B', padding: '4px 12px', borderRadius: '20px', fontWeight: '800', fontSize: '13px', marginTop: '4px' }}>
                  <CheckCircle2 size={15} />
                  {activeExam.overallResult}
                </div>
              </div>
            </div>

            {/* Grading Scale Reference */}
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', borderTop: '1px dashed var(--border-color)', paddingTop: '12px', marginBottom: '40px', lineHeight: '18px' }}>
              <strong>Letter Grade to Grade Point Mapping:</strong> O (Outstanding - 10) | A+ (Excellent - 9) | A (Very Good - 8) | B+ (Good - 7) | B (Above Average - 6) | RA (Re-appear - 0).
            </div>

            {/* Institutional Signatures */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: '20px' }}>
              <div style={{ textAlign: 'center', width: '180px' }}>
                <div style={{ height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                  {studentInfo.class_teacher || 'Digitally Verified'}
                </div>
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '4px', fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)' }}>
                  Class Advisor
                </div>
              </div>

              <div style={{ textAlign: 'center', width: '180px' }}>
                <div style={{ height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontStyle: 'italic', color: 'var(--text-secondary)' }}>
                  {user?.institute?.name || 'Head of Department'}
                </div>
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '4px', fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)' }}>
                  Head of Department
                </div>
              </div>

              <div style={{ textAlign: 'center', width: '220px' }}>
                <div style={{ height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontStyle: 'italic', color: '#2563EB', fontWeight: '700' }}>
                  Office of Controller of Examinations
                </div>
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '4px', fontSize: '12px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  Controller of Examinations
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // 2. ADMIN / TUTOR VIEW: Class Grade Sheet
  // ==========================================
  if (user?.role === 'TEACHER' && !isTutor) {
    return (
      <div style={{ maxWidth: '800px', margin: '40px auto', padding: '36px', backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid #CBD5E1', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
        <ShieldCheck size={48} color="#D97706" style={{ margin: '0 auto 16px' }} />
        <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
          Tutor-Restricted Grade Sheet Access
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', lineHeight: '22px', maxWidth: '580px', margin: '0 auto 16px' }}>
          Section-wide compiled examination marksheets and results are restricted to the assigned Class Tutor and Head of Department.
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '24px' }}>
          As subject faculty, you can evaluate and record Internal Assessments, Practical/Viva, and End Semester marks for your assigned courses under Examinations.
        </p>
        <a href="/examinations" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '10px 20px', fontWeight: '700' }}>
          <Award size={16} /> Open Examinations & Mark Entry
        </a>
      </div>
    );
  }

  const filtered = classResults.filter((s) =>
    (s.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.admission_number || '').toLowerCase().includes(search.toLowerCase())
  );

  function handleExportCSV() {
    const headers = [
      'Roll No',
      'Register No',
      'Student Name',
      ...resultSubjects.map((sub) => `${sub.subject_code} (${sub.subject_name})`),
      'GPA',
      'Result',
      'Classification',
    ];
    const rows = filtered.map((s) => [
      s.roll_number || '—',
      s.admission_number,
      `"${s.full_name}"`,
      ...resultSubjects.map((sub) => (s.marks && s.marks[sub.subject_code] !== undefined ? s.marks[sub.subject_code] : '')),
      s.gpa ?? '',
      s.result || 'PENDING',
      s.grade || '',
    ].join(','));
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Class_Results_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '1300px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>Examination Results</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            {user?.institute?.name || 'Academic Grade Sheet'}
            {sectionInfo ? ` • ${sectionInfo.class_name} - ${sectionInfo.section_name}` : ''}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCSV}
            disabled={filtered.length === 0}
            style={{ fontWeight: '700', display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(22, 163, 74, 0.15)', color: '#22C55E', border: '1.5px solid rgba(22, 163, 74, 0.3)' }}
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>

          {isHODOrAdmin && sections.length > 0 && (
            <select
              className="form-control"
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              style={{
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                fontSize: '13.5px',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                fontWeight: '600',
                outline: 'none'
              }}
            >
              <option value="">Default Section</option>
              {sections.map((sec) => (
                <option key={sec.id} value={sec.id}>{sec.class_name} - {sec.section_name}</option>
              ))}
            </select>
          )}

          {exams.length > 0 && (
            <select
              className="form-control"
              value={selectedStaffExamId}
              onChange={(e) => setSelectedStaffExamId(e.target.value)}
              style={{
                padding: '9px 12px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                fontSize: '13.5px',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                fontWeight: '600',
                outline: 'none'
              }}
            >
              <option value="">All Examinations</option>
              {exams.map((ex) => (
                <option key={ex.id} value={ex.id}>{ex.exam_name}</option>
              ))}
            </select>
          )}

          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
            <input
              type="text"
              className="form-control"
              placeholder="Search student or register no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                padding: '9px 12px 9px 36px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                fontSize: '13.5px',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                outline: 'none',
                width: '260px'
              }}
            />
          </div>
        </div>
      </div>

      {adminError && <ErrorMessage message={adminError} onRetry={loadClassResults} />}

      {adminLoading ? (
        <LoadingSpinner message="Loading examination results..." />
      ) : filtered.length === 0 ? (
        <div style={{ padding: '48px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
          No examination result records found in database for the selected criteria.
        </div>
      ) : (
        <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>ROLL</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>REGISTER NO</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>STUDENT NAME</th>
                {resultSubjects.map((sub) => (
                  <th key={sub.subject_code} style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>
                    {sub.subject_code}
                  </th>
                ))}
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>GPA</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>GRADE / STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, idx) => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '14px 18px', fontWeight: '800', color: 'var(--text-primary)', fontSize: '13px' }}>
                    {s.roll_number || String(idx + 1).padStart(2, '0')}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px', fontWeight: '700', color: 'var(--brand-l20)' }}>
                    {s.admission_number}
                  </td>
                  <td style={{ padding: '14px 18px', fontWeight: '700', color: 'var(--text-primary)', fontSize: '13.5px' }}>
                    {s.full_name}
                  </td>
                  {resultSubjects.map((sub) => (
                    <td key={sub.subject_code} style={{ padding: '14px 18px', fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600' }}>
                      {s.marks && s.marks[sub.subject_code] !== undefined ? s.marks[sub.subject_code] : '—'}
                    </td>
                  ))}
                  <td style={{ padding: '14px 18px', fontSize: '13px', fontWeight: '800', color: s.gpa !== null ? '#22C55E' : 'var(--text-muted)' }}>
                    {s.gpa !== null ? s.gpa : '—'}
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span style={{ backgroundColor: s.grade ? 'rgba(99, 102, 241, 0.15)' : 'var(--bg-subtle)', color: s.grade ? '#A5B4FC' : 'var(--text-muted)', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '800' }}>
                      {s.grade || s.result || 'PENDING'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
