import React, { useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
} from 'react-native';

interface OnboardingScreenProps {
  onFinish: () => void;
}

const SLIDES = [
  require('../../assets/1.png'),
  require('../../assets/2.png'),
  require('../../assets/3.png'),
];

export default function OnboardingScreen({ onFinish }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const isLast = step === SLIDES.length - 1;

  const handleAdvance = () => {
    if (isLast) {
      onFinish();
    } else {
      setStep((prev) => prev + 1);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <Image
        source={SLIDES[step]}
        style={styles.fullImage}
        resizeMode="cover"
      />

      {/* Transparent hit-target aligned over the built-in button in 1.png / 2.png / 3.png */}
      <TouchableOpacity
        style={styles.buttonHitArea}
        onPress={handleAdvance}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={isLast ? 'Continue' : step === 0 ? 'Get Started' : 'Next'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  buttonHitArea: {
    position: 'absolute',
    bottom: '13%',
    alignSelf: 'center',
    width: '62%',
    height: 68,
    borderRadius: 34,
  },
});
