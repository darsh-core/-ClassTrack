const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: process.env.PGPORT || 5432,
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
  database: 'skct_database',
});

const MONTH_MAP = {
  Jan: '01',
  Feb: '02',
  Mar: '03',
  Apr: '04',
  May: '05',
  Jun: '06',
  Jul: '07',
  Aug: '08',
  Sep: '09',
  Oct: '10',
  Nov: '11',
  Dec: '12',
};

function parseDateStr(str) {
  // e.g. 01-Dec-2026 -> 2026-12-01
  const parts = str.trim().split('-');
  if (parts.length !== 3) return null;
  const day = parts[0].padStart(2, '0');
  const month = MONTH_MAP[parts[1]];
  const year = parts[2];
  if (!month) return null;
  return `${year}-${month}-${day}`;
}

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    console.log('Ensuring academic_calendar table exists in skct_database...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS academic_calendar (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        academic_year_id UUID REFERENCES academic_years(id) ON DELETE SET NULL,
        semester VARCHAR(50) DEFAULT 'EVEN',
        calendar_date DATE NOT NULL,
        day_name VARCHAR(10) NOT NULL,
        working_day_count VARCHAR(20),
        day_order VARCHAR(10),
        activity TEXT,
        is_working_day BOOLEAN DEFAULT false,
        is_holiday BOOLEAN DEFAULT false,
        is_exam_day BOOLEAN DEFAULT false,
        created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT uq_skct_academic_calendar_date UNIQUE (calendar_date)
      );
    `);

    // Fetch active academic year
    const ayRes = await client.query(`
      SELECT id FROM academic_years WHERE is_current = true LIMIT 1;
    `);
    const academicYearId = ayRes.rows[0]?.id || null;
    console.log('Using academic_year_id:', academicYearId);

    // Fetch admin user for created_by
    const adminRes = await client.query(`
      SELECT id FROM users WHERE email = 'admin@skct.edu.in' LIMIT 1;
    `);
    const adminUserId = adminRes.rows[0]?.id;

    const csvPath = path.join(__dirname, '../../database/SKCT/academic_calendar_even_semester.csv');
    const content = fs.readFileSync(csvPath, 'utf-8');
    const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);

    const header = lines[0];
    const dataLines = lines.slice(1);

    console.log(`Processing ${dataLines.length} academic calendar days (replacing existing table rows)...`);
    await client.query('DELETE FROM academic_calendar;');

    let insertedCount = 0;
    const eventsToInsert = [];

    for (const line of dataLines) {
      // Parse CSV fields cleanly (handles quoted values containing commas)
      const cols = [];
      let cur = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          cols.push(cur);
          cur = '';
        } else {
          cur += ch;
        }
      }
      cols.push(cur);

      const rawDate = cols[0]?.trim();
      const dayName = cols[1]?.trim();
      const workingDayCount = cols[2]?.trim() || null;
      const dayOrder = cols[3]?.trim() || null;
      const activity = cols.slice(4).join(',').trim() || null;

      const isoDate = parseDateStr(rawDate);
      if (!isoDate) {
        console.warn('Skipping invalid date:', rawDate);
        continue;
      }

      const isWorkingDay = Boolean(workingDayCount);
      const isExam = Boolean(
        activity && (
          activity.toLowerCase().includes('exam') ||
          activity.toLowerCase().includes('theory') ||
          activity.toLowerCase().includes('practical')
        )
      );
      const isHoliday = Boolean(
        !isWorkingDay || (
          activity && (
            activity.toLowerCase().includes('holiday') ||
            activity.toLowerCase().includes('suspended') ||
            activity.toLowerCase().includes('christmas') ||
            activity.toLowerCase().includes('pongal') ||
            activity.toLowerCase().includes('uzhavar') ||
            activity.toLowerCase().includes('poosam') ||
            activity.toLowerCase().includes('republic') ||
            activity.toLowerCase().includes('ramzan') ||
            activity.toLowerCase().includes('good friday') ||
            activity.toLowerCase().includes('new year') ||
            activity.toLowerCase().includes('jayanti')
          )
        )
      );

      await client.query(`
        INSERT INTO academic_calendar (
          academic_year_id,
          semester,
          calendar_date,
          day_name,
          working_day_count,
          day_order,
          activity,
          is_working_day,
          is_holiday,
          is_exam_day,
          updated_at
        ) VALUES ($1, 'EVEN', $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
        ON CONFLICT (calendar_date) DO UPDATE SET
          academic_year_id = EXCLUDED.academic_year_id,
          semester = EXCLUDED.semester,
          day_name = EXCLUDED.day_name,
          working_day_count = EXCLUDED.working_day_count,
          day_order = EXCLUDED.day_order,
          activity = EXCLUDED.activity,
          is_working_day = EXCLUDED.is_working_day,
          is_holiday = EXCLUDED.is_holiday,
          is_exam_day = EXCLUDED.is_exam_day,
          updated_at = CURRENT_TIMESTAMP;
      `, [
        academicYearId,
        isoDate,
        dayName,
        workingDayCount,
        dayOrder,
        activity,
        isWorkingDay,
        isHoliday,
        isExam
      ]);

      insertedCount++;

      // Track notable activities for school_calendar_events
      if (activity && activity.trim() !== 'Holiday') {
        let eventType = 'HOLIDAY';
        if (isExam) eventType = 'EXAM';
        else if (activity.toLowerCase().includes('suspended')) eventType = 'EVENT';

        eventsToInsert.push({
          date: isoDate,
          title: activity,
          eventType,
        });
      }
    }

    // Populate school_calendar_events with non-Sunday holidays & events
    if (adminUserId) {
      console.log(`Syncing ${eventsToInsert.length} key activities to school_calendar_events...`);
      for (const ev of eventsToInsert) {
        // Check if event already exists
        const existRes = await client.query(`
          SELECT id FROM school_calendar_events
          WHERE start_date = $1 AND title = $2 LIMIT 1;
        `, [ev.date, ev.title]);

        if (existRes.rows.length === 0) {
          await client.query(`
            INSERT INTO school_calendar_events (
              title,
              description,
              event_type,
              start_date,
              end_date,
              created_by
            ) VALUES ($1, $2, $3, $4, $5, $6);
          `, [
            ev.title,
            `Even Semester 2026-2027 Schedule: ${ev.title}`,
            ev.eventType,
            ev.date,
            ev.date,
            adminUserId
          ]);
        }
      }
    }

    await client.query('COMMIT');
    console.log(`Successfully updated ${insertedCount} academic calendar records in skct_database.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error importing academic calendar:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
