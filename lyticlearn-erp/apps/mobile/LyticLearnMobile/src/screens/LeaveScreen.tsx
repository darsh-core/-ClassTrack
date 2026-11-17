import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { colors, shadows } from '../theme/theme';

interface LeaveScreenProps {
  onBack?: () => void;
}

export default function LeaveScreen({ onBack }: LeaveScreenProps) {
  const [leaveType, setLeaveType] = useState('Sick Leave');
  const [startDate, setStartDate] = useState('2026-10-25');
  const [endDate, setEndDate] = useState('2026-10-26');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [history, setHistory] = useState([
    {
      id: '1',
      type: 'Medical Leave',
      dates: '12 Oct 2026 - 13 Oct 2026',
      status: 'APPROVED',
      reason: 'Viral fever rest advised by pediatrician.',
    },
    {
      id: '2',
      type: 'Casual Leave',
      dates: '28 Sep 2026',
      status: 'APPROVED',
      reason: 'Family function at hometown.',
    },
  ]);

  const handleSubmit = () => {
    if (!reason.trim()) {
      Alert.alert('Missing Reason', 'Please provide a reason for the leave application.');
      return;
    }
    const newEntry = {
      id: Date.now().toString(),
      type: leaveType,
      dates: `${startDate} to ${endDate}`,
      status: 'SUBMITTED',
      reason: reason.trim(),
    };
    setHistory([newEntry, ...history]);
    setReason('');
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Student Banner */}
      <View style={styles.headerCard}>
        <Text style={styles.headerTitle}>Leave Intimation & Requests</Text>
        <Text style={styles.headerSub}>Submit leave application for Darshini B (Class 10 - A)</Text>
      </View>

      {submitted && (
        <View style={styles.successBanner}>
          <Text style={styles.successText}>✓ Leave request submitted to Class Teacher for approval.</Text>
        </View>
      )}

      {/* New Application Form */}
      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Apply for Leave</Text>

        <Text style={styles.label}>Leave Type</Text>
        <View style={styles.chipRow}>
          {['Sick Leave', 'Casual Leave', 'Family Event', 'Emergency'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[styles.chip, leaveType === type && styles.chipActive]}
              onPress={() => setLeaveType(type)}
            >
              <Text style={[styles.chipText, leaveType === type && styles.chipTextActive]}>
                {type}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.dateRow}>
          <View style={styles.dateField}>
            <Text style={styles.label}>From Date</Text>
            <TextInput
              style={styles.input}
              value={startDate}
              onChangeText={setStartDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#94A3B8"
            />
          </View>
          <View style={styles.dateField}>
            <Text style={styles.label}>To Date</Text>
            <TextInput
              style={styles.input}
              value={endDate}
              onChangeText={setEndDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#94A3B8"
            />
          </View>
        </View>

        <Text style={styles.label}>Reason for Absence</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={reason}
          onChangeText={setReason}
          placeholder="Explain the reason for absence..."
          placeholderTextColor="#94A3B8"
          multiline
          numberOfLines={3}
        />

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.8}>
          <Text style={styles.submitBtnText}>Submit Leave Application</Text>
        </TouchableOpacity>
      </View>

      {/* Previous Requests */}
      <Text style={styles.historyTitle}>Application History</Text>
      {history.map((item) => (
        <View key={item.id} style={styles.historyCard}>
          <View style={styles.historyTop}>
            <Text style={styles.historyType}>{item.type}</Text>
            <View
              style={[
                styles.statusBadge,
                item.status === 'APPROVED' ? styles.statusApproved : styles.statusPending,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  item.status === 'APPROVED' ? styles.textApproved : styles.textPending,
                ]}
              >
                {item.status}
              </Text>
            </View>
          </View>
          <Text style={styles.historyDates}>📅 {item.dates}</Text>
          <Text style={styles.historyReason}>{item.reason}</Text>
        </View>
      ))}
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
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  successBanner: {
    backgroundColor: '#DCFCE7',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  successText: {
    color: '#166534',
    fontSize: 12,
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  dateRow: {
    flexDirection: 'row',
    gap: 12,
  },
  dateField: {
    flex: 1,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textPrimary,
  },
  textArea: {
    height: 72,
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 10,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
    ...shadows.subtle,
  },
  historyTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  historyType: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusApproved: {
    backgroundColor: '#DCFCE7',
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  textApproved: {
    color: '#166534',
  },
  textPending: {
    color: '#92400E',
  },
  historyDates: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  historyReason: {
    fontSize: 12,
    color: colors.textMuted,
  },
});
