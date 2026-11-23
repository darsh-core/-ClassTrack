import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import Modal from '../components/common/Modal';
import {
  BookOpen,
  FileText,
  Users,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Send,
  Upload,
  Calendar,
  Sparkles,
  Paperclip,
  Check,
  AlertCircle,
  Plus,
  ChevronLeft,
  Folder,
  ArrowRight,
  Search,
  Award,
  ShieldCheck,
  Layers,
  LayoutGrid,
  MoreVertical,
  Bell,
  CheckCircle,
  Copy,
  Laptop,
  Shield,
  Cloud,
  Smartphone,
  GraduationCap,
  X
} from 'lucide-react';

const COURSE_THEMES = {
  '23ITC03': {
    gradient: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #2563EB 100%)',
    bgLight: '#EFF6FF',
    textColor: '#1E40AF',
    tag: 'Distributed Systems',
    avatarBg: '#1E3A8A',
    borderColor: '#3B82F6',
    icon: Laptop,
    pattern: 'radial-gradient(circle at 85% 25%, rgba(59, 130, 246, 0.28) 0%, transparent 60%)'
  },
  '23IT502': {
    gradient: 'linear-gradient(135deg, #022C22 0%, #065F46 55%, #059669 100%)',
    bgLight: '#ECFDF5',
    textColor: '#065F46',
    tag: 'Applied Cryptography',
    avatarBg: '#065F46',
    borderColor: '#10B981',
    icon: Shield,
    pattern: 'radial-gradient(circle at 85% 25%, rgba(16, 185, 129, 0.28) 0%, transparent 60%)'
  },
  '23CS502': {
    gradient: 'linear-gradient(135deg, #3B0764 0%, #6B21A8 55%, #7C3AED 100%)',
    bgLight: '#FAF5FF',
    textColor: '#6B21A8',
    tag: 'Quality Assurance & Testing',
    avatarBg: '#6B21A8',
    borderColor: '#8B5CF6',
    icon: CheckCircle2,
    pattern: 'radial-gradient(circle at 85% 25%, rgba(139, 92, 246, 0.28) 0%, transparent 60%)'
  },
  '23CS504': {
    gradient: 'linear-gradient(135deg, #083344 0%, #0E7490 55%, #0284C7 100%)',
    bgLight: '#F0FDFA',
    textColor: '#0E7490',
    tag: 'Cloud Infrastructure & DevOps',
    avatarBg: '#0E7490',
    borderColor: '#06B6D4',
    icon: Cloud,
    pattern: 'radial-gradient(circle at 85% 25%, rgba(6, 182, 212, 0.28) 0%, transparent 60%)'
  },
  '23IT505': {
    gradient: 'linear-gradient(135deg, #431407 0%, #C2410C 55%, #EA580C 100%)',
    bgLight: '#FFF7ED',
    textColor: '#C2410C',
    tag: 'Mobile & Web Engineering',
    avatarBg: '#C2410C',
    borderColor: '#F97316',
    icon: Smartphone,
    pattern: 'radial-gradient(circle at 85% 25%, rgba(249, 115, 22, 0.28) 0%, transparent 60%)'
  },
  'TWM': {
    gradient: 'linear-gradient(135deg, #0F172A 0%, #334155 55%, #475569 100%)',
    bgLight: '#F8FAFC',
    textColor: 'var(--text-secondary)',
    tag: 'Tutor Ward Mentorship',
    avatarBg: '#334155',
    borderColor: '#64748B',
    icon: GraduationCap,
    pattern: 'radial-gradient(circle at 85% 25%, rgba(148, 163, 184, 0.25) 0%, transparent 60%)'
  },
  'IT301': {
    gradient: 'linear-gradient(135deg, #1E1B4B 0%, #3730A3 55%, #4F46E5 100%)',
    bgLight: '#EEF2FF',
    textColor: '#3730A3',
    tag: 'Full Stack Engineering',
    avatarBg: '#3730A3',
    borderColor: '#6366F1',
    icon: Laptop,
    pattern: 'radial-gradient(circle at 85% 25%, rgba(99, 102, 241, 0.28) 0%, transparent 60%)'
  }
};

const DEFAULT_THEME = {
  gradient: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #2563EB 100%)',
  bgLight: '#EFF6FF',
  textColor: '#1E40AF',
  tag: 'Academic Course',
  avatarBg: '#1E3A8A',
  borderColor: '#3B82F6',
  icon: BookOpen,
  pattern: 'radial-gradient(circle at 85% 25%, rgba(59, 130, 246, 0.28) 0%, transparent 60%)'
};

export default function Classroom() {
  const { user } = useAuth();
  const isTeacherOrAdmin = user?.role === 'TEACHER' || user?.role === 'HOD' || user?.role === 'SCHOOL_ADMIN' || user?.role === 'PRINCIPAL';
  const isStudent = user?.role === 'STUDENT';

  // Navigation mode: 'grid' (All Classes Overview) vs 'class' (Individual Class Workspace)
  const [viewMode, setViewMode] = useState('grid');
  const [courses, setCourses] = useState([]);
  const [allUpcomingAssignments, setAllUpcomingAssignments] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState('ALL'); // 'ALL' | 'Section E' | 'Section G'

  // Kebab menu state for cards
  const [activeKebabId, setActiveKebabId] = useState(null);

  // Inside-class tabs
  const [activeTab, setActiveTab] = useState('stream'); // 'stream' | 'classwork' | 'people'
  const [postTypeFilter, setPostTypeFilter] = useState('ALL'); // 'ALL' | 'ASSIGNMENT' | 'MATERIAL' | 'ANNOUNCEMENT'

  const [posts, setPosts] = useState([]);
  const [people, setPeople] = useState({ teachers: [], students: [] });
  const [peopleSearch, setPeopleSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // To-Do Drawer / Modal
  const [isTodoModalOpen, setIsTodoModalOpen] = useState(false);
  const [todoTab, setTodoTab] = useState('assigned'); // 'assigned' | 'completed'

  // Assignment Submission Modal (Student)
  const [selectedPost, setSelectedPost] = useState(null);
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [submissionForm, setSubmissionForm] = useState({
    submissionText: '',
    attachmentUrl: '',
    attachmentName: 'Project_Code_Submission.zip'
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');

  // Create Post Modal (Teacher)
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    subjectId: '',
    sectionId: '',
    postType: 'MATERIAL',
    title: '',
    content: '',
    attachmentName: '',
    attachmentUrl: '',
    dueDate: '',
    maxPoints: 100,
  });
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');

  // Submissions Review Modal (Teacher)
  const [isSubmissionsOpen, setIsSubmissionsOpen] = useState(false);
  const [submissionsPost, setSubmissionsPost] = useState(null);
  const [submissionsList, setSubmissionsList] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [gradeInput, setGradeInput] = useState({});
  const [feedbackInput, setFeedbackInput] = useState({});
  const [gradingSuccess, setGradingSuccess] = useState('');

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (viewMode === 'class' && selectedSubjectId) {
      loadTabContent();
    }
  }, [viewMode, selectedSubjectId, activeTab, postTypeFilter]);

  // Close kebab menu on outside click
  useEffect(() => {
    function handleOutsideClick() {
      setActiveKebabId(null);
    }
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  async function loadInitialData() {
    try {
      setLoading(true);
      setError('');
      const [coursesRes, postsRes] = await Promise.all([
        api.classroom.getCourses({ sectionId: 'ALL' }),
        api.classroom.getPosts({ type: 'ASSIGNMENT' })
      ]);

      if (coursesRes.success && Array.isArray(coursesRes.courses)) {
        setCourses(coursesRes.courses);
      }
      if (postsRes.success && Array.isArray(postsRes.posts)) {
        setAllUpcomingAssignments(postsRes.posts);
      }
    } catch (err) {
      setError(err.message || 'Failed to initialize digital classroom.');
    } finally {
      setLoading(false);
    }
  }

  async function loadTabContent() {
    try {
      setLoading(true);
      setError('');

      if (activeTab === 'stream' || activeTab === 'classwork') {
        const params = {};
        if (selectedSubjectId) params.subjectId = selectedSubjectId;
        if (selectedCourse?.section_id) params.sectionId = selectedCourse.section_id;
        if (activeTab === 'classwork' && postTypeFilter !== 'ALL') {
          params.type = postTypeFilter;
        }
        const res = await api.classroom.getPosts(params);
        if (res.success) {
          setPosts(res.posts || []);
        }
      } else if (activeTab === 'people') {
        const secId = selectedCourse?.section_id;
        const res = await api.classroom.getPeople(secId ? { sectionId: secId } : {});
        if (res.success) {
          setPeople({ teachers: res.teachers || [], students: res.students || [] });
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to load classroom content.');
    } finally {
      setLoading(false);
    }
  }

  function handleOpenCourse(subjectId, initialTab = 'stream', filter = 'ALL') {
    setSelectedSubjectId(subjectId);
    setActiveTab(initialTab);
    setPostTypeFilter(filter);
    setViewMode('class');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleBackToGrid() {
    setViewMode('grid');
    setSelectedSubjectId('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleOpenSubmission(post) {
    setSelectedPost(post);
    setSubmissionForm({
      submissionText: post.submission_text || '',
      attachmentUrl: post.student_attachment_url || '',
      attachmentName: 'Assignment_Submission.zip'
    });
    setSubmitSuccess('');
    setIsSubmitOpen(true);
  }

  async function handleSubmitAssignment(e) {
    e.preventDefault();
    if (!selectedPost) return;
    try {
      setSubmitting(true);
      setError('');
      const res = await api.classroom.submitAssignment(selectedPost.id, submissionForm);
      if (res.success) {
        setSubmitSuccess('Assignment turned in successfully!');
        setTimeout(() => {
          setIsSubmitOpen(false);
          loadTabContent();
          loadInitialData();
        }, 1200);
      }
    } catch (err) {
      setError(err.message || 'Failed to submit assignment.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreatePost(e) {
    e.preventDefault();
    try {
      setCreateSubmitting(true);
      setCreateError('');
      setCreateSuccess('');
      const targetCourse = courses.find((c) => c.subject_id === createForm.subjectId) || courses[0];
      const payload = {
        ...createForm,
        subjectId: createForm.subjectId || targetCourse?.subject_id,
        sectionId: createForm.sectionId || targetCourse?.section_id || user?.tutoredSectionId || '1f8361fc-ab2c-473d-92c4-451c8e26b8ea',
      };
      const res = await api.classroom.createPost(payload);
      if (res.success) {
        setCreateSuccess(res.message || 'Post published successfully!');
        setTimeout(() => {
          setIsCreateOpen(false);
          setCreateSuccess('');
          setCreateForm({
            subjectId: '',
            sectionId: '',
            postType: 'MATERIAL',
            title: '',
            content: '',
            attachmentName: '',
            attachmentUrl: '',
            dueDate: '',
            maxPoints: 100,
          });
          loadTabContent();
          loadInitialData();
        }, 1200);
      }
    } catch (err) {
      setCreateError(err.message || 'Failed to publish post.');
    } finally {
      setCreateSubmitting(false);
    }
  }

  async function handleOpenSubmissions(post) {
    setSubmissionsPost(post);
    setIsSubmissionsOpen(true);
    setGradingSuccess('');
    try {
      setLoadingSubmissions(true);
      const res = await api.classroom.getSubmissions(post.id);
      if (res.success) {
        setSubmissionsList(res.submissions || []);
        const gMap = {};
        const fMap = {};
        res.submissions?.forEach((s) => {
          gMap[s.id] = s.grade || '';
          fMap[s.id] = s.feedback || '';
        });
        setGradeInput(gMap);
        setFeedbackInput(fMap);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSubmissions(false);
    }
  }

  async function handleGradeSubmission(submissionId) {
    try {
      setGradingSuccess('');
      const res = await api.classroom.gradeSubmission(submissionId, {
        grade: gradeInput[submissionId],
        feedback: feedbackInput[submissionId],
      });
      if (res.success) {
        setGradingSuccess('Grade updated successfully!');
        setTimeout(() => setGradingSuccess(''), 3000);
      }
    } catch (err) {
      alert(err.message || 'Failed to update grade.');
    }
  }

  const selectedCourse = courses.find((c) => c.subject_id === selectedSubjectId);
  const activeTheme = (selectedCourse && COURSE_THEMES[selectedCourse.subject_code]) || DEFAULT_THEME;

  // Filter courses based on search query and section in Grid View
  const filteredCourses = courses.filter((c) => {
    if (sectionFilter !== 'ALL' && c.section_name !== sectionFilter) {
      return false;
    }
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.subject_name?.toLowerCase().includes(q) ||
      c.subject_code?.toLowerCase().includes(q) ||
      c.teacher_name?.toLowerCase().includes(q) ||
      c.section_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="classroom-page"
      style={{
        maxWidth: '1280px',
        margin: '0 auto',
        paddingBottom: '60px',
        fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
      }}
    >
      {/* ========================================================================= */}
      {/* 1. TOP HEADER & BREADCRUMB                                               */}
      {/* ========================================================================= */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '14px'
        }}
      >
        <div>
          {viewMode === 'class' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                onClick={handleBackToGrid}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--bg-card)',
                  color: '#2563EB',
                  border: '1px solid #CBD5E1',
                  borderRadius: '10px',
                  padding: '8px 16px',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-card)'; }}
              >
                <ChevronLeft size={16} strokeWidth={2.5} />
                <span>All Classes</span>
              </button>
              <span style={{ color: '#94A3B8', fontSize: '14px' }}>/</span>
              <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                {selectedCourse?.subject_code} • {selectedCourse?.subject_name}
              </span>
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#EFF6FF',
                  color: '#1D4ED8',
                  padding: '3px 10px',
                  borderRadius: '12px',
                  fontSize: '11px',
                  fontWeight: '800',
                  marginBottom: '4px'
                }}
              >
                <Sparkles size={13} />
                SKCT DIGITAL ACADEMIC SUITE
              </div>
              <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.3px' }}>
                Digital Classroom
              </h1>
              <p style={{ color: '#64748B', fontSize: '13.5px', marginTop: '2px', marginBottom: 0 }}>
                Sri Krishna College of Technology • Department of Information Technology
              </p>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {isTeacherOrAdmin && (
            <button
              type="button"
              onClick={() => {
                if (courses.length > 0) {
                  setCreateForm((f) => ({
                    ...f,
                    subjectId: selectedSubjectId || courses[0].subject_id,
                    sectionId: courses[0].section_id,
                  }));
                }
                setIsCreateOpen(true);
              }}
              className="btn btn-primary"
              style={{
                borderRadius: '10px',
                padding: '9px 18px',
                fontWeight: '800',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 6px rgba(37,99,235,0.2)'
              }}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Post Material / Assignment</span>
            </button>
          )}
        </div>
      </div>

      <ErrorMessage message={error} />

      {/* ========================================================================= */}
      {/* 2. ALL CLASSES GRID VIEW (Matching User Screenshot with Unique Neat Style) */}
      {/* ========================================================================= */}
      {viewMode === 'grid' && (
        <div>
          {/* A. DUE SOON / TO-DO SECTION (Exact Reference Component from Screenshot) */}
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              borderRadius: '16px',
              border: '1px solid #E2E8F0',
              padding: '20px 24px',
              marginBottom: '28px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Clock size={17} color="#2563EB" />
                <h2 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                  Due soon
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsTodoModalOpen(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  fontSize: '12.5px',
                  fontWeight: '700',
                  color: '#2563EB',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span>View To-do</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {allUpcomingAssignments.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '20px 0',
                  color: '#64748B',
                  fontSize: '14px',
                  fontWeight: '500'
                }}
              >
                You don't have any work due in the next 7 days
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                {allUpcomingAssignments.slice(0, 3).map((task) => (
                  <div
                    key={task.id}
                    onClick={() => handleOpenCourse(task.subject_id, 'classwork', 'ASSIGNMENT')}
                    style={{
                      padding: '14px 16px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'var(--brand-d20)';
                      e.currentTarget.style.backgroundColor = 'rgba(0, 106, 204, 0.15)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                      e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--brand-l20)', backgroundColor: 'rgba(0, 106, 204, 0.15)', padding: '2px 8px', borderRadius: '4px' }}>
                          {task.subject_code}
                        </span>
                        <span style={{ fontSize: '11.5px', color: '#DC2626', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} /> {task.due_date ? `Due ${task.due_date.split(' ')[0]}` : 'Upcoming'}
                        </span>
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)', lineHeight: '18px' }}>
                        {task.title}
                      </div>
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '10px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Max: {task.max_points || 100} pts</span>
                      <span style={{ color: 'var(--brand-l20)', fontWeight: '700' }}>Open Assignment →</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* B. CLASSES HEADER, SECTION FILTER TABS & SEARCH BAR */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
              flexWrap: 'wrap',
              gap: '14px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                  Classes
                </h2>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: '800',
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-color)',
                    padding: '3px 10px',
                    borderRadius: '12px'
                  }}
                >
                  {filteredCourses.length} Enrolled
                </span>
              </div>

              {/* Section Filter Pills */}
              <div style={{ display: 'flex', gap: '6px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)', padding: '3px', borderRadius: '10px' }}>
                {['ALL', 'Section E', 'Section G'].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setSectionFilter(sec)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: sectionFilter === sec ? 'var(--bg-card)' : 'transparent',
                      color: sectionFilter === sec ? 'var(--text-primary)' : 'var(--text-muted)',
                      fontWeight: sectionFilter === sec ? '800' : '600',
                      fontSize: '12px',
                      cursor: 'pointer',
                      boxShadow: sectionFilter === sec ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {sec === 'ALL' ? 'All Sections' : sec === 'Section E' ? 'III IT E' : 'III IT G'}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Search & Add Class link */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ position: 'relative', width: '260px' }}>
                <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: '12px', top: '10px' }} />
                <input
                  type="text"
                  placeholder="Search classes or faculty..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 34px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    fontSize: '13px',
                    color: 'var(--text-primary)',
                    backgroundColor: 'var(--bg-card)',
                    outline: 'none'
                  }}
                />
              </div>

              {isTeacherOrAdmin && (
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(true)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#2563EB',
                    fontWeight: '700',
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Plus size={15} strokeWidth={2.5} />
                  <span>+ Add class</span>
                </button>
              )}
            </div>
          </div>

          {/* C. UNIQUE & NEAT CLASSES GRID (Google Classroom Inspired, Elevated Design) */}
          {filteredCourses.length === 0 ? (
            <div
              style={{
                padding: '48px',
                textAlign: 'center',
                backgroundColor: 'var(--bg-card)',
                borderRadius: '16px',
                border: '1px solid #E2E8F0',
                color: '#64748B'
              }}
            >
              <BookOpen size={40} color="#94A3B8" style={{ margin: '0 auto 12px' }} />
              <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>No matching classes found</div>
              <div style={{ fontSize: '13px', marginTop: '4px' }}>Check back with your academic coordinator for semester assignments.</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '22px' }}>
              {filteredCourses.map((c) => {
                const theme = COURSE_THEMES[c.subject_code] || DEFAULT_THEME;
                const ThemeIcon = theme.icon || BookOpen;
                const teacherInitials = c.teacher_name
                  ? c.teacher_name
                      .split(' ')
                      .filter((p) => !['Mr', 'Ms', 'Ms.', 'Dr', 'Dr.', 'A', 'M', 'B', 'S', 'G'].includes(p))
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase() ||
                    c.teacher_name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() ||
                    'FC'
                  : 'FC';

                // Find if there is an upcoming assignment specifically for this subject
                const upcomingForThisCourse = allUpcomingAssignments.find(
                  (a) => a.subject_id === c.subject_id || a.subject_code === c.subject_code
                );

                const isKebabOpen = activeKebabId === c.subject_id;

                return (
                  <div
                    key={c.subject_id + (c.section_id || '')}
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderRadius: '16px',
                      border: '1px solid #E2E8F0',
                      overflow: 'hidden',
                      boxShadow: '0 3px 10px rgba(0,0,0,0.04)',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'transform 0.18s ease, box-shadow 0.18s ease',
                      cursor: 'pointer',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = '0 12px 24px rgba(0,0,0,0.08)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = '0 3px 10px rgba(0,0,0,0.04)';
                    }}
                  >
                    {/* 1. Header Banner (Illustrative Gradient with Decorative Motif) */}
                    <div
                      onClick={() => handleOpenCourse(c.subject_id, 'stream')}
                      style={{
                        background: `${theme.pattern}, ${theme.gradient}`,
                        padding: '20px 20px 24px 20px',
                        color: '#FFFFFF',
                        position: 'relative',
                        minHeight: '136px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        overflow: 'hidden'
                      }}
                    >
                      {/* Decorative SVG Theme Watermark in Top-Right */}
                      <div
                        style={{
                          position: 'absolute',
                          right: '12px',
                          top: '12px',
                          opacity: 0.12,
                          pointerEvents: 'none'
                        }}
                      >
                        <ThemeIcon size={84} strokeWidth={1.5} />
                      </div>

                      {/* Top row: Section & Kebab Menu */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor: 'rgba(255,255,255,0.22)',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              letterSpacing: '0.3px',
                              backdropFilter: 'blur(4px)'
                            }}
                          >
                            {c.subject_code} • {c.section_name === 'Section E' ? 'III IT E' : c.section_name === 'Section G' ? 'III IT G' : c.section_name}
                          </span>
                        </div>

                        {/* 3-dots Kebab Menu button */}
                        <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            title="More options"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveKebabId(isKebabOpen ? null : c.subject_id);
                            }}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: '#FFFFFF',
                              cursor: 'pointer',
                              padding: '4px',
                              borderRadius: '50%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'background 0.15s ease'
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.2)'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                          >
                            <MoreVertical size={18} />
                          </button>

                          {/* Kebab Dropdown Menu */}
                          {isKebabOpen && (
                            <div
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: '28px',
                                backgroundColor: 'var(--bg-card)',
                                borderRadius: '10px',
                                boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                border: '1px solid #E2E8F0',
                                padding: '6px 0',
                                minWidth: '180px',
                                zIndex: 20
                              }}
                            >
                              <div
                                onClick={() => handleOpenCourse(c.subject_id, 'stream')}
                                style={{ padding: '8px 16px', fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600', cursor: 'pointer' }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-card)'; }}
                              >
                                Go to Stream
                              </div>
                              <div
                                onClick={() => handleOpenCourse(c.subject_id, 'classwork')}
                                style={{ padding: '8px 16px', fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600', cursor: 'pointer' }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-card)'; }}
                              >
                                View Classwork
                              </div>
                              <div
                                onClick={() => handleOpenCourse(c.subject_id, 'people')}
                                style={{ padding: '8px 16px', fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600', cursor: 'pointer' }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-card)'; }}
                              >
                                People & Faculty
                              </div>
                              <div
                                onClick={() => {
                                  navigator.clipboard?.writeText(c.subject_code);
                                  alert(`Course code ${c.subject_code} copied!`);
                                }}
                                style={{ padding: '8px 16px', fontSize: '13px', color: '#2563EB', fontWeight: '700', cursor: 'pointer', borderTop: '1px solid var(--border-color)' }}
                                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-subtle)'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--bg-card)'; }}
                              >
                                Copy Course Code
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Course Title & Teacher Name */}
                      <div style={{ position: 'relative', zIndex: 1, paddingRight: '48px' }}>
                        <h3
                          style={{
                            fontSize: '18px',
                            fontWeight: '800',
                            margin: '0 0 3px 0',
                            letterSpacing: '-0.2px',
                            textShadow: '0 1px 2px rgba(0,0,0,0.2)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                          title={c.subject_name}
                        >
                          {c.subject_name}
                        </h3>
                        <div style={{ fontSize: '13px', opacity: 0.94, fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>{c.teacher_name}</span>
                        </div>
                      </div>

                      {/* Teacher Round Avatar Overlapping Bottom-Right */}
                      <div
                        title={`Instructor: ${c.teacher_name}`}
                        style={{
                          position: 'absolute',
                          right: '18px',
                          bottom: '-24px',
                          width: '50px',
                          height: '50px',
                          borderRadius: '50%',
                          backgroundColor: theme.avatarBg,
                          color: '#FFFFFF',
                          border: '3px solid #FFFFFF',
                          boxShadow: '0 4px 10px rgba(0,0,0,0.18)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '800',
                          fontSize: '15px',
                          zIndex: 3
                        }}
                      >
                        {teacherInitials}
                      </div>
                    </div>

                    {/* 2. Middle Body (Spacious & Clean, showing upcoming assignment or status) */}
                    <div
                      onClick={() => handleOpenCourse(c.subject_id, 'stream')}
                      style={{
                        padding: '28px 20px 16px 20px',
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        minHeight: '100px'
                      }}
                    >
                      {/* Active assignment banner OR up-to-date state */}
                      {upcomingForThisCourse ? (
                        <div
                          style={{
                            backgroundColor: '#FEF2F2',
                            border: '1px solid #FECACA',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            marginBottom: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}
                        >
                          <Clock size={13} color="#DC2626" />
                          <div style={{ fontSize: '12px', color: '#991B1B', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            Due {upcomingForThisCourse.due_date ? upcomingForThisCourse.due_date.split(' ')[0] : 'soon'}: {upcomingForThisCourse.title}
                          </div>
                        </div>
                      ) : (
                        <div
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            padding: '8px 12px',
                            marginBottom: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            color: 'var(--text-muted)',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}
                        >
                          <CheckCircle2 size={13} color="#16A34A" />
                          <span>No work due soon • All caught up</span>
                        </div>
                      )}

                      {/* Course statistics pill */}
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--brand-l20)', backgroundColor: 'rgba(0, 106, 204, 0.15)', padding: '3px 8px', borderRadius: '6px' }}>
                          {c.total_materials || 0} Materials
                        </span>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#16A34A', backgroundColor: 'rgba(22, 163, 74, 0.15)', padding: '3px 8px', borderRadius: '6px' }}>
                          {c.total_assignments || 0} Assignments
                        </span>
                      </div>
                    </div>

                    {/* 3. Card Footer Quick Actions (Signature Google Classroom Icon Bar) */}
                    <div
                      style={{
                        borderTop: '1px solid var(--border-color)',
                        padding: '10px 18px',
                        backgroundColor: 'var(--bg-card)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenCourse(c.subject_id, 'stream');
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--brand-l20)',
                          fontWeight: '800',
                          fontSize: '12.5px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          padding: 0
                        }}
                      >
                        <span>Open Class</span>
                        <ArrowRight size={14} />
                      </button>

                      {/* Quick Icons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          title="Open Your Work & Assignments"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenCourse(c.subject_id, 'classwork', 'ASSIGNMENT');
                          }}
                          style={{
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            padding: '6px',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            display: 'flex'
                          }}
                        >
                          <FileText size={15} />
                        </button>
                        <button
                          type="button"
                          title="Open Class Folder & Materials"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenCourse(c.subject_id, 'classwork', 'MATERIAL');
                          }}
                          style={{
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            padding: '6px',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            display: 'flex'
                          }}
                        >
                          <Folder size={15} />
                        </button>
                        <button
                          type="button"
                          title="View Faculty & Classmates"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenCourse(c.subject_id, 'people');
                          }}
                          style={{
                            background: 'var(--bg-subtle)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '8px',
                            padding: '6px',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            display: 'flex'
                          }}
                        >
                          <Users size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. DEDICATED CLASSROOM WORKSPACE (STREAM, CLASSWORK, PEOPLE)             */}
      {/* ========================================================================= */}
      {viewMode === 'class' && (
        <div>
          {/* Class Workspace Banner */}
          <div
            style={{
              background: `${activeTheme.pattern}, ${activeTheme.gradient}`,
              color: '#FFFFFF',
              borderRadius: '20px',
              padding: '30px 34px',
              marginBottom: '24px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '16px'
              }}
            >
              <div>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'rgba(255,255,255,0.22)',
                    padding: '4px 12px',
                    borderRadius: '20px',
                    fontSize: '11.5px',
                    fontWeight: '800',
                    marginBottom: '10px'
                  }}
                >
                  <span>{selectedCourse?.subject_code}</span> • <span>{selectedCourse?.section_name || 'Section E'}</span>
                </div>
                <h1 style={{ fontSize: '26px', fontWeight: '800', margin: '0 0 6px 0', letterSpacing: '-0.4px', textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>
                  {selectedCourse?.subject_name}
                </h1>
                <p style={{ margin: 0, opacity: 0.95, fontSize: '14px', fontWeight: '500' }}>
                  Faculty: <strong>{selectedCourse?.teacher_name}</strong> ({selectedCourse?.teacher_email}) • B.Tech IT
                </p>
              </div>

              {/* Class Pills */}
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{ backgroundColor: 'rgba(0,0,0,0.25)', padding: '6px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: '700' }}>
                  Semester V • Autonomous
                </span>
              </div>
            </div>
          </div>

          {/* Tab Navigation: Stream, Classwork, People */}
          <div
            style={{
              display: 'flex',
              borderBottom: '2px solid #E2E8F0',
              marginBottom: '24px',
              gap: '32px'
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('stream')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'stream' ? '3px solid #2563EB' : '3px solid transparent',
                padding: '12px 6px',
                fontSize: '15px',
                fontWeight: activeTab === 'stream' ? '800' : '600',
                color: activeTab === 'stream' ? '#2563EB' : '#64748B',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '-2px'
              }}
            >
              <BookOpen size={18} />
              Stream
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('classwork')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'classwork' ? '3px solid #2563EB' : '3px solid transparent',
                padding: '12px 6px',
                fontSize: '15px',
                fontWeight: activeTab === 'classwork' ? '800' : '600',
                color: activeTab === 'classwork' ? '#2563EB' : '#64748B',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '-2px'
              }}
            >
              <FileText size={18} />
              Classwork & Assignments
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('people')}
              style={{
                background: 'none',
                border: 'none',
                borderBottom: activeTab === 'people' ? '3px solid #2563EB' : '3px solid transparent',
                padding: '12px 6px',
                fontSize: '15px',
                fontWeight: activeTab === 'people' ? '800' : '600',
                color: activeTab === 'people' ? '#2563EB' : '#64748B',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '-2px'
              }}
            >
              <Users size={18} />
              People
            </button>
          </div>

          {/* TAB 1: STREAM */}
          {activeTab === 'stream' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Quick Announcement Trigger */}
              <div
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '14px',
                  border: '1px solid #E2E8F0',
                  padding: '18px 24px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                }}
              >
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: '#2563EB',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '800',
                    fontSize: '15px'
                  }}
                >
                  {user?.fullName?.slice(0, 2).toUpperCase() || 'ST'}
                </div>
                <div style={{ flex: 1, color: '#64748B', fontSize: '14px' }}>
                  Class stream feed: announcements, discussions, and coursework notifications are listed below.
                </div>
              </div>

              {loading ? (
                <LoadingSpinner message="Loading classroom stream..." />
              ) : posts.length === 0 ? (
                <div style={{ padding: '48px', textAlign: 'center', backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid #E2E8F0', color: '#64748B' }}>
                  <BookOpen size={40} color="#94A3B8" style={{ margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>No posts in this stream</div>
                  <div style={{ fontSize: '13px', marginTop: '4px' }}>Faculty announcements and assignments will appear here.</div>
                </div>
              ) : (
                posts.map((post) => {
                  const isAssignment = post.post_type === 'ASSIGNMENT';
                  const isMaterial = post.post_type === 'MATERIAL';

                  return (
                    <div
                      key={post.id}
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderRadius: '16px',
                        border: '1px solid #E2E8F0',
                        padding: '24px',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.02)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '42px',
                              height: '42px',
                              borderRadius: '50%',
                              backgroundColor: isAssignment ? '#EFF6FF' : isMaterial ? '#F0FDF4' : '#F8FAFC',
                              color: isAssignment ? 'var(--brand-l20)' : isMaterial ? '#16A34A' : 'var(--text-muted)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              border: '1px solid #E2E8F0'
                            }}
                          >
                            {isAssignment ? <FileText size={20} /> : <BookOpen size={20} />}
                          </div>
                          <div>
                            <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                              {post.author_name}
                            </div>
                            <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>{post.created_at}</span>
                              <span>•</span>
                              <span style={{ fontWeight: '700', color: '#2563EB' }}>
                                {post.subject_code} - {post.subject_name}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '800',
                              backgroundColor: isAssignment ? '#DBEAFE' : '#DCFCE7',
                              color: isAssignment ? '#1E40AF' : '#166534'
                            }}
                          >
                            {post.post_type}
                          </span>
                          {post.submission_status && (
                            <span
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: '800',
                                backgroundColor: post.submission_status === 'GRADED' ? '#DCFCE7' : '#FEF3C7',
                                color: post.submission_status === 'GRADED' ? '#166534' : '#92400E'
                              }}
                            >
                              {post.submission_status === 'GRADED' ? `GRADED: ${post.submission_grade}` : 'TURNED IN'}
                            </span>
                          )}
                        </div>
                      </div>

                      <h3 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 8px 0' }}>
                        {post.title}
                      </h3>
                      <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '22px', margin: '0 0 16px 0', whiteSpace: 'pre-line' }}>
                        {post.content}
                      </p>

                      {isAssignment && (
                        <div style={{ display: 'flex', gap: '16px', fontSize: '13px', color: 'var(--text-muted)', marginBottom: '16px', background: 'var(--bg-subtle)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Clock size={15} color="#DC2626" />
                            <span>Due: <strong style={{ color: '#DC2626' }}>{post.due_date || 'No due date'}</strong></span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Sparkles size={15} color="#D97706" />
                            <span>Points: <strong>{post.max_points || 100} pts</strong></span>
                          </div>
                        </div>
                      )}

                      {post.attachment_url && (
                        <div style={{ marginBottom: '16px' }}>
                          <a
                            href={post.attachment_url}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '10px 16px',
                              backgroundColor: 'var(--bg-subtle)',
                              border: '1px solid var(--border-color)',
                              borderRadius: '10px',
                              textDecoration: 'none',
                              color: 'var(--brand-l20)',
                              fontSize: '13px',
                              fontWeight: '700'
                            }}
                          >
                            <Paperclip size={16} />
                            <span>{post.attachment_name || 'Download Class Material'}</span>
                            <ExternalLink size={14} />
                          </a>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div style={{ display: 'flex', gap: '12px', borderTop: '1px solid #F1F5F9', paddingTop: '14px' }}>
                        {isStudent && isAssignment && (
                          <button
                            type="button"
                            onClick={() => handleOpenSubmission(post)}
                            className="btn btn-primary btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '800' }}
                          >
                            <Upload size={14} />
                            <span>{post.submission_status ? 'Resubmit Assignment' : 'Turn In Assignment'}</span>
                          </button>
                        )}
                        {isTeacherOrAdmin && isAssignment && (
                          <button
                            type="button"
                            onClick={() => handleOpenSubmissions(post)}
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '800' }}
                          >
                            <Users size={14} />
                            <span>Review Submissions ({post.total_submissions_count || 0})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: CLASSWORK */}
          {activeTab === 'classwork' && (
            <div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
                {['ALL', 'MATERIAL', 'ASSIGNMENT'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setPostTypeFilter(type)}
                    style={{
                      padding: '7px 16px',
                      borderRadius: '20px',
                      border: postTypeFilter === type ? '2px solid var(--brand-d20)' : '1px solid var(--border-color)',
                      backgroundColor: postTypeFilter === type ? 'rgba(0, 106, 204, 0.15)' : 'var(--bg-card)',
                      color: postTypeFilter === type ? 'var(--brand-l20)' : 'var(--text-muted)',
                      fontSize: '13px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    {type === 'ALL' ? 'All Classwork' : type === 'MATERIAL' ? 'Lecture Materials & Notes' : 'Assignments & Mini Projects'}
                  </button>
                ))}
              </div>

              {loading ? (
                <LoadingSpinner message="Filtering classwork items..." />
              ) : posts.length === 0 ? (
                <div style={{ padding: '48px', textAlign: 'center', backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid #E2E8F0', color: '#64748B' }}>
                  <FileText size={40} color="#94A3B8" style={{ margin: '0 auto 12px' }} />
                  <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>No classwork items found</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {posts.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        backgroundColor: 'var(--bg-card)',
                        borderRadius: '14px',
                        border: '1px solid #E2E8F0',
                        padding: '20px 24px',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '16px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '12px',
                            backgroundColor: item.post_type === 'ASSIGNMENT' ? '#EFF6FF' : '#F0FDF4',
                            color: item.post_type === 'ASSIGNMENT' ? '#2563EB' : '#16A34A',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          {item.post_type === 'ASSIGNMENT' ? <FileText size={22} /> : <BookOpen size={22} />}
                        </div>
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                            {item.title}
                          </div>
                          <div style={{ fontSize: '12.5px', color: '#64748B', marginTop: '3px' }}>
                            Posted on {item.created_at} {item.due_date && `• Due: ${item.due_date.split(' ')[0]}`}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {item.attachment_url && (
                          <a
                            href={item.attachment_url}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: '700' }}
                          >
                            <Download size={14} />
                            <span>Download Resource</span>
                          </a>
                        )}
                        {isStudent && item.post_type === 'ASSIGNMENT' && (
                          <button
                            type="button"
                            onClick={() => handleOpenSubmission(item)}
                            className="btn btn-primary btn-sm"
                            style={{ fontWeight: '800' }}
                          >
                            {item.submission_status ? 'View / Resubmit' : 'Turn In'}
                          </button>
                        )}
                        {isTeacherOrAdmin && item.post_type === 'ASSIGNMENT' && (
                          <button
                            type="button"
                            onClick={() => handleOpenSubmissions(item)}
                            className="btn btn-teal btn-sm"
                            style={{ fontWeight: '800' }}
                          >
                            Review Submissions
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PEOPLE */}
          {activeTab === 'people' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
              {/* Faculty Section */}
              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '24px 28px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', borderBottom: '2px solid #2563EB', paddingBottom: '10px', marginBottom: '18px' }}>
                  Teachers
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {people.teachers.map((t) => (
                    <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#2563EB', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '14px' }}>
                        {t.full_name?.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          {t.full_name}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748B' }}>
                          {t.email} • {t.subjects || t.department}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Classmates Section */}
              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid #E2E8F0', padding: '24px 28px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #2563EB', paddingBottom: '14px', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                      Classmates
                    </h3>
                    <span style={{ fontSize: '12px', fontWeight: '800', color: '#2563EB', backgroundColor: '#EFF6FF', padding: '4px 10px', borderRadius: '20px' }}>
                      {people.students.length} students enrolled
                    </span>
                  </div>

                  <div style={{ position: 'relative', width: '260px' }}>
                    <Search size={15} color="#94A3B8" style={{ position: 'absolute', left: '10px', top: '10px' }} />
                    <input
                      type="text"
                      placeholder="Search classmate name, roll, reg..."
                      value={peopleSearch}
                      onChange={(e) => setPeopleSearch(e.target.value)}
                      style={{
                        padding: '7px 12px 7px 32px',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12.5px',
                        outline: 'none',
                        width: '100%'
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '14px' }}>
                  {people.students
                    .filter((st) => {
                      if (!peopleSearch) return true;
                      const q = peopleSearch.toLowerCase();
                      return (
                        (st.full_name || '').toLowerCase().includes(q) ||
                        (st.admission_number || '').toLowerCase().includes(q) ||
                        (st.roll_number || '').includes(q) ||
                        (st.email || '').toLowerCase().includes(q)
                      );
                    })
                    .map((st) => (
                      <div key={st.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', borderRadius: '12px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-color)' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(0, 106, 204, 0.15)', color: 'var(--brand-l20)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '13px', flexShrink: 0 }}>
                          {st.roll_number ? String(st.roll_number).padStart(2, '0') : st.full_name?.slice(0, 2).toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', justifyContent: 'space-between' }}>
                            <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {st.full_name}
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--brand-l20)', backgroundColor: 'rgba(0, 106, 204, 0.15)', padding: '1px 6px', borderRadius: '4px', flexShrink: 0 }}>
                              Roll {st.roll_number || '—'}
                            </span>
                          </div>
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px', fontFamily: 'monospace' }}>
                            {st.admission_number}
                          </div>
                          {st.email && (
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {st.email}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. TO-DO MODAL (Google Classroom Signature Feature)                       */}
      {/* ========================================================================= */}
      {isTodoModalOpen && (
        <Modal
          isOpen={isTodoModalOpen}
          onClose={() => setIsTodoModalOpen(false)}
          title="To-Do: Upcoming Work & Tasks"
          size="lg"
        >
          <div>
            <div style={{ display: 'flex', gap: '12px', borderBottom: '2px solid #E2E8F0', marginBottom: '18px' }}>
              <button
                type="button"
                onClick={() => setTodoTab('assigned')}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: todoTab === 'assigned' ? '3px solid #2563EB' : '3px solid transparent',
                  padding: '8px 14px',
                  fontWeight: todoTab === 'assigned' ? '800' : '600',
                  color: todoTab === 'assigned' ? '#2563EB' : '#64748B',
                  cursor: 'pointer',
                  marginBottom: '-2px',
                  fontSize: '14px'
                }}
              >
                Assigned ({allUpcomingAssignments.length})
              </button>
            </div>

            {allUpcomingAssignments.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
                <CheckCircle size={44} color="#16A34A" style={{ margin: '0 auto 12px' }} />
                <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', margin: '0 0 4px 0' }}>All clear!</h4>
                <p style={{ margin: 0, fontSize: '13.5px' }}>You have no pending assignments right now.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '420px', overflowY: 'auto' }}>
                {allUpcomingAssignments.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => {
                      setIsTodoModalOpen(false);
                      handleOpenCourse(task.subject_id, 'classwork', 'ASSIGNMENT');
                    }}
                    style={{
                      padding: '14px 18px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(0, 106, 204, 0.15)';
                      e.currentTarget.style.borderColor = 'var(--brand-d20)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bg-subtle)';
                      e.currentTarget.style.borderColor = 'var(--border-color)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#F8FAFC';
                      e.currentTarget.style.borderColor = '#E2E8F0';
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '800', color: '#2563EB', backgroundColor: '#DBEAFE', padding: '2px 8px', borderRadius: '4px' }}>
                          {task.subject_code}
                        </span>
                        <span style={{ fontSize: '12px', color: '#64748B' }}>{task.subject_name}</span>
                      </div>
                      <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>{task.title}</div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '12px', color: '#DC2626', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> {task.due_date ? task.due_date.split(' ')[0] : 'Upcoming'}
                      </div>
                      <span style={{ fontSize: '12px', color: '#2563EB', fontWeight: '700', marginTop: '4px', display: 'inline-block' }}>
                        Open →
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* ========================================================================= */}
      {/* 5. MODALS (SUBMISSION, CREATE POST, TEACHER REVIEW)                       */}
      {/* ========================================================================= */}

      {/* A. Student Turn-in Modal */}
      {isSubmitOpen && (
        <Modal isOpen={isSubmitOpen} onClose={() => setIsSubmitOpen(false)} title={`Turn In: ${selectedPost?.title}`}>
          {submitSuccess ? (
            <div style={{ textAlign: 'center', padding: '24px' }}>
              <CheckCircle2 size={48} color="#16A34A" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)' }}>Assignment Turned In!</h3>
              <p style={{ color: '#64748B', fontSize: '14px' }}>Your submission has been safely received by the faculty.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmitAssignment}>
              <div style={{ marginBottom: '16px' }}>
                <label className="form-label">Submission Remarks / Notes</label>
                <textarea
                  className="form-control"
                  rows={4}
                  required
                  placeholder="Describe your solution, GitHub repository link, or notes for the professor..."
                  value={submissionForm.submissionText}
                  onChange={(e) => setSubmissionForm({ ...submissionForm, submissionText: e.target.value })}
                />
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label className="form-label">Cloud Attachment Link (Google Drive / GitHub / OneDrive)</label>
                <input
                  type="url"
                  className="form-control"
                  placeholder="https://drive.google.com/file/d/..."
                  value={submissionForm.attachmentUrl}
                  onChange={(e) => setSubmissionForm({ ...submissionForm, attachmentUrl: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsSubmitOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Turn In Work'}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}

      {/* B. Teacher Create Post Modal */}
      {isCreateOpen && (
        <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Publish to Digital Classroom">
          {createSuccess ? (
            <div style={{ textAlign: 'center', padding: '24px' }}>
              <CheckCircle2 size={48} color="#16A34A" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)' }}>{createSuccess}</h3>
            </div>
          ) : (
            <form onSubmit={handleCreatePost}>
              <ErrorMessage message={createError} />

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label className="form-label">Course / Subject *</label>
                <select
                  className="form-control"
                  required
                  value={createForm.subjectId}
                  onChange={(e) => setCreateForm({ ...createForm, subjectId: e.target.value })}
                >
                  <option value="">Select Course</option>
                  {courses.map((c) => (
                    <option key={c.subject_id + (c.section_id || '')} value={c.subject_id}>
                      {c.subject_code} - {c.subject_name} ({c.section_name})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '14px' }}>
                <div>
                  <label className="form-label">Type *</label>
                  <select
                    className="form-control"
                    value={createForm.postType}
                    onChange={(e) => setCreateForm({ ...createForm, postType: e.target.value })}
                  >
                    <option value="MATERIAL">Lecture Material / PDF</option>
                    <option value="ASSIGNMENT">Assignment / Mini Project</option>
                    <option value="ANNOUNCEMENT">Class Announcement</option>
                  </select>
                </div>
                {createForm.postType === 'ASSIGNMENT' && (
                  <div>
                    <label className="form-label">Due Date *</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      required
                      value={createForm.dueDate}
                      onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })}
                    />
                  </div>
                )}
              </div>

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label className="form-label">Title *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  placeholder="e.g. Unit 3 Lecture Notes on Consensus Protocols"
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                />
              </div>

              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label className="form-label">Description / Instructions *</label>
                <textarea
                  className="form-control"
                  rows={4}
                  required
                  placeholder="Provide instructions, reading references, or lab objectives..."
                  value={createForm.content}
                  onChange={(e) => setCreateForm({ ...createForm, content: e.target.value })}
                />
              </div>

              <div className="form-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px', marginBottom: '20px' }}>
                <div>
                  <label className="form-label">Attachment Label</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Unit3_Notes.pdf"
                    value={createForm.attachmentName}
                    onChange={(e) => setCreateForm({ ...createForm, attachmentName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">Attachment URL (Drive / GCS)</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://drive.google.com/..."
                    value={createForm.attachmentUrl}
                    onChange={(e) => setCreateForm({ ...createForm, attachmentUrl: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={createSubmitting}>
                  {createSubmitting ? 'Publishing...' : 'Publish to Class'}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}

      {/* C. Teacher Grade Submissions Modal */}
      {isSubmissionsOpen && (
        <Modal
          isOpen={isSubmissionsOpen}
          onClose={() => setIsSubmissionsOpen(false)}
          title={`Submissions: ${submissionsPost?.title}`}
          size="lg"
        >
          {gradingSuccess && <div style={{ color: '#16A34A', fontWeight: '700', marginBottom: '12px' }}>{gradingSuccess}</div>}

          {loadingSubmissions ? (
            <LoadingSpinner message="Loading student submissions..." />
          ) : submissionsList.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px', color: '#64748B' }}>
              No students have turned in this assignment yet.
            </div>
          ) : (
            <div style={{ maxHeight: '480px', overflowY: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                    <th style={{ padding: '10px 14px' }}>STUDENT</th>
                    <th style={{ padding: '10px 14px' }}>SUBMITTED AT</th>
                    <th style={{ padding: '10px 14px' }}>WORK / LINK</th>
                    <th style={{ padding: '10px 14px', width: '90px' }}>GRADE</th>
                    <th style={{ padding: '10px 14px' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {submissionsList.map((sub) => (
                    <tr key={sub.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{sub.full_name}</div>
                        <div style={{ fontSize: '11px', color: '#64748B' }}>Reg: {sub.admission_number}</div>
                      </td>
                      <td style={{ padding: '12px 14px', color: '#64748B' }}>
                        {sub.submitted_at || 'Recently'}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        {sub.attachment_url ? (
                          <a href={sub.attachment_url} target="_blank" rel="noreferrer" style={{ color: '#2563EB', fontWeight: '700', textDecoration: 'none' }}>
                            View Solution ↗
                          </a>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>{sub.submission_text || '—'}</span>
                        )}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <input
                          type="text"
                          placeholder="e.g. 95"
                          value={gradeInput[sub.id] || ''}
                          onChange={(e) => setGradeInput({ ...gradeInput, [sub.id]: e.target.value })}
                          style={{ width: '70px', padding: '6px', borderRadius: '6px', border: '1px solid #CBD5E1', textAlign: 'center', fontWeight: '700' }}
                        />
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <button
                          type="button"
                          onClick={() => handleGradeSubmission(sub.id)}
                          className="btn btn-teal btn-sm"
                          style={{ padding: '5px 12px', fontSize: '12px', fontWeight: '800' }}
                        >
                          Save
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
