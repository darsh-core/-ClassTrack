#!/usr/bin/env python3
"""
SKCT Database Importer
Imports student, parent, enrollment, fee, and attendance data from CSV into skct_database.
"""

import csv
import re
import uuid
from datetime import datetime, date, timedelta
import psycopg2
from psycopg2.extras import RealDictCursor

DB_CONFIG = {
    'host': 'localhost',
    'port': 5432,
    'user': 'postgres',
    'password': 'darsh0011',
    'dbname': 'skct_database',
}

CSV_PATH = './database/SKCT/SKCT_DATABASE_III_IT_E - Sheet1.csv'
DEFAULT_PASSWORD_HASH = '$2b$12$8lTjWgpJ3Rx438ZKd570e.3KO4yAfamzVqO388aaOELnaQtRNubaG' # Admin@Lytic2026!

def clean_str(val):
    if not val:
        return ''
    return val.strip()

def clean_email(val, fallback):
    if not val or val in ('-', '.', 'NA', 'none'):
        return fallback
    cleaned = val.strip().lower()
    # fix known typos
    cleaned = cleaned.replace('.vom', '.com').replace('.con', '.com').replace('.iin', '.in')
    cleaned = cleaned.replace(' ', '')
    if '@' not in cleaned or '.' not in cleaned:
        return fallback
    return cleaned

def clean_phone(val, fallback='9876543210'):
    if not val or val in ('-', '.', 'NA', 'none'):
        return fallback
    cleaned = re.sub(r'[^0-9+]', '', val.strip())
    if len(cleaned) < 10:
        return fallback
    return cleaned[:20]

def parse_dob(dob_str):
    if not dob_str:
        return date(2006, 6, 15)
    s = dob_str.strip()
    if s == '17/0/2007':
        return date(2007, 1, 17)
    
    for fmt in ('%d/%m/%Y', '%Y-%m-%d', '%d-%m-%Y', '%d/%m/%y', '%Y/%m/%d'):
        try:
            return datetime.strptime(s, fmt).date()
        except ValueError:
            pass
    # fallback
    return date(2006, 6, 15)

def normalize_gender(val):
    if not val:
        return 'Other'
    v = val.strip().lower()
    if 'fe' in v or 'female' in v or v == 'f':
        return 'Female'
    if 'm' in v or 'male' in v:
        return 'Male'
    return 'Other'

def normalize_blood(val):
    if not val:
        return 'O+ve'
    v = val.strip().upper().replace(' ', '')
    v = v.replace('0+', 'O+').replace('0-', 'O-')
    if not v.endswith('VE') and not v.endswith('+') and not v.endswith('-'):
        v += '+ve'
    return v

def main():
    print("Connecting to skct_database...")
    conn = psycopg2.connect(**DB_CONFIG)
    conn.autocommit = False
    cur = conn.cursor(cursor_factory=RealDictCursor)

    try:
        # 1. Seed Roles
        print("1. Seeding roles...")
        roles_data = [
            (1, 'SCHOOL_ADMIN', 'School Administrator', 'Manages school and college operations'),
            (2, 'TEACHER', 'Teacher / Faculty', 'Manages assigned classes and courses'),
            (3, 'PARENT', 'Parent / Guardian', 'Views student academic progress and fee status'),
            (4, 'ACCOUNTANT', 'Accountant', 'Manages fee structures and transactions'),
            (5, 'PRINCIPAL', 'Principal / Dean', 'Executive academic administrator'),
            (6, 'STUDENT', 'Student', 'Enrolled college student'),
        ]
        for rid, code, name, desc in roles_data:
            cur.execute("""
                INSERT INTO roles (id, role_code, role_name, description)
                VALUES (%s, %s, %s, %s)
                ON CONFLICT (id) DO UPDATE SET
                    role_code = EXCLUDED.role_code,
                    role_name = EXCLUDED.role_name,
                    description = EXCLUDED.description;
            """, (rid, code, name, desc))

        # 2. Seed Academic Year
        print("2. Seeding academic year 2026-2027...")
        cur.execute("""
            INSERT INTO academic_years (name, start_date, end_date, is_current)
            VALUES ('2026-2027', '2026-06-01', '2027-04-30', true)
            ON CONFLICT (name) DO UPDATE SET is_current = true
            RETURNING id;
        """)
        ay_row = cur.fetchone()
        if not ay_row:
            cur.execute("SELECT id FROM academic_years WHERE name = '2026-2027'")
            ay_row = cur.fetchone()
        academic_year_id = ay_row['id']

        # 3. Seed Admin User
        print("3. Seeding SKCT admin user...")
        cur.execute("""
            INSERT INTO users (full_name, email, password_hash, phone, status)
            VALUES ('SKCT Administrator', 'admin@skct.edu.in', %s, '8838489102', 'ACTIVE')
            ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
            RETURNING id;
        """, (DEFAULT_PASSWORD_HASH,))
        admin_id = cur.fetchone()['id']
        cur.execute("""
            INSERT INTO user_roles (user_id, role_id, assigned_by)
            VALUES (%s, 1, %s)
            ON CONFLICT (user_id, role_id) DO NOTHING;
        """, (admin_id, admin_id))

        # 4. Seed Faculty / Class Teacher
        print("4. Seeding faculty & class teacher Dr. M. Sangeetha...")
        cur.execute("""
            INSERT INTO users (full_name, email, password_hash, phone, status)
            VALUES ('Dr. M. Sangeetha', 'sangeetha.it@skct.edu.in', %s, '9876500010', 'ACTIVE')
            ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
            RETURNING id;
        """, (DEFAULT_PASSWORD_HASH,))
        teacher_user_id = cur.fetchone()['id']
        cur.execute("""
            INSERT INTO user_roles (user_id, role_id, assigned_by)
            VALUES (%s, 2, %s)
            ON CONFLICT (user_id, role_id) DO NOTHING;
        """, (teacher_user_id, admin_id))

        cur.execute("""
            INSERT INTO teachers (user_id, employee_number, department, status, joining_date)
            VALUES (%s, 'SKCT-FAC-IT-01', 'Information Technology', 'ACTIVE', '2022-06-01')
            ON CONFLICT (employee_number) DO UPDATE SET department = EXCLUDED.department
            RETURNING id;
        """, (teacher_user_id,))
        teacher_id = cur.fetchone()['id']

        # 5. Seed Class & Section
        print("5. Seeding class 'III Year IT' and section 'Section E'...")
        cur.execute("""
            INSERT INTO classes (academic_year_id, class_name)
            VALUES (%s, 'III Year IT')
            ON CONFLICT (academic_year_id, class_name) DO UPDATE SET class_name = EXCLUDED.class_name
            RETURNING id;
        """, (academic_year_id,))
        class_id = cur.fetchone()['id']

        cur.execute("""
            INSERT INTO sections (class_id, section_name, class_teacher_id)
            VALUES (%s, 'Section E', %s)
            ON CONFLICT (class_id, section_name) DO UPDATE SET class_teacher_id = EXCLUDED.class_teacher_id
            RETURNING id;
        """, (class_id, teacher_id))
        section_id = cur.fetchone()['id']

        # 6. Seed School Settings
        print("6. Seeding school settings...")
        settings_json = (
            '{"schoolName": "Sri Krishna College of Technology", '
            '"schoolCode": "SKCT26", '
            '"contactEmail": "admin@skct.edu.in", '
            '"phone": "8838489102", '
            '"address": "Kovaipudur, Coimbatore, Tamil Nadu 641042", '
            '"affiliationNumber": "AUTONOMOUS-ANNA-UNIV"}'
        )
        cur.execute("""
            INSERT INTO school_settings (setting_key, setting_value, updated_by)
            VALUES ('general', %s::jsonb, %s)
            ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value;
        """, (settings_json, admin_id))

        # 7. Seed Subjects
        print("7. Seeding IT subjects...")
        subjects_data = [
            ('Full Stack Web Development', 'IT301'),
            ('Cloud Computing & DevOps', 'IT302'),
            ('Database Management Systems', 'IT303'),
            ('Machine Learning Techniques', 'IT304'),
            ('Computer Communication Networks', 'IT305'),
        ]
        subject_ids = []
        for sname, scode in subjects_data:
            cur.execute("""
                INSERT INTO subjects (subject_name, subject_code)
                VALUES (%s, %s)
                ON CONFLICT (subject_code) DO UPDATE SET subject_name = EXCLUDED.subject_name
                RETURNING id;
            """, (sname, scode))
            s_row = cur.fetchone()
            if not s_row:
                cur.execute("SELECT id FROM subjects WHERE subject_code = %s", (scode,))
                s_row = cur.fetchone()
            subject_ids.append(s_row['id'])

            # Teacher assignment
            cur.execute("""
                INSERT INTO teacher_assignments (teacher_id, class_id, section_id, subject_id, academic_year_id)
                VALUES (%s, %s, %s, %s, %s)
                ON CONFLICT DO NOTHING;
            """, (teacher_id, class_id, section_id, s_row['id'], academic_year_id))

        # 8. Fee Structures
        print("8. Seeding fee structures...")
        cur.execute("""
            INSERT INTO fee_structures (academic_year_id, class_id, fee_name, amount, is_mandatory)
            VALUES (%s, %s, 'College Tuition Fees (Jun - Dec 2026-27)', 56000.00, true)
            RETURNING id;
        """, (academic_year_id, class_id))
        tuition_fee_id = cur.fetchone()['id']

        cur.execute("""
            INSERT INTO fee_structures (academic_year_id, class_id, fee_name, amount, is_mandatory)
            VALUES (%s, %s, 'College Van / Transport Fees (Jun - Dec 2026-27)', 12000.00, true)
            RETURNING id;
        """, (academic_year_id, class_id))
        van_fee_id = cur.fetchone()['id']

        # 9. Read CSV and Insert Students & Parents
        print(f"9. Reading CSV records from {CSV_PATH}...")
        with open(CSV_PATH, mode='r', encoding='utf-8') as f:
            reader = csv.reader(f)
            headers = [h.strip() for h in next(reader)]
            rows = []
            for raw_row in reader:
                if not any(raw_row):
                    continue
                row = {headers[i]: raw_row[i].strip() if i < len(raw_row) else '' for i in range(len(headers))}
                rows.append(row)

        print(f"Found {len(rows)} student records in CSV. Processing...")

        inserted_students = 0
        student_records = []

        for idx, r in enumerate(rows, start=1):
            reg_no = clean_str(r.get('Register No'))
            full_name = clean_str(r.get('Name as on certificate'))
            dob = parse_dob(r.get('Date of birth'))
            gender = normalize_gender(r.get('Gender'))
            blood_group = normalize_blood(r.get('Blood group'))
            address = clean_str(r.get('Communication Address Line 1')) or 'Coimbatore, Tamil Nadu'
            student_college_email = clean_email(r.get('User Email Id'), f"{reg_no.lower()}@skct.edu.in")
            student_personal_email = clean_email(r.get('Email id'), student_college_email)
            student_phone = clean_phone(r.get('Phone number'), '9876543210')

            # Parent details
            father_fname = clean_str(r.get("Father's first name"))
            father_lname = clean_str(r.get("Father's last name"))
            father_name = f"{father_fname} {father_lname}".strip()
            father_phone = clean_phone(r.get("Father's phone"), student_phone)
            father_email = clean_email(r.get("Father's email"), '')

            mother_phone = clean_phone(r.get("Mother's phone"), student_phone)
            mother_email = clean_email(r.get("Mother's email"), '')

            # Determine primary parent contact
            if father_name and father_name != '-':
                p_name = father_name
                p_rel = 'Father'
                p_phone = father_phone
                p_email = father_email or mother_email or f"parent.{reg_no.lower()}@gmail.com"
            else:
                p_name = f"Parent of {full_name}"
                p_rel = 'Parent'
                p_phone = mother_phone or father_phone
                p_email = mother_email or father_email or f"parent.{reg_no.lower()}@gmail.com"

            # Emergency contact
            emergency_contact = father_phone or mother_phone or student_phone

            # A. Insert Student Record
            cur.execute("""
                INSERT INTO students (
                    admission_number, full_name, date_of_birth, gender,
                    blood_group, address, admission_date, status, emergency_contact
                )
                VALUES (%s, %s, %s, %s, %s, %s, '2024-08-01', 'ACTIVE', %s)
                ON CONFLICT (admission_number) DO UPDATE SET
                    full_name = EXCLUDED.full_name,
                    date_of_birth = EXCLUDED.date_of_birth,
                    gender = EXCLUDED.gender,
                    blood_group = EXCLUDED.blood_group,
                    address = EXCLUDED.address,
                    emergency_contact = EXCLUDED.emergency_contact
                RETURNING id;
            """, (reg_no, full_name, dob, gender, blood_group, address, emergency_contact))
            student_id = cur.fetchone()['id']

            # B. Insert Student Enrollment
            # Roll number as sequence 01, 02..
            roll_str = f"{idx:02d}"
            cur.execute("""
                INSERT INTO student_enrollments (
                    student_id, academic_year_id, class_id, section_id, roll_number, status
                )
                VALUES (%s, %s, %s, %s, %s, 'ACTIVE')
                ON CONFLICT (student_id, academic_year_id) DO UPDATE SET
                    class_id = EXCLUDED.class_id,
                    section_id = EXCLUDED.section_id,
                    roll_number = EXCLUDED.roll_number;
            """, (student_id, academic_year_id, class_id, section_id, roll_str))

            # C. Create/Link Student User Account
            cur.execute("""
                INSERT INTO users (full_name, email, password_hash, phone, status)
                VALUES (%s, %s, %s, %s, 'ACTIVE')
                ON CONFLICT (email) DO UPDATE SET
                    full_name = EXCLUDED.full_name,
                    phone = EXCLUDED.phone
                RETURNING id;
            """, (full_name, student_college_email, DEFAULT_PASSWORD_HASH, student_phone))
            student_user_id = cur.fetchone()['id']
            cur.execute("""
                INSERT INTO user_roles (user_id, role_id, assigned_by)
                VALUES (%s, 6, %s)
                ON CONFLICT (user_id, role_id) DO NOTHING;
            """, (student_user_id, admin_id))

            # D. Create Parent User Account
            cur.execute("""
                INSERT INTO users (full_name, email, password_hash, phone, status)
                VALUES (%s, %s, %s, %s, 'ACTIVE')
                ON CONFLICT (email) DO UPDATE SET
                    full_name = EXCLUDED.full_name,
                    phone = EXCLUDED.phone
                RETURNING id;
            """, (p_name, p_email, DEFAULT_PASSWORD_HASH, p_phone))
            parent_user_id = cur.fetchone()['id']
            cur.execute("""
                INSERT INTO user_roles (user_id, role_id, assigned_by)
                VALUES (%s, 3, %s)
                ON CONFLICT (user_id, role_id) DO NOTHING;
            """, (parent_user_id, admin_id))

            # E. Create Parent Profile
            cur.execute("""
                INSERT INTO parents (user_id, relationship)
                VALUES (%s, %s)
                ON CONFLICT (user_id) DO UPDATE SET relationship = EXCLUDED.relationship
                RETURNING id;
            """, (parent_user_id, p_rel))
            parent_profile_id = cur.fetchone()['id']

            # F. Link Parent to Student
            cur.execute("""
                INSERT INTO parent_students (
                    parent_id, student_id, relationship, is_primary_guardian, can_view_fees, can_submit_leave
                )
                VALUES (%s, %s, %s, true, true, true)
                ON CONFLICT (parent_id, student_id) DO NOTHING;
            """, (parent_profile_id, student_id, p_rel))

            # G. Create Student Invoices for Tuition & Van Fees
            # Tuition fee invoice
            inv_num_tuition = f"INV-2026-T-{reg_no[-4:]}"
            cur.execute("""
                INSERT INTO student_invoices (
                    student_id, academic_year_id, invoice_number, total_amount, paid_amount, status, due_date
                )
                VALUES (%s, %s, %s, 56000.00, 56000.00, 'PAID', '2026-06-30')
                ON CONFLICT (invoice_number) DO NOTHING
                RETURNING id;
            """, (student_id, academic_year_id, inv_num_tuition))
            inv_t_row = cur.fetchone()
            if inv_t_row:
                cur.execute("""
                    INSERT INTO invoice_items (invoice_id, fee_structure_id, amount)
                    VALUES (%s, %s, 56000.00);
                """, (inv_t_row['id'], tuition_fee_id))
                cur.execute("""
                    INSERT INTO payments (invoice_id, amount, payment_date, payment_method, transaction_reference, status)
                    VALUES (%s, 56000.00, '2026-06-10', 'ONLINE', %s, 'SUCCESS');
                """, (inv_t_row['id'], f"TXN-T-{reg_no[-4:]}"))

            # Van fee invoice
            inv_num_van = f"INV-2026-V-{reg_no[-4:]}"
            cur.execute("""
                INSERT INTO student_invoices (
                    student_id, academic_year_id, invoice_number, total_amount, paid_amount, status, due_date
                )
                VALUES (%s, %s, %s, 12000.00, 12000.00, 'PAID', '2026-06-30')
                ON CONFLICT (invoice_number) DO NOTHING
                RETURNING id;
            """, (student_id, academic_year_id, inv_num_van))
            inv_v_row = cur.fetchone()
            if inv_v_row:
                cur.execute("""
                    INSERT INTO invoice_items (invoice_id, fee_structure_id, amount)
                    VALUES (%s, %s, 12000.00);
                """, (inv_v_row['id'], van_fee_id))
                cur.execute("""
                    INSERT INTO payments (invoice_id, amount, payment_date, payment_method, transaction_reference, status)
                    VALUES (%s, 12000.00, '2026-06-10', 'ONLINE', %s, 'SUCCESS');
                """, (inv_v_row['id'], f"TXN-V-{reg_no[-4:]}"))

            student_records.append({
                'id': student_id,
                'name': full_name,
                'reg_no': reg_no,
            })
            inserted_students += 1

        print(f"Successfully processed {inserted_students} students and parents!")

        # 10. Generate Attendance Data for the Semester (June 2026 to October 2026)
        print("10. Generating academic attendance sessions and student attendance records...")
        start_cal = date(2026, 6, 1)
        end_cal = date(2026, 10, 25)
        cur_date = start_cal

        days_count = 0
        while cur_date <= end_cal:
            # Skip Sundays
            if cur_date.weekday() != 6:
                cur.execute("""
                    INSERT INTO attendance_sessions (
                        class_id, section_id, session_date, marked_by
                    )
                    VALUES (%s, %s, %s, %s)
                    ON CONFLICT (class_id, section_id, session_date) DO NOTHING
                    RETURNING id;
                """, (class_id, section_id, cur_date, teacher_id))
                sess_row = cur.fetchone()
                if sess_row:
                    sess_id = sess_row['id']
                    # Mark attendance for students
                    for s in student_records:
                        # 92% present, 5% late, 3% absent pattern
                        h = (hash(str(s['id']) + str(cur_date))) % 100
                        if h < 91:
                            status = 'PRESENT'
                        elif h < 96:
                            status = 'LATE'
                        else:
                            status = 'ABSENT'
                        cur.execute("""
                            INSERT INTO attendance_records (session_id, student_id, status)
                            VALUES (%s, %s, %s)
                            ON CONFLICT (session_id, student_id) DO NOTHING;
                        """, (sess_id, s['id'], status))
                    days_count += 1
            cur_date += timedelta(days=1)

        print(f"Generated {days_count} working days of attendance logs!")

        conn.commit()
        print("Database transaction successfully committed!")

    except Exception as e:
        conn.rollback()
        print(f"ERROR: {e}")
        raise e
    finally:
        cur.close()
        conn.close()

if __name__ == '__main__':
    main()
