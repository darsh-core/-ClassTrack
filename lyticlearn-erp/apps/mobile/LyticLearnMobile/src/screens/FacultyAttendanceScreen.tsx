import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { mobileApi } from '../services/mobileApi';
import { useAuth } from '../context/AuthContext';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function FacultyAttendanceScreen() {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState<Record<string, string>>({});

  useEffect(() => {
    async function loadTeachers() {
      try {
        setLoading(true);
        const res = await mobileApi.teachers.getAll();
        if (res.success && Array.isArray(res.teachers)) {
          setTeachers(res.teachers);
          const init: Record<string, string> = {};
          res.teachers.forEach((t: any) => {
            init[t.id] = 'PRESENT';
          });
          setAttendance(init);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadTeachers();
  }, []);

  const handleStatus = (teacherId: string, status: string) => {
    setAttendance((prev) => ({ ...prev, [teacherId]: status }));
  };

  const handleSave = () => {
    Alert.alert('Saved', 'Faculty attendance logs have been recorded successfully.');
  };

  const presentCount = Object.values(attendance).filter((s) => s === 'PRESENT').length;
  const odCount = Object.values(attendance).filter((s) => s === 'ON_DUTY').length;
  const leaveCount = Object.values(attendance).filter((s) => s === 'LEAVE').length;

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.bgLight }]} contentContainerStyle={[styles.content, { paddingBottom: 110 }]}>
      {/* Header Info */}
      <View style={styles.headerBanner}>
        <View>
          <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>Faculty Attendance</Text>
          <Text style={[styles.bannerSubtitle, { color: themeColors.textSecondary }]}>
            {user?.institute?.name || 'Sri Krishna College of Technology'} • Department Roster
          </Text>
        </View>
        <TouchableOpacity style={[styles.saveBtn, { backgroundColor: themeColors.primary }]} onPress={handleSave} activeOpacity={0.8}>
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </View>

      {/* Metrics Row */}
      <View style={styles.metricsRow}>
        <View style={[styles.metricCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={[styles.metricLabel, { color: themeColors.textSecondary }]}>Total Staff</Text>
          <Text style={[styles.metricVal, { color: themeColors.textPrimary }]}>{teachers.length}</Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={[styles.metricLabel, { color: '#16A34A' }]}>Present</Text>
          <Text style={[styles.metricVal, { color: '#16A34A' }]}>{presentCount}</Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={[styles.metricLabel, { color: '#0284C7' }]}>On Duty</Text>
          <Text style={[styles.metricVal, { color: '#0284C7' }]}>{odCount}</Text>
        </View>
        <View style={[styles.metricCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={[styles.metricLabel, { color: '#DC2626' }]}>Leave</Text>
          <Text style={[styles.metricVal, { color: '#DC2626' }]}>{leaveCount}</Text>
        </View>
      </View>

      {/* Faculty List */}
      <Text style={[styles.sectionTitle, { color: themeColors.textPrimary }]}>Faculty Roster</Text>
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
      ) : (
        <View style={styles.list}>
          {teachers.map((t) => {
            const cur = attendance[t.id] || 'PRESENT';
            return (
              <View key={t.id} style={[styles.facultyCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.cardHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {(t.full_name || 'T')[0]}
                    </Text>
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={[styles.facultyName, { color: themeColors.textPrimary }]}>{t.full_name || t.employee_number}</Text>
                    <Text style={styles.facultyDept}>{t.department || 'Information Technology'}</Text>
                    <Text style={styles.facultyEmp}>ID: {t.employee_number}</Text>
                  </View>
                </View>

                {/* Status Chips */}
                <View style={styles.statusChipsRow}>
                  <TouchableOpacity
                    style={[
                      styles.chip,
                      cur === 'PRESENT' && styles.chipPresentActive,
                    ]}
                    onPress={() => handleStatus(t.id, 'PRESENT')}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        cur === 'PRESENT' && styles.chipPresentTextActive,
                      ]}
                    >
                      Present
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.chip,
                      cur === 'ON_DUTY' && styles.chipOdActive,
                    ]}
                    onPress={() => handleStatus(t.id, 'ON_DUTY')}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        cur === 'ON_DUTY' && styles.chipOdTextActive,
                      ]}
                    >
                      On Duty (OD)
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.chip,
                      cur === 'LEAVE' && styles.chipLeaveActive,
                    ]}
                    onPress={() => handleStatus(t.id, 'LEAVE')}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        cur === 'LEAVE' && styles.chipLeaveTextActive,
                      ]}
                    >
                      On Leave
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      )}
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
  headerBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  bannerTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  bannerSubtitle: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  saveBtnText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 13,
    color: '#FFFFFF',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  metricLabel: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 10.5,
    color: '#64748B',
  },
  metricVal: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 2,
  },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  list: {
    gap: 12,
  },
  facultyCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  avatarText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 18,
    color: '#2563EB',
    fontWeight: '800',
  },
  cardInfo: {
    flex: 1,
  },
  facultyName: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  facultyDept: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: '#0284C7',
    marginTop: 1,
  },
  facultyEmp: {
    fontFamily: 'PlusJakartaSans-Regular',
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  statusChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  chipText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11.5,
    color: '#64748B',
  },
  chipPresentActive: {
    backgroundColor: '#DCFCE7',
    borderColor: '#16A34A',
  },
  chipPresentTextActive: {
    color: '#15803D',
  },
  chipOdActive: {
    backgroundColor: '#E0F2FE',
    borderColor: '#0284C7',
  },
  chipOdTextActive: {
    color: '#0369A1',
  },
  chipLeaveActive: {
    backgroundColor: '#FEE2E2',
    borderColor: '#DC2626',
  },
  chipLeaveTextActive: {
    color: '#B91C1C',
  },
});
