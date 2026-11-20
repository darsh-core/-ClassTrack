import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';

interface MovingGradientBackgroundProps {
  style?: any;
  children?: React.ReactNode;
}

export default function MovingGradientBackground({ style, children }: MovingGradientBackgroundProps) {
  const anim1 = useRef(new Animated.Value(0)).current;
  const anim2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop1 = Animated.loop(
      Animated.sequence([
        Animated.timing(anim1, {
          toValue: 1,
          duration: 8000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(anim1, {
          toValue: 0,
          duration: 8000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const loop2 = Animated.loop(
      Animated.sequence([
        Animated.timing(anim2, {
          toValue: 1,
          duration: 11000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(anim2, {
          toValue: 0,
          duration: 11000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    loop1.start();
    loop2.start();

    return () => {
      loop1.stop();
      loop2.stop();
    };
  }, [anim1, anim2]);

  const translateX1 = anim1.interpolate({
    inputRange: [0, 1],
    outputRange: [-40, 30],
  });
  const translateY1 = anim1.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 20],
  });
  const scale1 = anim1.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1.15, 1.3, 1.15],
  });
  const rotate1 = anim1.interpolate({
    inputRange: [0, 1],
    outputRange: ['-5deg', '6deg'],
  });

  const translateX2 = anim2.interpolate({
    inputRange: [0, 1],
    outputRange: [35, -30],
  });
  const translateY2 = anim2.interpolate({
    inputRange: [0, 1],
    outputRange: [20, -25],
  });

  return (
    <View style={[styles.container, style]}>
      {/* Background Animated Gradient Layers */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <View style={styles.baseNavy} />

        {/* Primary animated moving gradient image */}
        <Animated.Image
          source={require('../../assets/darkblue-gradient.png')}
          style={[
            styles.gradientImage,
            {
              transform: [
                { translateX: translateX1 },
                { translateY: translateY1 },
                { scale: scale1 },
                { rotate: rotate1 },
              ],
            },
          ]}
          resizeMode="cover"
        />

        {/* Secondary moving radiant royal blue orb */}
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbBlue,
            {
              transform: [
                { translateX: translateX2 },
                { translateY: translateY2 },
              ],
            },
          ]}
        />

        {/* Tertiary moving deep indigo orb */}
        <Animated.View
          style={[
            styles.glowOrb,
            styles.glowOrbIndigo,
            {
              transform: [
                { translateX: translateX1 },
                { translateY: translateY2 },
              ],
            },
          ]}
        />
      </View>

      {/* Children rendered on top */}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    position: 'relative',
  },
  baseNavy: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#013566', // D60 Brand Blue
  },
  gradientImage: {
    position: 'absolute',
    top: -60,
    left: -60,
    right: -60,
    bottom: -60,
    width: '140%',
    height: '140%',
    opacity: 0.9,
  },
  glowOrb: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  glowOrbBlue: {
    top: -40,
    right: -30,
    backgroundColor: '#005099', // D40
    opacity: 0.55,
  },
  glowOrbIndigo: {
    bottom: -50,
    left: -30,
    backgroundColor: '#0085FF', // Base Light
    opacity: 0.45,
  },
});
