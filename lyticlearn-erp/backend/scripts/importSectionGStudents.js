const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  database: 'skct_database',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
});

const DEFAULT_PASSWORD_HASH = '$2b$12$8lTjWgpJ3Rx438ZKd570e.3KO4yAfamzVqO388aaOELnaQtRNubaG'; // Admin@Lytic2026!

const rawStudentsData = [
  {
    regNo: '727824TUIT201',
    userEmail: '727824tuit201@skct.edu.in',
    fullName: 'Advika Sree S',
    dob: '2007-08-24',
    gender: 'Female',
    bloodGroup: 'O+ve',
    address: 'Edappadi main road,malayampalayam,Jalakandapuram,Salem',
    personalEmail: 'advikasree15@gmail.com',
    phone: '7010435581',
    fatherFname: 'Senthil Kumar',
    fatherLname: 'S',
    fatherPhone: '8072654818',
    fatherEmail: 'parent.advika@gmail.com',
    motherPhone: '7708159455',
    motherEmail: ''
  },
  {
    regNo: '727824TUIT202',
    userEmail: '727824tuit202@skct.edu.in',
    fullName: 'Vividhan L',
    dob: '2002-10-19',
    gender: 'Male',
    bloodGroup: 'B+ve',
    address: '29/1 6th Street West Nanjappa Nagar,Singanallur, Coimbatore -641005',
    personalEmail: 'vividhan2007@icloud.com',
    phone: '9698765289',
    fatherFname: 'Lakshmanan',
    fatherLname: 'A',
    fatherPhone: '9042059126',
    fatherEmail: 'parent.vividhan@gmail.com',
    motherPhone: '8248171260',
    motherEmail: 'shanthi2819@gmail.com'
  },
  {
    regNo: '727824TUIT203',
    userEmail: '727824tuit203@skct.edu.in',
    fullName: 'ABISHA CS',
    dob: '2006-07-10',
    gender: 'Female',
    bloodGroup: 'B+ve',
    address: '36/48A,Asarimar North Street,Ngercoil,Kanyakumari-629001',
    personalEmail: 'abcd@gmail.com',
    phone: '8300144602',
    fatherFname: 'Chithambaram',
    fatherLname: 'N',
    fatherPhone: '9944153519',
    fatherEmail: 'parent.abisha@gmail.com',
    motherPhone: '9751249222',
    motherEmail: 'abisudha1@gmail.com'
  },
  {
    regNo: '727824TUIT204',
    userEmail: '727824tuit204@skct.edu.in',
    fullName: 'Vaibhav B',
    dob: '2006-12-12',
    gender: 'Male',
    bloodGroup: 'A+ve',
    address: '331,Abishek bala nivas, Vijayalakshmi nagar, Athipalayam, Coimbatore - 641110',
    personalEmail: 'vaibhavbalu27@gmail.com',
    phone: '9025840034',
    fatherFname: 'Balachandaran',
    fatherLname: 'S',
    fatherPhone: '9786478493',
    fatherEmail: 'parent.vaibhav@gmail.com',
    motherPhone: '9486990741',
    motherEmail: 'shijibalaabi@gmail.com'
  },
  {
    regNo: '727824TUIT205',
    userEmail: '727824tuit205@skct.edu.in',
    fullName: 'Magilan H',
    dob: '2007-06-03',
    gender: 'Male',
    bloodGroup: 'A+ve',
    address: '5/224,Sivaji Street,Kallipatti,Gobichettipalayam,Erode-638505',
    personalEmail: 'magilan.h@gmail.com',
    phone: '9080746357',
    fatherFname: 'HariHaran',
    fatherLname: 'D',
    fatherPhone: '9095056349',
    fatherEmail: 'parent.magilan@gmail.com',
    motherPhone: '8344136369',
    motherEmail: 'buvanaraja75@gmail.com'
  },
  {
    regNo: '727824TUIT206',
    userEmail: '727824tuit206@skct.edu.in',
    fullName: 'Naren Adhitya S M',
    dob: '2006-06-09',
    gender: 'Male',
    bloodGroup: 'B+ve',
    address: '720, Milekal, Coimbatore 641008(nearby Shekinah church)',
    personalEmail: 'narenadhitya@gmail.com',
    phone: '6369921659',
    fatherFname: 'Suresh',
    fatherLname: 'S',
    fatherPhone: '8903413308',
    fatherEmail: 'parent.narenadhitya@gmail.com',
    motherPhone: '8973813308',
    motherEmail: 'syedali310776@gmail.com'
  },
  {
    regNo: '727824TUIT207',
    userEmail: '727824tuit207@skct.edu.in',
    fullName: 'Priyadharshini M',
    dob: '2006-05-21',
    gender: 'Female',
    bloodGroup: 'O+ve',
    address: '208,South state bank colony , Moolapalayam , Erode 638002',
    personalEmail: 'priyadharshini@gmail.com',
    phone: '6369625570',
    fatherFname: 'Murugeshan',
    fatherLname: 'K',
    fatherPhone: '9443745600',
    fatherEmail: 'parent.priya@gmail.com',
    motherPhone: '9489928856',
    motherEmail: ''
  },
  {
    regNo: '727824TUIT208',
    userEmail: '727824tuit208@skct.edu.in',
    fullName: 'SanthanaLakshmi D',
    dob: '2006-09-12',
    gender: 'Female',
    bloodGroup: 'B+ve',
    address: 'No.34 Kanachari Nagar,Edyansathu, Vellore-632002',
    personalEmail: 'santhanambalu08@gmail.com',
    phone: '9382618660',
    fatherFname: 'Dhamodaran',
    fatherLname: 'R',
    fatherPhone: '9382618660',
    fatherEmail: 'parent.santhanam@gmail.com',
    motherPhone: '9344995885',
    motherEmail: ''
  },
  {
    regNo: '727824TUIT209',
    userEmail: '727824tuit209@skct.edu.in',
    fullName: 'Balachandaran S',
    dob: '2006-09-07',
    gender: 'Male',
    bloodGroup: 'A+ve',
    address: '2/287/190,Ayapa nagar,Pongalur,Tirupur-641667',
    personalEmail: 'balatreasury@gmail.com',
    phone: '9087429619',
    fatherFname: 'Shanmugam',
    fatherLname: 'K P',
    fatherPhone: '9047889619',
    fatherEmail: 'parent.bala@gmail.com',
    motherPhone: '9944281835',
    motherEmail: 'mani123@gmail.com'
  },
  {
    regNo: '727824TUIT210',
    userEmail: '727824tuit210@skct.edu.in',
    fullName: 'Senthil Kumar S',
    dob: '2007-03-24',
    gender: 'Male',
    bloodGroup: 'B+ve',
    address: '2/192 TPK street old minnur ambur thirupathur',
    personalEmail: 'senthilkumar@gmail.com',
    phone: '8973820746',
    fatherFname: 'Shanmugam',
    fatherLname: 'K P',
    fatherPhone: '8973820746',
    fatherEmail: 'parent.senthil@gmail.com',
    motherPhone: '7373820746',
    motherEmail: 'elijaya1979@gmail.com'
  }
];

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('--- Starting III Year IT Section G Student Import ---');

    // 1. Resolve Class, Section G, Academic Year, and Admin User
    const classRes = await client.query("SELECT id FROM classes WHERE class_name = 'III Year IT' LIMIT 1;");
    const classId = classRes.rows[0].id;

    const secGRes = await client.query("SELECT id FROM sections WHERE class_id = $1 AND section_name = 'Section G' LIMIT 1;", [classId]);
    const sectionGId = secGRes.rows[0].id;

    const ayRes = await client.query("SELECT id FROM academic_years WHERE is_current = true LIMIT 1;");
    const academicYearId = ayRes.rows[0].id;

    const adminRes = await client.query("SELECT id FROM users WHERE email = 'admin@skct.edu.in' LIMIT 1;");
    const adminId = adminRes.rows[0].id;

    const fsRes = await client.query("SELECT id FROM fee_structures WHERE class_id = $1 AND fee_name ILIKE '%Tuition%' LIMIT 1;", [classId]);
    const tuitionFeeId = fsRes.rows[0]?.id;

    console.log(`Class ID: ${classId}, Section G ID: ${sectionGId}, Academic Year ID: ${academicYearId}`);

    for (let i = 0; i < rawStudentsData.length; i++) {
      const data = rawStudentsData[i];
      const rollStr = String(i + 1).padStart(2, '0');
      const fatherFullName = `${data.fatherFname} ${data.fatherLname}`.trim();
      const emergencyContact = data.fatherPhone || data.motherPhone || data.phone;

      console.log(`\n[${i + 1}/10] Processing Roll ${rollStr}: ${data.fullName} (${data.regNo})`);

      // A. Create or update Student User account
      const sUserRes = await client.query(`
        INSERT INTO users (full_name, email, password_hash, phone, status)
        VALUES ($1, $2, $3, $4, 'ACTIVE')
        ON CONFLICT (email) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          phone = EXCLUDED.phone
        RETURNING id;
      `, [data.fullName, data.userEmail.toLowerCase(), DEFAULT_PASSWORD_HASH, data.phone]);
      const studentUserId = sUserRes.rows[0].id;

      // Assign STUDENT role (role_id: 6)
      await client.query(`
        INSERT INTO user_roles (user_id, role_id, assigned_by)
        VALUES ($1, 6, $2)
        ON CONFLICT (user_id, role_id) DO NOTHING;
      `, [studentUserId, adminId]);

      // B. Create or update Student record in students table
      const studentRes = await client.query(`
        INSERT INTO students (
          admission_number, full_name, date_of_birth, gender,
          blood_group, address, admission_date, status, emergency_contact, user_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, '2024-08-01', 'ACTIVE', $7, $8)
        ON CONFLICT (admission_number) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          date_of_birth = EXCLUDED.date_of_birth,
          gender = EXCLUDED.gender,
          blood_group = EXCLUDED.blood_group,
          address = EXCLUDED.address,
          emergency_contact = EXCLUDED.emergency_contact,
          user_id = EXCLUDED.user_id
        RETURNING id;
      `, [
        data.regNo,
        data.fullName,
        data.dob,
        data.gender,
        data.bloodGroup,
        data.address,
        emergencyContact,
        studentUserId
      ]);
      const studentId = studentRes.rows[0].id;

      // C. Enroll Student into III IT G
      await client.query(`
        INSERT INTO student_enrollments (
          student_id, academic_year_id, class_id, section_id, roll_number, status
        )
        VALUES ($1, $2, $3, $4, $5, 'ACTIVE')
        ON CONFLICT (student_id, academic_year_id) DO UPDATE SET
          class_id = EXCLUDED.class_id,
          section_id = EXCLUDED.section_id,
          roll_number = EXCLUDED.roll_number;
      `, [studentId, academicYearId, classId, sectionGId, rollStr]);

      // D. Parent Account (Father)
      if (fatherFullName) {
        const fatherEmail = data.fatherEmail || `parent.${data.regNo.toLowerCase()}@skct.edu.in`;
        const fUserRes = await client.query(`
          INSERT INTO users (full_name, email, password_hash, phone, status)
          VALUES ($1, $2, $3, $4, 'ACTIVE')
          ON CONFLICT (email) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            phone = EXCLUDED.phone
          RETURNING id;
        `, [fatherFullName, fatherEmail, DEFAULT_PASSWORD_HASH, data.fatherPhone || data.phone]);
        const fatherUserId = fUserRes.rows[0].id;

        // Assign PARENT role (role_id: 3)
        await client.query(`
          INSERT INTO user_roles (user_id, role_id, assigned_by)
          VALUES ($1, 3, $2)
          ON CONFLICT (user_id, role_id) DO NOTHING;
        `, [fatherUserId, adminId]);

        // Insert into parents table
        const parentRes = await client.query(`
          INSERT INTO parents (user_id, relationship)
          VALUES ($1, 'Father')
          ON CONFLICT (user_id) DO UPDATE SET relationship = EXCLUDED.relationship
          RETURNING id;
        `, [fatherUserId]);
        const parentProfileId = parentRes.rows[0].id;

        // Link Parent to Student
        await client.query(`
          INSERT INTO parent_students (
            parent_id, student_id, relationship, is_primary_guardian, can_view_fees, can_submit_leave
          )
          VALUES ($1, $2, 'Father', true, true, true)
          ON CONFLICT (parent_id, student_id) DO NOTHING;
        `, [parentProfileId, studentId]);
      }

      // E. Mother Account (if phone or email provided)
      if (data.motherPhone || data.motherEmail) {
        const motherEmail = data.motherEmail || `mother.${data.regNo.toLowerCase()}@skct.edu.in`;
        const mUserRes = await client.query(`
          INSERT INTO users (full_name, email, password_hash, phone, status)
          VALUES ($1, $2, $3, $4, 'ACTIVE')
          ON CONFLICT (email) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            phone = EXCLUDED.phone
          RETURNING id;
        `, [`Mother of ${data.fullName}`, motherEmail, DEFAULT_PASSWORD_HASH, data.motherPhone || data.phone]);
        const motherUserId = mUserRes.rows[0].id;

        await client.query(`
          INSERT INTO user_roles (user_id, role_id, assigned_by)
          VALUES ($1, 3, $2)
          ON CONFLICT (user_id, role_id) DO NOTHING;
        `, [motherUserId, adminId]);

        const mParentRes = await client.query(`
          INSERT INTO parents (user_id, relationship)
          VALUES ($1, 'Mother')
          ON CONFLICT (user_id) DO UPDATE SET relationship = EXCLUDED.relationship
          RETURNING id;
        `, [motherUserId]);
        const motherProfileId = mParentRes.rows[0].id;

        await client.query(`
          INSERT INTO parent_students (
            parent_id, student_id, relationship, is_primary_guardian, can_view_fees, can_submit_leave
          )
          VALUES ($1, $2, 'Mother', false, true, true)
          ON CONFLICT (parent_id, student_id) DO NOTHING;
        `, [motherProfileId, studentId]);
      }

      // F. Fee Invoice (Tuition Fees)
      if (tuitionFeeId) {
        const regSuffix = data.regNo.slice(-3);
        const invNum = `INV-2026-T-G${regSuffix}`;
        const invRes = await client.query(`
          INSERT INTO student_invoices (
            student_id, invoice_number, issue_date, due_date, total_amount, status
          )
          VALUES ($1, $2, '2026-06-01', '2026-06-30', 56000.00, 'PAID')
          ON CONFLICT (invoice_number) DO NOTHING
          RETURNING id;
        `, [studentId, invNum]);

        if (invRes.rows.length > 0) {
          const invId = invRes.rows[0].id;
          await client.query(`
            INSERT INTO invoice_items (invoice_id, fee_structure_id, description, amount)
            VALUES ($1, $2, 'College Tuition Fees (Jun - Dec 2026-27)', 56000.00);
          `, [invId, tuitionFeeId]);

          await client.query(`
            INSERT INTO payments (invoice_id, amount, payment_method, transaction_reference, status, paid_at)
            VALUES ($1, 56000.00, 'ONLINE', 'TXN-SKCT-G-${regSuffix}', 'SUCCESS', '2026-06-15T10:00:00Z');
          `, [invId]);
        }
      }
    }

    await client.query('COMMIT');
    console.log('\n✅ Successfully committed all 10 students into III Year IT Section G!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Failed to import Section G students:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
