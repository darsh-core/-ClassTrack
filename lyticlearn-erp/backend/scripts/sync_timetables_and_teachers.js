const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcrypt');

const envCandidates = [
  path.resolve(__dirname, '../.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), 'backend/.env'),
];
for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath });
    break;
  }
}

const DATA_PATH = path.resolve(__dirname, 'iii_it_timetable_data.json');

// Map spreadsheet initials -> canonical profile + matching legacy emails (to keep existing tutor accounts/passwords)
const TEACHER_PROFILES = {
  GE:  { empNo: 'SKCT-FAC-IT-01', email: 'edwinpremkumar.it@skct.edu.in', matchEmails: ['edwinpremkumar.it@skct.edu.in'] },
  BG:  { empNo: 'SKCT-FAC-IT-02', email: 'geetha.it@skct.edu.in',         matchEmails: ['geetha.it@skct.edu.in'] },
  JIP: { empNo: 'SKCT-FAC-IT-03', email: 'indirapriyadarshini.it@skct.edu.in', matchEmails: ['indirapriyadarshini.it@skct.edu.in'] },
  BK:  { empNo: 'SKCT-FAC-IT-04', email: 'kogilavani.it@skct.edu.in',     matchEmails: ['kogilavani.it@skct.edu.in'] },
  MD:  { empNo: 'SKCT-FAC-IT-05', email: 'diwakaran.it@skct.edu.in',      matchEmails: ['diwakaran.it@skct.edu.in'] },
  MK:  { empNo: 'SKCT-FAC-IT-06', email: 'karpagam.it@skct.edu.in',       matchEmails: ['karpagam.it@skct.edu.in'] },
  NM:  { empNo: 'SKCT-FAC-IT-07', email: 'mithran.it@skct.edu.in',        matchEmails: ['mithran.it@skct.edu.in'] },
  VA:  { empNo: 'SKCT-FAC-IT-08', email: 'anandhkumar@skct.edu.in',       matchEmails: ['anandhkumar@skct.edu.in'] },
  NV:  { empNo: 'SKCT-FAC-IT-09', email: 'venugopal.it@skct.edu.in',      matchEmails: ['venugopal.it@skct.edu.in'] },
  EH:  { empNo: 'SKCT-FAC-IT-10', email: 'ratheeshkumar.it@skct.edu.in',  matchEmails: ['ratheeshkumar.it@skct.edu.in'] },
  BL:  { empNo: 'SKCT-FAC-IT-11', email: 'lalprakash.it@skct.edu.in',     matchEmails: ['lalprakash.it@skct.edu.in'] },
  AR:  { empNo: 'SKCT-FAC-IT-12', email: 'raihana.it@skct.edu.in',        matchEmails: ['raihana.it@skct.edu.in'] },
  BN:  { empNo: 'SKCT-FAC-IT-13', email: 'narmadha@skct.edu.in',          matchEmails: ['narmadha@skct.edu.in'] },
  DG:  { empNo: 'SKCT-FAC-IT-14', email: 'dhanyagirish.it@skct.edu.in',   matchEmails: ['dhanyagirish.it@skct.edu.in'] },
  GV:  { empNo: 'SKCT-FAC-IT-15', email: 'vidyasree.it@skct.edu.in',      matchEmails: ['vidyasree.it@skct.edu.in'] },
  KM:  { empNo: 'SKCT-FAC-IT-16', email: 'mythili.it@skct.edu.in',        matchEmails: ['mythili.it@skct.edu.in'] },
  PD:  { empNo: 'SKCT-FAC-IT-17', email: 'dhivya.it@skct.edu.in',         matchEmails: ['dhivya.it@skct.edu.in'] },
  RJ:  { empNo: 'SKCT-FAC-IT-18', email: 'janani.it@skct.edu.in',         matchEmails: ['janani.it@skct.edu.in'] },
  SM:  { empNo: 'SKCT-FAC-IT-19', email: 'madhumidha.it@skct.edu.in',     matchEmails: ['madhumidha.it@skct.edu.in'] },
  SN:  { empNo: 'SKCT-FAC-IT-20', email: 'nithyapriya.it@skct.edu.in',    matchEmails: ['nithyapriya.it@skct.edu.in'] },
  SR:  { empNo: 'SKCT-FAC-IT-21', email: 'revathi.it@skct.edu.in',        matchEmails: ['revathi.it@skct.edu.in'] },
  SSA: { empNo: 'SKCT-FAC-IT-22', email: 'saranya.it@skct.edu.in',        matchEmails: ['saranya.it@skct.edu.in'] },
  TS:  { empNo: 'SKCT-FAC-IT-23', email: 'sangeetha.t@skct.edu.in',       matchEmails: ['sangeetha.t@skct.edu.in'] },
  UMR: { empNo: 'SKCT-FAC-IT-24', email: 'ramya.it@skct.edu.in',          matchEmails: ['ramya.it@skct.edu.in'] },
  PTT: { empNo: 'SKCT-FAC-IT-25', email: 'placementtrainer@skct.edu.in',  matchEmails: ['placementtrainer@skct.edu.in'] },
  RP:  { empNo: 'SKCT-FAC-IT-26', email: 'priyadarshini.it@skct.edu.in',  matchEmails: ['priyadarshini.it@skct.edu.in'] },
};

const PERIOD_TIMINGS = {
  1: { roman: 'I',   start: '08:15:00', end: '09:15:00', display: '8:15–9:15 AM' },
  2: { roman: 'II',  start: '09:15:00', end: '10:15:00', display: '9:15–10:15 AM' },
  3: { roman: 'III', start: '10:45:00', end: '11:45:00', display: '10:45–11:45 AM' },
  4: { roman: 'IV',  start: '11:45:00', end: '12:45:00', display: '11:45 AM–12:45 PM' },
  5: { roman: 'V',   start: '13:45:00', end: '14:30:00', display: '1:45–2:30 PM' },
  6: { roman: 'VI',  start: '14:30:00', end: '15:15:00', display: '2:30–3:15 PM' },
  7: { roman: 'VII', start: '15:15:00', end: '16:00:00', display: '3:15–4:00 PM' },
};

function getRoomName(sectionName, subjectCode) {
  if (subjectCode === 'PT') return 'Placement Hall';
  const isLab = subjectCode.includes('LAB');
  if (sectionName === 'Section E') return isLab ? 'IT-Lab 1' : 'IT-LH-301';
  if (sectionName === 'Section F') return isLab ? 'IT-Lab 2' : 'IT-LH-302';
  return isLab ? 'IT-Lab 3' : 'IT-LH-303';
}

async function createDbClient() {
  const usePg = process.argv.includes('--pg') || String(process.env.DB_DIALECT || '').toLowerCase() === 'pg';

  if (usePg) {
    const { Pool } = require('pg');
    const pool = new Pool({
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || 'darsh0011',
      database: process.env.PGDATABASE || 'skct_database',
    });
    const client = await pool.connect();
    return {
      dialect: 'pg',
      async query(sql, params = []) {
        return client.query(sql, params);
      },
      async close() {
        client.release();
        await pool.end();
      },
    };
  }

  const mysql = require('mysql2/promise');
  const conn = await mysql.createConnection({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'darsh0011',
    database: process.env.MYSQL_DATABASE || 'skct_database',
  });
  return {
    dialect: 'mysql',
    async query(sql, params = []) {
      const normalizedSql = sql.trim().toUpperCase() === 'BEGIN' ? 'START TRANSACTION' : sql;
      const expandedParams = [];
      const converted = normalizedSql.replace(/\$(\d+)/g, (_, numStr) => {
        expandedParams.push(params[Number(numStr) - 1]);
        return '?';
      });
      const [rows] = await conn.query(converted, expandedParams);
      return { rows: Array.isArray(rows) ? rows : [] };
    },
    async close() {
      await conn.end();
    },
  };
}

function makePlaceholders(count, startIndex = 1) {
  return Array.from({ length: count }, (_, i) => `$${startIndex + i}`).join(', ');
}

async function run() {
  if (!fs.existsSync(DATA_PATH)) {
    throw new Error(`Missing dataset file: ${DATA_PATH}`);
  }
  const dataset = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  const defaultPasswordHash = await bcrypt.hash('Skct@123', 10);

  const db = await createDbClient();
  console.log(`Connected using ${db.dialect} dialect.`);

  try {
    await db.query('BEGIN');

    // 1. Resolve TEACHER role (role_code = 'TEACHER') & HOD user (for safe FK re-pointing)
    const teacherRoleRes = await db.query(
      `SELECT id FROM roles WHERE role_code = 'TEACHER' LIMIT 1`
    );
    if (teacherRoleRes.rows.length === 0) {
      throw new Error("Role 'TEACHER' not found in roles table.");
    }
    const teacherRoleId = teacherRoleRes.rows[0].id;

    const hodRes = await db.query(
      `SELECT id FROM users WHERE LOWER(email) = 'hod.it@skct.edu.in' LIMIT 1`
    );
    const hodUserId = hodRes.rows[0]?.id || null;

    // 2. Upsert the exact 26 spreadsheet teachers into users, user_roles, teachers
    // Assign temporary unique employee_numbers during upsert so swaps/renumbering never collide.
    const teacherByInitials = {};
    const keptTeacherIds = [];
    const keptUserIds = [];

    for (let i = 0; i < dataset.faculty.length; i += 1) {
      const f = dataset.faculty[i];
      const cfg = TEACHER_PROFILES[f.initials];
      if (!cfg) {
        throw new Error(`Missing profile configuration for initials: ${f.initials}`);
      }

      const canonicalName = f.initials === 'PTT' ? 'Placement Trainer' : f.name;
      const tempEmpNo = `TMP-FAC-${f.initials}-${i + 1}`;
      const matchPlaceholders = makePlaceholders(cfg.matchEmails.length, 1);

      const userLookup = await db.query(
        `SELECT id, email FROM users WHERE LOWER(email) IN (${matchPlaceholders}) LIMIT 1`,
        cfg.matchEmails.map((e) => e.toLowerCase())
      );

      let userId;
      if (userLookup.rows.length > 0) {
        userId = userLookup.rows[0].id;
        await db.query(
          `UPDATE users
           SET full_name = $1,
               email = $2,
               status = 'ACTIVE',
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3`,
          [canonicalName, cfg.email, userId]
        );
      } else {
        userId = crypto.randomUUID();
        const phonePlaceholder = `98000${String(10000 + i).slice(-5)}`;
        await db.query(
          `INSERT INTO users (id, full_name, email, password_hash, phone, status, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
          [userId, canonicalName, cfg.email, defaultPasswordHash, phonePlaceholder]
        );
      }

      // Ensure user has TEACHER role
      const roleCheck = await db.query(
        `SELECT 1 FROM user_roles WHERE user_id = $1 AND role_id = $2 LIMIT 1`,
        [userId, teacherRoleId]
      );
      if (roleCheck.rows.length === 0) {
        await db.query(
          `INSERT INTO user_roles (user_id, role_id, assigned_by, assigned_at)
           VALUES ($1, $2, $3, CURRENT_TIMESTAMP)`,
          [userId, teacherRoleId, hodUserId]
        );
      }

      // Upsert teachers record
      const tLookup = await db.query(
        `SELECT id FROM teachers WHERE user_id = $1 LIMIT 1`,
        [userId]
      );
      let teacherId;
      if (tLookup.rows.length > 0) {
        teacherId = tLookup.rows[0].id;
        await db.query(
          `UPDATE teachers
           SET employee_number = $1,
               department = 'Information Technology',
               status = 'ACTIVE'
           WHERE id = $2`,
          [tempEmpNo, teacherId]
        );
      } else {
        teacherId = crypto.randomUUID();
        await db.query(
          `INSERT INTO teachers (id, user_id, employee_number, department, joining_date, status, created_at)
           VALUES ($1, $2, $3, 'Information Technology', '2024-06-01', 'ACTIVE', CURRENT_TIMESTAMP)`,
          [teacherId, userId, tempEmpNo]
        );
      }

      teacherByInitials[f.initials] = {
        id: teacherId,
        userId,
        initials: f.initials,
        name: canonicalName,
        email: cfg.email,
        empNo: cfg.empNo,
      };
      keptTeacherIds.push(teacherId);
      keptUserIds.push(userId);
    }

    // 3. Resolve class ('III Year IT') and sections ('Section E', 'Section F', 'Section G')
    const classRes = await db.query(
      `SELECT id, academic_year_id FROM classes WHERE class_name = 'III Year IT' LIMIT 1`
    );
    if (classRes.rows.length === 0) {
      throw new Error("Class 'III Year IT' not found.");
    }
    const { id: classId, academic_year_id: academicYearId } = classRes.rows[0];

    const secRes = await db.query(
      `SELECT id, section_name FROM sections WHERE class_id = $1`,
      [classId]
    );
    const sectionByName = {};
    for (const row of secRes.rows) {
      sectionByName[row.section_name] = row.id;
    }

    const tutorMappings = [
      { sectionName: 'Section E', primary: teacherByInitials.BN.id, co: teacherByInitials.GV.id },
      { sectionName: 'Section F', primary: teacherByInitials.SSA.id, co: null },
      { sectionName: 'Section G', primary: teacherByInitials.GE.id, co: null },
    ];
    for (const tm of tutorMappings) {
      if (!sectionByName[tm.sectionName]) {
        const newSecId = crypto.randomUUID();
        await db.query(
          `INSERT INTO sections (id, class_id, section_name, class_teacher_id, co_class_teacher_id, created_at)
           VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)`,
          [newSecId, classId, tm.sectionName, tm.primary, tm.co]
        );
        sectionByName[tm.sectionName] = newSecId;
      } else {
        await db.query(
          `UPDATE sections
           SET class_teacher_id = $1,
               co_class_teacher_id = $2
           WHERE id = $3`,
          [tm.primary, tm.co, sectionByName[tm.sectionName]]
        );
      }
    }

    // 4. Clear old timetable / schedule tables and remove any extra teacher rows not in spreadsheet
    await db.query(`DELETE FROM faculty_dated_schedules`);
    await db.query(`DELETE FROM timetable_entries`);
    await db.query(`DELETE FROM homework`);
    await db.query(`DELETE FROM teacher_assignments`);

    const keptTeacherPh = makePlaceholders(keptTeacherIds.length, 1);
    const extraTeachersRes = await db.query(
      `SELECT id, user_id FROM teachers WHERE id NOT IN (${keptTeacherPh})`,
      keptTeacherIds
    );
    const extraTeacherIds = extraTeachersRes.rows.map((r) => r.id);
    const fallbackTeacherId = teacherByInitials.GE.id;

    if (extraTeacherIds.length > 0) {
      const extraTPh = makePlaceholders(extraTeacherIds.length, 2);
      await db.query(
        `UPDATE student_marks SET updated_by = $1 WHERE updated_by IN (${extraTPh})`,
        [fallbackTeacherId, ...extraTeacherIds]
      );
      await db.query(
        `UPDATE attendance_sessions SET marked_by = $1 WHERE marked_by IN (${extraTPh})`,
        [fallbackTeacherId, ...extraTeacherIds]
      );
      await db.query(
        `DELETE FROM teachers WHERE id IN (${makePlaceholders(extraTeacherIds.length, 1)})`,
        extraTeacherIds
      );
    }

    // Normalize employee_numbers now that old teachers are removed
    for (const t of Object.values(teacherByInitials)) {
      await db.query(
        `UPDATE teachers SET employee_number = $1 WHERE id = $2`,
        [t.empNo, t.id]
      );
    }

    // Remove obsolete non-spreadsheet TEACHER users (preserving HOD, students, parents, admins)
    const staleTeacherUsersRes = await db.query(
      `SELECT DISTINCT u.id
       FROM users u
       JOIN user_roles ur ON ur.user_id = u.id
       JOIN roles r ON r.id = ur.role_id
       WHERE r.role_code = 'TEACHER'
         AND u.id NOT IN (${makePlaceholders(keptUserIds.length, 1)})
         AND LOWER(u.email) <> 'hod.it@skct.edu.in'
         AND NOT EXISTS (SELECT 1 FROM students s WHERE s.user_id = u.id)
         AND NOT EXISTS (SELECT 1 FROM parents p WHERE p.user_id = u.id)`,
      keptUserIds
    );
    const staleUserIds = staleTeacherUsersRes.rows.map((r) => r.id);
    if (staleUserIds.length > 0 && hodUserId) {
      const staleUPh2 = makePlaceholders(staleUserIds.length, 2);
      await db.query(
        `UPDATE announcements SET created_by = $1 WHERE created_by IN (${staleUPh2})`,
        [hodUserId, ...staleUserIds]
      );
      await db.query(
        `UPDATE school_calendar_events SET created_by = $1 WHERE created_by IN (${staleUPh2})`,
        [hodUserId, ...staleUserIds]
      );
      await db.query(
        `UPDATE school_settings SET updated_by = $1 WHERE updated_by IN (${staleUPh2})`,
        [hodUserId, ...staleUserIds]
      );
      await db.query(
        `UPDATE sms_dispatches SET dispatched_by = $1 WHERE dispatched_by IN (${staleUPh2})`,
        [hodUserId, ...staleUserIds]
      );
      await db.query(
        `UPDATE leave_requests SET reviewed_by = $1 WHERE reviewed_by IN (${staleUPh2})`,
        [hodUserId, ...staleUserIds]
      );
      await db.query(
        `UPDATE user_roles SET assigned_by = $1 WHERE assigned_by IN (${staleUPh2})`,
        [hodUserId, ...staleUserIds]
      );
      const staleUPh1 = makePlaceholders(staleUserIds.length, 1);
      await db.query(`DELETE FROM classroom_posts WHERE posted_by IN (${staleUPh1})`, staleUserIds);
      await db.query(`DELETE FROM notifications WHERE user_id IN (${staleUPh1})`, staleUserIds);
      await db.query(`DELETE FROM user_roles WHERE user_id IN (${staleUPh1})`, staleUserIds);
      await db.query(`DELETE FROM users WHERE id IN (${staleUPh1})`, staleUserIds);
    }

    // 5. Upsert the 16 subjects from spreadsheet
    const subjectByCode = {};
    for (const sub of dataset.subjects) {
      const existingSub = await db.query(
        `SELECT id FROM subjects WHERE subject_code = $1 LIMIT 1`,
        [sub.subject_code]
      );
      let subjectId;
      if (existingSub.rows.length > 0) {
        subjectId = existingSub.rows[0].id;
        await db.query(
          `UPDATE subjects SET subject_name = $1, status = 'ACTIVE' WHERE id = $2`,
          [sub.subject_name, subjectId]
        );
      } else {
        subjectId = crypto.randomUUID();
        await db.query(
          `INSERT INTO subjects (id, subject_code, subject_name, description, status)
           VALUES ($1, $2, $3, $4, 'ACTIVE')`,
          [subjectId, sub.subject_code, sub.subject_name, `III Year IT — ${sub.subject_name}`]
        );
      }
      subjectByCode[sub.subject_code] = {
        id: subjectId,
        code: sub.subject_code,
        name: sub.subject_name,
      };
    }

    // 6. Populate master class-wise timetable: teacher_assignments + timetable_entries
    const assignmentCache = {}; // key `${teacherId}:${sectionId}:${subjectId}` -> assignmentId
    let masterEntryCount = 0;

    for (const slot of dataset.master_slots) {
      const sectionId = sectionByName[slot.section_name];
      const subObj = subjectByCode[slot.subject_code];
      const pInfo = PERIOD_TIMINGS[slot.period_number];
      const roomName = getRoomName(slot.section_name, slot.subject_code);

      for (const initials of slot.faculty_initials) {
        const teacherObj = teacherByInitials[initials];
        if (!teacherObj) {
          throw new Error(`Unknown teacher initials in master slot: ${initials}`);
        }
        const assignKey = `${teacherObj.id}:${sectionId}:${subObj.id}`;
        let assignmentId = assignmentCache[assignKey];
        if (!assignmentId) {
          assignmentId = crypto.randomUUID();
          await db.query(
            `INSERT INTO teacher_assignments (id, teacher_id, class_id, section_id, subject_id, academic_year_id, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)`,
            [assignmentId, teacherObj.id, classId, sectionId, subObj.id, academicYearId]
          );
          assignmentCache[assignKey] = assignmentId;
        }

        await db.query(
          `INSERT INTO timetable_entries
             (id, teacher_assignment_id, day_of_week, day_order, period_number, start_time, end_time, room_name, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)`,
          [
            crypto.randomUUID(),
            assignmentId,
            slot.day_of_week,
            slot.day_order,
            slot.period_number,
            pInfo.start,
            pInfo.end,
            roomName,
          ]
        );
        masterEntryCount += 1;
      }
    }

    // 7. Populate individual teacher dated schedule across W1..W106 (faculty_dated_schedules)
    const slotsByDayOrder = { I: [], II: [], III: [], IV: [], V: [] };
    for (const slot of dataset.master_slots) {
      slotsByDayOrder[slot.day_order].push(slot);
    }

    const datedRows = [];
    for (const wd of dataset.working_days) {
      const daySlots = slotsByDayOrder[wd.day_order] || [];
      for (const slot of daySlots) {
        const sectionId = sectionByName[slot.section_name];
        const subObj = subjectByCode[slot.subject_code];
        const pInfo = PERIOD_TIMINGS[slot.period_number];
        const roomName = getRoomName(slot.section_name, slot.subject_code);

        for (const initials of slot.faculty_initials) {
          const tObj = teacherByInitials[initials];
          datedRows.push([
            crypto.randomUUID(),
            tObj.id,
            tObj.name,
            tObj.email,
            wd.date,
            wd.weekday,
            wd.working_day_code,
            wd.day_order,
            pInfo.roman,
            slot.period_number,
            pInfo.start,
            pInfo.end,
            slot.time_display,
            sectionId,
            slot.section_name,
            subObj.id,
            subObj.code,
            subObj.name,
            roomName,
          ]);
        }
      }
    }

    const CHUNK_SIZE = 150;
    for (let offset = 0; offset < datedRows.length; offset += CHUNK_SIZE) {
      const chunk = datedRows.slice(offset, offset + CHUNK_SIZE);
      const flatParams = [];
      const rowSqlParts = chunk.map((rowVals, rIdx) => {
        const base = rIdx * 19;
        flatParams.push(...rowVals);
        return `(${makePlaceholders(19, base + 1)}, CURRENT_TIMESTAMP)`;
      });
      await db.query(
        `INSERT INTO faculty_dated_schedules (
          id, teacher_id, teacher_name, teacher_email, schedule_date, weekday,
          working_day_code, day_order, period_roman, period_number, start_time,
          end_time, time_display, section_id, section_name, subject_id,
          subject_code, subject_name, room_name, created_at
        ) VALUES ${rowSqlParts.join(', ')}`,
        flatParams
      );
    }

    await db.query('COMMIT');
    console.log('✅ Timetable & faculty sync completed cleanly.');
    console.log(`   - Teachers kept/synced: ${keptTeacherIds.length} (Extra removed: ${extraTeacherIds.length}, Placement Training -> "Placement Trainer")`);
    console.log(`   - Subjects upserted: ${Object.keys(subjectByCode).length}`);
    console.log(`   - Master teacher_assignments created: ${Object.keys(assignmentCache).length}`);
    console.log(`   - Master timetable_entries created: ${masterEntryCount}`);
    console.log(`   - Individual faculty_dated_schedules created: ${datedRows.length}`);
  } catch (err) {
    await db.query('ROLLBACK');
    console.error('❌ Timetable sync failed, transaction rolled back:', err);
    process.exitCode = 1;
  } finally {
    await db.close();
  }
}

run();
