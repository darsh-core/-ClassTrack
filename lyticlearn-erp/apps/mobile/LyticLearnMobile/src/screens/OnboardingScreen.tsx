import React from 'react';
import {
  View,
  Text,
  Image,
  ImageBackground,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Dimensions,
  ScrollView,
} from 'react-native';
import { colors, shadows } from '../theme/theme';

const { width, height } = Dimensions.get('window');

interface OnboardingScreenProps {
  onFinish: () => void;
}

export default function OnboardingScreen({ onFinish }: OnboardingScreenProps) {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Onboarding Graphic */}
        <View style={styles.imageContainer}>
          <Image
            source={require('../../assets/onboarding.png')}
            style={styles.onboardingImage}
            resizeMode="contain"
          />
        </View>

        {/* Feature Highlights Pills */}
        <View style={styles.pillsRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>🎓 Smart SIS</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>📋 Live Attendance</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>💳 Digital Fees</Text>
          </View>
        </View>

        {/* Action Button positioned directly under the graphic */}
        <View style={styles.actionSection}>
          <TouchableOpacity
            style={styles.actionButtonContainer}
            onPress={onFinish}
            activeOpacity={0.85}
          >
            <ImageBackground
              source={require('../../assets/darkblue-gradient.png')}
              style={styles.actionButtonGradient}
              imageStyle={styles.gradientImage}
            >
              <Text style={styles.actionButtonText}>Get Started</Text>
              <Text style={styles.actionButtonArrow}>→</Text>
            </ImageBackground>
          </TouchableOpacity>

          <Text style={styles.footerNote}>
            Multi-Tenant Institutional ERP SaaS • Powered by Lytic
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 32,
  },
  imageContainer: {
    width: width,
    height: height * 0.68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onboardingImage: {
    width: '94%',
    height: '100%',
  },
  pillsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 12,
    paddingHorizontal: 20,
  },
  pill: {
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
  },
  pillText: {
    color: colors.primaryLight,
    fontSize: 11,
    fontWeight: '700',
  },
  actionSection: {
    width: '100%',
    paddingHorizontal: 24,
    marginTop: 6,
    alignItems: 'center',
  },
  actionButtonContainer: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    ...shadows.glowPrimary,
  },
  actionButtonGradient: {
    flexDirection: 'row',
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: colors.primary,
  },
  gradientImage: {
    resizeMode: 'cover',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  actionButtonArrow: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
    marginLeft: 10,
  },
  footerNote: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 14,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
});
