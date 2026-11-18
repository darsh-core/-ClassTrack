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
      console.log(`Populating July-Oct 2026 academic calendar in ${dbName}...`);
      
      // Known holidays in Odd Semester (Jul - Oct 2026)
      const holidayDates = {
        '2026-08-15': 'Independence Day',
        '2026-08-27': 'Krishna Jayanthi',
        '2026-09-04': 'Milad-un-Nabi',
        '2026-09-17': 'Vinayakar Chathurthi',
        '2026-10-02': 'Gandhi Jayanti',
        '2026-10-19': 'Ayudha Pooja',
        '2026-10-20': 'Vijaya Dasami',
      };

      // Let's generate from 2026-07-01 to 2026-10-31
      let cur = new Date('2026-07-01');
      const end = new Date('2026-10-31');
      let workingDayCount = 1;
      let dayOrderIdx = 0;

      while (cur <= end) {
        const y = cur.getFullYear();
        const m = String(cur.getMonth() + 1).padStart(2, '0');
        const d = String(cur.getDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${d}`;
        const dayOfWeek = cur.getDay(); // 0 is Sunday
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
            working_day_count = EXCLUDED.working_day_count,
            day_order = EXCLUDED.day_order,
            activity = EXCLUDED.activity,
            is_working_day = EXCLUDED.is_working_day,
            is_holiday = EXCLUDED.is_holiday
        `, [ayId, dateStr, dayName.slice(0, 3), wCountStr, dOrder, activity, isWorkingDay, isHoliday]);

        cur.setDate(cur.getDate() + 1);
      }

      const totalRows = await pool.query('SELECT count(*) FROM academic_calendar');
      console.log(`Finished ${dbName}, total calendar days now: ${totalRows.rows[0].count}`);
    } finally {
      await pool.end();
    }
  }
})();
