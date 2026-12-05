import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Modal,
  TouchableWithoutFeedback,
  Share,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

interface ExaminationsScreenProps {
  onBack?: () => void;
}

export default function ExaminationsScreen({ onBack }: ExaminationsScreenProps) {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();

  // ==========================================
  // 1. THREE DROPDOWN FILTER OPTIONS
  // ==========================================

  // Filter 1: Exam / Component Options
  const examComponentOptions = [
    { label: 'Continuous Internal Assessment - 1 (CIA-1)', shortLabel: 'CIA-1', value: 'CIA_1', maxMarks: 100, passMarks: 40 },
    { label: 'Continuous Internal Assessment - 2 (CIA-2)', shortLabel: 'CIA-2', value: 'CIA_2', maxMarks: 100, passMarks: 40 },
    { label: 'Continuous Internal Assessment - 3 (CIA-3)', shortLabel: 'CIA-3', value: 'CIA_3', maxMarks: 100, passMarks: 40 },
    { label: 'Autonomous Model Examination', shortLabel: 'Model Exam', value: 'MODEL_EXAM', maxMarks: 100, passMarks: 40 },
    { label: 'Components (Quiz / Assignment)', shortLabel: 'Components', value: 'COMPONENTS', maxMarks: 20, passMarks: 10 },
    { label: 'Practical / Lab Viva Voce', shortLabel: 'Practical / Viva', value: 'VIVA', maxMarks: 50, passMarks: 25 },
    { label: 'Autonomous End Semester', shortLabel: 'End Semester', value: 'END_SEM', maxMarks: 100, passMarks: 45 },
    { label: 'Autonomous CIA Mark Matrix (20M Weightage)', shortLabel: 'CIA Matrix (20M)', value: 'CIA_MATRIX', maxMarks: 20, passMarks: 10 },
  ];

  // Active Filter Selections & DB Data
  const [selectedExamComponent, setSelectedExamComponent] = useState('CIA_1');
  const [examsList, setExamsList] = useState<any[]>([]);
  const [sectionsList, setSectionsList] = useState<any[]>([]);
  const [examSubjects, setExamSubjects] = useState<any[]>([]);
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');

  const sectionOptions = sectionsList.map((sec) => ({
    id: sec.id,
    label: `${sec.class_name || ''} • ${sec.section_name || ''}`,
    shortLabel: `${sec.class_name || ''} - ${sec.section_name || ''}`,
    tutor: sec.class_teacher_name || 'Not Assigned',
  }));

  // Build unique subjects from exam_subjects (filtered by section if applicable)
  const subjectOptions = React.useMemo(() => {
    const filtered = selectedSection
      ? examSubjects.filter((es) => es.section_id === selectedSection)
      : examSubjects;
    const list = filtered.length > 0 ? filtered : examSubjects;
    const seen = new Set<string>();
    const opts: any[] = [];
    for (const es of list) {
      if (seen.has(es.subject_code)) continue;
      seen.add(es.subject_code);
      opts.push({
        examSubjectId: es.id,
        code: es.subject_code,
        name: es.subject_name,
        shortName: es.subject_name,
        label: `${es.subject_code} • ${es.subject_name}`,
      });
    }
    return opts;
  }, [examSubjects, selectedSection]);

  // Dropdown Modal Visibility
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [isSubjectModalOpen, setIsSubjectModalOpen] = useState(false);
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);

  // Quick Batch / Upload Modal
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchPasteText, setBatchPasteText] = useState('');

  // Marks State
  const [students, setStudents] = useState<any[]>([]);
  const [marksMap, setMarksMap] = useState<Record<string, string>>({}); // studentId -> marksObtained
  const [remarksMap, setRemarksMap] = useState<Record<string, string>>({}); // studentId -> remarks
  const [ciaGridScores, setCiaGridScores] = useState<Record<string, { cia1: string; cia2: string; model: string }>>({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successBanner, setSuccessBanner] = useState('');

  const currentExamObj = examComponentOptions.find((e) => e.value === selectedExamComponent) || examComponentOptions[0];
  const currentSubjectObj = subjectOptions.find((s) => s.code === selectedSubject) || subjectOptions[0] || { examSubjectId: '', code: '—', name: 'No Subject Scheduled', shortName: '—', label: 'No Subject Scheduled' };
  const currentSectionObj = sectionOptions.find((sec) => sec.id === selectedSection) || sectionOptions[0] || { id: '', label: 'Select Section', shortLabel: 'Section', tutor: '—' };

  // Load initial exams & sections from DB
  useEffect(() => {
    (async () => {
      try {
        const [secRes, exRes] = await Promise.all([
          mobileApi.academics.getSections().catch(() => ({ sections: [] })),
          mobileApi.examinations.getExams().catch(() => ({ exams: [] })),
        ]);
        const secs = secRes?.sections || [];
        setSectionsList(secs);
        if (secs.length > 0) {
          const defSec = user?.teacher?.tutoredSectionId
            ? secs.find((s: any) => s.id === user.teacher?.tutoredSectionId) || secs[0]
            : secs[0];
          setSelectedSection(defSec.id);
        }

        const exs = exRes?.exams || [];
        setExamsList(exs);
        if (exs.length > 0) {
          const esRes = await mobileApi.examinations.getExamSubjects(exs[0].id).catch(() => ({ examSubjects: [] }));
          const esList = esRes?.examSubjects || [];
          setExamSubjects(esList);
          if (esList.length > 0) {
            setSelectedSubject(esList[0].subject_code);
          }
        }
      } catch (err) {
        console.error('Error initializing examinations metadata:', err);
      }
    })();
  }, []);

  // Load Students and Existing DB Marks
  const loadMarksData = async () => {
    if (!selectedSection) {
      setStudents([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const matchedEs = examSubjects.find(
        (es) => es.section_id === selectedSection && es.subject_code === selectedSubject
      );

      if (matchedEs?.id) {
        if (selectedExamComponent === 'CIA_MATRIX') {
          const [c1, c2, mod] = await Promise.all([
            mobileApi.examinations.getSubjectMarks(matchedEs.id, 'CIA_1').catch(() => ({ students: [] })),
            mobileApi.examinations.getSubjectMarks(matchedEs.id, 'CIA_2').catch(() => ({ students: [] })),
            mobileApi.examinations.getSubjectMarks(matchedEs.id, 'MODEL_EXAM').catch(() => ({ students: [] })),
          ]);
          const list = c1?.students || [];
          setStudents(list.map((s: any) => ({
            id: s.student_id || s.id,
            roll_number: s.roll_number,
            admission_number: s.admission_number,
            full_name: s.full_name,
          })));
          const c2Map: Record<string, string> = {};
          (c2?.students || []).forEach((s: any) => { c2Map[s.student_id] = s.marks_obtained !== null && s.marks_obtained !== undefined ? String(s.marks_obtained) : ''; });
          const mMap: Record<string, string> = {};
          (mod?.students || []).forEach((s: any) => { mMap[s.student_id] = s.marks_obtained !== null && s.marks_obtained !== undefined ? String(s.marks_obtained) : ''; });
          const nextGrid: Record<string, { cia1: string; cia2: string; model: string }> = {};
          list.forEach((s: any) => {
            const sid = s.student_id || s.id;
            nextGrid[sid] = {
              cia1: s.marks_obtained !== null && s.marks_obtained !== undefined ? String(s.marks_obtained) : '',
              cia2: c2Map[sid] ?? '',
              model: mMap[sid] ?? '',
            };
          });
          setCiaGridScores(nextGrid);
        } else {
          const mRes = await mobileApi.examinations.getSubjectMarks(matchedEs.id, selectedExamComponent);
          const list = mRes?.students || [];
          setStudents(list.map((s: any) => ({
            id: s.student_id || s.id,
            roll_number: s.roll_number,
            admission_number: s.admission_number,
            full_name: s.full_name,
          })));
          const initialMarks: Record<string, string> = {};
          const initialRemarks: Record<string, string> = {};
          list.forEach((s: any) => {
            const sid = s.student_id || s.id;
            initialMarks[sid] = s.marks_obtained !== null && s.marks_obtained !== undefined ? String(s.marks_obtained) : '';
            initialRemarks[sid] = s.remarks || '';
          });
          setMarksMap(initialMarks);
          setRemarksMap(initialRemarks);
        }
      } else {
        const res = await mobileApi.students.getAll({ sectionId: selectedSection });
        const studentList = res?.students || [];
        setStudents(studentList);
        setMarksMap({});
        setRemarksMap({});
        setCiaGridScores({});
      }
    } catch (err) {
      console.error('Error loading marks:', err);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarksData();
  }, [selectedSection, selectedSubject, selectedExamComponent, examSubjects]);

  // Compute Grade and Color for given score
  const resolveGrade = (scoreNum: number, max: number) => {
    const pct = max > 0 ? (scoreNum / max) * 100 : 0;
    if (pct >= 90) return { grade: 'O', label: 'Outstanding', color: '#16A34A', bg: 'rgba(22, 163, 74, 0.15)', isPass: true };
    if (pct >= 80) return { grade: 'A+', label: 'Excellent', color: colors.primary, bg: 'rgba(0, 106, 204, 0.15)', isPass: true };
    if (pct >= 70) return { grade: 'A', label: 'Very Good', color: '#0284C7', bg: 'rgba(2, 132, 199, 0.15)', isPass: true };
    if (pct >= 60) return { grade: 'B+', label: 'Good', color: '#D97706', bg: 'rgba(217, 119, 6, 0.15)', isPass: true };
    if (pct >= 50) return { grade: 'B', label: 'Above Avg', color: '#EA580C', bg: 'rgba(234, 88, 12, 0.15)', isPass: true };
    return { grade: 'RA', label: 'Re-Appear', color: '#DC2626', bg: 'rgba(220, 38, 38, 0.15)', isPass: false };
  };

  // Compute 20-Mark Autonomous Internal Weightage
  const computeInternal20 = (stScores: { cia1: string; cia2: string; model: string }) => {
    const c1 = Number(stScores?.cia1 || 0);
    const c2 = Number(stScores?.cia2 || 0);
    const mod = Number(stScores?.model || 0);

    // Autonomous Weightage: CIA-1 (6M / 30%) + CIA-2 (6M / 30%) + Model Exam (8M / 40%) = 20 Marks
    const total = (c1 * 0.06) + (c2 * 0.06) + (mod * 0.08);
    const rounded = Math.round(total * 10) / 10;
    const gradeInfo = resolveGrade(rounded, 20);
    return {
      total: rounded,
      cia1W: Math.round(c1 * 0.06 * 10) / 10,
      cia2W: Math.round(c2 * 0.06 * 10) / 10,
      modelW: Math.round(mod * 0.08 * 10) / 10,
      ...gradeInfo,
    };
  };

  // Save All Marks Handler
  const handleSaveAllMarks = async () => {
    const matchedEs = examSubjects.find(
      (es) => es.section_id === selectedSection && es.subject_code === selectedSubject
    );
    if (!matchedEs?.id) {
      Alert.alert('Not Configured', 'This subject has not been scheduled under an examination in the database yet.');
      return;
    }

    try {
      setSaving(true);
      if (selectedExamComponent === 'CIA_MATRIX') {
        const saveBatch = async (comp: string, getter: (g: { cia1: string; cia2: string; model: string }) => string) => {
          const payloadMarks = students
            .map((st) => {
              const raw = getter(ciaGridScores[st.id] || { cia1: '', cia2: '', model: '' });
              if (raw === '' || isNaN(Number(raw))) return null;
              return { studentId: st.id, marksObtained: Number(raw) };
            })
            .filter(Boolean);
          if (payloadMarks.length > 0) {
            await mobileApi.examinations.recordMarks(matchedEs.id, { component: comp, marks: payloadMarks });
          }
        };
        await Promise.all([
          saveBatch('CIA_1', (g) => g.cia1),
          saveBatch('CIA_2', (g) => g.cia2),
          saveBatch('MODEL_EXAM', (g) => g.model),
        ]);
      } else {
        const payloadMarks = students
          .map((st) => {
            const raw = marksMap[st.id];
            if (raw === undefined || raw === '' || isNaN(Number(raw))) return null;
            return { studentId: st.id, marksObtained: Number(raw), remarks: remarksMap[st.id] || null };
          })
          .filter(Boolean);

        if (payloadMarks.length === 0) {
          Alert.alert('No Marks Entered', 'Enter at least one student mark before saving.');
          return;
        }

        const res = await mobileApi.examinations.recordMarks(matchedEs.id, {
          component: selectedExamComponent,
          marks: payloadMarks,
        });
        if (!res?.success) {
          Alert.alert('Save Error', res?.message || 'Failed to save marks.');
          return;
        }
      }

      setSuccessBanner(`Marks saved to database for ${currentSubjectObj.code} (${currentExamObj.shortLabel}).`);
      Alert.alert('Marks Recorded', `Marks saved for ${currentSubjectObj.code}.`);
      setTimeout(() => setSuccessBanner(''), 4500);
    } catch (err: any) {
      Alert.alert('Save Error', err.message || 'Failed to save examination marks.');
    } finally {
      setSaving(false);
    }
  };

  // Export CSV Handler
  const handleExportCSV = async () => {
    try {
      const isMatrix = selectedExamComponent === 'CIA_MATRIX';
      let csvContent = '';

      if (isMatrix) {
        const headers = [
          'Roll No',
          'Register No',
          'Student Name',
          'Subject Code',
          'CIA-1 (/100)',
          'CIA-1 (6M)',
          'CIA-2 (/100)',
          'CIA-2 (6M)',
          'Model Exam (/100)',
          'Model (8M)',
          'Total Internal (/20)',
          'Grade',
          'Result',
        ];
        const rows = students.map((s) => {
          const grid = ciaGridScores[s.id] || { cia1: '', cia2: '', model: '' };
          const comp = computeInternal20(grid);
          return [
            s.roll_number || '',
            s.admission_number,
            `"${s.full_name}"`,
            currentSubjectObj.code,
            grid.cia1,
            comp.cia1W,
            grid.cia2,
            comp.cia2W,
            grid.model,
            comp.modelW,
            comp.total,
            comp.grade,
            comp.isPass ? 'PASS' : 'RA',
          ].join(',');
        });
        csvContent = [headers.join(','), ...rows].join('\n');
      } else {
        const headers = ['Roll No', 'Register No', 'Student Name', 'Subject Code', `Marks (Max: ${currentExamObj.maxMarks})`, 'Grade', 'Result', 'Remarks'];
        const rows = students.map((s) => {
          const val = marksMap[s.id] || '0';
          const grade = resolveGrade(Number(val), currentExamObj.maxMarks);
          return [
            s.roll_number || '',
            s.admission_number,
            `"${s.full_name}"`,
            currentSubjectObj.code,
            val,
            grade.grade,
            grade.isPass ? 'PASS' : 'RA',
            `"${remarksMap[s.id] || ''}"`,
          ].join(',');
        });
        csvContent = [headers.join(','), ...rows].join('\n');
      }

      await Share.share({
        title: `SKCT_Marks_${currentSubjectObj.code}_${currentExamObj.shortLabel}.csv`,
        message: csvContent,
      });
    } catch (e: any) {
      Alert.alert('Export Notice', 'CSV generated. You can copy or share via device options.');
    }
  };

  // Quick Batch Fill Handler
  const handleApplyBatch = () => {
    if (!batchPasteText.trim()) return;
    const lines = batchPasteText.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);

    const isMatrix = selectedExamComponent === 'CIA_MATRIX';
    if (isMatrix) {
      const updatedGrid = { ...ciaGridScores };
      lines.forEach((line, idx) => {
        if (idx < students.length) {
          const parts = line.split(/[\t,]+/).map((p) => p.trim());
          const stId = students[idx].id;
          updatedGrid[stId] = {
            cia1: parts[0] ?? updatedGrid[stId]?.cia1 ?? '',
            cia2: parts[1] ?? updatedGrid[stId]?.cia2 ?? '',
            model: parts[2] ?? updatedGrid[stId]?.model ?? '',
          };
        }
      });
      setCiaGridScores(updatedGrid);
    } else {
      const tokens = batchPasteText
        .split(/[\r?\n, \s]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const nextMarks = { ...marksMap };
      tokens.forEach((val, idx) => {
        if (idx < students.length) {
          nextMarks[students[idx].id] = val;
        }
      });
      setMarksMap(nextMarks);
    }

    setIsBatchModalOpen(false);
    setBatchPasteText('');
    Alert.alert('Batch Applied', `Applied batch marks to ${Math.min(lines.length, students.length)} students.`);
  };

  const isMatrixView = selectedExamComponent === 'CIA_MATRIX';

  return (
    <View style={[styles.container, { backgroundColor: themeColors.bgLight }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Header Card */}
        <View style={[styles.headerCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.headerTop}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: themeColors.textPrimary }]}>
                Examination & Marks Entry
              </Text>
              <Text style={[styles.headerSub, { color: themeColors.textSecondary }]}>
                Autonomous Assessment Portal • Regulation 2023
              </Text>
            </View>
            {onBack && (
              <TouchableOpacity style={styles.backBtn} onPress={onBack}>
                <Text style={styles.backBtnText}>Dashboard ↗</Text>
              </TouchableOpacity>
            )}
          </View>

          {successBanner ? (
            <View style={styles.successBanner}>
              <Text style={styles.successBannerText}>{successBanner}</Text>
            </View>
          ) : null}

          {/* ========================================================================= */}
          {/* THREE DROPDOWN FILTER MENUS                                               */}
          {/* ========================================================================= */}
          <View style={styles.filtersWrapper}>
            {/* 1. Exam Component Filter Dropdown */}
            <View style={styles.filterGroup}>
              <Text style={[styles.filterGroupLabel, { color: themeColors.textSecondary }]}>
                1. SELECT EXAMINATION / ASSESSMENT:
              </Text>
              <TouchableOpacity
                style={[styles.dropdownTrigger, { backgroundColor: themeColors.bgInput, borderColor: colors.primary }]}
                onPress={() => setIsExamModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropdownTriggerVal, { color: colors.primary }]} numberOfLines={1}>
                    {currentExamObj.label}
                  </Text>
                </View>
                <Text style={[styles.dropdownArrow, { color: colors.primary }]}>▼</Text>
              </TouchableOpacity>
            </View>

            {/* 2. Subject Filter Dropdown */}
            <View style={styles.filterGroup}>
              <Text style={[styles.filterGroupLabel, { color: themeColors.textSecondary }]}>
                2. SELECT COURSE / SUBJECT:
              </Text>
              <TouchableOpacity
                style={[styles.dropdownTrigger, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border }]}
                onPress={() => setIsSubjectModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropdownTriggerVal, { color: themeColors.textPrimary }]} numberOfLines={1}>
                    {currentSubjectObj.code} • {currentSubjectObj.name}
                  </Text>
                </View>
                <Text style={[styles.dropdownArrow, { color: themeColors.textSecondary }]}>▼</Text>
              </TouchableOpacity>
            </View>

            {/* 3. Class & Section Filter Dropdown */}
            <View style={styles.filterGroup}>
              <Text style={[styles.filterGroupLabel, { color: themeColors.textSecondary }]}>
                3. CHOOSE CLASS & SECTION:
              </Text>
              <TouchableOpacity
                style={[styles.dropdownTrigger, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border }]}
                onPress={() => setIsSectionModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dropdownTriggerVal, { color: themeColors.textPrimary }]} numberOfLines={1}>
                    {currentSectionObj.label} ({currentSectionObj.tutor})
                  </Text>
                </View>
                <Text style={[styles.dropdownArrow, { color: themeColors.textSecondary }]}>▼</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Action Buttons Toolbar: Upload CSV, Export CSV, Save All Marks */}
          <View style={styles.actionsToolbar}>
            <TouchableOpacity
              style={[styles.actionBtn, styles.uploadBtn]}
              onPress={() => setIsBatchModalOpen(true)}
              activeOpacity={0.8}
            >
              <Text style={styles.uploadBtnText}>Upload / Paste</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.exportBtn]}
              onPress={handleExportCSV}
              activeOpacity={0.8}
            >
              <Text style={styles.exportBtnText}>Export CSV</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionBtn, styles.saveBtn]}
              onPress={handleSaveAllMarks}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveBtnText}>Save All Marks</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Scheme & Weightage Info Banner */}
        {isMatrixView ? (
          <View style={[styles.matrixInfoCard, { backgroundColor: 'rgba(0, 106, 204, 0.12)', borderColor: colors.primary }]}>
            <Text style={[styles.matrixInfoTitle, { color: colors.primary }]}>
              Autonomous 20-Mark Internal Scheme
            </Text>
            <Text style={[styles.matrixInfoFormula, { color: themeColors.textPrimary }]}>
              Formula: Internal (20M) = (CIA-1 × 0.06) + (CIA-2 × 0.06) + (Model × 0.08)
            </Text>
            <View style={styles.matrixWeightagesRow}>
              <Text style={[styles.weightBadge, { backgroundColor: '#DBEAFE', color: '#1E40AF' }]}>
                CIA-1: 6 Marks (30%)
              </Text>
              <Text style={[styles.weightBadge, { backgroundColor: '#DCFCE7', color: '#15803D' }]}>
                CIA-2: 6 Marks (30%)
              </Text>
              <Text style={[styles.weightBadge, { backgroundColor: '#FEF3C7', color: '#92400E' }]}>
                Model: 8 Marks (40%)
              </Text>
            </View>
          </View>
        ) : (
          <View style={[styles.standardInfoCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <Text style={[styles.standardInfoTitle, { color: themeColors.textPrimary }]}>
              Evaluating: <Text style={{ color: colors.primary, fontWeight: '800' }}>{currentExamObj.label}</Text>
            </Text>
            <Text style={[styles.standardInfoSub, { color: themeColors.textSecondary }]}>
              Maximum Marks: <Text style={{ fontWeight: '800' }}>{currentExamObj.maxMarks}</Text> • Passing Minimum: <Text style={{ fontWeight: '800' }}>{currentExamObj.passMarks}</Text>
            </Text>
          </View>
        )}

        {/* List Header */}
        <View style={styles.listHeaderRow}>
          <Text style={[styles.listHeaderTitle, { color: themeColors.textPrimary }]}>
            Enrolled Students ({students.length})
          </Text>
          <Text style={[styles.listHeaderSub, { color: themeColors.textSecondary }]}>
            {currentSectionObj.shortLabel} • {currentSubjectObj.code}
          </Text>
        </View>

        {/* Loading Spinner */}
        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>
              Loading student roster & assessment marks...
            </Text>
          </View>
        ) : (
          /* Students Marks List */
          <View style={styles.studentList}>
            {students.map((st, index) => {
              if (isMatrixView) {
                // CIA Matrix View: 3 inputs (CIA-1, CIA-2, Model)
                const grid = ciaGridScores[st.id] || { cia1: '', cia2: '', model: '' };
                const comp = computeInternal20(grid);

                return (
                  <View
                    key={st.id}
                    style={[styles.studentCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}
                  >
                    {/* Header Row */}
                    <View style={styles.studentCardHeader}>
                      <View style={styles.rollBadge}>
                        <Text style={styles.rollBadgeText}>{st.roll_number || String(index + 1).padStart(2, '0')}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.studentName, { color: themeColors.textPrimary }]}>{st.full_name}</Text>
                        <Text style={[styles.studentReg, { color: colors.primary }]}>{st.admission_number}</Text>
                      </View>
                      {/* Computed 20M Internal */}
                      <View style={[styles.internalScoreBox, { backgroundColor: comp.bg }]}>
                        <Text style={[styles.internalScoreLabel, { color: comp.color }]}>INTERNAL</Text>
                        <Text style={[styles.internalScoreVal, { color: comp.color }]}>
                          {comp.total} <Text style={{ fontSize: 10 }}>/ 20</Text>
                        </Text>
                      </View>
                    </View>

                    {/* 3 CIA Matrix Inputs */}
                    <View style={styles.matrixInputsRow}>
                      {/* CIA-1 Input */}
                      <View style={styles.matrixCol}>
                        <Text style={[styles.matrixColLabel, { color: themeColors.textSecondary }]}>
                          CIA-1 (/100)
                        </Text>
                        <TextInput
                          style={[styles.matrixInput, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary }]}
                          keyboardType="numeric"
                          value={grid.cia1}
                          onChangeText={(val) =>
                            setCiaGridScores((prev) => ({
                              ...prev,
                              [st.id]: { ...(prev[st.id] || {}), cia1: val },
                            }))
                          }
                          maxLength={3}
                        />
                        <Text style={styles.weightHelper}>W: {comp.cia1W} / 6M</Text>
                      </View>

                      {/* CIA-2 Input */}
                      <View style={styles.matrixCol}>
                        <Text style={[styles.matrixColLabel, { color: themeColors.textSecondary }]}>
                          CIA-2 (/100)
                        </Text>
                        <TextInput
                          style={[styles.matrixInput, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary }]}
                          keyboardType="numeric"
                          value={grid.cia2}
                          onChangeText={(val) =>
                            setCiaGridScores((prev) => ({
                              ...prev,
                              [st.id]: { ...(prev[st.id] || {}), cia2: val },
                            }))
                          }
                          maxLength={3}
                        />
                        <Text style={styles.weightHelper}>W: {comp.cia2W} / 6M</Text>
                      </View>

                      {/* Model Exam Input */}
                      <View style={styles.matrixCol}>
                        <Text style={[styles.matrixColLabel, { color: themeColors.textSecondary }]}>
                          Model (/100)
                        </Text>
                        <TextInput
                          style={[styles.matrixInput, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary }]}
                          keyboardType="numeric"
                          value={grid.model}
                          onChangeText={(val) =>
                            setCiaGridScores((prev) => ({
                              ...prev,
                              [st.id]: { ...(prev[st.id] || {}), model: val },
                            }))
                          }
                          maxLength={3}
                        />
                        <Text style={styles.weightHelper}>W: {comp.modelW} / 8M</Text>
                      </View>
                    </View>

                    {/* Result Footer */}
                    <View style={[styles.cardFooter, { borderTopColor: themeColors.border }]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={[styles.gradeText, { color: comp.color }]}>Grade: {comp.grade}</Text>
                        <Text style={[styles.gradeSub, { color: themeColors.textSecondary }]}>({comp.label})</Text>
                      </View>
                      <View style={[styles.resultPill, { backgroundColor: comp.isPass ? '#DCFCE7' : '#FEE2E2' }]}>
                        <Text style={[styles.resultPillText, { color: comp.isPass ? '#166534' : '#991B1B' }]}>
                          {comp.isPass ? 'PASS' : 'RA (RE-APPEAR)'}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              }

              // Standard Component View: Single Mark Input
              const currentVal = marksMap[st.id] || '';
              const scoreNum = Number(currentVal);
              const gradeInfo = resolveGrade(scoreNum, currentExamObj.maxMarks);

              return (
                <View
                  key={st.id}
                  style={[styles.studentCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}
                >
                  <View style={styles.studentCardHeader}>
                    <View style={styles.rollBadge}>
                      <Text style={styles.rollBadgeText}>{st.roll_number || String(index + 1).padStart(2, '0')}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.studentName, { color: themeColors.textPrimary }]}>{st.full_name}</Text>
                      <Text style={[styles.studentReg, { color: colors.primary }]}>{st.admission_number}</Text>
                    </View>

                    {/* Single Mark Input */}
                    <View style={styles.singleMarkInputWrapper}>
                      <TextInput
                        style={[
                          styles.singleMarkInput,
                          { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary },
                        ]}
                        keyboardType="numeric"
                        placeholder="0-100"
                        placeholderTextColor="#94A3B8"
                        value={currentVal}
                        onChangeText={(val) => setMarksMap((prev) => ({ ...prev, [st.id]: val }))}
                        maxLength={3}
                      />
                      <Text style={[styles.maxSuffix, { color: themeColors.textSecondary }]}>
                        /{currentExamObj.maxMarks}
                      </Text>
                    </View>
                  </View>

                  {/* Remarks Input */}
                  <View style={styles.remarksRow}>
                    <Text style={[styles.remarksLabel, { color: themeColors.textSecondary }]}>Remarks:</Text>
                    <TextInput
                      style={[
                        styles.remarksInput,
                        { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary },
                      ]}
                      placeholder="e.g. Good, Pass"
                      placeholderTextColor="#94A3B8"
                      value={remarksMap[st.id] || ''}
                      onChangeText={(val) => setRemarksMap((prev) => ({ ...prev, [st.id]: val }))}
                    />
                  </View>

                  {/* Result Footer */}
                  <View style={[styles.cardFooter, { borderTopColor: themeColors.border }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.gradeText, { color: gradeInfo.color }]}>Grade: {gradeInfo.grade}</Text>
                      <Text style={[styles.gradeSub, { color: themeColors.textSecondary }]}>({gradeInfo.label})</Text>
                    </View>
                    <View style={[styles.resultPill, { backgroundColor: gradeInfo.isPass ? '#DCFCE7' : '#FEE2E2' }]}>
                      <Text style={[styles.resultPillText, { color: gradeInfo.isPass ? '#166534' : '#991B1B' }]}>
                        {gradeInfo.isPass ? 'PASS' : 'RA (RE-APPEAR)'}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* ========================================================================= */}
      {/* DROPDOWN 1 MODAL: SELECT EXAM COMPONENT                                   */}
      {/* ========================================================================= */}
      <Modal
        visible={isExamModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsExamModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsExamModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Select Examination Component</Text>
                  <TouchableOpacity onPress={() => setIsExamModalOpen(false)}>
                    <Text style={[styles.modalClose, { color: themeColors.textSecondary }]}>X</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView style={{ maxHeight: 380 }}>
                  {examComponentOptions.map((opt) => {
                    const isSelected = selectedExamComponent === opt.value;
                    return (
                      <TouchableOpacity
                        key={opt.value}
                        style={[
                          styles.modalOptionItem,
                          { borderColor: isSelected ? colors.primary : themeColors.border },
                          isSelected && { backgroundColor: 'rgba(0, 106, 204, 0.12)' },
                        ]}
                        onPress={() => {
                          setSelectedExamComponent(opt.value);
                          setIsExamModalOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.modalOptionTitle,
                              { color: isSelected ? colors.primary : themeColors.textPrimary },
                              isSelected && { fontWeight: '800' },
                            ]}
                          >
                            {opt.label}
                          </Text>
                          <Text style={[styles.modalOptionSub, { color: themeColors.textSecondary }]}>
                            Max Marks: {opt.maxMarks} • Passing: {opt.passMarks}
                          </Text>
                        </View>
                        {isSelected && <Text style={styles.modalOptionCheck}>[Selected]</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ========================================================================= */}
      {/* DROPDOWN 2 MODAL: SELECT SUBJECT                                          */}
      {/* ========================================================================= */}
      <Modal
        visible={isSubjectModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSubjectModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsSubjectModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Select Subject</Text>
                  <TouchableOpacity onPress={() => setIsSubjectModalOpen(false)}>
                    <Text style={[styles.modalClose, { color: themeColors.textSecondary }]}>X</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView style={{ maxHeight: 360 }}>
                  {subjectOptions.map((opt) => {
                    const isSelected = selectedSubject === opt.code;
                    return (
                      <TouchableOpacity
                        key={opt.code}
                        style={[
                          styles.modalOptionItem,
                          { borderColor: isSelected ? colors.primary : themeColors.border },
                          isSelected && { backgroundColor: 'rgba(0, 106, 204, 0.12)' },
                        ]}
                        onPress={() => {
                          setSelectedSubject(opt.code);
                          setIsSubjectModalOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.modalOptionTitle,
                              { color: isSelected ? colors.primary : themeColors.textPrimary },
                              isSelected && { fontWeight: '800' },
                            ]}
                          >
                            {opt.code}
                          </Text>
                          <Text style={[styles.modalOptionSub, { color: themeColors.textSecondary }]}>
                            {opt.name}
                          </Text>
                        </View>
                        {isSelected && <Text style={styles.modalOptionCheck}>[Selected]</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ========================================================================= */}
      {/* DROPDOWN 3 MODAL: SELECT CLASS & SECTION                                  */}
      {/* ========================================================================= */}
      <Modal
        visible={isSectionModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSectionModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsSectionModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Choose Class & Section</Text>
                  <TouchableOpacity onPress={() => setIsSectionModalOpen(false)}>
                    <Text style={[styles.modalClose, { color: themeColors.textSecondary }]}>X</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ gap: 8 }}>
                  {sectionOptions.map((opt) => {
                    const isSelected = selectedSection === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        style={[
                          styles.modalOptionItem,
                          { borderColor: isSelected ? colors.primary : themeColors.border },
                          isSelected && { backgroundColor: 'rgba(0, 106, 204, 0.12)' },
                        ]}
                        onPress={() => {
                          setSelectedSection(opt.id);
                          setIsSectionModalOpen(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[
                              styles.modalOptionTitle,
                              { color: isSelected ? colors.primary : themeColors.textPrimary },
                              isSelected && { fontWeight: '800' },
                            ]}
                          >
                            {opt.label}
                          </Text>
                          <Text style={[styles.modalOptionSub, { color: themeColors.textSecondary }]}>
                            Class Tutor: {opt.tutor}
                          </Text>
                        </View>
                        {isSelected && <Text style={styles.modalOptionCheck}>[Selected]</Text>}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ========================================================================= */}
      {/* UPLOAD / BATCH ENTRY MODAL                                                */}
      {/* ========================================================================= */}
      <Modal
        visible={isBatchModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsBatchModalOpen(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsBatchModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Upload CSV / Paste Marks</Text>
                  <TouchableOpacity onPress={() => setIsBatchModalOpen(false)}>
                    <Text style={[styles.modalClose, { color: themeColors.textSecondary }]}>X</Text>
                  </TouchableOpacity>
                </View>

                <Text style={[styles.batchHelpText, { color: themeColors.textSecondary }]}>
                  {isMatrixView
                    ? 'Paste rows of 3 columns from Excel (CIA1, CIA2, Model):'
                    : `Paste student marks (1 per line or comma-separated, max: ${currentExamObj.maxMarks}):`}
                </Text>

                <TextInput
                  style={[styles.batchInputArea, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary }]}
                  multiline
                  numberOfLines={5}
                  placeholder={isMatrixView ? '85\t88\t90\n82\t84\t86\n...' : '85\n92\n78\n88\n...'}
                  placeholderTextColor="#94A3B8"
                  value={batchPasteText}
                  onChangeText={setBatchPasteText}
                />

                {/* Quick Presets */}
                <View style={styles.quickPresetRow}>
                  <TouchableOpacity
                    style={styles.presetChip}
                    onPress={() => {
                      const vals = isMatrixView
                        ? students.map((_, i) => `${82 + (i % 15)}\t${85 + (i % 12)}\t${86 + (i % 10)}`).join('\n')
                        : students.map((_, i) => `${85 + (i % 14)}`).join('\n');
                      setBatchPasteText(vals);
                    }}
                  >
                    <Text style={styles.presetChipText}>Sample Distinction</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.presetChip}
                    onPress={() => {
                      const vals = isMatrixView
                        ? students.map(() => '85\t85\t85').join('\n')
                        : students.map(() => '85').join('\n');
                      setBatchPasteText(vals);
                    }}
                  >
                    <Text style={styles.presetChipText}>Uniform 85</Text>
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                  <TouchableOpacity
                    style={[styles.modalActionBtn, { backgroundColor: '#F1F5F9' }]}
                    onPress={() => setIsBatchModalOpen(false)}
                  >
                    <Text style={{ fontWeight: '700', color: '#64748B' }}>Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.modalActionBtn, { backgroundColor: colors.primary, flex: 2 }]}
                    onPress={handleApplyBatch}
                  >
                    <Text style={{ fontWeight: '800', color: '#FFFFFF' }}>Apply to Students</Text>
                  </TouchableOpacity>
                </View>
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
    backgroundColor: colors.bgLight,
  },
  scroll: {
    flex: 1,
  },
  headerCard: {
    margin: 16,
    marginBottom: 10,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    ...shadows.card,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerTitle: {
    fontFamily: 'Roboto',
    fontSize: 18,
    fontWeight: '800',
  },
  headerSub: {
    fontFamily: 'Roboto',
    fontSize: 12,
    marginTop: 2,
  },
  backBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 106, 204, 0.12)',
  },
  backBtnText: {
    fontFamily: 'Roboto',
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
  },
  successBanner: {
    backgroundColor: 'rgba(22, 163, 74, 0.15)',
    borderColor: '#86EFAC',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  successBannerText: {
    fontFamily: 'Roboto',
    fontSize: 12,
    color: '#15803D',
    fontWeight: '700',
  },
  filtersWrapper: {
    gap: 10,
    marginBottom: 14,
  },
  filterGroup: {},
  filterGroupLabel: {
    fontFamily: 'Roboto',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 5,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  dropdownTriggerVal: {
    fontFamily: 'Roboto',
    fontSize: 13,
    fontWeight: '700',
  },
  dropdownArrow: {
    fontSize: 11,
    marginLeft: 8,
  },
  actionsToolbar: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBtn: {
    backgroundColor: 'rgba(0, 106, 204, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(0, 106, 204, 0.3)',
  },
  uploadBtnText: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    fontWeight: '700',
    color: colors.primary,
  },
  exportBtn: {
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.3)',
  },
  exportBtnText: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    fontWeight: '700',
    color: '#15803D',
  },
  saveBtn: {
    backgroundColor: colors.primary,
    ...shadows.subtle,
  },
  saveBtnText: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  matrixInfoCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
  },
  matrixInfoTitle: {
    fontFamily: 'Roboto',
    fontSize: 13,
    fontWeight: '800',
  },
  matrixInfoFormula: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    marginVertical: 4,
  },
  matrixWeightagesRow: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
    marginTop: 2,
  },
  weightBadge: {
    fontFamily: 'Roboto',
    fontSize: 10.5,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  standardInfoCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  standardInfoTitle: {
    fontFamily: 'Roboto',
    fontSize: 13,
  },
  standardInfoSub: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    marginTop: 2,
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginVertical: 6,
  },
  listHeaderTitle: {
    fontFamily: 'Roboto',
    fontSize: 14,
    fontWeight: '800',
  },
  listHeaderSub: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
  },
  centerBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  loadingText: {
    fontFamily: 'Roboto',
    fontSize: 13,
    marginTop: 10,
  },
  studentList: {
    paddingHorizontal: 16,
    gap: 10,
  },
  studentCard: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    ...shadows.card,
  },
  studentCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  rollBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rollBadgeText: {
    fontFamily: 'Roboto',
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  studentName: {
    fontFamily: 'Roboto',
    fontSize: 14,
    fontWeight: '800',
  },
  studentReg: {
    fontFamily: 'monospace',
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 1,
  },
  singleMarkInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  singleMarkInput: {
    width: 60,
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    textAlign: 'center',
    fontFamily: 'Roboto',
    fontSize: 15,
    fontWeight: '800',
    paddingVertical: 0,
  },
  maxSuffix: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontWeight: '700',
  },
  internalScoreBox: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
  },
  internalScoreLabel: {
    fontFamily: 'Roboto',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  internalScoreVal: {
    fontFamily: 'Roboto',
    fontSize: 15,
    fontWeight: '900',
  },
  matrixInputsRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 6,
  },
  matrixCol: {
    flex: 1,
    alignItems: 'center',
  },
  matrixColLabel: {
    fontFamily: 'Roboto',
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
  },
  matrixInput: {
    width: '100%',
    height: 36,
    borderRadius: 8,
    borderWidth: 1.5,
    textAlign: 'center',
    fontFamily: 'Roboto',
    fontSize: 14,
    fontWeight: '800',
    paddingVertical: 0,
  },
  weightHelper: {
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  remarksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  remarksLabel: {
    fontFamily: 'Roboto',
    fontSize: 11,
  },
  remarksInput: {
    flex: 1,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    fontSize: 11.5,
    fontFamily: 'Roboto',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  gradeText: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '800',
  },
  gradeSub: {
    fontFamily: 'Roboto',
    fontSize: 11,
  },
  resultPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  resultPillText: {
    fontFamily: 'Roboto',
    fontSize: 10.5,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 10,
  },
  modalTitle: {
    fontFamily: 'Roboto',
    fontSize: 16,
    fontWeight: '800',
  },
  modalClose: {
    fontSize: 18,
    fontWeight: '600',
    padding: 4,
  },
  modalOptionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
  },
  modalOptionTitle: {
    fontFamily: 'Roboto',
    fontSize: 13,
    fontWeight: '700',
  },
  modalOptionSub: {
    fontFamily: 'Roboto',
    fontSize: 11,
    marginTop: 2,
  },
  modalOptionCheck: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primary,
  },
  batchHelpText: {
    fontSize: 12,
    fontFamily: 'Roboto',
    marginBottom: 8,
    lineHeight: 16,
  },
  batchInputArea: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    fontFamily: 'monospace',
    fontSize: 12,
    height: 100,
    textAlignVertical: 'top',
  },
  quickPresetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  presetChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  presetChipText: {
    fontFamily: 'Roboto',
    fontSize: 11,
    color: '#334155',
  },
  modalActionBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
