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
  Dimensions,
  Modal,
  Alert,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import Svg, { Path, Circle, Line } from 'react-native-svg';

const { width } = Dimensions.get('window');

export default function LoginScreen() {
  const { login, loading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<'email' | 'otp'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [forgotNewPassword, setForgotNewPassword] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMessage('Please enter email and password.');
      return;
    }
    setErrorMessage('');
    try {
      await login(email.trim(), password);
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Check server connection.');
    }
  };

  return (
    <ImageBackground
      source={require('../../assets/sign-in background.jpeg')}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          {/* Logo & Institution Header */}
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <View style={styles.logoBadge}>
                <Image
                  source={require('../../assets/skct logo.jpeg')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
              <View style={styles.brandTextGroup}>
                <Text style={styles.brandTitle} numberOfLines={1} adjustsFontSizeToFit>SKCT Classtrack</Text>
                <Text style={styles.brandMotto}>"Your Path to Excellence."</Text>
              </View>
            </View>
            <Text style={styles.portalSub}>Institutional Multi-Tenant Portal</Text>
          </View>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Input Fields */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="name@skct.edu.in"
              placeholderTextColor="#94A3B8"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View
              style={[
                styles.input,
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 0,
                  paddingRight: 8,
                },
              ]}
            >
              <TextInput
                style={{
                  flex: 1,
                  paddingVertical: 11,
                  fontSize: 13.5,
                  color: '#0F172A',
                  fontFamily: 'Roboto',
                }}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder="••••••••••••"
                placeholderTextColor="#94A3B8"
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                style={{ padding: 6 }}
                activeOpacity={0.7}
              >
                <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#475569" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <Circle cx="12" cy="12" r="3" />
                  {showPassword && <Line x1="2" y1="2" x2="22" y2="22" />}
                </Svg>
              </TouchableOpacity>
            </View>
          </View>

          {/* Sign In Button */}
          <TouchableOpacity
            style={styles.loginBtn}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.loginBtnText}>Sign In to Workspace →</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setForgotEmail(email.trim());
              setForgotStep('email');
              setForgotOtp('');
              setForgotNewPassword('');
              setForgotOpen(true);
            }}
            style={{ marginTop: 14, alignItems: 'center' }}
          >
            <Text style={{ color: '#E0F2FE', fontSize: 13, fontWeight: '600' }}>
              Forgot Password?
            </Text>
          </TouchableOpacity>
        </View>

        <Modal visible={forgotOpen} transparent animationType="fade" onRequestClose={() => setForgotOpen(false)}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 20 }}>
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, padding: 20 }}>
              <Text style={{ fontSize: 17, fontWeight: '800', color: '#0F172A', marginBottom: 6 }}>
                Reset Password
              </Text>
              <Text style={{ fontSize: 12.5, color: '#64748B', marginBottom: 14 }}>
                {forgotStep === 'email'
                  ? 'Enter your institutional email to receive a 6-digit verification code.'
                  : `Enter the 6-digit code sent to ${forgotEmail} and your new password.`}
              </Text>

              {forgotStep === 'email' ? (
                <TextInput
                  style={[styles.input, { marginBottom: 14, borderColor: '#CBD5E1' }]}
                  value={forgotEmail}
                  onChangeText={setForgotEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="name@skct.edu.in"
                  placeholderTextColor="#94A3B8"
                />
              ) : (
                <>
                  <TextInput
                    style={[styles.input, { marginBottom: 10, borderColor: '#CBD5E1' }]}
                    value={forgotOtp}
                    onChangeText={setForgotOtp}
                    keyboardType="number-pad"
                    placeholder="6-digit verification code"
                    placeholderTextColor="#94A3B8"
                  />
                  <TextInput
                    style={[styles.input, { marginBottom: 14, borderColor: '#CBD5E1' }]}
                    value={forgotNewPassword}
                    onChangeText={setForgotNewPassword}
                    secureTextEntry
                    placeholder="New password"
                    placeholderTextColor="#94A3B8"
                  />
                </>
              )}

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TouchableOpacity
                  onPress={() => setForgotOpen(false)}
                  style={{ flex: 1, paddingVertical: 11, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', alignItems: 'center' }}
                >
                  <Text style={{ color: '#475569', fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={forgotLoading}
                  onPress={async () => {
                    try {
                      setForgotLoading(true);
                      if (forgotStep === 'email') {
                        await mobileApi.auth.forgotPassword(forgotEmail.trim());
                        setForgotStep('otp');
                        Alert.alert('Code Sent', 'Verification code sent to your email.');
                      } else {
                        await mobileApi.auth.resetPassword({
                          email: forgotEmail.trim(),
                          otp: forgotOtp.trim(),
                          newPassword: forgotNewPassword,
                        });
                        setForgotOpen(false);
                        Alert.alert('Success', 'Password reset successfully. Please sign in.');
                      }
                    } catch (err: any) {
                      Alert.alert('Error', err?.message || 'Unable to process request.');
                    } finally {
                      setForgotLoading(false);
                    }
                  }}
                  style={{ flex: 1, paddingVertical: 11, borderRadius: 10, backgroundColor: '#2563EB', alignItems: 'center' }}
                >
                  {forgotLoading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>
                      {forgotStep === 'email' ? 'Send Code' : 'Reset Password'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Text
          style={{
            textAlign: 'center',
            color: 'rgba(255, 255, 255, 0.85)',
            fontSize: 12,
            fontWeight: '600',
            marginTop: 20,
          }}
        >
          Powered by @Lytic Technologies.
        </Text>
      </ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  container: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 44,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderRadius: 28,
    padding: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.48)',
    ...shadows.card,
  },
  header: {
    alignItems: 'center',
    marginBottom: 18,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 6,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    padding: 3,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.subtle,
  },
  logoImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  brandTextGroup: {
    flex: 1,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: 'Roboto',
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  brandMotto: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontStyle: 'italic',
    fontWeight: '600',
    color: '#E0F2FE',
    marginTop: 1,
  },
  portalSub: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.88)',
    letterSpacing: 0.3,
    marginTop: 4,
  },
  demoSection: {
    marginBottom: 16,
  },
  demoSectionTitle: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontWeight: '800',
    color: '#1E293B',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 8,
    textAlign: 'center',
  },
  presetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  presetChip: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  presetChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#2563EB',
    ...shadows.subtle,
  },
  presetIcon: {
    fontSize: 18,
  },
  presetTextGroup: {
    flex: 1,
  },
  presetRole: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  presetRoleActive: {
    fontFamily: 'Roboto',
    color: '#1D4ED8',
    fontWeight: '800',
  },
  presetName: {
    fontFamily: 'Roboto',
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  errorText: {
    fontFamily: 'Roboto',
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 14,
  },
  label: {
    fontFamily: 'Roboto',
    fontSize: 12,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 5,
    letterSpacing: 0.2,
  },
  input: {
    fontFamily: 'Roboto',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.65)',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 13.5,
    color: '#0F172A',
  },
  loginBtn: {
    backgroundColor: 'rgba(37, 99, 235, 0.88)',
    borderRadius: 14,
    height: 48,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    ...shadows.glowPrimary,
  },
  loginBtnText: {
    fontFamily: 'Roboto',
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
