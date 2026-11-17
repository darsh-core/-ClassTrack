const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.PGHOST || 'localhost',
  port: parseInt(process.env.PGPORT || '5432', 10),
  database: 'skct_database',
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
});

const DEFAULT_PASSWORD_HASH = '$2b$12$8lTjWgpJ3Rx438ZKd570e.3KO4yAfamzVqO388aaOELnaQtRNubaG';

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQuotes = !inQuotes;
    else if (c === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else current += c;
  }
  result.push(current.trim());
  return result;
}

function cleanPhone(val) {
  if (!val) return null;
  const digits = val.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : null;
}

function cleanEmail(val, fallback) {
  if (!val || val === '-' || val === '.' || val.toLowerCase() === 'na') return fallback;
  let c = val.trim().toLowerCase().replace('.vom', '.com').replace('.con', '.com').replace('.iin', '.in').replace(/\s+/g, '');
  if (!c.includes('@') || !c.includes('.')) return fallback;
  return c;
}

async function run() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    console.log('Syncing Mother details for Section E students...');

    const adminRes = await client.query("SELECT id FROM users WHERE email = 'admin@skct.edu.in' LIMIT 1");
    const adminId = adminRes.rows[0].id;

    const csvPath = path.resolve(__dirname, '../../database/SKCT/SKCT_DATABASE_III_IT_E - Sheet1.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf8').trim().split('\n');
    const rows = csvContent.slice(1).map(parseCSVLine);

    let updated = 0;
    for (const r of rows) {
      const regNo = r[0]?.trim();
      const studentName = r[2]?.trim();
      const fPhone = cleanPhone(r[11]);
      const fEmail = cleanEmail(r[12], `parent.${regNo.toLowerCase()}@skct.edu.in`);
      const mPhone = cleanPhone(r[13]);
      const mEmail = cleanEmail(r[14], `mother.${regNo.toLowerCase()}@skct.edu.in`);

      const stuRes = await client.query('SELECT id FROM students WHERE admission_number = $1', [regNo]);
      if (stuRes.rows.length === 0) continue;
      const studentId = stuRes.rows[0].id;

      // Update Father details if available
      if (fEmail || fPhone) {
        const fatherParent = await client.query(
          "SELECT p.id, p.user_id FROM parents p JOIN parent_students ps ON ps.parent_id = p.id WHERE ps.student_id = $1 AND ps.relationship = 'Father' LIMIT 1",
          [studentId]
        );
        if (fatherParent.rows.length > 0) {
          const fUserId = fatherParent.rows[0].user_id;
          if (fPhone) {
            await client.query('UPDATE users SET phone = $1 WHERE id = $2', [fPhone, fUserId]);
          }
          if (fEmail) {
            try {
              await client.query('UPDATE users SET email = $1 WHERE id = $2', [fEmail, fUserId]);
            } catch (ignore) {}
          }
        }
      }

      // Insert Mother user and parent record
      if (mPhone || mEmail) {
        const motherEmail = mEmail || `mother.${regNo.toLowerCase()}@skct.edu.in`;
        const motherName = `Mother of ${studentName}`;
        const mUserRes = await client.query(`
          INSERT INTO users (full_name, email, password_hash, phone, status)
          VALUES ($1, $2, $3, $4, 'ACTIVE')
          ON CONFLICT (email) DO UPDATE SET
            phone = EXCLUDED.phone
          RETURNING id;
        `, [motherName, motherEmail, DEFAULT_PASSWORD_HASH, mPhone || '']);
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

        updated++;
      }
    }

    await client.query('COMMIT');
    console.log(`✅ Successfully synced mother details for ${updated} students in Section E.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Sync error:', err);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
