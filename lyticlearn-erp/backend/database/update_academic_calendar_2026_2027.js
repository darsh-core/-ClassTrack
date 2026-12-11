require('dotenv').config();
const { randomUUID } = require('crypto');

const CALENDAR_ROWS = [
  ['2026-11-01','Sunday',null,''], ['2026-11-02','Monday',null,''], ['2026-11-03','Tuesday',null,''],
  ['2026-11-04','Wednesday',null,''], ['2026-11-05','Thursday',null,''], ['2026-11-06','Friday',null,''],
  ['2026-11-07','Saturday',null,''], ['2026-11-08','Sunday',null,''], ['2026-11-09','Monday',null,''],
  ['2026-11-10','Tuesday',null,''], ['2026-11-11','Wednesday',null,''], ['2026-11-12','Thursday',null,''],
  ['2026-11-13','Friday',null,''], ['2026-11-14','Saturday',null,''], ['2026-11-15','Sunday',null,''],
  ['2026-11-16','Monday',null,''], ['2026-11-17','Tuesday',null,''], ['2026-11-18','Wednesday',null,''],
  ['2026-11-19','Thursday',null,''], ['2026-11-20','Friday',null,''], ['2026-11-21','Saturday',null,''],
  ['2026-11-22','Sunday',null,''], ['2026-11-23','Monday',null,''], ['2026-11-24','Tuesday',null,''],
  ['2026-11-25','Wednesday',null,''], ['2026-11-26','Thursday',null,''], ['2026-11-27','Friday',null,''],
  ['2026-11-28','Saturday',null,''], ['2026-11-29','Sunday',null,''],
  ['2026-11-30','Monday',null,'Reopening for UG/PG - II, III, IV & V Years'],
  ['2026-12-01','Tuesday','V',''], ['2026-12-02','Wednesday','I',''], ['2026-12-03','Thursday','II',''],
  ['2026-12-04','Friday','III',''], ['2026-12-05','Saturday','IV',''], ['2026-12-06','Sunday',null,'Holiday'],
  ['2026-12-07','Monday','V',''], ['2026-12-08','Tuesday','I',''], ['2026-12-09','Wednesday','II',''],
  ['2026-12-10','Thursday','III',''], ['2026-12-11','Friday','IV',''], ['2026-12-12','Saturday','V',''],
  ['2026-12-13','Sunday',null,'Holiday'], ['2026-12-14','Monday','I',''], ['2026-12-15','Tuesday','II',''],
  ['2026-12-16','Wednesday','III',''], ['2026-12-17','Thursday','IV',''], ['2026-12-18','Friday','V',''],
  ['2026-12-19','Saturday','I',''], ['2026-12-20','Sunday',null,'Holiday'], ['2026-12-21','Monday','I',''],
  ['2026-12-22','Tuesday','II',''], ['2026-12-23','Wednesday','III',''], ['2026-12-24','Thursday','IV',''],
  ['2026-12-25','Friday','V','Christmas'], ['2026-12-26','Saturday',null,'Holiday'], ['2026-12-27','Sunday',null,'Holiday'],
  ['2026-12-28','Monday','I',''], ['2026-12-29','Tuesday','II',''], ['2026-12-30','Wednesday','III',''],
  ['2026-12-31','Thursday',null,'Holiday'],
  ['2027-01-01','Friday',null,'Winter Holidays'], ['2027-01-02','Saturday',null,'Winter Holidays'],
  ['2027-01-03','Sunday',null,'Winter Holidays'], ['2027-01-04','Monday',null,'Winter Holidays'],
  ['2027-01-05','Tuesday',null,'Winter Holidays'], ['2027-01-06','Wednesday',null,'Winter Holidays'],
  ['2027-01-07','Thursday',null,'Winter Holidays'], ['2027-01-08','Friday',null,'Winter Holidays'],
  ['2027-01-09','Saturday',null,'Winter Holidays'], ['2027-01-10','Sunday',null,'Winter Holidays'],
  ['2027-01-11','Monday',null,'Winter Holidays'], ['2027-01-12','Tuesday',null,'Winter Holidays'],
  ['2027-01-13','Wednesday',null,'Winter Holidays'], ['2027-01-14','Thursday',null,'Winter Holidays'],
  ['2027-01-15','Friday',null,'Winter Holidays'], ['2027-01-16','Saturday',null,'Winter Holidays'],
  ['2027-01-17','Sunday',null,'Winter Holidays'], ['2027-01-18','Monday','IV',''],
  ['2027-01-19','Tuesday','V',''], ['2027-01-20','Wednesday','I',''], ['2027-01-21','Thursday','II',''],
  ['2027-01-22','Friday',null,'Thai Poosam'], ['2027-01-23','Saturday',null,'Holiday'], ['2027-01-24','Sunday',null,'Holiday'],
  ['2027-01-25','Monday',null,'Holiday'], ['2027-01-26','Tuesday',null,'Republic Day'],
  ['2027-01-27','Wednesday','III',''], ['2027-01-28','Thursday','IV',''], ['2027-01-29','Friday','V',''],
  ['2027-01-30','Saturday','I',''], ['2027-01-31','Sunday',null,'Holiday'],
  ['2027-02-01','Monday','II',''], ['2027-02-02','Tuesday','III',''], ['2027-02-03','Wednesday','IV',''],
  ['2027-02-04','Thursday','V',''], ['2027-02-05','Friday','I',''], ['2027-02-06','Saturday','II',''],
  ['2027-02-07','Sunday',null,'Holiday'], ['2027-02-08','Monday','III',''], ['2027-02-09','Tuesday','IV',''],
  ['2027-02-10','Wednesday','V',''], ['2027-02-11','Thursday','I',''], ['2027-02-12','Friday','II',''],
  ['2027-02-13','Saturday','III',''], ['2027-02-14','Sunday',null,'Holiday'], ['2027-02-15','Monday','IV',''],
  ['2027-02-16','Tuesday','V',''], ['2027-02-17','Wednesday','I',''], ['2027-02-18','Thursday','II',''],
  ['2027-02-19','Friday','III',''], ['2027-02-20','Saturday','IV',''], ['2027-02-21','Sunday',null,'Holiday'],
  ['2027-02-22','Monday','V',''], ['2027-02-23','Tuesday','I',''], ['2027-02-24','Wednesday','II',''],
  ['2027-02-25','Thursday','III',''], ['2027-02-26','Friday','IV',''], ['2027-02-27','Saturday','V',''],
  ['2027-02-28','Sunday',null,'Holiday'],
  ['2027-03-01','Monday','I',''], ['2027-03-02','Tuesday','II',''], ['2027-03-03','Wednesday','III',''],
  ['2027-03-04','Thursday','IV',''], ['2027-03-05','Friday','V',''], ['2027-03-06','Saturday','I',''],
  ['2027-03-07','Sunday',null,'Holiday'], ['2027-03-08','Monday','II',''], ['2027-03-09','Tuesday','III',''],
  ['2027-03-10','Wednesday',null,'Ramzan'], ['2027-03-11','Thursday','IV',''], ['2027-03-12','Friday','V',''],
  ['2027-03-13','Saturday','I',''], ['2027-03-14','Sunday',null,'Holiday'], ['2027-03-15','Monday','II',''],
  ['2027-03-16','Tuesday','III',''], ['2027-03-17','Wednesday','IV',''], ['2027-03-18','Thursday','V',''],
  ['2027-03-19','Friday','I',''], ['2027-03-20','Saturday','II',''], ['2027-03-21','Sunday',null,'Holiday'],
  ['2027-03-22','Monday','III',''], ['2027-03-23','Tuesday','IV',''], ['2027-03-24','Wednesday','V',''],
  ['2027-03-25','Thursday','I',''], ['2027-03-26','Friday',null,'Good Friday'], ['2027-03-27','Saturday',null,'Holiday'],
  ['2027-03-28','Sunday',null,'Holiday'], ['2027-03-29','Monday','II',''], ['2027-03-30','Tuesday','III',''],
  ['2027-03-31','Wednesday','IV',''],
  ['2027-04-01','Thursday','V',''], ['2027-04-02','Friday','I',''], ['2027-04-03','Saturday','II',''],
  ['2027-04-04','Sunday',null,'Holiday'], ['2027-04-05','Monday','III',''], ['2027-04-06','Tuesday','IV',''],
  ['2027-04-07','Wednesday',null,'Telugu New Year'], ['2027-04-08','Thursday','V',''], ['2027-04-09','Friday','I',''],
  ['2027-04-10','Saturday','II',''], ['2027-04-11','Sunday',null,'Holiday'], ['2027-04-12','Monday','III',''],
  ['2027-04-13','Tuesday','IV',''], ['2027-04-14','Wednesday',null,'Tamil New Year'], ['2027-04-15','Thursday','V',''],
  ['2027-04-16','Friday','I',''], ['2027-04-17','Saturday','II',''], ['2027-04-18','Sunday',null,'Holiday'],
  ['2027-04-19','Monday',null,'Mahavir Jayanti'], ['2027-04-20','Tuesday','III',''], ['2027-04-21','Wednesday','IV',''],
  ['2027-04-22','Thursday','V',''], ['2027-04-23','Friday','I',''], ['2027-04-24','Saturday','II',''],
  ['2027-04-25','Sunday',null,'Holiday'], ['2027-04-26','Monday','III',''], ['2027-04-27','Tuesday','IV',''],
  ['2027-04-28','Wednesday','V',''], ['2027-04-29','Thursday','I',''], ['2027-04-30','Friday','II',''],
];

async function run() {
  const { createMySQLPool } = require('../src/config/database');
  const db = createMySQLPool({
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'darsh0011',
    database: process.env.INSTITUTE_DB || 'skct_database',
  });

  const ayRes = await db.query('SELECT id FROM academic_years LIMIT 1');
  const academicYearId = ayRes.rows[0]?.id || null;

  await db.query("DELETE FROM academic_calendar WHERE calendar_date >= '2026-11-01' AND calendar_date <= '2027-04-30'");

  let wCount = 0;
  for (const [date, dayName, dayOrder, activity] of CALENDAR_ROWS) {
    const isHoliday = Boolean(
      dayName === 'Sunday' ||
      /holiday|christmas|thai poosam|republic|ramzan|good friday|new year|mahavir/i.test(activity || '')
    );
    const isWorkingDay = Boolean(dayOrder && !isHoliday);
    const workingDayCode = isWorkingDay ? `W${++wCount}` : null;

    await db.query(
      `INSERT INTO academic_calendar (id, academic_year_id, semester, calendar_date, day_name, working_day_count, day_order, is_working_day, is_holiday, activity)
       VALUES ($1, $2, 'EVEN', $3, $4, $5, $6, $7, $8, $9)`,
      [randomUUID(), academicYearId, date, dayName, workingDayCode, dayOrder, isWorkingDay ? 1 : 0, isHoliday ? 1 : 0, activity || null]
    );
  }

  console.log(`Updated academic_calendar: ${CALENDAR_ROWS.length} total days, ${wCount} working days.`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
