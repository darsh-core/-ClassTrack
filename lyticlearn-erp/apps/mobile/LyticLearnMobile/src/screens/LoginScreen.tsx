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
  StatusBar,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors, shadows } from '../theme/theme';

export default function LoginScreen() {
  const { login, loading } = useAuth();

  const [email, setEmail] = useState('hod.it@skct.edu.in');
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar barStyle="dark-content" />

      <View style={styles.card}>
        {/* Logo Header */}
        <View style={styles.header}>
          <Image
            source={require('../../assets/lyticlearn-logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
          <Text style={styles.portalSub}>Institutional Multi-Tenant Portal</Text>
        </View>

        {/* Quick Demo Switchers */}
        <View style={styles.presetsRow}>
          <TouchableOpacity
            style={[styles.presetChip, instituteCode === 'SKCT26' && email.includes('hod') && styles.presetChipActive]}
            onPress={() => {
              setInstituteCode('SKCT26');
              setEmail('hod.it@skct.edu.in');
              setPassword('Admin@Lytic2026!');
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.presetText, instituteCode === 'SKCT26' && email.includes('hod') && styles.presetTextActive]}>
              SKCT HOD
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.presetChip, instituteCode === 'SKCT26' && email.includes('admin') && styles.presetChipActive]}
            onPress={() => {
              setInstituteCode('SKCT26');
              setEmail('admin@skct.edu.in');
              setPassword('Admin@Lytic2026!');
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.presetText, instituteCode === 'SKCT26' && email.includes('admin') && styles.presetTextActive]}>
              SKCT Admin
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.presetChip, instituteCode === 'VIVIDARSH001' && styles.presetChipActive]}
            onPress={() => {
              setInstituteCode('VIVIDARSH001');
              setEmail('balatreasury@gmail.com');
              setPassword('Admin@Lytic2026!');
            }}
            activeOpacity={0.7}
          >
            <Text style={[styles.presetText, instituteCode === 'VIVIDARSH001' && styles.presetTextActive]}>
              ViviDarsh
            </Text>
          </TouchableOpacity>
        </View>

        {errorMessage ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>⚠️ {errorMessage}</Text>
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
            placeholder="VIVIDARSH001"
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
            placeholder="name@school.edu"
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
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgLight,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoImage: {
    width: 220,
    height: 52,
    marginBottom: 6,
  },
  portalSub: {
    fontSize: 12,
    color: colors.textSecondary,
    letterSpacing: 0.4,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
    justifyContent: 'center',
  },
  presetChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  presetChipActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  presetText: {
    fontFamily: 'PlusJakartaSans-Bold',
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '700',
  },
  presetTextActive: {
    color: '#1D4ED8',
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  input: {
    backgroundColor: colors.bgInput,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.textPrimary,
  },
  loginBtn: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    ...shadows.glowPrimary,
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
