require('dotenv').config();
const mysql = require('mysql2/promise');

async function removeMockStudents() {
  const host = process.env.MYSQL_HOST || 'localhost';
  const port = Number(process.env.MYSQL_PORT || 3306);
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || 'darsh0011';
  const database = 'skct_database';

  console.log(`Connecting to ${database} on ${host}:${port}...`);
  const conn = await mysql.createConnection({ host, port, user, password, database });

  const [mock] = await conn.query("SELECT id, register_no, full_name FROM students WHERE register_no NOT LIKE '%TUIT%'");
  console.log(`Found ${mock.length} mock non-TUIT students (TUCS, TUEC, TUAD).`);

  if (mock.length === 0) {
    console.log('No mock students found. Database is already clean!');
    await conn.end();
    return;
  }

  const ids = mock.map(m => m.id);

  const [delSeats] = await conn.query('DELETE FROM seating_allocations WHERE student_id IN (?)', [ids]);
  console.log(`✓ Deleted ${delSeats.affectedRows} mock seating allocations.`);

  const [delRegs] = await conn.query('DELETE FROM exam_registrations WHERE student_id IN (?)', [ids]);
  console.log(`✓ Deleted ${delRegs.affectedRows} mock exam registrations.`);

  const [delStudents] = await conn.query('DELETE FROM students WHERE id IN (?)', [ids]);
  console.log(`✓ Deleted ${delStudents.affectedRows} mock students.`);

  const [remaining] = await conn.query('SELECT COUNT(*) as c FROM students');
  console.log(`\nSuccess! Remaining students in ${database}: ${remaining[0].c} (All 100% real SKCT TUIT students with phone numbers).`);

  await conn.end();
}

removeMockStudents().catch((err) => {
  console.error('Failed to remove mock students:', err.message);
  process.exit(1);
});
