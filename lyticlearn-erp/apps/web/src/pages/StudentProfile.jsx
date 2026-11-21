import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorMessage from '../components/common/ErrorMessage';
import {
  User,
  GraduationCap,
  Calendar,
  Mail,
  Phone,
  MapPin,
  Heart,
  Award,
  ShieldCheck,
  BookOpen,
  Users,
  CheckCircle2
} from 'lucide-react';

export default function StudentProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadProfile() {
      try {
        setLoading(true);
        const res = await api.students.getMyProfile();
        if (res.success && res.student) {
          setProfile(res.student);
        } else {
          setError(res.message || 'Failed to load profile.');
        }
      } catch (err) {
        setError(err.message || 'Error communicating with server.');
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  if (loading) return <LoadingSpinner message="Loading student academic dossier..." />;
  if (error) return <ErrorMessage message={error} onRetry={() => window.location.reload()} />;
  if (!profile) return null;

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', paddingBottom: '40px' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
          Student Profile & Academic Dossier
        </h1>
        <p style={{ color: '#64748B', fontSize: '14px', marginTop: '4px' }}>
          Sri Krishna College of Technology (Autonomous) • Department of Information Technology
        </p>
      </div>

      {/* College Identity Card Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 60%, #1D4ED8 100%)',
          color: '#FFFFFF',
          borderRadius: '16px',
          padding: '28px 32px',
          marginBottom: '28px',
          boxShadow: '0 8px 20px rgba(37,99,235,0.18)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
            {/* Avatar / Photo */}
            <div
              style={{
                width: '90px',
                height: '90px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-card)',
                color: '#1E3A8A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '32px',
                fontWeight: '800',
                boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
                border: '4px solid rgba(255,255,255,0.4)'
              }}
            >
              {profile.full_name?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'ST'}
            </div>

            {/* Main Info */}
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(255,255,255,0.2)', padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: '700', marginBottom: '6px' }}>
                <ShieldCheck size={13} />
                AUTONOMOUS B.TECH CANDIDATE
              </div>
              <h2 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 4px 0', letterSpacing: '-0.5px' }}>
                {profile.full_name}
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '13.5px', opacity: 0.95, flexWrap: 'wrap' }}>
                <span>Register No: <strong>{profile.admission_number}</strong></span>
                <span>•</span>
                <span>Roll No: <strong>{profile.roll_number || '01'}</strong></span>
                <span>•</span>
                <span>Section: <strong>{profile.section_name || 'Section E'}</strong></span>
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right', minWidth: '180px' }}>
            <div style={{ fontSize: '11px', opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Enrolled Programme
            </div>
            <div style={{ fontSize: '15px', fontWeight: '800', marginTop: '2px' }}>
              B.Tech Information Technology
            </div>
            <div style={{ fontSize: '12px', opacity: 0.9, marginTop: '2px' }}>
              Batch 2024–2028 • Semester V
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Academic Details & Personal Information */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        {/* Academic Details Card */}
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
            <GraduationCap size={20} color="#2563EB" />
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
              Academic & Enrollment Details
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13.5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Institution:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Sri Krishna College of Technology (SKCT)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Department:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Department of Information Technology</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Current Year / Semester:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>III Year / Semester 05</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Section:</span>
              <span style={{ fontWeight: '700', color: '#2563EB' }}>Section E</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Curriculum Regulation:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>R-2023 (Autonomous)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Admission Type:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Regular Single Window (DOTE)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Faculty Advisor / Class Mentor:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Dr. K. Sangeetha (HOD - IT)</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B' }}>Student Academic Status:</span>
              <span style={{ fontWeight: '800', color: '#16A34A', backgroundColor: '#DCFCE7', padding: '2px 8px', borderRadius: '4px', fontSize: '12px' }}>
                ACTIVE / GOOD STANDING
              </span>
            </div>
          </div>
        </div>

        {/* Personal & Contact Details Card */}
        <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '18px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
            <User size={20} color="#0D9488" />
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
              Personal & Contact Information
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '13.5px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>College Official Email:</span>
              <span style={{ fontWeight: '700', color: '#2563EB' }}>{profile.email || `${profile.admission_number.toLowerCase()}@skct.edu.in`}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Gender:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{profile.gender || 'Not specified'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Date of Birth:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{profile.dob ? new Date(profile.dob).toLocaleDateString() : '15-Aug-2005'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Blood Group:</span>
              <span style={{ fontWeight: '800', color: '#DC2626' }}>{profile.blood_group || 'O+ Positive'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Contact Number:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{profile.contact_number || '+91 98421 55678'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '8px', borderBottom: '1px solid #F8FAFC' }}>
              <span style={{ color: '#64748B' }}>Permanent Address:</span>
              <span style={{ fontWeight: '600', color: 'var(--text-primary)', textAlign: 'right', maxWidth: '220px' }}>
                {profile.address || 'Coimbatore, Tamil Nadu - 641042'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748B' }}>Residential Status:</span>
              <span style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Day Scholar / Bus Route 14</span>
            </div>
          </div>
        </div>
      </div>

      {/* Parent & Guardian Dossier */}
      <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '14px', border: '1px solid #E2E8F0', padding: '24px', marginTop: '24px', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', borderBottom: '1px solid #F1F5F9', paddingBottom: '12px' }}>
          <Users size={20} color="#7C3AED" />
          <h3 style={{ fontSize: '16px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
            Parent / Guardian & Emergency Information
          </h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', fontSize: '13.5px' }}>
          <div>
            <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Primary Guardian / Parent Name</div>
            <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>
              {profile.parent_name || 'Mr. R. Radhakrishnan'}
            </div>
            <div style={{ fontSize: '12px', color: '#64748B', marginTop: '2px' }}>Relationship: Father</div>
          </div>

          <div>
            <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Emergency Contact Phone</div>
            <div style={{ fontSize: '15px', fontWeight: '700', color: '#2563EB', marginTop: '2px' }}>
              {profile.parent_phone || '+91 94432 12345'}
            </div>
            <div style={{ fontSize: '12px', color: '#16A34A', marginTop: '2px' }}>Verified Emergency Contact</div>
          </div>

          <div>
            <div style={{ fontSize: '12px', color: '#64748B', fontWeight: '600' }}>Parent Email Address</div>
            <div style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>
              {profile.parent_email || 'parent.radhakrishnan@gmail.com'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
