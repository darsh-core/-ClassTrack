import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { mobileApi } from '../services/mobileApi';
import { useAuth } from '../context/AuthContext';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function ParentsScreen() {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const res = await mobileApi.students.getAll();
        if (res.success && Array.isArray(res.students)) {
          setStudents(res.students);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = students.filter((s) =>
    (s.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.emergency_contact || '').includes(search) ||
    (s.admission_number || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.bgLight }]} contentContainerStyle={[styles.content, { paddingBottom: 110 }]}>
      <View style={styles.banner}>
        <Text style={[styles.bannerTitle, { color: themeColors.textPrimary }]}>Parent & Guardian Directory</Text>
        <Text style={styles.bannerSub}>
          {user?.institute?.name || 'Sri Krishna College of Technology'} • Total {students.length} Student Links
        </Text>
      </View>

      <TextInput
        style={[styles.searchInput, { backgroundColor: themeColors.bgInput, borderColor: themeColors.border, color: themeColors.textPrimary }]}
        placeholder="Search by student name or contact number..."
        placeholderTextColor="#94A3B8"
        value={search}
        onChangeText={setSearch}
      />

      <Text style={[styles.sectionHeader, { color: themeColors.textPrimary }]}>Linked Guardians</Text>
      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
      ) : (
        <View style={styles.list}>
          {filtered.map((s, idx) => (
            <View key={s.id || idx} style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={[styles.parentTitle, { color: themeColors.textPrimary }]}>Guardian of {s.full_name}</Text>
                  <Text style={styles.studentReg}>Reg: {s.admission_number} • Roll: {s.roll_number || idx + 1}</Text>
                </View>
                <View style={styles.relBadge}>
                  <Text style={styles.relBadgeText}>Primary</Text>
                </View>
              </View>

              <View style={styles.divider} />

              <View style={styles.contactRow}>
                <Text style={[styles.contactLabel, { color: themeColors.textSecondary }]}>Phone:</Text>
                <Text style={[styles.contactVal, { color: themeColors.textPrimary }]}>📞 {s.emergency_contact || '9943715491'}</Text>
              </View>

              <View style={styles.contactRow}>
                <Text style={[styles.contactLabel, { color: themeColors.textSecondary }]}>Residence:</Text>
                <Text style={[styles.contactVal, { color: themeColors.textPrimary }]}>{s.address || 'Coimbatore, Tamil Nadu'}</Text>
              </View>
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
    marginBottom: 16,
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
  searchInput: {
    fontFamily: 'PlusJakartaSans-Medium',
    backgroundColor: colors.bgCard,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.textPrimary,
    marginBottom: 16,
  },
  sectionHeader: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 16,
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
  parentTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  studentReg: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: '#2563EB',
    marginTop: 2,
  },
  relBadge: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  relBadgeText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    color: '#15803D',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  contactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  contactLabel: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: '#64748B',
  },
  contactVal: {
    fontFamily: 'PlusJakartaSans-SemiBold',
    fontSize: 12,
    color: colors.textPrimary,
    maxWidth: '75%',
    textAlign: 'right',
  },
});
