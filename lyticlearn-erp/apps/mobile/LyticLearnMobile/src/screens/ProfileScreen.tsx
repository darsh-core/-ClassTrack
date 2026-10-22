import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  TextInput,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { API_CONFIG } from '../config/apiConfig';
import { colors, shadows } from '../theme/theme';

export default function ProfileScreen() {
  const { user, logout, apiUrl, updateApiUrl } = useAuth();
  const [editingUrl, setEditingUrl] = useState(false);
  const [newUrl, setNewUrl] = useState(apiUrl);

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of LyticLearn ERP?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
      ]
    );
  };

  const getInitials = (name?: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const saveUrl = () => {
    if (!newUrl.trim()) {
      Alert.alert('Error', 'API URL cannot be empty');
      return;
    }
    updateApiUrl(newUrl.trim());
    setEditingUrl(false);
    Alert.alert('Success', 'API URL updated successfully');
  };

  const setPreset = (presetUrl: string) => {
    setNewUrl(presetUrl);
    updateApiUrl(presetUrl);
    setEditingUrl(false);
    Alert.alert('Updated', `API URL set to: ${presetUrl}`);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Header Hero */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(user?.fullName)}</Text>
        </View>
        <Text style={styles.name}>{user?.fullName || 'Lytic User'}</Text>
        <Text style={styles.email}>{user?.email || 'user@lyticlearn.com'}</Text>
        <View style={styles.roleBadge}>
          <View style={styles.roleDot} />
          <Text style={styles.roleText}>
            {user?.roleName || user?.role || 'AUTHENTICATED'}
          </Text>
        </View>
      </View>

      {/* Institute Details Card */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Institutional Context</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>School Name</Text>
            <Text style={styles.infoValue}>
              {user?.institute?.name || 'ViviDarsh Public School'}
            </Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Institute Code</Text>
            <View style={styles.codePill}>
              <Text style={styles.codePillText}>
                {user?.institute?.code || 'VIVIDARSH001'}
              </Text>
            </View>
          </View>
          <View style={styles.divider} />
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Database Partition</Text>
            <Text style={[styles.infoValue, { color: colors.accentEmerald }]}>
              school_erp_template (Ready)
            </Text>
          </View>
        </View>
      </View>

      {/* Server & Connectivity Card */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Backend Server & Network</Text>
          <TouchableOpacity onPress={() => setEditingUrl(!editingUrl)}>
            <Text style={styles.editLink}>{editingUrl ? 'Cancel' : 'Configure'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoCard}>
          {editingUrl ? (
            <View style={styles.editUrlBox}>
              <Text style={styles.inputLabel}>Backend Base URL:</Text>
              <TextInput
                style={styles.input}
                value={newUrl}
                onChangeText={setNewUrl}
                autoCapitalize="none"
                autoCorrect={false}
                placeholderTextColor="#64748B"
              />
              <View style={styles.urlButtonsRow}>
                <TouchableOpacity style={styles.saveBtn} onPress={saveUrl}>
                  <Text style={styles.saveBtnText}>Apply URL</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.presetsLabel}>Quick Presets:</Text>
              <View style={styles.presetsRow}>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => setPreset(API_CONFIG.USB_REVERSE_URL)}
                >
                  <Text style={styles.presetChipText}>USB (localhost)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => setPreset(API_CONFIG.LAN_URL)}
                >
                  <Text style={styles.presetChipText}>Wi-Fi (192.168.1.6)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.presetChip}
                  onPress={() => setPreset(API_CONFIG.EMULATOR_URL)}
                >
                  <Text style={styles.presetChipText}>AVD (10.0.2.2)</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Active Endpoint</Text>
                <Text style={[styles.infoValue, { fontSize: 11, color: colors.accentSky }]}>
                  {apiUrl}
                </Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Runtime Environment</Text>
                <Text style={styles.infoValue}>React Native 0.87 (Fabric)</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Release Version</Text>
                <Text style={styles.infoValue}>v2.0 Modern Sleek UI</Text>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Sign Out Button */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={handleLogout}
        activeOpacity={0.8}
      >
        <Text style={styles.logoutBtnText}>Sign Out from Device</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgDark,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    backgroundColor: colors.bgCard,
    borderRadius: 22,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.25)',
    ...shadows.card,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 26,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    ...shadows.glowPrimary,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '900',
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textWhite,
    letterSpacing: -0.3,
  },
  email: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 3,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.3)',
  },
  roleDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accentEmerald,
    marginRight: 6,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryLight,
    letterSpacing: 0.5,
  },
  section: {
    marginBottom: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  editLink: {
    fontSize: 12,
    color: colors.primaryLight,
    fontWeight: '700',
  },
  infoCard: {
    backgroundColor: colors.bgCard,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    ...shadows.card,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textWhite,
  },
  codePill: {
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  codePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryLight,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 4,
  },
  editUrlBox: {
    paddingVertical: 6,
  },
  inputLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 6,
    fontWeight: '600',
  },
  input: {
    backgroundColor: colors.bgInput,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.textWhite,
    marginBottom: 10,
  },
  urlButtonsRow: {
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  saveBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  presetsLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 8,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  presetChipText: {
    fontSize: 10,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  logoutBtn: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)',
  },
  logoutBtnText: {
    color: colors.accentRose,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
