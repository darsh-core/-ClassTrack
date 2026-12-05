import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function ClassSectionScreen() {
  const { colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [sections, setSections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadSections = useCallback(async () => {
    try {
      const [secRes, dashRes] = await Promise.all([
        mobileApi.academics.getSections().catch(() => ({ sections: [] })),
        mobileApi.dashboard.get().catch(() => null),
      ]);
      const summaryMap: Record<string, any> = {};
      if (Array.isArray(dashRes?.sectionsSummary)) {
        for (const s of dashRes.sectionsSummary) {
          summaryMap[s.sectionId] = s;
        }
      }
      const list = (secRes?.sections || []).map((sec: any) => {
        const sum = summaryMap[sec.id] || {};
        return {
          id: sec.id,
          className: sec.class_name || sum.className || '—',
          sectionName: sec.section_name || sum.sectionName || '—',
          academicYear: sec.academic_year_name || '—',
          classTeacher: sec.class_teacher_name || sum.tutorName || 'Not Assigned',
          strength: Number(sec.student_count ?? sum.totalStudents ?? 0),
          attendancePct: sum.attendancePercentage ?? null,
        };
      });
      setSections(list);
    } catch (err) {
      console.error('Failed to load sections:', err);
      setSections([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSections();
  }, [loadSections]);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.bgLight, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: themeColors.bgLight }]}
      contentContainerStyle={[styles.content, { paddingBottom: 110 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadSections();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <View style={styles.banner}>
        <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>Class & Section Directory</Text>
        <Text style={styles.bannerSub}>
          {user?.institute?.name || 'Academic Portal'}
        </Text>
      </View>

      <Text style={[styles.sectionHeader, { color: themeColors.textPrimary }]}>
        Active Classes & Sections ({sections.length})
      </Text>
      {sections.length === 0 ? (
        <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, alignItems: 'center', paddingVertical: 28 }]}>
          <Text style={[styles.metaLabel, { color: themeColors.textSecondary }]}>
            No classes or sections found in database.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {sections.map((sec) => (
            <View key={sec.id} style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={[styles.className, { color: themeColors.textPrimary }]}>{sec.className}</Text>
                  <Text style={styles.sectionName}>{sec.sectionName}</Text>
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{sec.academicYear}</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: themeColors.textSecondary }]}>Class Advisor:</Text>
                <Text style={[styles.metaVal, { color: themeColors.textPrimary }]}>{sec.classTeacher}</Text>
              </View>

              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { color: themeColors.textSecondary }]}>Student Strength:</Text>
                <Text style={[styles.metaVal, { color: '#16A34A', fontWeight: '800' }]}>
                  {sec.strength} Enrolled Students
                </Text>
              </View>

              {sec.attendancePct !== null && (
                <View style={styles.metaRow}>
                  <Text style={[styles.metaLabel, { color: themeColors.textSecondary }]}>Overall Attendance:</Text>
                  <Text style={[styles.metaVal, { color: themeColors.textPrimary }]}>{sec.attendancePct}%</Text>
                </View>
              )}
            </View>
          ))}
        </View>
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
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  className: {
    fontFamily: 'Roboto',
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  sectionName: {
    fontFamily: 'Roboto',
    fontSize: 13,
    color: '#0284C7',
    marginTop: 2,
  },
  badge: {
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  badgeText: {
    fontFamily: 'Roboto',
    fontSize: 11,
    color: '#0369A1',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  metaLabel: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    color: '#64748B',
  },
  metaVal: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    color: colors.textPrimary,
  },
});
