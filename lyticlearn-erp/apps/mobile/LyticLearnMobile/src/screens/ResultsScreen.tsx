import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
  Share,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

interface ResultsScreenProps {
  onBack?: () => void;
}

export default function ResultsScreen({ onBack }: ResultsScreenProps) {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';

  // State & DB Data
  const [sectionsList, setSectionsList] = useState<any[]>([]);
  const [examsList, setExamsList] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [classDropdownOpen, setClassDropdownOpen] = useState(false);
  const [examDropdownOpen, setExamDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [classResults, setClassResults] = useState<any[]>([]);
  const [resultSubjects, setResultSubjects] = useState<any[]>([]);
  const [sectionInfo, setSectionInfo] = useState<any>(null);
  const [accessRestrictedMsg, setAccessRestrictedMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const classOptions = [
    ...sectionsList.map((s) => ({
      id: s.id,
      label: `${s.class_name || ''} • ${s.section_name || ''}`,
      shortLabel: s.section_name || 'Section',
    })),
  ];

  const examOptions = [
    { id: '', label: 'All Examinations', shortLabel: 'All Exams' },
    ...examsList.map((e) => ({
      id: e.id,
      label: e.exam_name,
      shortLabel: e.exam_name,
    })),
  ];

  const selectedClass = classOptions.find((c) => c.id === selectedClassId) || classOptions[0] || { id: '', label: 'Default Section', shortLabel: 'Section' };
  const selectedExam = examOptions.find((e) => e.id === selectedExamId) || examOptions[0];

  // Student specific state
  const [studentResults, setStudentResults] = useState<any>(null);

  useEffect(() => {
    if (isStudent) {
      loadStudentResults();
    } else {
      loadStaffFilters();
    }
  }, [isStudent]);

  useEffect(() => {
    if (!isStudent) {
      loadClassResults();
    }
  }, [isStudent, selectedClassId, selectedExamId]);

  const loadStudentResults = async () => {
    try {
      setLoading(true);
      const res = await mobileApi.examinations.getMyResults();
      if (res?.success) {
        setStudentResults(res);
      } else {
        setStudentResults(null);
      }
    } catch (err) {
      console.error('Error fetching student results:', err);
      setStudentResults(null);
    } finally {
      setLoading(false);
    }
  };

  const loadStaffFilters = async () => {
    try {
      const [secRes, exRes] = await Promise.all([
        mobileApi.academics.getSections().catch(() => ({ sections: [] })),
        mobileApi.examinations.getExams().catch(() => ({ exams: [] })),
      ]);
      const secs = secRes?.sections || [];
      setSectionsList(secs);
      if (secs.length > 0 && !selectedClassId) {
        const pref = user?.teacher?.tutoredSectionId
          ? secs.find((s: any) => s.id === user.teacher?.tutoredSectionId) || secs[0]
          : secs[0];
        setSelectedClassId(pref.id);
      }
      setExamsList(exRes?.exams || []);
    } catch (err) {
      console.error('Error fetching filter metadata:', err);
    }
  };

  const loadClassResults = async () => {
    try {
      setLoading(true);
      setAccessRestrictedMsg('');
      const params: Record<string, any> = {};
      if (selectedClassId) params.sectionId = selectedClassId;
      if (selectedExamId) params.examId = selectedExamId;
      const res = await mobileApi.examinations.getClassResults(params);
      if (res?.success) {
        setClassResults(res.results || []);
        setResultSubjects(res.subjects || []);
        setSectionInfo(res.section || null);
      } else {
        setAccessRestrictedMsg(res?.message || 'Unable to load class results.');
        setClassResults([]);
      }
    } catch (err: any) {
      setAccessRestrictedMsg(err?.message || 'Class results unavailable.');
      setClassResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter results by search
  const filteredStudents = useMemo(() => {
    return classResults.filter((s, idx) => {
      if (search.trim()) {
        const q = search.toLowerCase();
        const nameMatch = (s.full_name || '').toLowerCase().includes(q);
        const admMatch = (s.admission_number || '').toLowerCase().includes(q);
        const rollMatch = String(s.roll_number || idx + 1).includes(q);
        return nameMatch || admMatch || rollMatch;
      }
      return true;
    });
  }, [classResults, search]);

  // Export CSV
  const handleExportCSV = async () => {
    try {
      const headers = [
        'Roll No',
        'Register No',
        'Student Name',
        ...resultSubjects.map((sub) => `${sub.subject_code} (${sub.subject_name})`),
        'GPA',
        'Grade',
        'Result',
      ];

      const rows = filteredStudents.map((s) => [
        s.roll_number || '—',
        s.admission_number || '—',
        `"${s.full_name || 'Student'}"`,
        ...resultSubjects.map((sub) => (s.marks && s.marks[sub.subject_code] !== undefined ? s.marks[sub.subject_code] : '')),
        s.gpa ?? '',
        `"${s.grade || ''}"`,
        s.result || 'PENDING',
      ].join(','));

      const csvString = `${headers.join(',')}\n${rows.join('\n')}`;

      await Share.share({
        title: `Department_GradeSheet_${selectedExam.shortLabel}.csv`,
        message: csvString,
      });
    } catch (err: any) {
      Alert.alert('Export Notice', err?.message || 'Unable to export CSV.');
    }
  };

  // ==========================================
  // RENDER STUDENT VIEW (GRADE REPORT CARD)
  // ==========================================
  if (isStudent) {
    if (loading) {
      return (
        <View style={[styles.container, styles.loadingBox, { backgroundColor: themeColors.bgLight }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>Loading examination results...</Text>
        </View>
      );
    }

    const studentInfo = studentResults?.student || {};
    const examsArr = studentResults?.results || [];
    const activeExam = examsArr[0] || null;
    const subjects = activeExam?.courses || [];

    return (
      <ScrollView
        style={[styles.container, { backgroundColor: themeColors.bgLight }]}
        contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
      >
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={styles.instBanner}>{user?.institute?.name || 'INSTITUTION'}</Text>
          <Text style={[styles.docTitle, { color: themeColors.textPrimary }]}>GRADE CARD / OFFICIAL MARKSHEET</Text>
          <Text style={styles.termTag}>{activeExam?.examName || 'Examination Statement'}</Text>

          <View style={[styles.divider, { backgroundColor: themeColors.border }]} />

          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: themeColors.textSecondary }]}>Candidate Name:</Text>
            <Text style={[styles.metaValue, { color: themeColors.textPrimary }]}>{studentInfo?.full_name || user?.fullName || '—'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: themeColors.textSecondary }]}>Register No:</Text>
            <Text style={[styles.metaValue, { color: colors.primary }]}>{studentInfo?.admission_number || '—'}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={[styles.metaLabel, { color: themeColors.textSecondary }]}>Class & Section:</Text>
            <Text style={[styles.metaValue, { color: themeColors.textPrimary }]}>{[studentInfo?.class_name, studentInfo?.section_name].filter(Boolean).join(' • ') || '—'}</Text>
          </View>
        </View>

        {!activeExam ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyTitle, { color: themeColors.textPrimary }]}>No Results Published</Text>
            <Text style={[styles.emptySub, { color: themeColors.textSecondary }]}>
              No examination marks recorded in database for your register number yet.
            </Text>
          </View>
        ) : (
          <>
            <Text style={[styles.sectionHeading, { color: themeColors.textPrimary }]}>Enrolled Courses & Grade Points</Text>
            <View style={styles.subjectList}>
              {subjects.map((sub: any, i: number) => (
                <View key={sub.subjectCode || i} style={[styles.subCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                  <View style={styles.subTop}>
                    <View style={styles.codePill}>
                      <Text style={styles.codeText}>{sub.subjectCode}</Text>
                    </View>
                    <View style={[styles.gradePill, { backgroundColor: sub.grade === 'O' ? 'rgba(22, 163, 74, 0.15)' : 'rgba(0, 106, 204, 0.15)' }]}>
                      <Text style={[styles.gradePillText, { color: sub.grade === 'O' ? '#16A34A' : colors.primary }]}>
                        {sub.marksObtained}/{sub.maxMarks} • Grade {sub.grade}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.subName, { color: themeColors.textPrimary }]}>{sub.subjectName}</Text>
                  <View style={styles.subBottom}>
                    <Text style={[styles.creditText, { color: themeColors.textSecondary }]}>{sub.credit} Credits • GP {sub.gradePoint}</Text>
                    <Text style={[styles.passText, sub.result !== 'PASS' && { color: '#DC2626' }]}>{sub.result}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={[styles.gpaCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={styles.gpaBlock}>
                <Text style={[styles.gpaLabel, { color: themeColors.textSecondary }]}>Total Marks</Text>
                <Text style={[styles.gpaVal, { color: '#16A34A' }]}>{activeExam.totalObtained} / {activeExam.totalMax}</Text>
              </View>
              <View style={styles.gpaBlock}>
                <Text style={[styles.gpaLabel, { color: themeColors.textSecondary }]}>Semester SGPA</Text>
                <Text style={[styles.gpaVal, { color: colors.primary }]}>{activeExam.gpa}</Text>
              </View>
              <View style={styles.gpaBlock}>
                <Text style={[styles.gpaLabel, { color: themeColors.textSecondary }]}>Status</Text>
                <Text style={[styles.gpaVal, { color: activeExam.overallResult === 'PASS' ? '#16A34A' : '#DC2626' }]}>{activeExam.overallResult}</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>
    );
  }

  // ==========================================
  // RENDER FACULTY VIEW (ALL STUDENTS GRADE SHEET)
  // ==========================================
  return (
    <View style={[styles.container, { backgroundColor: themeColors.bgLight }]}>
      {/* Top Banner */}
      <View style={[styles.headerStrip, { backgroundColor: themeColors.bgCard, borderBottomColor: themeColors.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.pageTitle, { color: themeColors.textPrimary }]}>Examination Results</Text>
          <Text style={[styles.pageSub, { color: themeColors.textSecondary }]}>
            Department Academic Grade Sheet • {filteredStudents.length} Students
          </Text>
        </View>

        {/* 1-Click Export CSV */}
        <TouchableOpacity
          style={styles.exportBtn}
          onPress={handleExportCSV}
          activeOpacity={0.8}
        >
          <Text style={styles.exportBtnText}>Export CSV</Text>
        </TouchableOpacity>
      </View>

      {/* Two Filter Dropdowns */}
      <View style={styles.filterRow}>
        {/* Filter 1: Class & Section */}
        <TouchableOpacity
          style={[styles.dropdownTrigger, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}
          onPress={() => setClassDropdownOpen(true)}
          activeOpacity={0.8}
        >
          <Text style={[styles.dropdownLabel, { color: themeColors.textSecondary }]}>Class / Section</Text>
          <View style={styles.triggerValueRow}>
            <Text style={[styles.triggerText, { color: themeColors.textPrimary }]} numberOfLines={1}>
              {selectedClass.shortLabel}
            </Text>
            <Text style={[styles.dropdownArrow, { color: colors.primary }]}>▼</Text>
          </View>
        </TouchableOpacity>

        {/* Filter 2: Exam */}
        <TouchableOpacity
          style={[styles.dropdownTrigger, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}
          onPress={() => setExamDropdownOpen(true)}
          activeOpacity={0.8}
        >
          <Text style={[styles.dropdownLabel, { color: themeColors.textSecondary }]}>Examination</Text>
          <View style={styles.triggerValueRow}>
            <Text style={[styles.triggerText, { color: themeColors.textPrimary }]} numberOfLines={1}>
              {selectedExam.shortLabel}
            </Text>
            <Text style={[styles.dropdownArrow, { color: colors.primary }]}>▼</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Functional Real-Time Search Bar */}
      <View style={styles.searchWrapper}>
        <View style={[styles.searchBox, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={[styles.searchIcon, { color: themeColors.textMuted }]}>Search:</Text>
          <TextInput
            style={[styles.searchInput, { color: themeColors.textPrimary }]}
            placeholder="Search student by name, reg no (727824TUIT...), or roll..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearIcon}>X</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Active Filter Indicators */}
      <View style={styles.resultsInfoRow}>
        <Text style={[styles.resultsCountText, { color: themeColors.textSecondary }]}>
          Showing <Text style={{ fontWeight: '800', color: colors.primary }}>{filteredStudents.length}</Text> students • {selectedClass.label}
        </Text>
      </View>

      {/* Results List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>
            Loading examination results from database...
          </Text>
        </View>
      ) : accessRestrictedMsg ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyTitle, { color: themeColors.textPrimary }]}>Restricted Access</Text>
          <Text style={[styles.emptySub, { color: themeColors.textSecondary }]}>
            {accessRestrictedMsg}
          </Text>
        </View>
      ) : filteredStudents.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyIcon, { fontSize: 16, fontWeight: "800", color: themeColors.primary }]}>[Results]</Text>
          <Text style={[styles.emptyTitle, { color: themeColors.textPrimary }]}>No student results found</Text>
          <Text style={[styles.emptySub, { color: themeColors.textSecondary }]}>
            No marks recorded in database for the selected class or examination.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredStudents}
          keyExtractor={(item, index) => item.id || String(index)}
          contentContainerStyle={[styles.listContainer, { paddingBottom: 110 }]}
          renderItem={({ item, index }) => {
            const roll = item.roll_number || String(index + 1).padStart(2, '0');
            const reg = item.admission_number || '—';

            return (
              <View style={[styles.studentCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                {/* Header: Roll, Reg, Name */}
                <View style={styles.cardHeader}>
                  <View style={styles.rollBadge}>
                    <Text style={styles.rollText}>#{roll}</Text>
                  </View>

                  <View style={{ flex: 1, marginHorizontal: 8 }}>
                    <Text style={[styles.studentNameText, { color: themeColors.textPrimary }]} numberOfLines={1}>
                      {item.full_name}
                    </Text>
                    <Text style={styles.regNoText}>{reg}{sectionInfo?.section_name ? ` • ${sectionInfo.section_name}` : ''}</Text>
                  </View>

                  <View style={styles.gpaPill}>
                    <Text style={styles.gpaPillVal}>{item.gpa !== null && item.gpa !== undefined ? item.gpa : '—'}</Text>
                    <Text style={styles.gpaPillLabel}>GPA</Text>
                  </View>
                </View>

                {/* Subject Scores Matrix Chips */}
                <View style={[styles.scoresGrid, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC' }]}>
                  {resultSubjects.length === 0 ? (
                    <Text style={[styles.scoreCode, { color: themeColors.textMuted }]}>No subject marks recorded in database.</Text>
                  ) : resultSubjects.map((sub) => (
                    <View key={sub.subject_code} style={styles.scoreItem}>
                      <Text style={[styles.scoreCode, { color: themeColors.textSecondary }]}>{sub.subject_code}</Text>
                      <Text style={[styles.scoreMark, { color: themeColors.textPrimary }]}>
                        {item.marks && item.marks[sub.subject_code] !== undefined ? item.marks[sub.subject_code] : '—'}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Footer: Grade Classification & Pass */}
                <View style={styles.cardFooter}>
                  <View style={styles.distinctionBadge}>
                    <Text style={styles.distinctionText}>{item.grade || 'Not Graded'}</Text>
                  </View>
                  <View style={[styles.passBadge, item.result !== 'PASS' && { backgroundColor: '#FEF2F2' }]}>
                    <Text style={[styles.passBadgeText, item.result !== 'PASS' && { color: '#DC2626' }]}>{item.result || 'PENDING'}</Text>
                  </View>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* MODAL 1: Class Dropdown Modal */}
      <Modal visible={classDropdownOpen} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setClassDropdownOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Choose Class / Section</Text>
                  <TouchableOpacity onPress={() => setClassDropdownOpen(false)}>
                    <Text style={styles.modalClose}>X</Text>
                  </TouchableOpacity>
                </View>

                {classOptions.map((opt) => {
                  const isSelected = selectedClass.id === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.modalOption,
                        { borderBottomColor: themeColors.border },
                        isSelected && { backgroundColor: isDark ? 'rgba(0, 133, 255, 0.15)' : 'rgba(0, 106, 204, 0.08)' },
                      ]}
                      onPress={() => {
                        setSelectedClassId(opt.id);
                        setClassDropdownOpen(false);
                      }}
                    >
                      <Text style={[styles.modalOptionText, { color: isSelected ? colors.primary : themeColors.textPrimary, fontWeight: isSelected ? '800' : '600' }]}>
                        {opt.label}
                      </Text>
                      {isSelected ? <Text style={styles.checkIcon}>[Selected]</Text> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* MODAL 2: Exam Dropdown Modal */}
      <Modal visible={examDropdownOpen} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setExamDropdownOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Choose Examination Term</Text>
                  <TouchableOpacity onPress={() => setExamDropdownOpen(false)}>
                    <Text style={styles.modalClose}>X</Text>
                  </TouchableOpacity>
                </View>

                {examOptions.map((opt) => {
                  const isSelected = selectedExam.id === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.modalOption,
                        { borderBottomColor: themeColors.border },
                        isSelected && { backgroundColor: isDark ? 'rgba(0, 133, 255, 0.15)' : 'rgba(0, 106, 204, 0.08)' },
                      ]}
                      onPress={() => {
                        setSelectedExamId(opt.id);
                        setExamDropdownOpen(false);
                      }}
                    >
                      <Text style={[styles.modalOptionText, { color: isSelected ? colors.primary : themeColors.textPrimary, fontWeight: isSelected ? '800' : '600' }]}>
                        {opt.label}
                      </Text>
                      {isSelected ? <Text style={styles.checkIcon}>[Selected]</Text> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  headerStrip: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pageSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  exportBtn: {
    backgroundColor: 'rgba(22, 163, 74, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(22, 163, 74, 0.35)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  exportBtnText: {
    color: '#16A34A',
    fontWeight: '800',
    fontSize: 12,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 10,
  },
  dropdownTrigger: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  dropdownLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  triggerValueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  triggerText: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  dropdownArrow: {
    fontSize: 10,
    marginLeft: 4,
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  clearIcon: {
    fontSize: 14,
    color: '#94A3B8',
    paddingHorizontal: 4,
  },
  resultsInfoRow: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  resultsCountText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 4,
    gap: 12,
  },
  studentCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    ...shadows.subtle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  rollBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 133, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 13,
  },
  studentNameText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  regNoText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#2563EB',
    marginTop: 1,
  },
  gpaPill: {
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.3)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  gpaPillVal: {
    color: '#16A34A',
    fontWeight: '900',
    fontSize: 14,
  },
  gpaPillLabel: {
    color: '#16A34A',
    fontWeight: '700',
    fontSize: 9,
    textTransform: 'uppercase',
  },
  scoresGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    marginVertical: 4,
  },
  scoreItem: {
    alignItems: 'center',
  },
  scoreCode: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  scoreMark: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  distinctionBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  distinctionText: {
    color: '#8B5CF6',
    fontWeight: '800',
    fontSize: 11,
  },
  passBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  passBadgeText: {
    color: '#166534',
    fontWeight: '800',
    fontSize: 11,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalClose: {
    fontSize: 16,
    fontWeight: '800',
    color: '#64748B',
    padding: 4,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  modalOptionText: {
    fontSize: 14,
  },
  checkIcon: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 16,
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    padding: 40,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 36,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 10,
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  // Student view styles
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
    ...shadows.card,
  },
  instBanner: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1,
    textAlign: 'center',
  },
  instSub: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 2,
  },
  docTitle: {
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 8,
    textTransform: 'uppercase',
  },
  termTag: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    textAlign: 'center',
    marginTop: 2,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '800',
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 10,
  },
  subjectList: {
    gap: 10,
    marginBottom: 16,
  },
  subCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    ...shadows.subtle,
  },
  subTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  codePill: {
    backgroundColor: 'rgba(0, 133, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  codeText: {
    color: colors.primary,
    fontSize: 11.5,
    fontWeight: '800',
  },
  gradePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  gradePillText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  subName: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  subBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    alignItems: 'center',
  },
  creditText: {
    fontSize: 11,
    fontWeight: '600',
  },
  passText: {
    color: '#16A34A',
    fontWeight: '800',
    fontSize: 11.5,
  },
  gpaCard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    ...shadows.subtle,
  },
  gpaBlock: {
    alignItems: 'center',
  },
  gpaLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  gpaVal: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
});
