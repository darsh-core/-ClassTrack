import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Search, GraduationCap, Download, Filter, Phone, Mail, UserCheck } from 'lucide-react';

export default function StudentRoster() {
  const { user } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [genderFilter, setGenderFilter] = useState('ALL');
  const [classFilter, setClassFilter] = useState('ALL');

  useEffect(() => {
    async function loadRoster() {
      try {
        setLoading(true);
        const res = await api.students.getAll({ limit: 100 });
        if (res.success && Array.isArray(res.students)) {
          setStudents(res.students);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadRoster();
  }, []);

  const uniqueClasses = Array.from(
    new Set(
      students
        .map((s) => (s.section_name ? `${s.class_name ? s.class_name + ' • ' : ''}${s.section_name}` : s.class_name))
        .filter(Boolean)
    )
  ).sort();

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    const matchesSearch =
      (s.full_name || '').toLowerCase().includes(q) ||
      (s.admission_number || '').toLowerCase().includes(q) ||
      (s.roll_number || '').includes(q) ||
      (s.email || '').toLowerCase().includes(q);
    const matchesGender =
      genderFilter === 'ALL' || (s.gender || '').toUpperCase() === genderFilter.toUpperCase();
    const classCombo = s.section_name ? `${s.class_name ? s.class_name + ' • ' : ''}${s.section_name}` : s.class_name;
    const matchesClass =
      classFilter === 'ALL' ||
      classCombo === classFilter ||
      s.section_name === classFilter ||
      s.class_name === classFilter;
    return matchesSearch && matchesGender && matchesClass;
  });

  return (
    <div className="page-container" style={{ padding: '24px', maxWidth: '1300px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>Student Roster</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginTop: '4px' }}>
            {user?.institute?.name || 'Sri Krishna College of Technology'} • Department Roster ({filtered.length} of {students.length} Students)
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: '12px', top: '12px' }} />
            <input
              type="text"
              placeholder="Search by name, reg no, roll..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                padding: '9px 12px 9px 36px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-card)',
                color: 'var(--text-primary)',
                fontSize: '13.5px',
                outline: 'none',
                width: '240px'
              }}
            />
          </div>

          {/* Class / Section Filter */}
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              fontSize: '13.5px',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              fontWeight: '600',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="ALL">All Classes / Sections ({students.length})</option>
            {uniqueClasses.map((c) => {
              const count = students.filter(
                (s) =>
                  (s.section_name ? `${s.class_name ? s.class_name + ' • ' : ''}${s.section_name}` : s.class_name) === c
              ).length;
              return (
                <option key={c} value={c}>
                  {c} ({count})
                </option>
              );
            })}
          </select>

          {/* Gender Filter */}
          <select
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              fontSize: '13.5px',
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              fontWeight: '600',
              outline: 'none',
              cursor: 'pointer'
            }}
          >
            <option value="ALL">All Genders</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner message="Loading student roster..." />
      ) : (
        <div style={{ background: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-subtle)', borderBottom: '1px solid var(--border-color)' }}>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>ROLL</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>REGISTER NO</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>STUDENT NAME</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>CLASS & SECTION</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>GENDER / BLOOD</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>CONTACT / EMERGENCY</th>
                <th style={{ padding: '14px 18px', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '700' }}>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, idx) => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '14px 18px', fontWeight: '800', color: 'var(--text-primary)', fontSize: '13px' }}>
                    {s.roll_number || String(idx + 1).padStart(2, '0')}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px', fontWeight: '700', color: 'var(--brand-l20)' }}>
                    {s.admission_number}
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <div style={{ fontWeight: '700', color: 'var(--text-primary)', fontSize: '13.5px' }}>{s.full_name}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{s.email || s.address}</div>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600' }}>
                    {s.class_name && s.section_name ? `${s.class_name} • ${s.section_name}` : (s.class_name || s.section_name || 'III Year IT')}
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px' }}>
                    <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{s.gender || '—'}</div>
                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#A78BFA', backgroundColor: 'rgba(124, 58, 237, 0.15)', padding: '2px 6px', borderRadius: '4px' }}>
                      {s.blood_group || 'O+ve'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <div>📞 {s.emergency_contact || s.parent_phone || s.phone || '—'}</div>
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span style={{ backgroundColor: 'rgba(22, 163, 74, 0.15)', color: '#22C55E', padding: '4px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: '700' }}>
                      ACTIVE
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
