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

export default function FeesScreen() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFees = async () => {
    try {
      const [invRes, sumRes] = await Promise.all([
        mobileApi.fees.getInvoices(),
        mobileApi.fees.getSummary(),
      ]);
      if (invRes.success) setInvoices(invRes.invoices || []);
      if (sumRes.success) setSummary(sumRes.summary);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadFees();
  }, []);

  return (
    <View style={styles.container}>
      {summary && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Institutional Revenue Overview</Text>

          <View style={styles.summaryRow}>
            <View style={styles.metricBox}>
              <Text style={[styles.summaryVal, { color: colors.accentEmerald }]}>
                ₹{Number(summary.totalCollected || 0).toLocaleString()}
              </Text>
              <Text style={styles.summarySub}>Total Collected</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.metricBox}>
              <Text style={[styles.summaryVal, { color: colors.accentRose }]}>
                ₹{Number(summary.outstandingBalance || 0).toLocaleString()}
              </Text>
              <Text style={styles.summarySub}>Outstanding Due</Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.listHeaderStrip}>
        <Text style={styles.listHeaderTitle}>Fee Invoices & Receipts</Text>
        <Text style={styles.listHeaderCount}>{invoices.length} entries</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Fetching fee invoices...</Text>
        </View>
      ) : (
        <FlatList
          data={invoices}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadFees();
              }}
              tintColor={colors.primaryLight}
            />
          }
          renderItem={({ item }) => {
            const isPaid = item.status === 'PAID';
            const isPartial = item.status === 'PARTIAL';
            const statusBg = isPaid
              ? 'rgba(16, 185, 129, 0.15)'
              : isPartial
              ? 'rgba(245, 158, 11, 0.15)'
              : 'rgba(244, 63, 94, 0.15)';
            const statusColor = isPaid
              ? colors.accentEmerald
              : isPartial
              ? colors.accentAmber
              : colors.accentRose;

            return (
              <View style={styles.card}>
                <View style={styles.row}>
                  <View style={styles.invoiceNumberBadge}>
                    <Text style={styles.invoiceNoText}>🧾 {item.invoice_number}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                    <Text style={[styles.statusText, { color: statusColor }]}>
                      {item.status}
                    </Text>
                  </View>
                </View>

                <Text style={styles.studentName}>{item.student_name}</Text>

                <View style={styles.amountRow}>
                  <Text style={styles.amount}>
                    ₹{Number(item.total_amount).toLocaleString()}
                  </Text>
                  <Text style={styles.paidText}>
                    Paid: ₹{Number(item.amount_paid || 0).toLocaleString()}
                  </Text>
                </View>

                <View style={styles.cardFooter}>
                  <Text style={styles.date}>
                    Due Date: {item.due_date ? new Date(item.due_date).toLocaleDateString() : 'Immediate'}
                  </Text>
                  <Text style={styles.dueDateBadge}>
                    {isPaid ? 'Settled' : 'Action Required'}
                  </Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>💳</Text>
              <Text style={styles.emptyTitle}>No fee records found</Text>
              <Text style={styles.emptySub}>All student billing records will appear here</Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  summaryCard: {
    margin: 16,
    marginBottom: 6,
    padding: 18,
    backgroundColor: colors.bgCard,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    ...shadows.card,
  },
  summaryTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  metricBox: {
    flex: 1,
    alignItems: 'center',
  },
  summaryVal: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  summarySub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 3,
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  listHeaderStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 4,
  },
  listHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textWhite,
  },
  listHeaderCount: {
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
    borderColor: 'rgba(255, 255, 255, 0.06)',
    ...shadows.card,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  invoiceNumberBadge: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  invoiceNoText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textWhite,
    marginBottom: 6,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: 10,
  },
  amount: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.textWhite,
  },
  paidText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accentEmerald,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  date: {
    fontSize: 11,
    color: colors.textMuted,
  },
  dueDateBadge: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '500',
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
    color: colors.textWhite,
  },
  emptySub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
});
