import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

const schoolIcon = require('../../assets/school icon.png');

export default function FeesScreen() {
  const { colors: themeColors } = useTheme();
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [studentInfo, setStudentInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFees = useCallback(async () => {
    try {
      const [invRes, sumRes, profRes] = await Promise.all([
        mobileApi.fees.getInvoices().catch(() => ({ invoices: [] })),
        mobileApi.fees.getSummary().catch(() => ({ summary: null })),
        user?.role === 'STUDENT' ? mobileApi.students.getMyProfile().catch(() => null) : Promise.resolve(null),
      ]);
      setInvoices(invRes?.invoices || []);
      setSummary(sumRes?.summary || null);
      setStudentInfo(profRes?.student || null);
    } catch (err) {
      console.error('Failed to load fees:', err);
      setInvoices([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.role]);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const onRefresh = () => {
    setRefreshing(true);
    loadFees();
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: themeColors.bgLight, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const totalInvoiced = invoices.reduce((acc, inv) => acc + Number(inv.total_amount || 0), 0);
  const totalPaid = invoices.reduce((acc, inv) => acc + Number(inv.amount_paid || 0), 0);
  const totalDue = Math.max(0, totalInvoiced - totalPaid);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: themeColors.bgLight }]}
      contentContainerStyle={[styles.scrollContent, { paddingBottom: 110 }]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.primary}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.studentHeaderPlain}>
        <View style={styles.studentNameRow}>
          <Text style={[styles.studentNameText, { color: themeColors.textPrimary }]}>
            {studentInfo?.full_name || user?.fullName || 'Fee Records'}
          </Text>
          {studentInfo?.roll_number ? (
            <View style={styles.rollBadge}>
              <Text style={styles.rollBadgeText}>Roll #{studentInfo.roll_number}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.studentSubText, { color: themeColors.textSecondary }]}>
          {studentInfo
            ? `${studentInfo.class_name || '—'} • ${studentInfo.section_name || '—'}`
            : (user?.institute?.name || 'Financial Portal')}
        </Text>
      </View>

      {/* Summary Cards */}
      <View style={styles.cardsRow}>
        <View style={[styles.feeCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={styles.cardDetailLabel}>Total Invoiced</Text>
          <Text style={[styles.cardAmount, { color: themeColors.textPrimary }]}>
            ₹{(summary?.totalInvoiced ?? totalInvoiced).toLocaleString()}
          </Text>
          <Text style={[styles.cardTermText, { color: themeColors.textSecondary }]}>
            {invoices.length} Invoice(s)
          </Text>
        </View>
        <View style={[styles.feeCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={styles.cardDetailLabel}>Outstanding</Text>
          <Text style={[styles.cardAmount, { color: totalDue > 0 ? '#DC2626' : '#16A34A' }]}>
            ₹{(summary?.outstanding ?? totalDue).toLocaleString()}
          </Text>
          <Text style={[styles.cardTermText, { color: themeColors.textSecondary }]}>
            Paid: ₹{(summary?.totalCollected ?? totalPaid).toLocaleString()}
          </Text>
        </View>
      </View>

      {/* Invoice History */}
      <View style={styles.sectionWrapper}>
        <Text style={[styles.sectionTitle, { color: themeColors.textPrimary }]}>
          Invoice History ({invoices.length})
        </Text>

        {invoices.length === 0 ? (
          <View style={[styles.invoiceCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border, alignItems: 'center', paddingVertical: 28 }]}>
            <Text style={[styles.invoicePeriod, { color: themeColors.textSecondary }]}>
              No fee invoices found in database.
            </Text>
          </View>
        ) : (
          invoices.map((inv) => {
            const isPaid = inv.status === 'PAID';
            return (
              <View key={inv.id} style={[styles.invoiceCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.invoiceTopRow}>
                  <View style={styles.invoiceInfoLeft}>
                    <Image source={schoolIcon} style={styles.invoiceIconImage} resizeMode="contain" />
                    <View style={styles.invoiceTextGroup}>
                      <Text style={[styles.invoiceTitle, { color: themeColors.textPrimary }]}>
                        {inv.invoice_number || 'Fee Invoice'}
                      </Text>
                      <Text style={[styles.invoicePeriod, { color: themeColors.textSecondary }]}>
                        {inv.student_name ? `${inv.student_name} • ` : ''}Due: {inv.due_date || '—'}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.paidBadge, !isPaid && { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                    <Text style={[styles.paidBadgeText, !isPaid && { color: '#DC2626' }]}>{inv.status || 'UNPAID'}</Text>
                  </View>
                </View>

                <View style={styles.invoiceDivider} />

                <View style={styles.invoiceBottomRow}>
                  <Text style={[styles.invoiceAmount, { color: themeColors.textPrimary }]}>
                    ₹{Number(inv.total_amount || 0).toLocaleString()}
                  </Text>
                  <Text style={[styles.invoicePaidOn, { color: themeColors.textSecondary }]}>
                    Paid: ₹{Number(inv.amount_paid || 0).toLocaleString()}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgLight,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  studentHeaderPlain: {
    paddingHorizontal: 4,
    paddingTop: 6,
    paddingBottom: 16,
  },
  studentNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  studentNameText: {
    fontFamily: 'Roboto',
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  rollBadge: {
    backgroundColor: colors.primarySubtle,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  rollBadgeText: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  studentSubText: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  sectionWrapper: {
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: 'Roboto',
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  invoiceCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    ...shadows.card,
  },
  invoiceTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  invoiceInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  invoiceIconImage: {
    width: 36,
    height: 36,
  },
  invoiceTextGroup: {
    flex: 1,
  },
  invoiceTitle: {
    fontFamily: 'Roboto',
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  invoicePeriod: {
    fontFamily: 'Roboto',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  paidBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  paidBadgeText: {
    fontFamily: 'Roboto',
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
  },
  invoiceDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  invoiceBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  invoiceAmount: {
    fontFamily: 'Roboto',
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  invoicePaidOn: {
    fontFamily: 'Roboto',
    fontSize: 12,
    color: colors.textSecondary,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  feeCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.subtle,
  },
  cardDetailLabel: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  cardAmount: {
    fontFamily: 'Roboto',
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: 4,
  },
  cardTermText: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
