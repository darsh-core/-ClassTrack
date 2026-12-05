-- Remove SCHOOL_ADMIN, ACCOUNTANT, and PRINCIPAL roles, keeping HOD, TEACHER (incl. Class Tutors), STUDENT, and PARENT.
START TRANSACTION;

-- 1. Remove role assignments for SCHOOL_ADMIN, ACCOUNTANT, and PRINCIPAL
DELETE FROM user_roles
WHERE role_id IN (
  SELECT id FROM roles WHERE role_code IN ('SCHOOL_ADMIN', 'ACCOUNTANT', 'PRINCIPAL')
);

-- 2. Suspend standalone admin@skct.edu.in login while preserving audit/created_by FK references
UPDATE users
SET status = 'SUSPENDED'
WHERE LOWER(email) = 'admin@skct.edu.in';

-- 3. Remove SCHOOL_ADMIN, ACCOUNTANT, and PRINCIPAL from roles
DELETE FROM roles
WHERE role_code IN ('SCHOOL_ADMIN', 'ACCOUNTANT', 'PRINCIPAL');

COMMIT;
