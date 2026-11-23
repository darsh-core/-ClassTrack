import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

export default function TeachersScreen() {
  const { isDark, colors: themeColors } = useTheme();
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadTeachers = async () => {
    try {
      const res = await mobileApi.teachers.getAll();
      if (res.success) {
        setTeachers(res.teachers || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  const getInitials = (name?: string) => {
    if (!name) return 'T';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.bgLight }]}>
      <View style={styles.headerStrip}>
        <Text style={[styles.headerTitle, { color: themeColors.textPrimary }]}>Faculty & Staff Directory</Text>
        <Text style={styles.headerCount}>{teachers.length} members</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Fetching faculty roster...</Text>
        </View>
      ) : (
        <FlatList
          data={teachers}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadTeachers();
              }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={styles.cardRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(item.full_name)}</Text>
                </View>

                <View style={styles.cardBody}>
                  <View style={styles.topRow}>
                    <Text style={[styles.name, { color: themeColors.textPrimary }]}>{item.full_name}</Text>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusText}>{item.status}</Text>
                    </View>
                  </View>

                  <View style={styles.pillsRow}>
                    <View style={styles.empPill}>
                      <Text style={styles.empText}>ID: {item.employee_number}</Text>
                    </View>
                    <View style={styles.deptPill}>
                      <Text style={styles.deptText}>
                        Dept: {item.department || 'General'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.contactRow}>
                    <Text style={[styles.contactItem, { color: themeColors.textSecondary }]} >
                      Email: {item.email}
                    </Text>
                    {item.phone && (
                      <Text style={[styles.contactItem, { color: themeColors.textSecondary }]}>Phone: {item.phone}</Text>
                    )}
                  </View>
                </View>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyEmoji, { fontSize: 16, fontWeight: "800", color: themeColors.primary }]}>[Faculty]</Text>
              <Text style={styles.emptyTitle}>No faculty members found</Text>
              <Text style={styles.emptySub}>Staff assignments will be listed here</Text>
            </View>
          }
          contentContainerStyle={[styles.listContent, { paddingBottom: 110 }]}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgLight,
  },
  headerStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  headerCount: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: colors.textSecondary,
    fontSize: 13,
  },
  listContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    ...shadows.glowPrimary,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
  },
  cardBody: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statusBadge: {
    backgroundColor: colors.successBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.accentEmerald,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  empPill: {
    backgroundColor: colors.bgLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  empText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  deptPill: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  deptText: {
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  contactRow: {
    flexDirection: 'column',
    gap: 2,
  },
  contactItem: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptySub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
