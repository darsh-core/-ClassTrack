-- Keep only III Year IT with sections E, F, G, set academic_years start_date to 2026-11-30,
-- and map class tutors (Section E: Ms. B Narmatha & Ms. G Vidyasree, Section F: Ms S Saranya, Section G: Dr G Edwin Prem Kumar).

-- 0. Add co_class_teacher_id column to sections if missing
SET @col_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'sections'
    AND COLUMN_NAME = 'co_class_teacher_id'
);
SET @ddl = IF(
  @col_exists = 0,
  'ALTER TABLE sections ADD COLUMN co_class_teacher_id VARCHAR(36) DEFAULT NULL AFTER class_teacher_id',
  'SELECT 1'
);
PREPARE stmt FROM @ddl;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

START TRANSACTION;

-- 1. Update active 2026-2027 academic year start_date
UPDATE academic_years
SET start_date = '2026-11-30'
WHERE name = '2026-2027' OR is_current = 1;

-- 2. Resolve III Year IT class ID and teacher IDs
SET @iii_it_class_id = (
  SELECT id FROM classes WHERE class_name = 'III Year IT' LIMIT 1
);

SET @narmatha_id = (
  SELECT t.id FROM teachers t JOIN users u ON t.user_id = u.id
  WHERE LOWER(u.email) = 'narmadha@skct.edu.in' LIMIT 1
);
SET @vidyasree_id = (
  SELECT t.id FROM teachers t JOIN users u ON t.user_id = u.id
  WHERE LOWER(u.email) = 'vidyasree.it@skct.edu.in' LIMIT 1
);
SET @saranya_id = (
  SELECT t.id FROM teachers t JOIN users u ON t.user_id = u.id
  WHERE LOWER(u.email) = 'saranya.it@skct.edu.in' LIMIT 1
);
SET @edwin_id = (
  SELECT t.id FROM teachers t JOIN users u ON t.user_id = u.id
  WHERE LOWER(u.email) = 'edwinpremkumar.it@skct.edu.in' LIMIT 1
);

-- 3. Remove unused exam_subjects and any dangling rows for sections outside III Year IT (E, F, G)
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

-- 4. Ensure Section E, Section F, and Section G exist under III Year IT
INSERT INTO sections (id, class_id, section_name, class_teacher_id, co_class_teacher_id, created_at)
SELECT UUID(), @iii_it_class_id, 'Section E', @narmatha_id, @vidyasree_id, NOW()
FROM DUAL
WHERE @iii_it_class_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM sections WHERE class_id = @iii_it_class_id AND section_name = 'Section E'
  );

INSERT INTO sections (id, class_id, section_name, class_teacher_id, co_class_teacher_id, created_at)
SELECT UUID(), @iii_it_class_id, 'Section F', @saranya_id, NULL, NOW()
FROM DUAL
WHERE @iii_it_class_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM sections WHERE class_id = @iii_it_class_id AND section_name = 'Section F'
  );

INSERT INTO sections (id, class_id, section_name, class_teacher_id, co_class_teacher_id, created_at)
SELECT UUID(), @iii_it_class_id, 'Section G', @edwin_id, NULL, NOW()
FROM DUAL
WHERE @iii_it_class_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM sections WHERE class_id = @iii_it_class_id AND section_name = 'Section G'
  );

-- 5. Update class_id & class tutors accurately for Section E, F, G
UPDATE sections
SET class_id = @iii_it_class_id,
    class_teacher_id = @narmatha_id,
    co_class_teacher_id = @vidyasree_id
WHERE section_name = 'Section E';

UPDATE sections
SET class_id = @iii_it_class_id,
    class_teacher_id = @saranya_id,
    co_class_teacher_id = NULL
WHERE section_name = 'Section F';

UPDATE sections
SET class_id = @iii_it_class_id,
    class_teacher_id = @edwin_id,
    co_class_teacher_id = NULL
WHERE section_name = 'Section G';

COMMIT;
