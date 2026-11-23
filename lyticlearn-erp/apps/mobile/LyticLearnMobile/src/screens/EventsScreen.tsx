import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

interface EventsScreenProps {
  onBack?: () => void;
}

export default function EventsScreen({ onBack }: EventsScreenProps) {
  const { isDark, colors: themeColors } = useTheme();
  const events = [
    {
      id: '1',
      title: 'Annual Sports Meet 2026',
      date: 'Nov 08, 2026',
      time: '08:30 AM - 04:00 PM',
      venue: 'Main School Stadium',
      description: 'Track and field events, inter-house relays, march past, and award ceremony.',
      category: 'Sports',
    },
    {
      id: '2',
      title: 'Science Fair & Tech Innovation Expo',
      date: 'Nov 22, 2026',
      time: '09:00 AM - 02:30 PM',
      venue: 'Science Block & Auditorium',
      description: 'Robotics demonstrations, working science models, and environmental exhibits.',
      category: 'Academic',
    },
    {
      id: '3',
      title: 'Children’s Day Cultural Carnival',
      date: 'Nov 14, 2026',
      time: '10:00 AM - 01:00 PM',
      venue: 'School Amphitheatre',
      description: 'Special teacher performances, food stalls, fun games, and cultural dance.',
      category: 'Celebration',
    },
    {
      id: '4',
      title: 'Inter-School Debate Championship',
      date: 'Dec 05, 2026',
      time: '10:30 AM - 03:00 PM',
      venue: 'Seminar Hall 1',
      description: 'Topic: "Artificial Intelligence in Modern Secondary Education: Boon or Bane?"',
      category: 'Competition',
    },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColors.bgLight }]} contentContainerStyle={[styles.content, { paddingBottom: 110 }]}>
      <View style={styles.banner}>
        <Image
          source={require('../../assets/events.png')}
          style={styles.bannerIcon}
          resizeMode="contain"
        />
        <View style={styles.bannerText}>
          <Text style={styles.bannerTitle}>Campus Events & Activities</Text>
          <Text style={styles.bannerSub}>Stay updated with student events and schedules</Text>
        </View>
      </View>

      <Text style={styles.sectionHeader}>Upcoming School Events</Text>
      <View style={styles.list}>
        {events.map((ev) => (
          <View key={ev.id} style={[styles.eventCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
            <View style={styles.eventHeader}>
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{ev.category}</Text>
              </View>
              <Text style={styles.eventDate}>Date: {ev.date}</Text>
            </View>

            <Text style={styles.eventTitle}>{ev.title}</Text>
            <Text style={styles.eventDescription}>{ev.description}</Text>

            <View style={styles.metaRow}>
              <Text style={styles.metaItem}>⏰ {ev.time}</Text>
              <Text style={styles.metaItem}>Venue: {ev.venue}</Text>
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
    backgroundColor: colors.bgLight,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  banner: {
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  bannerIcon: {
    width: 52,
    height: 52,
    marginRight: 14,
  },
  bannerText: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  bannerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 3,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  list: {
    gap: 12,
  },
  eventCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.subtle,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryBadge: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoryText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  eventDate: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
    letterSpacing: -0.3,
  },
  eventDescription: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  metaItem: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
});
