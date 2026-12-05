import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';

interface AppInProgressViewProps {
  featureName?: string;
  onBack?: () => void;
}

const STEPS = [
  { key: 'planned', label: 'PLANNED', state: 'done' as const },
  { key: 'progress', label: 'IN PROGRESS', state: 'active' as const },
  { key: 'review', label: 'REVIEW', state: 'pending' as const },
  { key: 'ready', label: 'READY', state: 'pending' as const },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function AppInProgressView({
  featureName = 'This Module',
  onBack,
}: AppInProgressViewProps) {
  const diamondSize = Math.min(SCREEN_WIDTH * 0.54, 230);
  const sideDiamondSize = Math.min(SCREEN_WIDTH * 0.3, 128);

  return (
    <View style={styles.stage}>
      {/* Layered geometric translucent diamonds mirroring the reference visual */}
      <View style={styles.backdrop} pointerEvents="none">
        <View
          style={[
            styles.diamond,
            styles.diamondGreen,
            { width: sideDiamondSize, height: sideDiamondSize },
          ]}
        />
        <View
          style={[
            styles.diamond,
            styles.diamondGold,
            { width: diamondSize, height: diamondSize },
          ]}
        />
        <View
          style={[
            styles.diamond,
            styles.diamondPink,
            { width: sideDiamondSize + 10, height: sideDiamondSize + 10 },
          ]}
        />
      </View>

      <View style={styles.cardStack}>
        <View style={styles.stackLayerLeft} pointerEvents="none" />
        <View style={styles.stackLayerRight} pointerEvents="none" />

        <View style={styles.card}>
          <View style={styles.badge}>
            <Text style={styles.badgeText} numberOfLines={1}>
              {featureName.toUpperCase()}
            </Text>
          </View>

          <Text style={styles.title}>APP IN PROGRESS</Text>
          <Text style={styles.subtitle}>
            {featureName} is currently in progress for this trial release. Core academic modules remain active.
          </Text>

          {/* Horizontal 4-step milestone stepper */}
          <View style={styles.stepperRow}>
            {STEPS.map((step, idx) => {
              const isDone = step.state === 'done';
              const isActive = step.state === 'active';
              const showRightLine = idx < STEPS.length - 1;

              return (
                <View key={step.key} style={styles.stepCol}>
                  {showRightLine && (
                    <View
                      style={[
                        styles.connector,
                        isDone ? styles.connectorDone : styles.connectorPending,
                      ]}
                    />
                  )}

                  <View
                    style={[
                      styles.nodeWrap,
                      isActive && styles.nodeActiveHalo,
                    ]}
                  >
                    <View
                      style={[
                        styles.node,
                        (isDone || isActive) ? styles.nodeFilled : styles.nodePending,
                      ]}
                    >
                      {isDone && (
                        <Svg width={12} height={12} viewBox="0 0 16 16" fill="none">
                          <Path
                            d="M3.5 8.5L6.5 11.5L12.5 4.5"
                            stroke="#FFFFFF"
                            strokeWidth={2.4}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </Svg>
                      )}
                      {isActive && <View style={styles.activeInnerDot} />}
                    </View>
                  </View>

                  <Text
                    style={[
                      styles.stepLabel,
                      (isDone || isActive) && styles.stepLabelActive,
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>

          {onBack && (
            <TouchableOpacity style={styles.backBtn} onPress={onBack} activeOpacity={0.8}>
              <Text style={styles.backBtnText}>Back to Dashboard</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    backgroundColor: '#EBE3D8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    overflow: 'hidden',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diamond: {
    position: 'absolute',
    borderRadius: 6,
  },
  diamondGold: {
    backgroundColor: 'rgba(244, 214, 102, 0.8)',
    transform: [{ rotate: '45deg' }],
  },
  diamondGreen: {
    backgroundColor: 'rgba(134, 200, 114, 0.78)',
    transform: [{ translateX: -102 }, { translateY: 26 }, { rotate: '45deg' }],
  },
  diamondPink: {
    backgroundColor: 'rgba(241, 128, 152, 0.78)',
    transform: [{ translateX: 102 }, { translateY: -18 }, { rotate: '45deg' }],
  },
  cardStack: {
    width: '100%',
    maxWidth: 420,
    position: 'relative',
  },
  stackLayerLeft: {
    position: 'absolute',
    top: -4,
    bottom: -4,
    left: 10,
    right: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.56)',
    transform: [{ rotate: '-1.5deg' }],
  },
  stackLayerRight: {
    position: 'absolute',
    top: -4,
    bottom: -4,
    left: 10,
    right: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.48)',
    transform: [{ rotate: '1.3deg' }],
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 26,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#443122',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
  },
  badge: {
    backgroundColor: '#F6EFE7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  badgeText: {
    fontFamily: 'Roboto',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: '#9E6432',
  },
  title: {
    fontFamily: 'Roboto',
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 2,
    color: '#3D2E22',
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    lineHeight: 18,
    color: '#7C6F64',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    paddingHorizontal: 6,
  },
  stepperRow: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  stepCol: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  connector: {
    position: 'absolute',
    top: 14,
    left: '50%',
    right: '-50%',
    height: 2,
    zIndex: 0,
  },
  connectorDone: {
    backgroundColor: '#B47844',
  },
  connectorPending: {
    backgroundColor: '#DFD9D1',
  },
  nodeWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  nodeActiveHalo: {
    backgroundColor: 'rgba(180, 120, 68, 0.2)',
  },
  node: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  nodeFilled: {
    width: 24,
    height: 24,
    backgroundColor: '#B47844',
  },
  nodePending: {
    width: 8,
    height: 8,
    backgroundColor: '#A1978E',
  },
  activeInnerDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FFFFFF',
  },
  stepLabel: {
    fontFamily: 'Roboto',
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: '#8F857B',
    marginTop: 8,
    textAlign: 'center',
  },
  stepLabelActive: {
    color: '#6B492C',
  },
  backBtn: {
    backgroundColor: '#FAF7F3',
    borderWidth: 1,
    borderColor: '#DFD5CA',
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  backBtnText: {
    fontFamily: 'Roboto',
    fontSize: 12.5,
    fontWeight: '700',
    color: '#5C3F26',
  },
});
