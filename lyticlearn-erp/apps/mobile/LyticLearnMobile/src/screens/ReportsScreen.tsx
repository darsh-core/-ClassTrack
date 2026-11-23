import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function ReportsScreen() {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();

  const reportItems = [
    {
      title: 'Student Attendance Summary Report',
      period: 'Fall Semester 2026',
      metric: '90.5% Average Attendance',
      highlight: '#16A34A',
      desc: 'Complete audit of student roll calls, present ratios, and long leaves.',
    },
    {
      title: 'Course-wise Academic Pass Percentages',
      period: 'Continuous Assessment - 2',
      metric: '97.2% Pass Percentage',
      highlight: '#0284C7',
      desc: 'Subject analytics across Web Dev, Cloud, DBMS, ML, and Networks.',
    },
    {
      title: 'Department Fee Reconciliation Report',
      period: 'Academic Year 2026-27',
      metric: '100% Reconciled',
      highlight: '#7C3AED',
      desc: 'All 63 student tuition and van fee invoices fully cleared.',
    },
    {
      title: 'Faculty Teaching & Workload Report',
      period: 'Fall Semester 2026',
      metric: '18 Contact Hours / Week',
      highlight: '#D97706',
      desc: 'Faculty lecture schedules, laboratory batches, and mentoring assignments.',
    },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.bgLight }]} contentContainerStyle={[styles.content, { paddingBottom: 110 }]}>
      <View style={styles.banner}>
        <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>Executive & Academic Reports</Text>
        <Text style={styles.bannerSub}>
          {user?.institute?.name || 'Sri Krishna College of Technology'} • Official Audits
        </Text>
      </View>

      <Text style={[styles.sectionHeader, { color: themeColors.textPrimary }]}>Generated Reports</Text>
      <View style={styles.list}>
        {reportItems.map((r, idx) => (
          <View key={idx} style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <View style={styles.topRow}>
              <Text style={[styles.reportTitle, { color: themeColors.textPrimary }]}>{r.title}</Text>
              <Text style={[styles.metricText, { color: r.highlight }]}>{r.metric}</Text>
            </View>
            <Text style={styles.periodText}>{r.period}</Text>
            <Text style={[styles.descText, { color: themeColors.textSecondary }]}>{r.desc}</Text>
          </View>
        ))}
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 20,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  bannerSub: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  sectionHeader: {
    fontFamily: 'PlusJakartaSans-Bold',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  metricText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12.5,
    fontWeight: '800',
  },
  periodText: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 11.5,
    color: '#0284C7',
    marginTop: 4,
  },
  descText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 6,
    lineHeight: 18,
  },
});
