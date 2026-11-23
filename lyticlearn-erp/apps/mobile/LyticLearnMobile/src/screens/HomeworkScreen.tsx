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

export default function HomeworkScreen() {
  const { isDark, colors: themeColors } = useTheme();
  const [homeworkList, setHomeworkList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadHomework = async () => {
    try {
      const res = await mobileApi.homework.getAll();
      if (res.success) {
        setHomeworkList(res.homework || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadHomework();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: themeColors.bgLight }]}>
      <View style={styles.headerStrip}>
        <Text style={styles.headerTitle}>Assignments & Homework</Text>
        <Text style={styles.headerSub}>{homeworkList.length} active tasks</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Fetching assignments...</Text>
        </View>
      ) : (
        <FlatList
          data={homeworkList}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadHomework();
              }}
              tintColor={colors.primary}
            />
          }
          renderItem={({ item }) => (
            <View style={[styles.card, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
              <View style={styles.cardTop}>
                <View style={styles.subjectPill}>
                  <Text style={styles.subjectText}>{item.subject_name}</Text>
                </View>
                <View style={styles.dueBadge}>
                  <Text style={styles.dueText}>
                    ⏰ Due: {item.due_date ? new Date(item.due_date).toLocaleDateString() : 'TBA'}
                  </Text>
                </View>
              </View>

              <Text style={styles.title}>{item.title}</Text>

              {item.description ? (
                <Text style={styles.desc}>{item.description}</Text>
              ) : null}

              <View style={styles.cardFooter}>
                <Text style={styles.footerClass}>
                  Class: {item.class_name} • {item.section_name}
                </Text>
                <Text style={styles.footerTeacher}>
                  By {item.teacher_name || 'Faculty Staff'}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyEmoji, { fontSize: 16, fontWeight: "800", color: "#2563EB" }]}>[All Clear]</Text>
              <Text style={styles.emptyTitle}>All Caught Up!</Text>
              <Text style={styles.emptySub}>No pending assignments right now</Text>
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
  headerSub: {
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
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  subjectPill: {
    backgroundColor: colors.infoBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  subjectText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accentCyan,
    textTransform: 'uppercase',
  },
  dueBadge: {
    backgroundColor: colors.warningBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  dueText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accentAmber,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
    letterSpacing: -0.2,
  },
  desc: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerClass: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  footerTeacher: {
    fontSize: 11,
    color: colors.textMuted,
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
