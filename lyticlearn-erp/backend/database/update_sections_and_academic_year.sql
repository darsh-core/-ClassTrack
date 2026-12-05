-- Keep only III Year IT with sections E, F, G and update academic_years start_date to 2026-11-30
START TRANSACTION;

-- 1. Update active 2026-2027 academic year start_date
UPDATE academic_years
SET start_date = '2026-11-30'
WHERE name = '2026-2027' OR is_current = 1;

-- 2. Resolve III Year IT class ID
SET @iii_it_class_id = (
  SELECT id FROM classes WHERE class_name = 'III Year IT' LIMIT 1
);

-- 3. Add Section F under III Year IT if it does not already exist
INSERT INTO sections (id, class_id, section_name, class_teacher_id, created_at)
SELECT UUID(), @iii_it_class_id, 'Section F', NULL, NOW()
FROM DUAL
WHERE @iii_it_class_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM sections
    WHERE class_id = @iii_it_class_id AND section_name = 'Section F'
  );

-- 4. Remove unused exam_subjects and any dangling rows for sections outside III Year IT (E, F, G)
DELETE sm FROM student_marks sm
JOIN exam_subjects es ON sm.exam_subject_id = es.id
JOIN sections sec ON es.section_id = sec.id
WHERE sec.class_id <> @iii_it_class_id
   OR sec.section_name NOT IN ('Section E', 'Section F', 'Section G');

DELETE es FROM exam_subjects es
JOIN sections sec ON es.section_id = sec.id
WHERE sec.class_id <> @iii_it_class_id
   OR sec.section_name NOT IN ('Section E', 'Section F', 'Section G');

DELETE te FROM timetable_entries te
JOIN teacher_assignments ta ON te.teacher_assignment_id = ta.id
JOIN sections sec ON ta.section_id = sec.id
WHERE sec.class_id <> @iii_it_class_id
   OR sec.section_name NOT IN ('Section E', 'Section F', 'Section G');

DELETE ta FROM teacher_assignments ta
JOIN sections sec ON ta.section_id = sec.id
WHERE sec.class_id <> @iii_it_class_id
   OR sec.section_name NOT IN ('Section E', 'Section F', 'Section G');

DELETE FROM sections
WHERE class_id <> @iii_it_class_id
   OR section_name NOT IN ('Section E', 'Section F', 'Section G');

DELETE FROM classes
WHERE id <> @iii_it_class_id;

COMMIT;
