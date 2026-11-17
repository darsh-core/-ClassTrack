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

export default function ClassSectionScreen() {
  const { user } = useAuth();

  const sections = [
    {
      className: 'III Year IT',
      sectionName: 'Section E',
      academicYear: '2026-2027',
      classTeacher: 'Dr. M. Sangeetha',
      strength: 63,
      room: 'IT Block - Hall 304',
      hod: 'Dr T Rajesh Kumar',
    },
    {
      className: 'III Year IT',
      sectionName: 'Section A',
      academicYear: '2026-2027',
      classTeacher: 'Prof. S. Karthikeyan',
      strength: 60,
      room: 'IT Block - Hall 301',
      hod: 'Dr T Rajesh Kumar',
    },
    {
      className: 'III Year IT',
      sectionName: 'Section B',
      academicYear: '2026-2027',
      classTeacher: 'Prof. R. Priya',
      strength: 62,
      room: 'IT Block - Hall 302',
      hod: 'Dr T Rajesh Kumar',
    },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.banner}>
        <Text style={styles.bannerTitle}>Class & Section Directory</Text>
        <Text style={styles.bannerSub}>
          {user?.institute?.name || 'Sri Krishna College of Technology'} • Department of IT
        </Text>
      </View>

      <Text style={styles.sectionHeader}>Active Classes & Sections</Text>
      <View style={styles.list}>
        {sections.map((sec, idx) => (
          <View key={idx} style={styles.card}>
            <View style={styles.cardTop}>
              <View>
                <Text style={styles.className}>{sec.className}</Text>
                <Text style={styles.sectionName}>{sec.sectionName}</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{sec.academicYear}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Class Advisor:</Text>
              <Text style={styles.metaVal}>{sec.classTeacher}</Text>
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>HOD In-Charge:</Text>
              <Text style={styles.metaVal}>{sec.hod}</Text>
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Student Strength:</Text>
              <Text style={[styles.metaVal, { color: '#16A34A', fontWeight: '800' }]}>
                {sec.strength} Enrolled Students
              </Text>
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Lecture Hall:</Text>
              <Text style={styles.metaVal}>{sec.room}</Text>
            </View>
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
    color: '#0F172A',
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
    color: '#0F172A',
    marginBottom: 12,
  },
  list: {
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionName: {
    fontFamily: 'PlusJakartaSans-SemiBold',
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
    fontFamily: 'PlusJakartaSans-Bold',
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
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12.5,
    color: '#64748B',
  },
  metaVal: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 12.5,
    color: '#0F172A',
  },
});
