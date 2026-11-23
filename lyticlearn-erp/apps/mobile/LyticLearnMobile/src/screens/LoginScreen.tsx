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
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors, shadows } from '../theme/theme';

const { width } = Dimensions.get('window');

export default function LoginScreen() {
  const { login, loading } = useAuth();

  const [email, setEmail] = useState('sangeetha.it@skct.edu.in');
  const [password, setPassword] = useState('Admin@Lytic2026!');
  const [instituteCode, setInstituteCode] = useState('SKCT26');
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMessage('Please enter email and password.');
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

  const handleSelectDemo = (demoEmail: string) => {
    setInstituteCode('SKCT26');
    setEmail(demoEmail);
    setPassword('Admin@Lytic2026!');
    setErrorMessage('');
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

          {/* Quick Demo Logins (SKCT Autonomous) */}
          <View style={styles.demoSection}>
            <Text style={styles.demoSectionTitle}>
              Quick Demo Logins (SKCT Autonomous)
            </Text>

            <View style={styles.presetsGrid}>
              {/* Class Tutor (Narmatha) */}
              <TouchableOpacity
                style={[
                  styles.presetChip,
                  email === 'narmadha@skct.edu.in' && styles.presetChipActive,
                ]}
                onPress={() => handleSelectDemo('narmadha@skct.edu.in')}
                activeOpacity={0.7}
              >
                <Text style={styles.presetIcon}>👩‍🏫</Text>
                <View style={styles.presetTextGroup}>
                  <Text
                    style={[
                      styles.presetRole,
                      email === 'narmadha@skct.edu.in' && styles.presetRoleActive,
                    ]}
                    numberOfLines={1}
                  >
                    Class Tutor
                  </Text>
                  <Text style={styles.presetName} numberOfLines={1}>
                    (Narmatha)
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Subject Faculty (Edwin) */}
              <TouchableOpacity
                style={[
                  styles.presetChip,
                  email === 'edwinpremkumar.it@skct.edu.in' && styles.presetChipActive,
                ]}
                onPress={() => handleSelectDemo('edwinpremkumar.it@skct.edu.in')}
                activeOpacity={0.7}
              >
                <Text style={styles.presetIcon}>👨‍🏫</Text>
                <View style={styles.presetTextGroup}>
                  <Text
                    style={[
                      styles.presetRole,
                      email === 'edwinpremkumar.it@skct.edu.in' && styles.presetRoleActive,
                    ]}
                    numberOfLines={1}
                  >
                    Subject Faculty
                  </Text>
                  <Text style={styles.presetName} numberOfLines={1}>
                    (Edwin)
                  </Text>
                </View>
              </TouchableOpacity>

              {/* HOD (Dr. M Sangeetha) */}
              <TouchableOpacity
                style={[
                  styles.presetChip,
                  email === 'sangeetha.it@skct.edu.in' && styles.presetChipActive,
                ]}
                onPress={() => handleSelectDemo('sangeetha.it@skct.edu.in')}
                activeOpacity={0.7}
              >
                <Text style={styles.presetIcon}>🏛️</Text>
                <View style={styles.presetTextGroup}>
                  <Text
                    style={[
                      styles.presetRole,
                      email === 'sangeetha.it@skct.edu.in' && styles.presetRoleActive,
                    ]}
                    numberOfLines={1}
                  >
                    HOD
                  </Text>
                  <Text style={styles.presetName} numberOfLines={1}>
                    (Dr. M Sangeetha)
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Student (727824TUIT001) */}
              <TouchableOpacity
                style={[
                  styles.presetChip,
                  email === '727824tuit001@skct.edu.in' && styles.presetChipActive,
                ]}
                onPress={() => handleSelectDemo('727824tuit001@skct.edu.in')}
                activeOpacity={0.7}
              >
                <Text style={styles.presetIcon}>🎓</Text>
                <View style={styles.presetTextGroup}>
                  <Text
                    style={[
                      styles.presetRole,
                      email === '727824tuit001@skct.edu.in' && styles.presetRoleActive,
                    ]}
                    numberOfLines={1}
                  >
                    Student
                  </Text>
                  <Text style={styles.presetName} numberOfLines={1}>
                    (727824TUIT001)
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Input Fields */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Institute Code</Text>
            <TextInput
              style={styles.input}
              value={instituteCode}
              onChangeText={setInstituteCode}
              autoCapitalize="characters"
              placeholder="SKCT26"
              placeholderTextColor="#94A3B8"
            />
          </View>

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
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••••••"
              placeholderTextColor="#94A3B8"
            />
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
        </View>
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
    backgroundColor: 'rgba(15, 23, 42, 0.38)',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 44,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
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
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  brandMotto: {
    fontFamily: 'Roboto',
    fontSize: 11,
    fontStyle: 'italic',
    fontWeight: '600',
    color: '#2563EB',
    marginTop: 1,
  },
  portalSub: {
    fontFamily: 'Roboto',
    fontSize: 11.5,
    color: '#64748B',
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
    fontWeight: '600',
    color: '#475569',
    marginBottom: 5,
    letterSpacing: 0.2,
  },
  input: {
    fontFamily: 'Roboto',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
  },
  loginBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 14,
    height: 48,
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
