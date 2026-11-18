const { Pool } = require('pg');
require('dotenv').config();

const dbs = [
  { name: 'skct_database', ayId: '1176ae9e-1571-4972-b546-818c3f04b28b' },
  { name: 'school_erp_template', ayId: 'ff241e0c-3085-4b27-b7e2-5229a14eb050' }
];

const dayOrders = ['I', 'II', 'III', 'IV', 'V'];
const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

(async () => {
  for (const { name: dbName, ayId } of dbs) {
    const pool = new Pool({
      host: process.env.PGHOST,
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: dbName
    });

    try {
      console.log(`Ensuring complete Nov 2026 calendar in ${dbName}...`);
      
      const holidayDates = {
        '2026-11-13': 'Deepavali Eve',
        '2026-11-14': 'Deepavali / Diwali Festival',
      };

      let cur = new Date('2026-11-01');
      const end = new Date('2026-11-30');
      let workingDayCount = 100; // Continuing semester
      let dayOrderIdx = 0;

      while (cur <= end) {
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const d = String(cur.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${d}`;
        const dayOfWeek = cur.getDay();
        const dayName = dayNames[dayOfWeek];

        let isHoliday = false;
        let isWorkingDay = false;
        let activity = null;
        let wCountStr = null;
        let dOrder = null;

        if (dayOfWeek === 0) {
          isHoliday = true;
          isWorkingDay = false;
          activity = 'Sunday Weekly Institutional Holiday';
        } else if (holidayDates[dateStr]) {
          isHoliday = true;
          isWorkingDay = false;
          activity = holidayDates[dateStr];
        } else {
          isWorkingDay = true;
          isHoliday = false;
          wCountStr = `W${workingDayCount}`;
          dOrder = dayOrders[dayOrderIdx % 5];
          workingDayCount++;
          dayOrderIdx++;
        }

        await pool.query(`
          INSERT INTO academic_calendar (
            academic_year_id, semester, calendar_date, day_name,
            working_day_count, day_order, activity, is_working_day, is_holiday, is_exam_day
          ) VALUES ($1, 'ODD', $2, $3, $4, $5, $6, $7, $8, false)
          ON CONFLICT (calendar_date) DO UPDATE SET
            working_day_count = COALESCE(academic_calendar.working_day_count, EXCLUDED.working_day_count),
            day_order = COALESCE(academic_calendar.day_order, EXCLUDED.day_order),
            activity = COALESCE(academic_calendar.activity, EXCLUDED.activity),
            is_working_day = EXCLUDED.is_working_day,
            is_holiday = EXCLUDED.is_holiday
        `, [ayId, dateStr, dayName.slice(0, 3), wCountStr, dOrder, activity, isWorkingDay, isHoliday]);

        cur.setDate(cur.getDate() + 1);
      }

      console.log(`Completed Nov 2026 for ${dbName}`);
    } finally {
      await pool.end();
    }
  }
})();
