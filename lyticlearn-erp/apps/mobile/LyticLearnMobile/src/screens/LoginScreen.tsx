import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Alert,
  Image,
  StatusBar,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_API_URLS } from '../config/apiConfig';
import { colors, shadows } from '../theme/theme';

export default function LoginScreen({
  onBackToOnboarding,
}: {
  onBackToOnboarding?: () => void;
}) {
  const { login, loading, apiUrl, updateApiUrl } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [instituteCode, setInstituteCode] = useState('VIVIDARSH001');
  const [serverUrl, setServerUrl] = useState(apiUrl);
  const [showServerConfig, setShowServerConfig] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMessage('Please enter email and password.');
      return;
    }
    setErrorMessage('');
    try {
      await login(email.trim(), password, instituteCode.trim());
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed. Check server connection.');
    }
  };

  const handleQuickFill = (role: 'admin' | 'teacher' | 'parent') => {
    if (role === 'admin') {
      setEmail('vividarshadmin@example.com');
      setPassword('Admin@Lytic2026!');
    } else if (role === 'teacher') {
      setEmail('teacher.sharma@example.com');
      setPassword('Admin@Lytic2026!');
    } else if (role === 'parent') {
      setEmail('parent.patel@example.com');
      setPassword('Admin@Lytic2026!');
    }
    setInstituteCode('VIVIDARSH001');
    setErrorMessage('');
  };

  const saveServerUrl = () => {
    updateApiUrl(serverUrl);
    Alert.alert('Server Configured', `API URL set to: ${serverUrl}`);
    setShowServerConfig(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar barStyle="light-content" />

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

        {/* Quick Demo Switcher Chips */}
        <View style={styles.quickFillContainer}>
          <Text style={styles.quickFillTitle}>Quick Sign-In As:</Text>
          <View style={styles.quickFillRow}>
            <TouchableOpacity
              style={styles.quickChip}
              onPress={() => handleQuickFill('admin')}
              activeOpacity={0.7}
            >
              <Text style={styles.quickChipText}>👑 Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickChip}
              onPress={() => handleQuickFill('teacher')}
              activeOpacity={0.7}
            >
              <Text style={styles.quickChipText}>👩‍🏫 Teacher</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickChip}
              onPress={() => handleQuickFill('parent')}
              activeOpacity={0.7}
            >
              <Text style={styles.quickChipText}>👨‍👧 Parent</Text>
            </TouchableOpacity>
          </View>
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
            placeholderTextColor="#64748B"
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
            placeholderTextColor="#64748B"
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
            placeholderTextColor="#64748B"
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

        {onBackToOnboarding && (
          <TouchableOpacity
            style={styles.backToOnboarding}
            onPress={onBackToOnboarding}
            activeOpacity={0.7}
          >
            <Text style={styles.backToOnboardingText}>← View Onboarding Intro</Text>
          </TouchableOpacity>
        )}

        {/* Server Config Toggle */}
        <TouchableOpacity
          style={styles.serverToggle}
          onPress={() => setShowServerConfig(!showServerConfig)}
          activeOpacity={0.7}
        >
          <Text style={styles.serverToggleText}>
            ⚙️ Server Connection: <Text style={{ color: colors.accentSky }}>{apiUrl}</Text>
          </Text>
        </TouchableOpacity>

        {showServerConfig && (
          <View style={styles.serverBox}>
            <Text style={styles.label}>API Base URL (LAN or Emulator):</Text>
            <TextInput
              style={styles.input}
              value={serverUrl}
              onChangeText={setServerUrl}
              autoCapitalize="none"
              placeholder="http://192.168.1.6:5001/api"
              placeholderTextColor="#64748B"
            />
            <View style={styles.quickUrlRow}>
              <TouchableOpacity
                style={styles.quickUrlBtn}
                onPress={() => setServerUrl(DEFAULT_API_URLS.PHYSICAL_LAN)}
              >
                <Text style={styles.quickUrlText}>Physical LAN (192.168.1.6)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickUrlBtn}
                onPress={() => setServerUrl(DEFAULT_API_URLS.EMULATOR)}
              >
                <Text style={styles.quickUrlText}>Emulator (10.0.2.2)</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.saveUrlBtn} onPress={saveServerUrl}>
              <Text style={styles.saveUrlBtnText}>Save & Apply URL</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  card: {
    backgroundColor: colors.bgCard,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    ...shadows.card,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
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
  quickFillContainer: {
    marginBottom: 16,
    padding: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  quickFillTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quickFillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickChip: {
    flex: 1,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 14,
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
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.textWhite,
  },
  loginBtn: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    ...shadows.glowPrimary,
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  backToOnboarding: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 6,
  },
  backToOnboardingText: {
    color: colors.primaryLight,
    fontSize: 13,
    fontWeight: '600',
  },
  serverToggle: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    alignItems: 'center',
  },
  serverToggleText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  serverBox: {
    marginTop: 12,
    padding: 14,
    backgroundColor: colors.bgInput,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickUrlRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginBottom: 12,
  },
  quickUrlBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  quickUrlText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  saveUrlBtn: {
    backgroundColor: colors.accentCyan,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveUrlBtnText: {
    color: '#000000',
    fontWeight: '700',
    fontSize: 13,
  },
});
