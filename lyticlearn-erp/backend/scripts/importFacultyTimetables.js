const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  database: 'skct_database',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
});

// Period Roman to Number & Times mapping
const PERIOD_MAP = {
  'I': { num: 1, start: '08:15:00', end: '09:15:00', display: '8.15–9.15 AM' },
  'II': { num: 2, start: '09:15:00', end: '10:15:00', display: '9.15–10.15 AM' },
  'III': { num: 3, start: '10:45:00', end: '11:45:00', display: '10.45–11.45 AM' },
  'IV': { num: 4, start: '11:45:00', end: '12:45:00', display: '11.45–12.45 PM' },
  'V': { num: 5, start: '13:45:00', end: '14:45:00', display: '1.45–2.45 PM' }
};

async function setupTables(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS faculty_dated_schedules (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      teacher_name VARCHAR(100) NOT NULL,
      teacher_email VARCHAR(100) NOT NULL,
      schedule_date DATE NOT NULL,
      weekday VARCHAR(10) NOT NULL,
      working_day_code VARCHAR(10) NOT NULL,
      day_order VARCHAR(10) NOT NULL,
      period_roman VARCHAR(10) NOT NULL,
      period_number SMALLINT NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      time_display VARCHAR(50) NOT NULL,
      section_id UUID NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
      section_name VARCHAR(50) NOT NULL,
      subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
      subject_code VARCHAR(50) NOT NULL,
      subject_name VARCHAR(150) NOT NULL,
      room_name VARCHAR(50),
      created_at TIMESTAMPTZ DEFAULT NOW(),
      CONSTRAINT uq_faculty_schedule UNIQUE (teacher_id, schedule_date, period_number, section_id)
    );

    CREATE INDEX IF NOT EXISTS idx_fds_teacher ON faculty_dated_schedules(teacher_id, schedule_date);
    CREATE INDEX IF NOT EXISTS idx_fds_section ON faculty_dated_schedules(section_id, schedule_date);
    CREATE INDEX IF NOT EXISTS idx_fds_date ON faculty_dated_schedules(schedule_date);
    CREATE INDEX IF NOT EXISTS idx_fds_day_order ON faculty_dated_schedules(day_order);
  `);
  console.log('✅ Created faculty_dated_schedules table and indexes.');
}

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await setupTables(client);

    // Resolve Teachers
    const teachersRes = await client.query(`
      SELECT t.id, u.full_name, u.email
      FROM teachers t
      JOIN users u ON t.user_id = u.id;
    `);
    const teacherMap = {};
    teachersRes.rows.forEach(t => {
      teacherMap[t.email.toLowerCase()] = t;
      const fn = t.full_name.toLowerCase();
      if (fn.includes('edwin')) {
        teacherMap['edwin'] = t;
        teacherMap['edwinpremkumar.it@ksct.edu.in'] = t;
      }
      if (fn.includes('ratheesh')) teacherMap['ratheesh'] = t;
      if (fn.includes('crown')) teacherMap['crown'] = t;
      if (fn.includes('guranna')) {
        teacherMap['guranna'] = t;
        teacherMap['guranna.bytexl@skct.edu.in'] = t;
      }
      if (fn.includes('mouneesh')) teacherMap['mouneesh'] = t;
      if (fn.includes('saranya')) teacherMap['saranya'] = t;
      if (fn.includes('vaishnavi')) teacherMap['vaishnavi'] = t;
      if (fn.includes('narmatha')) {
        teacherMap['narmatha'] = t;
        teacherMap['narmadha@skct.edu.in'] = t;
        teacherMap['narmada.it@skct.edu.in'] = t;
      }
    });

    // Resolve Sections
    const secRes = await client.query(`SELECT id, section_name FROM sections;`);
    const secMap = {};
    secRes.rows.forEach(s => {
      if (s.section_name.includes('E')) secMap['E'] = s;
      if (s.section_name.includes('G')) secMap['G'] = s;
    });

    // Resolve Subjects
    const subRes = await client.query(`SELECT id, subject_code, subject_name FROM subjects;`);
    const subMap = {};
    subRes.rows.forEach(s => {
      subMap[s.subject_code] = s;
      if (s.subject_code === '23IT505') subMap['AD'] = s;
    });

    console.log(`Loaded ${teachersRes.rows.length} teachers, ${secRes.rows.length} sections, ${subRes.rows.length} subjects.`);

    // Clear existing dated schedules
    await client.query('DELETE FROM faculty_dated_schedules;');

    // Load JSON file
    const jsonPath = path.resolve(__dirname, 'faculty_schedules.json');
    const facultyData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

    let totalInserted = 0;

    for (const faculty of facultyData) {
      let tObj = teacherMap[faculty.email.toLowerCase()];
      if (!tObj) {
        const fn = faculty.name.toLowerCase();
        if (fn.includes('edwin')) tObj = teacherMap['edwin'];
        else if (fn.includes('ratheesh')) tObj = teacherMap['ratheesh'];
        else if (fn.includes('crown')) tObj = teacherMap['crown'];
        else if (fn.includes('guranna')) tObj = teacherMap['guranna'];
        else if (fn.includes('mouneesh')) tObj = teacherMap['mouneesh'];
        else if (fn.includes('saranya')) tObj = teacherMap['saranya'];
        else if (fn.includes('vaishnavi')) tObj = teacherMap['vaishnavi'];
        else if (fn.includes('narmatha') || fn.includes('narmadha')) tObj = teacherMap['narmatha'];
      }

      if (!tObj) {
        console.warn(`Could not resolve teacher for ${faculty.name} (${faculty.email})`);
        continue;
      }

      console.log(`\nImporting ${faculty.dated_schedules.length} dated slots for ${tObj.full_name} (${tObj.email})...`);

      for (const ds of faculty.dated_schedules) {
        const secLetter = ds.section.trim();
        const secObj = secMap[secLetter];
        if (!secObj) {
          console.warn(`Section not found for letter: ${secLetter}`);
          continue;
        }

        // Match subject code from course_info, e.g. "Applied Cryptography (23IT502)" or "Software Testing (23CS502)"
        let subCode = '';
        const codeMatch = ds.course_info.match(/\((23[A-Z0-9]+|TWM|AD)\)/);
        if (codeMatch) {
          subCode = codeMatch[1];
        } else if (ds.course_info.includes('23IT502')) subCode = '23IT502';
        else if (ds.course_info.includes('23ITC03')) subCode = '23ITC03';
        else if (ds.course_info.includes('23CS502')) subCode = '23CS502';
        else if (ds.course_info.includes('23CS504')) subCode = '23CS504';
        else if (ds.course_info.includes('23IT505') || ds.course_info.includes('Application Development')) subCode = '23IT505';
        else if (ds.course_info.includes('TWM') || ds.course_info.includes('Tutor Ward')) subCode = 'TWM';

        let subObj = subMap[subCode];
        if (!subObj && subCode === 'AD') subObj = subMap['23IT505'];
        if (!subObj) {
          console.warn(`Subject not found for code: ${subCode} in '${ds.course_info}'`);
          continue;
        }

        const periodInfo = PERIOD_MAP[ds.period_roman];
        if (!periodInfo) {
          console.warn(`Period not found: ${ds.period_roman}`);
          continue;
        }

        const roomName = secLetter === 'E' ? 'IT-LH-01' : 'IT-LH-02';

        await client.query(`
          INSERT INTO faculty_dated_schedules (
            teacher_id, teacher_name, teacher_email, schedule_date, weekday,
            working_day_code, day_order, period_roman, period_number, start_time,
            end_time, time_display, section_id, section_name, subject_id,
            subject_code, subject_name, room_name
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
          ON CONFLICT (teacher_id, schedule_date, period_number, section_id)
          DO UPDATE SET
            working_day_code = EXCLUDED.working_day_code,
            day_order = EXCLUDED.day_order,
            subject_id = EXCLUDED.subject_id,
            subject_code = EXCLUDED.subject_code,
            subject_name = EXCLUDED.subject_name,
            room_name = EXCLUDED.room_name;
        `, [
          tObj.id,
          tObj.full_name,
          tObj.email,
          ds.date_str,
          ds.weekday,
          ds.working_day,
          ds.day_order,
          ds.period_roman,
          periodInfo.num,
          periodInfo.start,
          periodInfo.end,
          ds.time_display,
          secObj.id,
          secObj.section_name,
          subObj.id,
          subObj.subject_code,
          subObj.subject_name,
          roomName
        ]);

        totalInserted++;
      }
    }

    await client.query('COMMIT');
    console.log(`\n🎉 Successfully imported ${totalInserted} dated class records into faculty_dated_schedules!`);

    // Verify counts in DB
    const countRes = await client.query(`
      SELECT teacher_name, COUNT(*) as total_classes,
             MIN(schedule_date) as start_date, MAX(schedule_date) as end_date
      FROM faculty_dated_schedules
      GROUP BY teacher_name
      ORDER BY teacher_name;
    `);
    console.log('\n--- Faculty Dated Schedules Summary ---');
    console.table(countRes.rows);

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error importing faculty timetables:', err);
  } finally {
    client.release();
    pool.end();
  }
}

run();
