const { Pool } = require('pg');
require('dotenv').config();

const dbs = ['skct_database', 'school_erp_template'];

(async () => {
  for (const dbName of dbs) {
    const pool = new Pool({
      host: process.env.PGHOST,
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER,
      password: process.env.PGPASSWORD,
      database: dbName
    });

    try {
      const examRes = await pool.query("SELECT id FROM exams WHERE id = 'c3f0681b-e958-4864-acd1-913451439789'");
      if (examRes.rows.length === 0) continue;
      const examId = examRes.rows[0].id;

      const secRes = await pool.query("SELECT id FROM sections LIMIT 1");
      const sectionId = secRes.rows[0]?.id;

      const papers = [
        { code: 'IT301', date: '2026-11-24', session: 'FN' },
        { code: 'IT302', date: '2026-11-26', session: 'FN' },
        { code: 'IT303', date: '2026-11-28', session: 'FN' },
        { code: 'IT304', date: '2026-11-30', session: 'FN' },
        { code: 'IT305', date: '2026-12-02', session: 'FN' },
      ];

      for (const p of papers) {
        const subRes = await pool.query("SELECT id FROM subjects WHERE subject_code = $1", [p.code]);
        if (subRes.rows.length === 0) continue;
        const subId = subRes.rows[0].id;

        const checkRes = await pool.query(
          "SELECT id FROM exam_subjects WHERE exam_id = $1 AND subject_id = $2",
          [examId, subId]
        );

        if (checkRes.rows.length === 0) {
          await pool.query(
            "INSERT INTO exam_subjects (exam_id, section_id, subject_id, max_marks, pass_marks, exam_date, session) VALUES ($1, $2, $3, 100, 50, $4, $5)",
            [examId, sectionId, subId, p.date, p.session]
          );
        } else {
          await pool.query(
            "UPDATE exam_subjects SET exam_date = $1, session = $2 WHERE id = $3",
            [p.date, p.session, checkRes.rows[0].id]
          );
        }
      }
      console.log('Populated exam_subjects for', dbName);
    } catch (err) {
      console.error('Error on', dbName, err.message);
    } finally {
      await pool.end();
    }
  }
})();
