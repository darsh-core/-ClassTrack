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
      <StatusBar barStyle="dark-content" />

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
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 28,
  },
  imageContainer: {
    width: width,
    height: height * 0.74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onboardingImage: {
    width: '96%',
    height: '100%',
  },
  actionSection: {
    width: '100%',
    paddingHorizontal: 24,
    marginTop: 12,
    alignItems: 'center',
  },
  actionButtonContainer: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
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
});
