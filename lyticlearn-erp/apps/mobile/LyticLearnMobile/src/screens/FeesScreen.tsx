import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Image,
} from 'react-native';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

const schoolIcon = require('../../assets/school icon.png');
const vanIcon = require('../../assets/schoolvan icon.png');

export default function FeesScreen() {
  const { isDark, colors: themeColors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 500);
  };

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
      {/* Student Header - Plain (Not in a card) */}
      <View style={styles.studentHeaderPlain}>
        <View style={styles.studentNameRow}>
          <Text style={styles.studentNameText}>Darshini B</Text>
          <View style={styles.rollBadge}>
            <Text style={styles.rollBadgeText}>Roll #12</Text>
          </View>
        </View>
        <Text style={styles.studentSubText}>Class 10 - Section A • Academic Year 2026-27</Text>
      </View>

      {/* 1. INVOICE HISTORY SECTION */}
      <View style={styles.sectionWrapper}>
        <Text style={styles.sectionTitle}>Invoice History</Text>

        {/* Invoice 1: School Tuition Fees */}
        <View style={[styles.invoiceCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.invoiceTopRow}>
            <View style={styles.invoiceInfoLeft}>
              <Image source={schoolIcon} style={styles.invoiceIconImage} resizeMode="contain" />
              <View style={styles.invoiceTextGroup}>
                <Text style={[styles.invoiceTitle, { color: themeColors.textPrimary }]}>School Tuition Fees</Text>
                <Text style={[styles.invoicePeriod, { color: themeColors.textSecondary }]}>Jun - Dec 2026-27</Text>
              </View>
            </View>

            <View style={styles.paidBadge}>
              <Text style={styles.paidBadgeText}>PAID</Text>
            </View>
          </View>

          <View style={styles.invoiceDivider} />

          <View style={styles.invoiceBottomRow}>
            <Text style={[styles.invoiceAmount, { color: themeColors.textPrimary }]}>₹56,000</Text>
            <Text style={[styles.invoicePaidOn, { color: themeColors.textSecondary }]}>Paid on 10 Jun 2026</Text>
          </View>
        </View>

        {/* Invoice 2: Van Fees */}
        <View style={[styles.invoiceCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.invoiceTopRow}>
            <View style={styles.invoiceInfoLeft}>
              <Image source={vanIcon} style={styles.invoiceIconImage} resizeMode="contain" />
              <View style={styles.invoiceTextGroup}>
                <Text style={[styles.invoiceTitle, { color: themeColors.textPrimary }]}>Van Fees</Text>
                <Text style={[styles.invoicePeriod, { color: themeColors.textSecondary }]}>Jun - Dec 2026-27</Text>
              </View>
            </View>

            <View style={styles.paidBadge}>
              <Text style={styles.paidBadgeText}>PAID</Text>
            </View>
          </View>

          <View style={styles.invoiceDivider} />

          <View style={styles.invoiceBottomRow}>
            <Text style={[styles.invoiceAmount, { color: themeColors.textPrimary }]}>₹12,000</Text>
            <Text style={[styles.invoicePaidOn, { color: themeColors.textSecondary }]}>Paid on 10 Jun 2026</Text>
          </View>
        </View>
      </View>

      {/* 2. TWO CARDS IN A ROW: SCHOOL FEES & VAN FEES */}
      <View style={styles.cardsRow}>
        {/* Left Card: School Fees */}
        <View style={[styles.feeCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.cardHeaderRow}>
            <Image source={schoolIcon} style={styles.cardIconImage} resizeMode="contain" />
            <View style={styles.cardPaidBadge}>
              <Text style={styles.cardPaidText}>Paid</Text>
            </View>
          </View>

          <Text style={[styles.cardTitle, { color: themeColors.textPrimary }]}>School Fees</Text>
          <Text style={[styles.cardPeriod, { color: themeColors.textSecondary }]}>Jun - Dec 2026-27</Text>

          <View style={styles.cardDivider} />

          <View style={styles.cardDetailsBox}>
            <Text style={styles.cardDetailLabel}>Fees Detail</Text>
            <Text style={[styles.cardAmount, { color: themeColors.textPrimary }]}>₹56,000</Text>
            <Text style={[styles.cardTermText, { color: themeColors.textSecondary }]}>Term 1 & 2 Period</Text>
          </View>
        </View>

        {/* Right Card: Van Fees */}
        <View style={[styles.feeCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <View style={styles.cardHeaderRow}>
            <Image source={vanIcon} style={styles.cardIconImage} resizeMode="contain" />
            <View style={styles.cardPaidBadge}>
              <Text style={styles.cardPaidText}>Paid</Text>
            </View>
          </View>

          <Text style={[styles.cardTitle, { color: themeColors.textPrimary }]}>Van Fees</Text>
          <Text style={[styles.cardPeriod, { color: themeColors.textSecondary }]}>Jun - Dec 2026-27</Text>

          <View style={styles.cardDivider} />

          <View style={styles.cardDetailsBox}>
            <Text style={styles.cardDetailLabel}>Fees Detail</Text>
            <Text style={[styles.cardAmount, { color: themeColors.textPrimary }]}>₹12,000</Text>
            <Text style={[styles.cardTermText, { color: themeColors.textSecondary }]}>Term 1 & 2 Period</Text>
          </View>
        </View>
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

  // Student Header Plain (Not in a card)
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
    fontFamily: 'PlusJakartaSans-Bold',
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
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  studentSubText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12.5,
    color: colors.textSecondary,
  },

  // 1. INVOICE HISTORY SECTION
  sectionWrapper: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  invoiceCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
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
    marginRight: 8,
  },
  invoiceIconImage: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  invoiceTextGroup: {
    flex: 1,
  },
  invoiceTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 14.5,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  invoicePeriod: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  paidBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  paidBadgeText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  invoiceDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: 12,
  },
  invoiceBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  invoiceAmount: {
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  invoicePaidOn: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 12,
    color: colors.textSecondary,
  },

  // 2. TWO CARDS IN A ROW: SCHOOL FEES & VAN FEES
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  feeCard: {
    flex: 1,
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardIconImage: {
    width: 30,
    height: 30,
  },
  cardPaidBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  cardPaidText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 10.5,
    fontWeight: '700',
    color: '#059669',
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  cardPeriod: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11.5,
    color: colors.textSecondary,
    marginTop: 2,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: 12,
  },
  cardDetailsBox: {
    gap: 2,
  },
  cardDetailLabel: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11,
    color: colors.textSecondary,
  },
  cardAmount: {
    fontFamily: 'PlusJakartaSans-ExtraBold',
    fontSize: 19,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
    marginTop: 2,
  },
  cardTermText: {
    fontFamily: 'PlusJakartaSans-Medium',
    fontSize: 11,
    color: colors.primary,
    marginTop: 3,
  },
});
