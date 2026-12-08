import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Image,
  ImageBackground,
  StatusBar,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Svg, { Path, Rect, Circle, Line } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { colors, shadows } from '../theme/theme';

function AttendanceTopArtwork() {
  return (
    <View style={styles.topArtworkContainer} pointerEvents="none">
      <Svg width="100%" height={190} viewBox="0 0 390 190" preserveAspectRatio="none">
        {/* Soft extended top waves */}
        <Path
          d="M0 0 L390 0 L390 112 Q290 148 195 104 T0 128 Z"
          fill="#EBF2FF"
          opacity={0.92}
        />
        <Path
          d="M0 0 L390 0 L390 78 Q270 114 160 72 T0 92 Z"
          fill="#DCE8FF"
          opacity={0.78}
        />
      </Svg>
    </View>
  );
}

function AttendanceFooterArtwork() {
  return (
    <View style={styles.bgArtworkContainer} pointerEvents="none">
      <Svg width="100%" height={210} viewBox="0 0 390 210" preserveAspectRatio="none">
        {/* Soft layered waves */}
        <Path
          d="M0 95 Q95 45 195 85 T390 65 L390 210 L0 210 Z"
          fill="#EBF2FF"
        />
        <Path
          d="M0 125 Q110 85 220 120 T390 105 L390 210 L0 210 Z"
          fill="#DCE8FF"
        />
        <Path
          d="M0 160 Q140 130 260 155 T390 145 L390 210 L0 210 Z"
          fill="#CFE0FF"
          opacity={0.75}
        />

        {/* Subtle Campus Building Silhouette */}
        <Rect x={28} y={118} width={44} height={42} rx={3} fill="#C7DAFF" opacity={0.6} />
        <Path d="M24 118 L50 100 L76 118 Z" fill="#B6CEFF" opacity={0.65} />
        <Rect x={38} y={132} width={8} height={10} rx={1} fill="#F5F8FF" opacity={0.8} />
        <Rect x={54} y={132} width={8} height={10} rx={1} fill="#F5F8FF" opacity={0.8} />

        {/* Attendance Calendar + Checkmark Doodle (Right) */}
        <Rect x={295} y={82} width={52} height={48} rx={8} fill="#FFFFFF" stroke="#93B4F5" strokeWidth={2} opacity={0.9} />
        <Rect x={295} y={82} width={52} height={14} rx={6} fill="#3B82F6" opacity={0.85} />
        <Line x1={308} y1={77} x2={308} y2={86} stroke="#1D5CE6" strokeWidth={2.5} strokeLinecap="round" />
        <Line x1={334} y1={77} x2={334} y2={86} stroke="#1D5CE6" strokeWidth={2.5} strokeLinecap="round" />
        <Path d="M312 110 L318 116 L331 103" stroke="#1D5CE6" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />

        {/* Attendance Clipboard / Checklist Doodle (Left-Center) */}
        <Rect x={105} y={110} width={34} height={42} rx={5} fill="#FFFFFF" stroke="#93B4F5" strokeWidth={1.8} opacity={0.85} />
        <Rect x={115} y={106} width={14} height={6} rx={2} fill="#60A5FA" opacity={0.85} />
        <Line x1={113} y1={122} x2={131} y2={122} stroke="#93B4F5" strokeWidth={2} strokeLinecap="round" />
        <Line x1={113} y1={131} x2={128} y2={131} stroke="#93B4F5" strokeWidth={2} strokeLinecap="round" />
        <Line x1={113} y1={140} x2={125} y2={140} stroke="#93B4F5" strokeWidth={2} strokeLinecap="round" />

        {/* Clock Doodle (Center-Right) */}
        <Circle cx={245} cy={128} r={16} fill="#FFFFFF" stroke="#93B4F5" strokeWidth={1.8} opacity={0.85} />
        <Line x1={245} y1={128} x2={245} y2={119} stroke="#2563EB" strokeWidth={2} strokeLinecap="round" />
        <Line x1={245} y1={128} x2={252} y2={132} stroke="#2563EB" strokeWidth={2} strokeLinecap="round" />

        {/* Floating Sparkles / Dots */}
        <Circle cx={172} cy={96} r={4} fill="#93C5FD" opacity={0.7} />
        <Circle cx={275} cy={70} r={3} fill="#60A5FA" opacity={0.6} />
        <Circle cx={62} cy={76} r={3.5} fill="#93C5FD" opacity={0.65} />
        <Circle cx={356} cy={142} r={4.5} fill="#93C5FD" opacity={0.6} />
      </Svg>
    </View>
  );
}

function MailIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={5} width={18} height={14} rx={2.5} stroke="#94A3B8" strokeWidth={1.8} />
      <Path d="M4 7l8 6 8-6" stroke="#94A3B8" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function LockIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Rect x={5} y={11} width={14} height={9} rx={2.5} stroke="#94A3B8" strokeWidth={1.8} />
      <Path d="M8 11V7a4 4 0 018 0v4" stroke="#94A3B8" strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

function EyeIcon({ visible }: { visible: boolean }) {
  return (
    <Svg width={19} height={19} viewBox="0 0 24 24" fill="none">
      <Path
        d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"
        stroke="#94A3B8"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={12} r={2.8} stroke="#94A3B8" strokeWidth={1.8} />
      {!visible && (
        <Path d="M4 4l16 16" stroke="#94A3B8" strokeWidth={1.8} strokeLinecap="round" />
      )}
    </Svg>
  );
}

export default function LoginScreen() {
  const { login, loading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [instituteCode] = useState('SKCT26');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMessage('Please enter your school email and password.');
      return;
    }
    setErrorMessage('');
    try {
      const cleanCode = (instituteCode.trim().split(' ')[0] || 'SKCT26').replace(/rr/g, '');
      await login(email.trim(), password, cleanCode || 'SKCT26');
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Check server connection.');
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Forgot Password',
      'Please contact your institution administrator or IT helpdesk to reset your password.',
      [{ text: 'OK' }]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="dark-content" />

      <AttendanceTopArtwork />
      <AttendanceFooterArtwork />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.mainContent}>
          {/* Top App Logo & Branding */}
          <View style={styles.brandSection}>
            <Image
              source={require('../../assets/App Logo.png')}
              style={styles.appLogo}
              resizeMode="contain"
            />

            <View style={styles.titleRow}>
              <Text style={styles.titleDark}>Lytic's </Text>
              <Text style={styles.titleBlue}>AMS</Text>
            </View>

            <Text style={styles.subtitleBlue}>ATTENDANCE MANAGEMENT SYSTEM</Text>
            <Text style={styles.subtitleGray}>SMART CAMPUS  •  SEAMLESS TRACKING</Text>
          </View>

          {/* Welcome Header */}
          <View style={styles.welcomeSection}>
            <Text style={styles.welcomeTitle}>Welcome back!</Text>
            <Text style={styles.welcomeSub}>Sign in to manage daily attendance</Text>
          </View>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Pill Inputs */}
          <View style={styles.formSection}>
            <View style={styles.inputWrapper}>
              <View style={styles.inputIcon}>
                <MailIcon />
              </View>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Enter email"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.inputWrapper}>
              <View style={styles.inputIcon}>
                <LockIcon />
              </View>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="Enter password"
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <EyeIcon visible={showPassword} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={handleForgotPassword}
              style={styles.forgotBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {/* Sign In Pill Button (Dark Blue Gradient) */}
            <TouchableOpacity
              style={styles.loginBtnWrapper}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              <ImageBackground
                source={require('../../assets/darkblue-gradient.png')}
                style={styles.loginBtn}
                imageStyle={styles.loginBtnGradientImage}
                resizeMode="cover"
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.loginBtnText}>Sign In</Text>
                    <View style={styles.arrowCircle}>
                      <Text style={styles.arrowText}>→</Text>
                    </View>
                  </>
                )}
              </ImageBackground>
            </TouchableOpacity>

            {/* Footer directly below Sign In button */}
            <View style={styles.footer}>
              <Text style={styles.footerGray}>Powered by </Text>
              <Text style={styles.footerBlue}>@LyticTechnologies</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F5F8FF',
  },
  topArtworkContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 190,
  },
  bgArtworkContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 210,
  },
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 26,
    paddingTop: 56,
    paddingBottom: 24,
  },
  mainContent: {
    flex: 1,
    justifyContent: 'center',
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 22,
  },
  appLogo: {
    width: 148,
    height: 148,
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 5,
  },
  titleDark: {
    fontSize: 30,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  titleBlue: {
    fontSize: 30,
    fontWeight: '800',
    fontStyle: 'italic',
    color: '#1D5CE6',
    letterSpacing: -0.5,
  },
  subtitleBlue: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1D5CE6',
    letterSpacing: 1.6,
    marginBottom: 5,
  },
  subtitleGray: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 1.1,
  },
  welcomeSection: {
    alignItems: 'center',
    marginBottom: 18,
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  welcomeSub: {
    fontSize: 13.5,
    color: '#64748B',
    fontWeight: '500',
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  formSection: {
    width: '100%',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 54,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadows.subtle,
  },
  inputIcon: {
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    color: '#0F172A',
    fontWeight: '500',
  },
  eyeBtn: {
    paddingLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 18,
    marginTop: 2,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D5CE6',
  },
  loginBtnWrapper: {
    borderRadius: 27,
    overflow: 'hidden',
    ...shadows.glowPrimary,
  },
  loginBtn: {
    borderRadius: 27,
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBtnGradientImage: {
    borderRadius: 27,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  arrowCircle: {
    position: 'absolute',
    right: 8,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 12,
    marginBottom: 18,
  },
  footerGray: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  footerBlue: {
    fontSize: 12,
    color: '#1D5CE6',
    fontWeight: '700',
  },
});
