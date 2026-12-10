import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Linking,
  Alert,
  TextInput,
  Modal,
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
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedReportType, setSelectedReportType] = useState('complete');
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [calendarTarget, setCalendarTarget] = useState<'from' | 'to' | null>(null);
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  const handleStudentSearch = async () => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    try {
      setSearching(true);
      const res = await (mobileApi.reports as any).searchStudentAttendance(q);
      if (res?.success) {
        setSearchResults(res.students || []);
      } else {
        setSearchResults([]);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const loadReports = useCallback(async (override?: { startDate?: string; endDate?: string; subjectId?: string }) => {
    const sDate = override?.startDate ?? startDate;
    const eDate = override?.endDate ?? endDate;
    const subId = override?.subjectId ?? selectedSubjectId;
    try {
      const [sRes, aRes, fRes, semRes] = await Promise.all([
        mobileApi.reports.getStudents().catch(() => null),
        mobileApi.reports.getAttendance().catch(() => null),
        mobileApi.reports.getFees().catch(() => null),
        mobileApi.reports.getAttendanceAnalytics({
          startDate: sDate,
          endDate: eDate,
          subjectId: subId || undefined,
        }).catch(() => null),
      ]);
      setStudentReport(sRes?.report || null);
      setAttendanceReport(aRes?.report || null);
      setFeeReport(fRes?.report || null);
      setSemesterAnalytics(semRes?.analytics || null);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
      setApplying(false);
      setRefreshing(false);
    }
  }, [startDate, endDate, selectedSubjectId]);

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
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={[styles.reportTitle, { color: themeColors.textPrimary, marginBottom: 8 }]}>
            Date Range & Subject Filter
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.descText, { color: themeColors.textSecondary, fontSize: 11 }]}>From Date</Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: themeColors.border,
                  borderRadius: 8,
                  paddingHorizontal: 8,
                }}
              >
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="Select From Date"
                  placeholderTextColor={themeColors.textSecondary}
                  style={{
                    flex: 1,
                    paddingVertical: 6,
                    color: themeColors.textPrimary,
                    fontSize: 13,
                  }}
                />
                <TouchableOpacity
                  onPress={() => {
                    const parts = startDate.split('-').map(Number);
                    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                      setCalYear(parts[0]);
                      setCalMonth(parts[1] - 1);
                    }
                    setCalendarTarget('from');
                  }}
                  style={{ padding: 4 }}
                >
                  <Image
                    source={require('../../assets/calendar.png')}
                    style={{ width: 16, height: 16 }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.descText, { color: themeColors.textSecondary, fontSize: 11 }]}>To Date</Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  borderWidth: 1,
                  borderColor: themeColors.border,
                  borderRadius: 8,
                  paddingHorizontal: 8,
                }}
              >
                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="Select From Date"
                  placeholderTextColor={themeColors.textSecondary}
                  style={{
                    flex: 1,
                    paddingVertical: 6,
                    color: themeColors.textPrimary,
                    fontSize: 13,
                  }}
                />
                <TouchableOpacity
                  onPress={() => {
                    const parts = endDate.split('-').map(Number);
                    if (parts.length === 3 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                      setCalYear(parts[0]);
                      setCalMonth(parts[1] - 1);
                    }
                    setCalendarTarget('to');
                  }}
                  style={{ padding: 4 }}
                >
                  <Image
                    source={require('../../assets/calendar.png')}
                    style={{ width: 16, height: 16 }}
                    resizeMode="contain"
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {[
              {
                label: 'Today',
                fn: () => {
                  const d = new Date().toISOString().split('T')[0];
                  setStartDate(d);
                  setEndDate(d);
                  loadReports({ startDate: d, endDate: d });
                },
              },
              {
                label: 'This Month',
                fn: () => {
                  const now = new Date();
                  const s = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
                  const e = now.toISOString().split('T')[0];
                  setStartDate(s);
                  setEndDate(e);
                  loadReports({ startDate: s, endDate: e });
                },
              },
              {
                label: 'Full Sem',
                fn: () => {
                  setStartDate('2026-11-30');
                  setEndDate('2027-04-28');
                  loadReports({ startDate: '2026-11-30', endDate: '2027-04-28' });
                },
              },
            ].map((p) => (
              <TouchableOpacity
                key={p.label}
                onPress={p.fn}
                style={{
                  borderWidth: 1,
                  borderColor: themeColors.border,
                  borderRadius: 6,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  backgroundColor: themeColors.bgLight,
                }}
              >
                <Text style={{ fontSize: 11, color: themeColors.textPrimary, fontWeight: '600' }}>{p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.descText, { color: themeColors.textSecondary, fontSize: 11 }]}>Subject</Text>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TouchableOpacity
              onPress={() => setShowSubjectModal(true)}
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: themeColors.border,
                borderRadius: 8,
                paddingHorizontal: 10,
                paddingVertical: 8,
                backgroundColor: themeColors.bgLight,
              }}
            >
              <Text style={{ color: themeColors.textPrimary, fontSize: 13 }} numberOfLines={1}>
                {selectedSubjectId
                  ? (() => {
                      const sub = (semesterAnalytics?.filterOptions?.subjects || []).find((s: any) => s.id === selectedSubjectId);
                      return sub ? `${sub.subject_code ? `${sub.subject_code} - ` : ''}${sub.subject_name}` : 'Selected Subject';
                    })()
                  : 'All Subjects'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                const now = new Date();
                const yyyy = now.getFullYear();
                const mm = String(now.getMonth() + 1).padStart(2, '0');
                const dd = String(now.getDate()).padStart(2, '0');
                const todayStr = `${yyyy}-${mm}-${dd}`;
                setStartDate(todayStr);
                setEndDate(todayStr);
                setCalYear(yyyy);
                setCalMonth(now.getMonth());
                setApplying(true);
                loadReports({ startDate: todayStr, endDate: todayStr });
              }}
              disabled={applying}
              style={{
                backgroundColor: '#EFF6FF',
                borderWidth: 1,
                borderColor: '#BFDBFE',
                borderRadius: 8,
                paddingHorizontal: 12,
                paddingVertical: 8,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: '#1D4ED8', fontSize: 12.5, fontWeight: '700' }}>Today</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setApplying(true);
                loadReports();
              }}
              disabled={applying}
              style={{
                backgroundColor: '#2563EB',
                borderRadius: 8,
                paddingHorizontal: 14,
                paddingVertical: 8,
                minWidth: 68,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {applying ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>Apply</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: themeColors.border }}>
            <Text style={[styles.descText, { color: themeColors.textPrimary, fontWeight: '700', marginBottom: 8 }]}>
              Download Excel (.xlsx) Workbooks
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
              {[
                { key: 'complete', label: 'Complete (6 Sheets)' },
                { key: 'daily_absentee', label: 'Daily Absentee' },
                { key: 'weekly_absentee', label: 'Weekly Absentee' },
                { key: 'monthly_absentee', label: 'Monthly Absentee' },
                { key: 'subject_wise', label: 'Subject-wise' },
                { key: 'defaulters', label: 'Defaulters (<75%)' },
                { key: 'consolidated_sections', label: 'Consolidated E/F/G' },
                { key: 'faculty_wise', label: 'Faculty-wise' },
              ].map((rep) => {
                const isSel = selectedReportType === rep.key;
                return (
                  <TouchableOpacity
                    key={rep.key}
                    onPress={() => setSelectedReportType(rep.key)}
                    style={{
                      backgroundColor: isSel ? '#16A34A' : themeColors.bgLight,
                      borderColor: isSel ? '#16A34A' : themeColors.border,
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
                        color: isSel ? '#FFFFFF' : themeColors.textPrimary,
                      }}
                    >
                      {rep.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              onPress={async () => {
                if (!startDate.trim() || !endDate.trim()) {
                  Alert.alert('Date Required', 'Please select From Date and To Date before downloading.');
                  return;
                }
                try {
                  const url = mobileApi.reports.getAttendanceExcelUrl({
                    reportType: selectedReportType,
                    startDate: startDate.trim(),
                    endDate: endDate.trim(),
                    subjectId: selectedSubjectId || undefined,
                  });
                  await Linking.openURL(url);
                } catch (err: any) {
                  Alert.alert('Download Failed', err?.message || 'Unable to open Excel download URL.');
                }
              }}
              style={{
                marginTop: 14,
                backgroundColor: '#1D6CE6',
                borderRadius: 27,
                height: 50,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                ...shadows.glowPrimary,
              }}
              activeOpacity={0.85}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 1 }}>
                DOWNLOAD
              </Text>
              <View
                style={{
                  position: 'absolute',
                  right: 7,
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: 'rgba(255, 255, 255, 0.18)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>↓</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Student Attendance Search */}
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={[styles.reportTitle, { color: themeColors.textPrimary, marginBottom: 8 }]}>
            Search Student Attendance
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleStudentSearch}
              placeholder="Enter Roll No or Name..."
              placeholderTextColor={themeColors.textMuted}
              returnKeyType="search"
              style={{
                flex: 1,
                borderWidth: 1,
                borderColor: themeColors.border,
                borderRadius: 10,
                paddingHorizontal: 12,
                paddingVertical: 8,
                fontSize: 13,
                color: themeColors.textPrimary,
              }}
            />
            <TouchableOpacity
              onPress={handleStudentSearch}
              disabled={searching}
              style={{
                backgroundColor: themeColors.primary,
                paddingHorizontal: 14,
                paddingVertical: 9,
                borderRadius: 10,
              }}
              activeOpacity={0.8}
            >
              {searching ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' }}>Search</Text>
              )}
            </TouchableOpacity>
          </View>

          {searchResults.length > 0 && (
            <View style={{ marginTop: 12, gap: 10 }}>
              {searchResults.map((stu) => (
                <View
                  key={stu.id}
                  style={{
                    borderWidth: 1,
                    borderColor: themeColors.border,
                    borderRadius: 12,
                    padding: 12,
                    backgroundColor: themeColors.bgLight,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '800', color: themeColors.textPrimary }}>
                        {stu.fullName}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: themeColors.textSecondary }}>
                        {stu.admissionNumber} • {stu.sectionName}
                      </Text>
                    </View>
                    <View style={{ backgroundColor: stu.percentage >= 75 ? '#DCFCE7' : '#FEE2E2', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                      <Text style={{ fontSize: 12.5, fontWeight: '800', color: stu.percentage >= 75 ? '#166534' : '#991B1B' }}>
                        {stu.percentage}%
                      </Text>
                    </View>
                  </View>

                  <Text style={{ fontSize: 11.5, color: themeColors.textSecondary, marginBottom: 6 }}>
                    Present: {stu.presentCount} / {stu.totalClasses} • Absent: {stu.absentCount}
                  </Text>

                  {stu.absentHistory?.length > 0 ? (
                    <View style={{ borderTopWidth: 1, borderTopColor: themeColors.border, paddingTop: 6 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#991B1B', marginBottom: 4 }}>
                        Absent History:
                      </Text>
                      {stu.absentHistory.slice(0, 8).map((ab: any, i: number) => (
                        <Text key={i} style={{ fontSize: 11, color: '#DC2626', marginBottom: 2 }}>
                          • {String(ab.date).slice(0, 10)} — Period {ab.periodNumber} ({ab.subjectName})
                        </Text>
                      ))}
                    </View>
                  ) : (
                    <Text style={{ fontSize: 11, color: '#16A34A', fontWeight: '600' }}>
                      No absences recorded.
                    </Text>
                  )}

                  <TouchableOpacity
                    onPress={async () => {
                      try {
                        const url = (mobileApi.reports as any).getStudentAttendanceExcelUrl(stu.id);
                        await Linking.openURL(url);
                      } catch (err: any) {
                        Alert.alert('Download Failed', err?.message || 'Unable to download student Excel.');
                      }
                    }}
                    style={{
                      marginTop: 10,
                      backgroundColor: '#1D6CE6',
                      borderRadius: 10,
                      paddingVertical: 8,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    activeOpacity={0.85}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>
                      ↓ Download Excel
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </View>

        {semesterAnalytics?.kpis && (
          <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <View style={[styles.topRow, { marginBottom: 10 }]}>
              <Text style={[styles.reportTitle, { color: themeColors.textPrimary }]}>Semester Attendance Analytics</Text>
              <View style={{ backgroundColor: '#EFF6FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                <Text style={{ color: '#2563EB', fontWeight: '800', fontSize: 14 }}>
                  {semesterAnalytics.kpis.overallAttendancePercentage ?? 0}%
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
              <View style={{ flex: 1, backgroundColor: '#F8FAFC', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: themeColors.border }}>
                <Text style={{ fontSize: 11, color: themeColors.textSecondary }}>Conducted</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: themeColors.textPrimary }}>
                  {semesterAnalytics.kpis.totalConductedSessions ?? 0} / {semesterAnalytics.kpis.totalScheduledSessions ?? 0}
                </Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#FEF2F2', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#FECACA' }}>
                <Text style={{ fontSize: 11, color: '#991B1B' }}>Absences</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#DC2626' }}>
                  {semesterAnalytics.kpis.totalAbsences ?? 0}
                </Text>
              </View>
              <View style={{ flex: 1, backgroundColor: '#FFFBEB', borderRadius: 10, padding: 8, borderWidth: 1, borderColor: '#FDE68A' }}>
                <Text style={{ fontSize: 11, color: '#92400E' }}>Below {semesterAnalytics.kpis.threshold ?? 75}%</Text>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#D97706' }}>
                  {semesterAnalytics.kpis.studentsBelowThreshold ?? 0}
                </Text>
              </View>
            </View>

            {(semesterAnalytics.sectionComparison || []).length > 0 && (
              <View style={{ marginBottom: 10 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: themeColors.textPrimary, marginBottom: 6 }}>
                  Section Comparison
                </Text>
                {(semesterAnalytics.sectionComparison || []).map((sec: any, idx: number) => (
                  <View
                    key={idx}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingVertical: 6,
                      borderBottomWidth: 1,
                      borderBottomColor: themeColors.border,
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: '600', color: themeColors.textPrimary }}>
                      {sec.sectionName || 'Section'}
                    </Text>
                    <Text style={{ fontSize: 12, color: themeColors.textSecondary }}>
                      {sec.attendancePercentage ?? 0}% • {sec.totalConductedSessions ?? 0} conducted • {sec.studentsBelowThreshold ?? 0} &lt;75%
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {(semesterAnalytics.defaulters || []).length > 0 && (() => {
              const seen = new Set<string>();
              const uniqueDefaulters = (semesterAnalytics.defaulters || []).filter((def: any) => {
                const key = (def.registerNumber || def.studentName || '').toString().trim().toUpperCase();
                if (!key || seen.has(key)) return false;
                seen.add(key);
                return true;
              });
              return (
                <View style={{ marginBottom: 8 }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#991B1B', marginBottom: 6 }}>
                    Attendance Shortage (&lt;{semesterAnalytics.kpis.threshold ?? 75}%)
                  </Text>
                  <View style={{ borderWidth: 1, borderColor: '#FECACA', borderRadius: 10, overflow: 'hidden', backgroundColor: '#FEF2F2' }}>
                    <View style={{ flexDirection: 'row', backgroundColor: '#FEE2E2', paddingVertical: 6, paddingHorizontal: 10, borderBottomWidth: 1, borderBottomColor: '#FECACA' }}>
                      <Text style={{ width: 34, fontSize: 11, fontWeight: '800', color: '#991B1B' }}>S.No</Text>
                      <Text style={{ flex: 1, fontSize: 11, fontWeight: '800', color: '#991B1B' }}>Name</Text>
                      <Text style={{ width: 104, fontSize: 11, fontWeight: '800', color: '#991B1B' }}>Roll No</Text>
                      <Text style={{ width: 44, fontSize: 11, fontWeight: '800', color: '#991B1B', textAlign: 'right' }}>%</Text>
                    </View>
                    {uniqueDefaulters.map((def: any, idx: number) => (
                      <View
                        key={`def-${def.registerNumber || idx}`}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          paddingVertical: 7,
                          paddingHorizontal: 10,
                          borderBottomWidth: idx < uniqueDefaulters.length - 1 ? 1 : 0,
                          borderBottomColor: '#FECACA',
                        }}
                      >
                        <Text style={{ width: 34, fontSize: 11.5, fontWeight: '700', color: '#7F1D1D' }}>{idx + 1}</Text>
                        <Text style={{ flex: 1, fontSize: 11.5, fontWeight: '600', color: '#7F1D1D', paddingRight: 6 }} numberOfLines={1}>
                          {def.studentName || '—'}
                        </Text>
                        <Text style={{ width: 104, fontSize: 11, fontWeight: '600', color: '#991B1B' }} numberOfLines={1}>
                          {def.registerNumber || '—'}
                        </Text>
                        <Text style={{ width: 44, fontSize: 11.5, fontWeight: '800', color: '#DC2626', textAlign: 'right' }}>
                          {def.attendancePercentage ?? 0}%
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              );
            })()}

            {Boolean(semesterAnalytics.sourceDiscrepancies?.[0]?.description) && (
              <View style={{ backgroundColor: '#FFFBEB', borderRadius: 8, padding: 8, borderWidth: 1, borderColor: '#FDE68A', marginTop: 4 }}>
                <Text style={{ fontSize: 11.5, color: '#92400E' }}>
                  Note: {semesterAnalytics.sourceDiscrepancies[0].description}
                </Text>
              </View>
            )}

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

      <Modal visible={showSubjectModal} transparent animationType="slide" onRequestClose={() => setShowSubjectModal(false)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setShowSubjectModal(false)}
        >
          <View style={{ backgroundColor: themeColors.bgCard, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 16, maxHeight: '70%' }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: themeColors.textPrimary, marginBottom: 10 }}>
              Select Subject
            </Text>
            <ScrollView>
              <TouchableOpacity
                onPress={() => {
                  setSelectedSubjectId('');
                  setShowSubjectModal(false);
                  loadReports({ subjectId: '' });
                }}
                style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: themeColors.border }}
              >
                <Text style={{ fontSize: 14, color: !selectedSubjectId ? '#2563EB' : themeColors.textPrimary, fontWeight: !selectedSubjectId ? '700' : '400' }}>
                  All Subjects
                </Text>
              </TouchableOpacity>
              {(semesterAnalytics?.filterOptions?.subjects || []).map((sub: any) => (
                <TouchableOpacity
                  key={sub.id}
                  onPress={() => {
                    setSelectedSubjectId(sub.id);
                    setShowSubjectModal(false);
                    loadReports({ subjectId: sub.id });
                  }}
                  style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: themeColors.border }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      color: selectedSubjectId === sub.id ? '#2563EB' : themeColors.textPrimary,
                      fontWeight: selectedSubjectId === sub.id ? '700' : '400',
                    }}
                  >
                    {sub.subject_code ? `${sub.subject_code} - ` : ''}{sub.subject_name}
                  </Text>
                </TouchableOpacity>
              ))}
              <Modal visible={calendarTarget !== null} transparent animationType="fade" onRequestClose={() => setCalendarTarget(null)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 }}
          activeOpacity={1}
          onPress={() => setCalendarTarget(null)}
        >
          <View
            style={{ backgroundColor: themeColors.bgCard, borderRadius: 16, padding: 16, width: '100%', maxWidth: 340 }}
            onStartShouldSetResponder={() => true}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <TouchableOpacity
                onPress={() => {
                  if (calMonth === 0) {
                    setCalYear((y) => y - 1);
                    setCalMonth(11);
                  } else {
                    setCalMonth((m) => m - 1);
                  }
                }}
                style={{ padding: 8 }}
              >
                <Text style={{ fontSize: 18, fontWeight: '700', color: themeColors.textPrimary }}>‹</Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 15, fontWeight: '700', color: themeColors.textPrimary }}>
                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][calMonth]} {calYear}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (calMonth === 11) {
                    setCalYear((y) => y + 1);
                    setCalMonth(0);
                  } else {
                    setCalMonth((m) => m + 1);
                  }
                }}
                style={{ padding: 8 }}
              >
                <Text style={{ fontSize: 18, fontWeight: '700', color: themeColors.textPrimary }}>›</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', marginBottom: 6 }}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '700', color: themeColors.textSecondary }}>
                  {d}
                </Text>
              ))}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {(() => {
                const firstDay = new Date(calYear, calMonth, 1).getDay();
                const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
                const cells: (number | null)[] = [];
                for (let i = 0; i < firstDay; i++) cells.push(null);
                for (let d = 1; d <= daysInMonth; d++) cells.push(d);
                const selectedVal = calendarTarget === 'from' ? startDate : endDate;

                return cells.map((day, idx) => {
                  if (!day) return <View key={`empty-${idx}`} style={{ width: '14.28%', height: 36 }} />;
                  const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isSel = iso === selectedVal;
                  return (
                    <TouchableOpacity
                      key={iso}
                      onPress={() => {
                        if (calendarTarget === 'from') {
                          setStartDate(iso);
                          loadReports({ startDate: iso });
                        } else {
                          setEndDate(iso);
                          loadReports({ endDate: iso });
                        }
                        setCalendarTarget(null);
                      }}
                      style={{
                        width: '14.28%',
                        height: 36,
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderRadius: 18,
                        backgroundColor: isSel ? '#2563EB' : 'transparent',
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: isSel ? '700' : '500', color: isSel ? '#FFFFFF' : themeColors.textPrimary }}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                });
              })()}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
      <Modal visible={calendarTarget !== null} transparent animationType="fade" onRequestClose={() => setCalendarTarget(null)}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center', padding: 20 }}
          activeOpacity={1}
          onPress={() => setCalendarTarget(null)}
        >
          <View
            style={{ backgroundColor: themeColors.bgCard, borderRadius: 16, padding: 16, width: '100%', maxWidth: 340 }}
            onStartShouldSetResponder={() => true}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <TouchableOpacity
                onPress={() => {
                  if (calMonth === 0) {
                    setCalYear((y) => y - 1);
                    setCalMonth(11);
                  } else {
                    setCalMonth((m) => m - 1);
                  }
                }}
                style={{ padding: 8 }}
              >
                <Text style={{ fontSize: 18, fontWeight: '700', color: themeColors.textPrimary }}>‹</Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 15, fontWeight: '700', color: themeColors.textPrimary }}>
                {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][calMonth]} {calYear}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (calMonth === 11) {
                    setCalYear((y) => y + 1);
                    setCalMonth(0);
                  } else {
                    setCalMonth((m) => m + 1);
                  }
                }}
                style={{ padding: 8 }}
              >
                <Text style={{ fontSize: 18, fontWeight: '700', color: themeColors.textPrimary }}>›</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', marginBottom: 6 }}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '700', color: themeColors.textSecondary }}>
                  {d}
                </Text>
              ))}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {(() => {
                const firstDay = new Date(calYear, calMonth, 1).getDay();
                const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
                const cells: (number | null)[] = [];
                for (let i = 0; i < firstDay; i++) cells.push(null);
                for (let d = 1; d <= daysInMonth; d++) cells.push(d);
                const selectedVal = calendarTarget === 'from' ? startDate : endDate;

                return cells.map((day, idx) => {
                  if (!day) return <View key={`empty-${idx}`} style={{ width: '14.28%', height: 36 }} />;
                  const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const isSel = iso === selectedVal;
                  return (
                    <TouchableOpacity
                      key={iso}
                      onPress={() => {
                        if (calendarTarget === 'from') {
                          setStartDate(iso);
                          loadReports({ startDate: iso });
                        } else {
                          setEndDate(iso);
                          loadReports({ endDate: iso });
                        }
                        setCalendarTarget(null);
                      }}
                      style={{
                        width: '14.28%',
                        height: 36,
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderRadius: 18,
                        backgroundColor: isSel ? '#2563EB' : 'transparent',
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: isSel ? '700' : '500', color: isSel ? '#FFFFFF' : themeColors.textPrimary }}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                });
              })()}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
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
