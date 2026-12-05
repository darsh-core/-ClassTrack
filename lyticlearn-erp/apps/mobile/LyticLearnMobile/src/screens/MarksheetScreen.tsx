import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

interface MarksheetScreenProps {
  onBack?: () => void;
}

export default function MarksheetScreen({ onBack }: MarksheetScreenProps) {
  const { colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadMarksheet = useCallback(async () => {
    try {
      const res = await mobileApi.examinations.getMyResults();
      setData(res || null);
    } catch (err) {
      console.error('Failed to load marksheet:', err);
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMarksheet();
  }, [loadMarksheet]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.bgLight, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const student = data?.student || {};
  const results = data?.results || [];
  const activeExam = results[0] || null;
  const courses = activeExam?.courses || [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: themeColors.bgLight }]}
      contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadMarksheet();
          }}
          tintColor={colors.primary}
        />
      }
    >
      {/* Student Banner */}
      <View style={[styles.headerCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
        <View style={styles.headerLeft}>
          <Image
            source={require('../../assets/marksheet logo.jpg')}
            style={styles.marksheetIcon}
            resizeMode="contain"
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.studentName, { color: themeColors.textPrimary }]}>
              {student.full_name || user?.fullName || 'Student Marksheet'}
            </Text>
            <Text style={[styles.studentMeta, { color: themeColors.textSecondary }]}>
              {[student.class_name, student.section_name, student.admission_number].filter(Boolean).join(' • ') || '—'}
            </Text>
            <Text style={styles.examTitle}>{activeExam?.examName || 'No Published Examinations'}</Text>
          </View>
        </View>

        {activeExam ? (
          <View style={styles.scorePill}>
            <Text style={styles.scorePercent}>{activeExam.percentage}%</Text>
            <Text style={styles.scoreGrade}>GPA {activeExam.gpa}</Text>
          </View>
        ) : null}
      </View>

      {!activeExam ? (
        <View style={[styles.headerCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, justifyContent: 'center', paddingVertical: 28 }]}>
          <Text style={[styles.studentMeta, { color: themeColors.textSecondary }]}>
            No examination marks recorded in database yet.
          </Text>
        </View>
      ) : (
        <>
          {/* Summary KPI Strip */}
          <View style={styles.summaryRow}>
            <View style={[styles.kpiCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <Text style={styles.kpiLabel}>Total Marks</Text>
              <Text style={[styles.kpiValue, { color: themeColors.textPrimary }]}>
                {activeExam.totalObtained} / {activeExam.totalMax}
              </Text>
            </View>
            <View style={[styles.kpiCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <Text style={styles.kpiLabel}>SGPA</Text>
              <Text style={[styles.kpiValue, { color: colors.primary }]}>{activeExam.gpa}</Text>
            </View>
            <View style={[styles.kpiCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <Text style={styles.kpiLabel}>Result</Text>
              <Text style={[styles.kpiValue, { color: activeExam.overallResult === 'PASS' ? colors.accentEmerald : '#DC2626' }]}>
                {activeExam.overallResult}
              </Text>
            </View>
          </View>

          {/* Marks List */}
          <Text style={[styles.sectionTitle, { color: themeColors.textPrimary }]}>Subject-wise Performance</Text>
          <View style={styles.marksList}>
            {courses.map((item: any, idx: number) => (
              <View key={item.subjectCode || idx} style={[styles.subjectRow, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.subjectInfo}>
                  <Text style={[styles.subjectName, { color: themeColors.textPrimary }]}>
                    {item.subjectCode ? `${item.subjectCode} - ` : ''}{item.subjectName}
                  </Text>
                  <Text style={styles.subjectRemarks}>Credits: {item.credit} • {item.result}</Text>
                </View>

                <View style={styles.marksScoreBox}>
                  <Text style={[styles.marksObtained, { color: themeColors.textPrimary }]}>{item.marksObtained}</Text>
                  <Text style={styles.marksMax}>/{item.maxMarks}</Text>
                  <View style={styles.gradeBadge}>
                    <Text style={styles.gradeText}>{item.grade}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.footerNote}>
            <Text style={styles.verifiedBadge}>Verified Database Academic Record</Text>
            <Text style={styles.verifiedSub}>{user?.institute?.name || 'Academic Portal'}</Text>
          </View>
        </>
      )}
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
    marginBottom: 10,
  },
  marksList: {
    gap: 10,
  },
  subjectRow: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  subjectInfo: {
    flex: 1,
    marginRight: 10,
  },
  subjectName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  subjectRemarks: {
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  marksScoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  marksObtained: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  marksMax: {
    fontSize: 12,
    color: colors.textMuted,
    marginRight: 6,
  },
  gradeBadge: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  gradeText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: colors.primary,
  },
  footerNote: {
    alignItems: 'center',
    marginTop: 20,
    gap: 2,
  },
  verifiedBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentEmerald,
  },
  verifiedSub: {
    fontSize: 11,
    color: colors.textMuted,
  },
});
