import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function ReportsScreen() {
  const { colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [studentReport, setStudentReport] = useState<any>(null);
  const [attendanceReport, setAttendanceReport] = useState<any>(null);
  const [feeReport, setFeeReport] = useState<any>(null);
  const [semesterAnalytics, setSemesterAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadReports = useCallback(async () => {
    try {
      const [sRes, aRes, fRes, semRes] = await Promise.all([
        mobileApi.reports.getStudents().catch(() => null),
        mobileApi.reports.getAttendance().catch(() => null),
        mobileApi.reports.getFees().catch(() => null),
        mobileApi.reports.getAttendanceAnalytics().catch(() => null),
      ]);
      setStudentReport(sRes?.report || null);
      setAttendanceReport(aRes?.report || null);
      setFeeReport(fRes?.report || null);
      setSemesterAnalytics(semRes?.analytics || null);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.bgLight, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const classDistribution = studentReport?.classDistribution || [];
  const sectionAttendance = attendanceReport?.sectionAttendance || [];
  const feeBreakdown = feeReport?.classFeeBreakdown || [];

  const totalStudents = classDistribution.reduce((acc: number, c: any) => acc + Number(c.student_count || 0), 0);
  const avgAtt = sectionAttendance.length > 0
    ? Math.round(sectionAttendance.reduce((acc: number, r: any) => acc + Number(r.percentage || 0), 0) / sectionAttendance.length)
    : 0;
  const totalInvoiced = feeBreakdown.reduce((acc: number, r: any) => acc + Number(r.invoiced || 0), 0);
  const totalCollected = feeBreakdown.reduce((acc: number, r: any) => acc + Number(r.collected || 0), 0);
  const totalOutstanding = Math.max(0, totalInvoiced - totalCollected);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: themeColors.bgLight }]}
      contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadReports();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.banner}>
        <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>Executive & Academic Reports</Text>
        <Text style={styles.bannerSub}>
          {user?.institute?.name || 'Academic Portal'} • Live Database Analytics
        </Text>
      </View>

      <Text style={[styles.sectionHeader, { color: themeColors.textPrimary }]}>Database Summary</Text>
      <View style={styles.list}>
        {semesterAnalytics?.kpis && (
          <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <View style={styles.topRow}>
              <Text style={[styles.reportTitle, { color: themeColors.textPrimary }]}>Semester Attendance Analytics</Text>
              <Text style={[styles.metricText, { color: '#2563EB' }]}>
                {semesterAnalytics.kpis.overallAttendancePercentage ?? 0}%
              </Text>
            </View>
            <Text style={[styles.descText, { color: themeColors.textSecondary }]}>
              Conducted: {semesterAnalytics.kpis.totalConductedSessions ?? 0} / {semesterAnalytics.kpis.totalScheduledSessions ?? 0} • Absences: {semesterAnalytics.kpis.totalAbsences ?? 0} • Below {semesterAnalytics.kpis.threshold ?? 75}%: {semesterAnalytics.kpis.studentsBelowThreshold ?? 0}
            </Text>
            {(semesterAnalytics.sectionComparison || []).map((sec: any, idx: number) => (
              <Text key={idx} style={[styles.descText, { color: themeColors.textSecondary }]}>
                Section {sec.sectionName}: {sec.attendancePercentage}% ({sec.totalConductedSessions} conducted, {sec.studentsBelowThreshold} below threshold)
              </Text>
            ))}
            {(semesterAnalytics.defaulters || []).slice(0, 5).map((def: any, idx: number) => (
              <Text key={`def-${idx}`} style={[styles.descText, { color: '#DC2626' }]}>
                Shortage: {def.registerNumber} ({def.sectionName}) • {def.subject}: {def.attendancePercentage}% (Need {def.requiredClasses})
              </Text>
            ))}
            {(semesterAnalytics.sourceDiscrepancies || []).length > 0 && (
              <Text style={[styles.descText, { color: '#D97706', marginTop: 4 }]}>
                Flagged: {semesterAnalytics.sourceDiscrepancies[0].description}
              </Text>
            )}
            <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: themeColors.border }}>
              <Text style={[styles.descText, { color: themeColors.textPrimary, fontWeight: '700', marginBottom: 8 }]}>
                Download Excel (.xlsx) Workbooks
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[
                  { key: 'complete', label: 'Complete (6 Sheets)' },
                  { key: 'daily_absentee', label: 'Daily Absentee' },
                  { key: 'weekly_absentee', label: 'Weekly Absentee' },
                  { key: 'monthly_absentee', label: 'Monthly Absentee' },
                  { key: 'subject_wise', label: 'Subject-wise' },
                  { key: 'defaulters', label: 'Defaulters (<75%)' },
                  { key: 'consolidated_sections', label: 'Consolidated E/F/G' },
                  { key: 'faculty_wise', label: 'Faculty-wise' },
                ].map((rep) => (
                  <TouchableOpacity
                    key={rep.key}
                    onPress={async () => {
                      try {
                        const url = mobileApi.reports.getAttendanceExcelUrl({ reportType: rep.key });
                        await Linking.openURL(url);
                      } catch (err: any) {
                        Alert.alert('Download Failed', err?.message || 'Unable to open Excel download URL.');
                      }
                    }}
                    style={{
                      backgroundColor: rep.key === 'complete' ? '#16A34A' : themeColors.bgLight,
                      borderColor: rep.key === 'complete' ? '#16A34A' : themeColors.border,
                      borderWidth: 1,
                      borderRadius: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: rep.key === 'complete' ? '#FFFFFF' : themeColors.textPrimary,
                      }}
                    >
                      {rep.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
        )}
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.topRow}>
            <Text style={[styles.reportTitle, { color: themeColors.textPrimary }]}>Student Enrollment Summary</Text>
            <Text style={[styles.metricText, { color: '#0284C7' }]}>{totalStudents} Students</Text>
          </View>
          {classDistribution.length === 0 ? (
            <Text style={[styles.descText, { color: themeColors.textSecondary }]}>No class enrollment records available.</Text>
          ) : (
            classDistribution.map((c: any, idx: number) => (
              <Text key={idx} style={[styles.descText, { color: themeColors.textSecondary }]}>
                {c.class_name}: {c.student_count} enrolled
              </Text>
            ))
          )}
        </View>

        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.topRow}>
            <Text style={[styles.reportTitle, { color: themeColors.textPrimary }]}>Section Attendance Breakdown</Text>
            <Text style={[styles.metricText, { color: '#16A34A' }]}>{avgAtt}% Avg</Text>
          </View>
          {sectionAttendance.length === 0 ? (
            <Text style={[styles.descText, { color: themeColors.textSecondary }]}>No attendance sessions recorded yet.</Text>
          ) : (
            sectionAttendance.map((s: any, idx: number) => (
              <Text key={idx} style={[styles.descText, { color: themeColors.textSecondary }]}>
                {s.class_name} - {s.section_name}: {s.percentage}% ({s.present_count}/{s.total_records})
              </Text>
            ))
          )}
        </View>

        {feeReport && (
          <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <View style={styles.topRow}>
              <Text style={[styles.reportTitle, { color: themeColors.textPrimary }]}>Fee Reconciliation Summary</Text>
              <Text style={[styles.metricText, { color: '#7C3AED' }]}>₹{totalCollected.toLocaleString()}</Text>
            </View>
            <Text style={[styles.descText, { color: themeColors.textSecondary }]}>
              Total Invoiced: ₹{totalInvoiced.toLocaleString()} • Outstanding: ₹{totalOutstanding.toLocaleString()}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  banner: {
    marginBottom: 20,
  },
  bannerTitle: {
    fontFamily: 'Roboto',
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  bannerSub: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  sectionHeader: {
    fontFamily: 'Roboto',
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  list: {
    gap: 14,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  reportTitle: {
    flex: 1,
    fontFamily: 'Roboto',
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  metricText: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    fontWeight: '800',
  },
  descText: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 6,
    lineHeight: 18,
  },
});
