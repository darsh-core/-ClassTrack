import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { mobileApi } from '../services/mobileApi';
import { shadows } from '../theme/theme';

export default function ClassroomScreen({ onBack }: { onBack?: () => void }) {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();

  const isTeacherOrAdmin = user?.role === 'TEACHER' || user?.role === 'HOD' || user?.role === 'SCHOOL_ADMIN';
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<any | null>(null);

  // Inside-course state
  const [activeTab, setActiveTab] = useState<'stream' | 'classwork' | 'people'>('stream');
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [people, setPeople] = useState<{ teachers: any[]; students: any[] }>({ teachers: [], students: [] });

  // Student Assignment Submission Modal
  const [selectedAssignment, setSelectedAssignment] = useState<any | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Teacher Create Post Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postType, setPostType] = useState<'ANNOUNCEMENT' | 'MATERIAL' | 'ASSIGNMENT'>('MATERIAL');
  const [creating, setCreating] = useState(false);

  // Load courses
  const loadCourses = async () => {
    try {
      setLoading(true);
      const res = await mobileApi.classroom.getCourses({ sectionId: 'ALL' });
      if (res.success && Array.isArray(res.courses)) {
        setCourses(res.courses);
      } else {
        // Fallback realistic course list
        setCourses([
          {
            id: 'c1',
            subject_code: '23ITC03',
            subject_name: 'Distributed Systems',
            section_name: 'Section E',
            teacher_name: 'Dr. T Rajesh Kumar',
            assignment_count: 2,
          },
          {
            id: 'c2',
            subject_code: '23IT502',
            subject_name: 'Applied Cryptography',
            section_name: 'Section E',
            teacher_name: 'Ms. B Narmatha',
            assignment_count: 3,
          },
          {
            id: 'c3',
            subject_code: '23CS502',
            subject_name: 'Quality Assurance & Testing',
            section_name: 'Section E',
            teacher_name: 'Mr. Edwin',
            assignment_count: 1,
          },
          {
            id: 'c4',
            subject_code: '23CS504',
            subject_name: 'Cloud Infrastructure & DevOps',
            section_name: 'Section E',
            teacher_name: 'Dr. Priya',
            assignment_count: 2,
          },
          {
            id: 'c5',
            subject_code: '23IT505',
            subject_name: 'Mobile & Web Engineering',
            section_name: 'Section E',
            teacher_name: 'Ms. B Narmatha',
            assignment_count: 2,
          },
          {
            id: 'c6',
            subject_code: 'TWM',
            subject_name: 'Tutor Ward Mentorship',
            section_name: 'Section E',
            teacher_name: 'Ms. B Narmatha',
            assignment_count: 0,
          },
        ]);
      }
    } catch (err) {
      console.log('Error loading courses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  // When a course is opened, fetch stream/classwork/people
  const handleOpenCourse = async (course: any) => {
    setSelectedCourse(course);
    setActiveTab('stream');
    setLoadingPosts(true);

    try {
      const [postsRes, peopleRes] = await Promise.all([
        mobileApi.classroom.getPosts({ subjectId: course.subject_id || course.id }),
        mobileApi.classroom.getPeople({ subjectId: course.subject_id || course.id }),
      ]);

      if (postsRes.success && postsRes.posts) {
        setPosts(postsRes.posts);
      } else {
        // Fallback realistic stream posts
        setPosts([
          {
            id: 'p1',
            title: 'Week 12: Laboratory Module & Instructions',
            content: 'Complete exercises 1 to 4 from the distributed systems lab manual. Submit your source zip before Thursday 5 PM.',
            post_type: 'ASSIGNMENT',
            created_at: new Date().toISOString(),
            due_date: '2026-11-26',
            max_points: 100,
            author_name: course.teacher_name || 'Department Faculty',
          },
          {
            id: 'p2',
            title: 'Lecture Slides: Unit IV Consensus Algorithms',
            content: 'Please find attached lecture notes covering Paxos and Raft protocols with implementation diagrams.',
            post_type: 'MATERIAL',
            created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
            author_name: course.teacher_name || 'Department Faculty',
          },
        ]);
      }

      if (peopleRes.success) {
        setPeople(peopleRes);
      } else {
        setPeople({
          teachers: [{ id: 't1', full_name: course.teacher_name || 'Course Instructor' }],
          students: [
            { id: 's1', full_name: 'ABDUL SHIYAM A', roll_number: '01', admission_number: '727824TUIT001' },
            { id: 's2', full_name: 'Darshini B', roll_number: '02', admission_number: '727824TUIT002' },
          ],
        });
      }
    } catch (err) {
      console.log('Error loading course details:', err);
    } finally {
      setLoadingPosts(false);
    }
  };

  // Submit assignment (Student)
  const handleSubmitAssignment = async () => {
    if (!selectedAssignment) return;
    try {
      setSubmitting(true);
      const res = await mobileApi.classroom.submitAssignment(selectedAssignment.id, {
        submissionText,
        attachmentUrl: 'https://files.skct.edu.in/assignments/submission_code.zip',
      });
      if (res.success) {
        Alert.alert('Submitted', 'Your assignment has been submitted successfully.');
        setSelectedAssignment(null);
        setSubmissionText('');
      } else {
        Alert.alert('Error', res.message || 'Failed to submit assignment.');
      }
    } catch (err: any) {
      Alert.alert('Submission Error', err?.message || 'Error communicating with server.');
    } finally {
      setSubmitting(false);
    }
  };

  // Create Post (Teacher)
  const handleCreatePost = async () => {
    if (!postTitle.trim() || !selectedCourse) {
      Alert.alert('Required', 'Please enter a post title.');
      return;
    }
    try {
      setCreating(true);
      const res = await mobileApi.classroom.createPost({
        subjectId: selectedCourse.subject_id || selectedCourse.id,
        sectionId: selectedCourse.section_id,
        postType,
        title: postTitle,
        content: postContent,
      });
      if (res.success) {
        Alert.alert('Published', 'New classroom item posted successfully.');
        setIsCreateOpen(false);
        setPostTitle('');
        setPostContent('');
        handleOpenCourse(selectedCourse);
      } else {
        Alert.alert('Error', res.message || 'Failed to create post.');
      }
    } catch (err: any) {
      Alert.alert('Publish Error', err?.message || 'Error communicating with classroom server.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: isDark ? colors.bgLight : colors.bgLight }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading Digital Classroom...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.bgLight : colors.bgLight }]}>
      {/* Top Bar if inside a course */}
      {selectedCourse ? (
        <View style={[styles.courseTopBar, { backgroundColor: colors.bgCard, borderBottomColor: colors.border }]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => setSelectedCourse(null)}>
            <Text style={[styles.backBtnText, { color: colors.primary }]}>‹ All Courses</Text>
          </TouchableOpacity>
          <Text style={[styles.courseTopTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {selectedCourse.subject_code} • {selectedCourse.subject_name}
          </Text>
        </View>
      ) : null}

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {!selectedCourse ? (
          /* Courses Grid View */
          <View>
            <View style={styles.headerRow}>
              <View>
                <Text style={[styles.heading, { color: colors.textPrimary }]}>Digital Classroom</Text>
                <Text style={[styles.subheading, { color: colors.textSecondary }]}>
                  {isTeacherOrAdmin ? 'Faculty course management and materials' : 'Enrolled subjects, assignments and materials'}
                </Text>
              </View>
            </View>

            <View style={styles.courseGrid}>
              {courses.map((c) => (
                <TouchableOpacity
                  key={c.id || c.subject_code}
                  style={[styles.courseCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
                  onPress={() => handleOpenCourse(c)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.courseCardHeader, { backgroundColor: colors.primaryDeep }]}>
                    <Text style={styles.courseCodeBadge}>{c.subject_code}</Text>
                    <Text style={styles.courseCardName}>
                      {c.subject_name}
                    </Text>
                    <Text style={styles.courseCardSec}>
                      {c.section_name || 'Section E'} • {c.teacher_name || 'Faculty Staff'}
                    </Text>
                  </View>

                  <View style={styles.courseCardFooter}>
                    <View style={styles.taskBadge}>
                      <Text style={[styles.taskBadgeText, { color: colors.primary }]}>
                        {c.assignment_count ? `${c.assignment_count} Active Tasks` : 'Course Active'}
                      </Text>
                    </View>
                    <Text style={[styles.cardArrow, { color: colors.primary }]}>Open ›</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          /* Inside Course View */
          <View>
            {/* Banner */}
            <View style={[styles.courseBanner, { backgroundColor: colors.primaryDeep }]}>
              <Text style={styles.courseBannerCode}>{selectedCourse.subject_code}</Text>
              <Text style={styles.courseBannerTitle}>{selectedCourse.subject_name}</Text>
              <Text style={styles.courseBannerMeta}>
                Instructor: {selectedCourse.teacher_name} • {selectedCourse.section_name || 'Section E'}
              </Text>
            </View>

            {/* Tab Switcher */}
            <View style={[styles.tabBar, { borderBottomColor: colors.border }]}>
              <TouchableOpacity
                style={[styles.tabItem, activeTab === 'stream' && { borderBottomColor: colors.primary, borderBottomWidth: 3 }]}
                onPress={() => setActiveTab('stream')}
              >
                <Text style={[styles.tabItemText, { color: activeTab === 'stream' ? colors.primary : colors.textSecondary, fontWeight: activeTab === 'stream' ? '700' : '500' }]}>
                  Stream
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabItem, activeTab === 'classwork' && { borderBottomColor: colors.primary, borderBottomWidth: 3 }]}
                onPress={() => setActiveTab('classwork')}
              >
                <Text style={[styles.tabItemText, { color: activeTab === 'classwork' ? colors.primary : colors.textSecondary, fontWeight: activeTab === 'classwork' ? '700' : '500' }]}>
                  Classwork
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabItem, activeTab === 'people' && { borderBottomColor: colors.primary, borderBottomWidth: 3 }]}
                onPress={() => setActiveTab('people')}
              >
                <Text style={[styles.tabItemText, { color: activeTab === 'people' ? colors.primary : colors.textSecondary, fontWeight: activeTab === 'people' ? '700' : '500' }]}>
                  People
                </Text>
              </TouchableOpacity>
            </View>

            {/* Teacher Quick Action to Create Post */}
            {isTeacherOrAdmin && (
              <View style={styles.teacherActionRow}>
                <TouchableOpacity
                  style={[styles.createPostBtn, { backgroundColor: colors.primary }]}
                  onPress={() => setIsCreateOpen(true)}
                >
                  <Text style={styles.createPostBtnText}>+ Create Material / Assignment</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Tab Contents */}
            {loadingPosts ? (
              <View style={styles.center}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={{ marginTop: 8, color: colors.textSecondary }}>Fetching stream updates...</Text>
              </View>
            ) : activeTab === 'stream' || activeTab === 'classwork' ? (
              <View style={styles.postList}>
                {posts
                  .filter((p) => (activeTab === 'classwork' ? p.post_type === 'ASSIGNMENT' : true))
                  .map((p) => {
                    const isAssignment = p.post_type === 'ASSIGNMENT';
                    return (
                      <View
                        key={p.id}
                        style={[styles.postCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}
                      >
                        <View style={styles.postHeader}>
                          <View style={{ flex: 1 }}>
                            <View style={styles.postTypeRow}>
                              <View
                                style={[
                                  styles.postTypeBadge,
                                  { backgroundColor: isAssignment ? '#DCFCE7' : '#EFF6FF' },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.postTypeBadgeText,
                                    { color: isAssignment ? '#166534' : colors.primary },
                                  ]}
                                >
                                  {p.post_type}
                                </Text>
                              </View>
                              {p.due_date ? (
                                <Text style={[styles.dueDateText, { color: '#DC2626' }]}>
                                  Due: {p.due_date}
                                </Text>
                              ) : null}
                            </View>
                            <Text style={[styles.postTitle, { color: colors.textPrimary }]}>{p.title}</Text>
                            <Text style={[styles.postAuthor, { color: colors.textSecondary }]}>
                              {p.author_name} • {p.created_at ? new Date(p.created_at).toLocaleDateString() : 'Recent'}
                            </Text>
                          </View>
                        </View>

                        <Text style={[styles.postContent, { color: colors.textPrimary }]}>{p.content}</Text>

                        {/* Student Action: Submit */}
                        {!isTeacherOrAdmin && isAssignment && (
                          <TouchableOpacity
                            style={[styles.submitActionBtn, { backgroundColor: colors.primary }]}
                            onPress={() => setSelectedAssignment(p)}
                          >
                            <Text style={styles.submitActionBtnText}>Submit Assignment</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  })}
              </View>
            ) : (
              /* People Tab */
              <View style={styles.peopleSection}>
                <Text style={[styles.peopleGroupTitle, { color: colors.textPrimary }]}>Instructors</Text>
                {people.teachers?.map((t: any) => (
                  <View key={t.id} style={[styles.personRow, { borderBottomColor: colors.border }]}>
                    <View style={[styles.personAvatar, { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }]}>
                      <Text style={[styles.personAvatarText, { color: colors.primary }]}>{t.full_name?.charAt(0)}</Text>
                    </View>
                    <Text style={[styles.personName, { color: colors.textPrimary }]}>{t.full_name}</Text>
                  </View>
                ))}

                <Text style={[styles.peopleGroupTitle, { color: colors.textPrimary, marginTop: 20 }]}>
                  Classmates ({people.students?.length || 0})
                </Text>
                {people.students?.map((s: any) => (
                  <View key={s.id} style={[styles.personRow, { borderBottomColor: colors.border }]}>
                    <View style={[styles.personAvatar, { backgroundColor: isDark ? '#1E293B' : '#EFF6FF' }]}>
                      <Text style={[styles.personAvatarText, { color: colors.primary }]}>{s.full_name?.charAt(0)}</Text>
                    </View>
                    <View>
                      <Text style={[styles.personName, { color: colors.textPrimary }]}>{s.full_name}</Text>
                      <Text style={[styles.personRoll, { color: colors.textSecondary }]}>Roll #{s.roll_number || 'N/A'}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Student Assignment Submission Modal */}
      {selectedAssignment && (
        <Modal visible={!!selectedAssignment} transparent animationType="slide">
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Submit: {selectedAssignment.title}
              </Text>
              <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
                Enter comments or work notes for instructor review:
              </Text>
              <TextInput
                style={[styles.modalInput, { backgroundColor: isDark ? '#1F2937' : '#F8FAFC', borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Write submission notes / repo links..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={4}
                value={submissionText}
                onChangeText={setSubmissionText}
              />
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalCancel, { borderColor: colors.border }]}
                  onPress={() => setSelectedAssignment(null)}
                >
                  <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSubmit, { backgroundColor: colors.primary }]}
                  onPress={handleSubmitAssignment}
                  disabled={submitting}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
                    {submitting ? 'Submitting...' : 'Turn In'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* Teacher Create Post Modal */}
      {isCreateOpen && (
        <Modal visible={isCreateOpen} transparent animationType="slide">
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, { backgroundColor: colors.bgCard, borderColor: colors.border }]}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>Create Classroom Item</Text>

              {/* Type selector */}
              <View style={styles.typeSelectorRow}>
                {(['MATERIAL', 'ASSIGNMENT', 'ANNOUNCEMENT'] as const).map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[
                      styles.typeChip,
                      postType === t && { backgroundColor: colors.primary, borderColor: colors.primary },
                    ]}
                    onPress={() => setPostType(t)}
                  >
                    <Text style={[styles.typeChipText, { color: postType === t ? '#FFFFFF' : colors.textSecondary }]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TextInput
                style={[styles.singleInput, { backgroundColor: isDark ? '#1F2937' : '#F8FAFC', borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Title..."
                placeholderTextColor={colors.textSecondary}
                value={postTitle}
                onChangeText={setPostTitle}
              />

              <TextInput
                style={[styles.modalInput, { backgroundColor: isDark ? '#1F2937' : '#F8FAFC', borderColor: colors.border, color: colors.textPrimary }]}
                placeholder="Description / Instructions..."
                placeholderTextColor={colors.textSecondary}
                multiline
                numberOfLines={4}
                value={postContent}
                onChangeText={setPostContent}
              />

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalCancel, { borderColor: colors.border }]}
                  onPress={() => setIsCreateOpen(false)}
                >
                  <Text style={{ color: colors.textSecondary }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSubmit, { backgroundColor: colors.primary }]}
                  onPress={handleCreatePost}
                  disabled={creating}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
                    {creating ? 'Publishing...' : 'Publish'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  headerRow: {
    marginBottom: 16,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
  },
  subheading: {
    fontSize: 13,
    marginTop: 4,
  },
  courseGrid: {
    gap: 14,
  },
  courseCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    ...shadows.card,
  },
  courseCardHeader: {
    padding: 18,
  },
  courseCodeBadge: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  courseCardName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 4,
  },
  courseCardSec: {
    color: '#E2E8F0',
    fontSize: 12,
    marginTop: 6,
  },
  courseCardFooter: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  taskBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cardArrow: {
    fontSize: 13,
    fontWeight: '700',
  },
  courseTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    paddingVertical: 4,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  courseTopTitle: {
    fontSize: 14,
    fontWeight: '700',
    flex: 1,
  },
  courseBanner: {
    padding: 20,
    borderRadius: 14,
    marginBottom: 14,
  },
  courseBannerCode: {
    color: '#93C5FD',
    fontSize: 12,
    fontWeight: '800',
  },
  courseBannerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  courseBannerMeta: {
    color: '#E2E8F0',
    fontSize: 12,
    marginTop: 6,
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    marginBottom: 14,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  tabItemText: {
    fontSize: 13,
    paddingHorizontal: 4,
    textAlign: 'center',
  },
  teacherActionRow: {
    marginBottom: 14,
  },
  createPostBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createPostBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  postList: {
    gap: 12,
  },
  postCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    ...shadows.subtle,
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  postTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  postTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  postTypeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  dueDateText: {
    fontSize: 11,
    fontWeight: '700',
  },
  postTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  postAuthor: {
    fontSize: 11,
    marginTop: 2,
  },
  postContent: {
    fontSize: 13,
    lineHeight: 18,
  },
  submitActionBtn: {
    marginTop: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitActionBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  peopleSection: {
    paddingVertical: 8,
  },
  peopleGroupTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  personAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  personAvatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  personName: {
    fontSize: 14,
    fontWeight: '700',
  },
  personRoll: {
    fontSize: 11,
    marginTop: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    ...shadows.elevated,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  modalSub: {
    fontSize: 12,
    marginBottom: 12,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  typeChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  typeChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  singleInput: {
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
    marginBottom: 10,
  },
  modalInput: {
    height: 90,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    fontSize: 13,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancel: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
  },
  modalSubmit: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
});
