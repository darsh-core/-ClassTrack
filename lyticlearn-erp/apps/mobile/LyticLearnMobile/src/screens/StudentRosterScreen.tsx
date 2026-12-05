import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
  ScrollView,
  Linking,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { mobileApi } from '../services/mobileApi';
import { colors, shadows } from '../theme/theme';
import { useTheme } from '../context/ThemeContext';

interface StudentRosterScreenProps {
  onBack?: () => void;
}

export default function StudentRosterScreen({ onBack }: StudentRosterScreenProps) {
  const { isDark, colors: themeColors } = useTheme();
  const { user } = useAuth();

  const [sections, setSections] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const classFilterOptions = useMemo(() => [
    { id: 'ALL', label: `All Classes / Sections (${students.length})`, shortLabel: 'All Classes' },
    ...sections.map((s) => ({
      id: s.id,
      label: `${s.class_name || ''} • ${s.section_name || ''}`,
      shortLabel: s.section_name || 'Section',
      sectionName: s.section_name,
    })),
  ], [sections, students.length]);

  const [selectedClassFilterId, setSelectedClassFilterId] = useState<string>('ALL');
  const selectedClassFilter = classFilterOptions.find((o) => o.id === selectedClassFilterId) || classFilterOptions[0];
  const [classDropdownOpen, setClassDropdownOpen] = useState(false);
  const [search, setSearch] = useState('');

  // Profile modal state
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const [stRes, secRes] = await Promise.all([
        mobileApi.students.getAll({ limit: 200 }),
        mobileApi.academics.getSections().catch(() => ({ sections: [] })),
      ]);
      if (stRes?.success && Array.isArray(stRes.students)) {
        setStudents(stRes.students);
      } else {
        setStudents([]);
      }
      if (secRes?.sections) {
        setSections(secRes.sections);
      }
    } catch (err) {
      console.error('Error fetching student roster:', err);
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  // Filtered Students
  const filteredStudents = useMemo(() => {
    return students.filter((s, idx) => {
      // Class filter
      if (selectedClassFilter.id !== 'ALL') {
        const matchById = s.section_id && s.section_id === selectedClassFilter.id;
        const matchByName = (selectedClassFilter as any).sectionName && s.section_name === (selectedClassFilter as any).sectionName;
        if (!matchById && !matchByName) return false;
      }

      // Search filter
      if (search.trim()) {
        const q = search.toLowerCase();
        const nameMatch = (s.full_name || '').toLowerCase().includes(q);
        const admMatch = (s.admission_number || '').toLowerCase().includes(q);
        const rollMatch = String(s.roll_number || idx + 1).includes(q);
        const bloodMatch = (s.blood_group || '').toLowerCase().includes(q);
        return nameMatch || admMatch || rollMatch || bloodMatch;
      }

      return true;
    });
  }, [students, selectedClassFilter, search]);

  const handleCall = (phone?: string) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`);
  };

  const handleOpenProfile = (student: any) => {
    setSelectedStudent(student);
    setProfileModalOpen(true);
  };

  return (
    <View style={[styles.container, { backgroundColor: themeColors.bgLight }]}>
      {/* Header Banner */}
      <View style={[styles.headerBanner, { backgroundColor: themeColors.bgCard, borderBottomColor: themeColors.border }]}>
        <Text style={[styles.pageTitle, { color: themeColors.textPrimary }]}>Student Roster</Text>
        <Text style={[styles.pageSub, { color: themeColors.textSecondary }]}>
          {user?.institute?.name || 'Sri Krishna College of Technology'} • Department Roster ({filteredStudents.length} Students)
        </Text>
      </View>

      {/* Class-wise Filter Dropdown & Search Bar */}
      <View style={styles.controlsSection}>
        {/* Filter Dropdown */}
        <TouchableOpacity
          style={[styles.dropdownTrigger, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}
          onPress={() => setClassDropdownOpen(true)}
          activeOpacity={0.8}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.dropdownLabel, { color: themeColors.textSecondary }]}>Filter By Class & Section</Text>
            <Text style={[styles.dropdownVal, { color: themeColors.textPrimary }]} numberOfLines={1}>
              {selectedClassFilter.label}
            </Text>
          </View>
          <Text style={[styles.dropdownArrow, { color: colors.primary }]}>▼</Text>
        </TouchableOpacity>

        {/* Search Bar */}
        <View style={[styles.searchBox, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
          <Text style={[styles.searchIcon, { color: themeColors.textMuted }]}>Search:</Text>
          <TextInput
            style={[styles.searchInput, { color: themeColors.textPrimary }]}
            placeholder="Search by student name, roll, reg no (727824TUIT...)..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearIcon}>X</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Roster Counter Strip */}
      <View style={styles.countStrip}>
        <Text style={[styles.countText, { color: themeColors.textSecondary }]}>
          Showing <Text style={{ fontWeight: '800', color: colors.primary }}>{filteredStudents.length}</Text> enrolled students
        </Text>
      </View>

      {/* Students List */}
      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: themeColors.textSecondary }]}>Loading student roster...</Text>
        </View>
      ) : filteredStudents.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyIcon, { fontSize: 16, fontWeight: "800", color: themeColors.primary }]}>[Students]</Text>
          <Text style={[styles.emptyTitle, { color: themeColors.textPrimary }]}>No students found</Text>
          <Text style={[styles.emptySub, { color: themeColors.textSecondary }]}>
            No student matches the search term or selected class.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredStudents}
          keyExtractor={(item, index) => item.id || String(index)}
          contentContainerStyle={[styles.listContainer, { paddingBottom: 110 }]}
          renderItem={({ item, index }) => {
            const roll = item.roll_number || '—';
            const reg = item.admission_number || '—';
            const gender = item.gender || '—';
            const blood = item.blood_group || '—';
            const phone = item.emergency_contact || '';

            return (
              <TouchableOpacity
                style={[styles.studentCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}
                onPress={() => handleOpenProfile(item)}
                activeOpacity={0.7}
              >
                {/* Header Row: Roll, Name, Reg */}
                <View style={styles.cardHeader}>
                  <View style={styles.rollBadge}>
                    <Text style={styles.rollText}>#{roll}</Text>
                  </View>

                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.studentName, { color: themeColors.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">
                      {item.full_name}
                    </Text>
                    <Text style={styles.regText} numberOfLines={1}>{reg}</Text>
                  </View>

                  <View style={styles.activeBadge}>
                    <Text style={styles.activeBadgeText}>ACTIVE</Text>
                  </View>
                </View>

                {/* Details Row: Class, Gender, Blood, Phone */}
                <View style={[styles.detailsBox, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC' }]}>
                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: themeColors.textSecondary }]}>Class & Section:</Text>
                    <Text style={[styles.detailVal, { color: themeColors.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">
                      {[item.class_name, item.section_name].filter(Boolean).join(' • ') || '—'}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: themeColors.textSecondary }]}>Gender / Blood:</Text>
                    <Text style={[styles.detailVal, { color: themeColors.textPrimary }]} numberOfLines={1} ellipsizeMode="tail">
                      {gender} • <Text style={{ color: colors.primary, fontWeight: '700' }}>{blood}</Text>
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={[styles.detailLabel, { color: themeColors.textSecondary }]}>Emergency Contact:</Text>
                    {phone ? (
                      <TouchableOpacity onPress={() => handleCall(phone)} style={{ flex: 1, alignItems: 'flex-end' }}>
                        <Text style={[styles.detailVal, { color: colors.primary, textDecorationLine: 'underline' }]} numberOfLines={1}>
                          Phone: {phone}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={[styles.detailVal, { color: themeColors.textMuted }]}>—</Text>
                    )}
                  </View>
                </View>

                {/* Footer: View Profile link */}
                <View style={styles.cardFooter}>
                  <Text style={styles.viewProfileText}>Tap to view complete academic profile & parent details →</Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Filter Modal */}
      <Modal visible={classDropdownOpen} transparent animationType="fade">
        <TouchableWithoutFeedback onPress={() => setClassDropdownOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.modalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Filter Roster by Class</Text>
                  <TouchableOpacity onPress={() => setClassDropdownOpen(false)}>
                    <Text style={styles.modalClose}>X</Text>
                  </TouchableOpacity>
                </View>

                {classFilterOptions.map((opt) => {
                  const isSelected = selectedClassFilter.id === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.modalOption,
                        { borderBottomColor: themeColors.border },
                        isSelected && { backgroundColor: isDark ? 'rgba(0, 133, 255, 0.15)' : 'rgba(0, 106, 204, 0.08)' },
                      ]}
                      onPress={() => {
                        setSelectedClassFilterId(opt.id);
                        setClassDropdownOpen(false);
                      }}
                    >
                      <Text style={[styles.modalOptionText, { color: isSelected ? colors.primary : themeColors.textPrimary, fontWeight: isSelected ? '800' : '600' }]}>
                        {opt.label}
                      </Text>
                      {isSelected ? <Text style={styles.checkIcon}>[Selected]</Text> : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Student Profile Modal */}
      <Modal visible={profileModalOpen} transparent animationType="slide">
        <TouchableWithoutFeedback onPress={() => setProfileModalOpen(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.profileModalCard, { backgroundColor: themeColors.bgCard, borderColor: themeColors.border }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: themeColors.textPrimary }]}>Student Academic Profile</Text>
                  <TouchableOpacity onPress={() => setProfileModalOpen(false)}>
                    <Text style={styles.modalClose}>X</Text>
                  </TouchableOpacity>
                </View>

                {selectedStudent && (
                  <ScrollView style={{ maxHeight: 400 }}>
                    <View style={styles.profileHeaderBox}>
                      <View style={styles.profileAvatar}>
                        <Text style={styles.profileAvatarText}>
                          {(selectedStudent.full_name || 'S').charAt(0)}
                        </Text>
                      </View>
                      <Text style={[styles.profileName, { color: themeColors.textPrimary }]}>
                        {selectedStudent.full_name}
                      </Text>
                      <Text style={styles.profileReg}>
                        Reg: {selectedStudent.admission_number || '—'} • Roll #{selectedStudent.roll_number || '—'}
                      </Text>
                    </View>

                    <View style={[styles.profileSection, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC' }]}>
                      <View style={styles.profileRow}>
                        <Text style={[styles.profileLabel, { color: themeColors.textSecondary }]}>Class & Section:</Text>
                        <Text style={[styles.profileValue, { color: themeColors.textPrimary }]}>
                          {[selectedStudent.class_name, selectedStudent.section_name].filter(Boolean).join(' • ') || '—'}
                        </Text>
                      </View>
                      <View style={styles.profileRow}>
                        <Text style={[styles.profileLabel, { color: themeColors.textSecondary }]}>Status:</Text>
                        <Text style={[styles.profileValue, { color: themeColors.textPrimary }]}>{selectedStudent.status || 'ACTIVE'}</Text>
                      </View>
                      <View style={styles.profileRow}>
                        <Text style={[styles.profileLabel, { color: themeColors.textSecondary }]}>Emergency Contact:</Text>
                        {selectedStudent.emergency_contact ? (
                          <TouchableOpacity onPress={() => handleCall(selectedStudent.emergency_contact)}>
                            <Text style={[styles.profileValue, { color: colors.primary, textDecorationLine: 'underline' }]}>
                              {selectedStudent.emergency_contact}
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <Text style={[styles.profileValue, { color: themeColors.textMuted }]}>—</Text>
                        )}
                      </View>
                      <View style={styles.profileRow}>
                        <Text style={[styles.profileLabel, { color: themeColors.textSecondary }]}>Residence Address:</Text>
                        <Text style={[styles.profileValue, { color: themeColors.textPrimary }]}>
                          {selectedStudent.address || '—'}
                        </Text>
                      </View>
                    </View>
                  </ScrollView>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBanner: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  pageSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  controlsSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 10,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  dropdownLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dropdownVal: {
    fontSize: 13.5,
    fontWeight: '800',
    marginTop: 2,
  },
  dropdownArrow: {
    fontSize: 11,
    marginLeft: 8,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 0,
  },
  clearIcon: {
    fontSize: 14,
    color: '#94A3B8',
    paddingHorizontal: 4,
  },
  countStrip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  countText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 4,
    gap: 12,
  },
  studentCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    ...shadows.subtle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  rollBadge: {
    minWidth: 40,
    height: 32,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 133, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginRight: 10,
  },
  rollText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 12,
    textAlign: 'center',
  },
  studentName: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  regText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#2563EB',
    marginTop: 1,
  },
  activeBadge: {
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    flexShrink: 0,
    marginLeft: 8,
  },
  activeBadgeText: {
    color: '#16A34A',
    fontWeight: '800',
    fontSize: 10,
    paddingHorizontal: 2,
  },
  detailsBox: {
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    flexShrink: 0,
  },
  detailVal: {
    fontSize: 11.5,
    fontWeight: '700',
    textAlign: 'right',
    flex: 1,
  },
  cardFooter: {
    marginTop: 8,
    paddingTop: 6,
  },
  viewProfileText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    padding: 40,
    alignItems: 'center',
  },
  emptyIcon: {
    fontSize: 34,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 8,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  profileModalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    ...shadows.card,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  modalClose: {
    fontSize: 16,
    fontWeight: '800',
    color: '#64748B',
    padding: 4,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  modalOptionText: {
    fontSize: 14,
  },
  checkIcon: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 16,
  },
  profileHeaderBox: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  profileAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 133, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  profileAvatarText: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 22,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
  },
  profileReg: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '600',
    marginTop: 2,
  },
  profileSection: {
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 8,
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  profileLabel: {
    fontSize: 12,
    fontWeight: '600',
    width: 120,
  },
  profileValue: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
});
