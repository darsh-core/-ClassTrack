-- Enhance attendance_sessions for Timetable-Based Session Tracking & Audit Compliance
-- Compatible with PostgreSQL; runtime helper also applies equivalent columns on MySQL.

ALTER TABLE attendance_sessions
  ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS timetable_entry_id UUID REFERENCES timetable_entries(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS day_order VARCHAR(10),
  ADD COLUMN IF NOT EXISTS working_day_code VARCHAR(10),
  ADD COLUMN IF NOT EXISTS session_status VARCHAR(20) NOT NULL DEFAULT 'CONDUCTED',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_by UUID;

CREATE INDEX IF NOT EXISTS idx_att_sessions_date_sec ON attendance_sessions(attendance_date, section_id);
CREATE INDEX IF NOT EXISTS idx_att_sessions_subject ON attendance_sessions(subject_id);
CREATE INDEX IF NOT EXISTS idx_att_sessions_status ON attendance_sessions(session_status);
