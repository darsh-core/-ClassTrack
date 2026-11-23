import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

interface MarksheetScreenProps {
  onBack?: () => void;
}

export default function MarksheetScreen({ onBack }: MarksheetScreenProps) {
  const { isDark, colors: themeColors } = useTheme();
  const marksData = [
    { subject: 'Tamil', maxMarks: 100, marksObtained: 98, grade: 'A+', remarks: 'Outstanding' },
    { subject: 'English', maxMarks: 100, marksObtained: 92, grade: 'A+', remarks: 'Excellent' },
    { subject: 'Mathematics', maxMarks: 100, marksObtained: 96, grade: 'A+', remarks: 'Outstanding' },
    { subject: 'Science', maxMarks: 100, marksObtained: 94, grade: 'A+', remarks: 'Excellent' },
    { subject: 'Social Science', maxMarks: 100, marksObtained: 95, grade: 'A+', remarks: 'Outstanding' },
  ];

  const totalObtained = marksData.reduce((acc, curr) => acc + curr.marksObtained, 0);
  const totalMax = marksData.reduce((acc, curr) => acc + curr.maxMarks, 0);
  const percentage = ((totalObtained / totalMax) * 100).toFixed(1);

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.bgLight }]} contentContainerStyle={[styles.content, { paddingBottom: 110 }]}>
      {/* Student Banner */}
      <View style={[styles.headerCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
        <View style={styles.headerLeft}>
          <Image
            source={require('../../assets/marksheet logo.jpg')}
            style={styles.marksheetIcon}
            resizeMode="contain"
          />
          <View>
            <Text style={[styles.studentName, { color: themeColors.textPrimary }]}>Darshini B</Text>
            <Text style={[styles.studentMeta, { color: themeColors.textSecondary }]}>Class 10 • Section A • Roll #103</Text>
            <Text style={styles.examTitle}>Term 1 Summative Assessment</Text>
          </View>
        </View>

        <View style={styles.scorePill}>
          <Text style={styles.scorePercent}>{percentage}%</Text>
          <Text style={styles.scoreGrade}>Grade A+</Text>
        </View>
      </View>

      {/* Summary KPI Strip */}
      <View style={styles.summaryRow}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Total Marks</Text>
          <Text style={styles.kpiValue}>{totalObtained} / {totalMax}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Class Rank</Text>
          <Text style={[styles.kpiValue, { color: colors.primary }]}>1st</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Attendance</Text>
          <Text style={[styles.kpiValue, { color: colors.accentEmerald }]}>98.5%</Text>
        </View>
      </View>

      {/* Marks List */}
      <Text style={styles.sectionTitle}>Subject-wise Performance</Text>
      <View style={styles.marksList}>
        {marksData.map((item, idx) => (
          <View key={idx} style={styles.subjectRow}>
            <View style={styles.subjectInfo}>
              <Text style={[styles.subjectName, { color: themeColors.textPrimary }]}>{item.subject}</Text>
              <Text style={styles.subjectRemarks}>{item.remarks}</Text>
            </View>

            <View style={styles.marksScoreBox}>
              <Text style={styles.marksObtained}>{item.marksObtained}</Text>
              <Text style={styles.marksMax}>/{item.maxMarks}</Text>
              <View style={styles.gradeBadge}>
                <Text style={styles.gradeText}>{item.grade}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* Principal Signature & Verification */}
      <View style={styles.footerNote}>
        <Text style={styles.verifiedBadge}>✓ Digitally Verified & Authenticated</Text>
        <Text style={styles.verifiedSub}>ViviDarsh Public School • Academic Year 2026-2027</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgLight,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  headerCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  marksheetIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  studentName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  studentMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
  },
  examTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 2,
  },
  scorePill: {
    backgroundColor: colors.primarySubtle,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderGlow,
  },
  scorePercent: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.primary,
  },
  scoreGrade: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 16,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  kpiValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  marksList: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  subjectInfo: {
    flex: 1,
  },
  subjectName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subjectRemarks: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textSecondary,
    marginTop: 2,
  },
  marksScoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  marksObtained: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  marksMax: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginRight: 10,
  },
  gradeBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  gradeText: {
    color: '#166534',
    fontSize: 11,
    fontWeight: '800',
  },
  footerNote: {
    marginTop: 18,
    alignItems: 'center',
  },
  verifiedBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentEmerald,
  },
  verifiedSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 3,
  },
});
