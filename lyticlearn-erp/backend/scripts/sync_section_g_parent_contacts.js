require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { createMySQLPool } = require('../src/config/database');

const SECTION_G_PARENT_CONTACTS = [
  ['SAISATHYASHREE A', '9677319157', '9790582650'],
  ['SAKKTHI SRI S', '9994760880', '9944900010'],
  ['SAKTHI SUNDARESAN S', '7598950895', '6369770535'],
  ['SAKTHI SUNDHAR J', '8668098713', '9865577282'],
  ['SAKTHIVEL B', '6383241145', '7418683535'],
  ['SANJAY B', '8610513826', '9360447541'],
  ['SANJEEVAN V G', '9080755745', '9786177899'],
  ['SANJITH S', '8438885714', '9787105714'],
  ['SATHYA E', '9786376429', '9865976429'],
  ['SATHYAJIT R', '7538826991', '9443962404'],
  ['SELVAPRIYA K', '9952450990', '9486682831'],
  ['SELVASURYA GANESH', '8667649748', '9715127046'],
  ['SHAGIN DHARSHANTH M', '9360372347', '7358893717'],
  ['SHAGUL HAMEED M', '9786090408', '8056403186'],
  ['SHARAN V', '6369214240', '6383590449'],
  ['SHARIF AHAMED S', '6380102610', '7708817965'],
  ['SHIVA SHARMA V M', '7810076395', '9443823330'],
  ['SHRIYA R', '9344021359', '9443304580'],
  ['SIDDHARTH D', '9944562022', '9952537522'],
  ['SINESHANA S J', '6382693522', '9344999880'],
  ['SIVAKUMAR B', '7708587882', '9788553155'],
  ['SNEKITHAA S G', '9597140322', '9994131400'],
  ['SOWMIYA SREE K K', '6385577638', '9994630020'],
  ['SREE MEENA M', '9488346930', '9486508093'],
  ['SREE VISHAAL M', '9080845009', '8754071402'],
  ['SREENITHI A', '9361362944', '9025334635'],
  ['SRI HARI K', '7200068717', '7200068716'],
  ['SRINIDHI R', '7373456256', '9751616383'],
  ['SRINITHI S', '9363275317', '8098215359'],
  ['SRISANJAYKUMAR S', '8925701167', '9787701167'],
  ['SRIVARSHINI S', '9080325417', '9361949209'],
  ['SRUTHI R', '7904881456', '9363912772'],
  ['SUBASH S', '7358631776', '6382631776'],
  ['SUBBU VASANTH T', '6379631418', '9443135524'],
  ['SUBHIKSHA M', '9843561313', '9994818528'],
  ['SUDHAN B', '8940616978', '6382643475'],
  ['SUJAN S', '9791420859', '9095302399'],
  ['SURESH KUMAR C', '8072477617', '9150433756'],
  ['SURYA M', '6383134096', '9486547775'],
  ['SUSHMITHA SHREE P', '9042222038', '9677722038'],
  ['TARUNIKA K', '6369909026', '9787190902'],
  ['THAMARAISELVAN E', '8838537828', '8760395643'],
  ['THARANEESH D R', '7406643264', '9916647912'],
  ['THARIKASINI M S', '9442179907', '9442580008'],
  ['THARSHINI L', '9443793925', '9003931825'],
  ['THILAGAVATHI R', '8825475492', '9894662066'],
  ['THIRUVASAGAN T', '9629788774', '9943509373'],
  ['VIJAYAMBIGAI D', '7604914310', '9994463724'],
  ['VIJAYAPRADHA R', '9080615696', '7373489528'],
  ['VIJEYENDHARAN V M', '9361509998', '8667581673'],
  ['VIKRAM M', '6381547247', '9095581559'],
  ['VISHAL E', '9944150380', '9994406380'],
  ['VISHAL S', '9360729781', '9943161933'],
  ['VISHNU KUMAR M', '8667611218', '8508335266'],
  ['VISHNUKUMAR S', '7339394787', '8973634300'],
  ['VISHVARUBAN S', '8610162682', '9443627908'],
  ['VISHWA B', '9360025267', '8072021307'],
  ['VIVIDHAN L', '9442211279', '8608549489'],
  ['YADHAVASIVA V', '8903090431', '9543601004'],
  ['YAZHINI M B', '7708531130', '7708248075'],
  ['YUVAN M', '8754377466', '9994957328'],
  ['YUVANSRI V', '9952340386', '8056340346'],
  ['VARSHA R', '9952300650', '9994896667'],
];

async function run() {
  const db = createMySQLPool({
    host: process.env.MYSQL_HOST || 'localhost',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'darsh0011',
    database: 'skct_database',
  });

  try {
    const roleRes = await db.query("SELECT id FROM roles WHERE role_code = 'PARENT' LIMIT 1");
    const parentRoleId = roleRes.rows[0]?.id;
    const passwordHash = await bcrypt.hash('Admin@Lytic2026!', 12);

    let updated = 0;
    for (const [stuName, stuPhone, parentPhone] of SECTION_G_PARENT_CONTACTS) {
      const stuRes = await db.query(
        `SELECT s.id, s.admission_number, s.full_name
         FROM students s
         JOIN student_enrollments se ON se.student_id = s.id AND se.status = 'ACTIVE'
         JOIN sections sec ON sec.id = se.section_id
         WHERE sec.section_name = 'Section G'
           AND (s.emergency_contact = $1 OR REPLACE(UPPER(s.full_name), ' ', '') = REPLACE(UPPER($2), ' ', ''))
         LIMIT 1`,
        [stuPhone, stuName]
      );
      if (!stuRes.rows.length) {
        console.log(`Skipped (not found in Section G): ${stuName} (${stuPhone})`);
        continue;
      }

      const student = stuRes.rows[0];
      await db.query('UPDATE students SET emergency_contact = $1, updated_at = NOW() WHERE id = $2', [parentPhone, student.id]);

      const linkRes = await db.query(
        `SELECT ps.parent_id, p.user_id
         FROM parent_students ps
         JOIN parents p ON p.id = ps.parent_id
         WHERE ps.student_id = $1
         LIMIT 1`,
        [student.id]
      );

      if (linkRes.rows.length > 0) {
        await db.query('UPDATE users SET phone = $1, updated_at = NOW() WHERE id = $2', [parentPhone, linkRes.rows[0].user_id]);
      } else {
        const parentEmail = `parent.${String(student.admission_number).toLowerCase()}@skct.edu.in`;
        const parentName = `Parent of ${student.full_name}`;
        let parentUserId;
        const uRes = await db.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [parentEmail]);
        if (uRes.rows.length > 0) {
          parentUserId = uRes.rows[0].id;
          await db.query('UPDATE users SET phone = $1, updated_at = NOW() WHERE id = $2', [parentPhone, parentUserId]);
        } else {
          parentUserId = crypto.randomUUID();
          await db.query(
            `INSERT INTO users (id, full_name, email, password_hash, phone, status, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, 'ACTIVE', NOW(), NOW())`,
            [parentUserId, parentName, parentEmail, passwordHash, parentPhone]
          );
          if (parentRoleId) {
            await db.query('INSERT IGNORE INTO user_roles (user_id, role_id) VALUES ($1, $2)', [parentUserId, parentRoleId]);
          }
        }

        let parentId;
        const pRes = await db.query('SELECT id FROM parents WHERE user_id = $1 LIMIT 1', [parentUserId]);
        if (pRes.rows.length > 0) {
          parentId = pRes.rows[0].id;
        } else {
          parentId = crypto.randomUUID();
          await db.query('INSERT INTO parents (id, user_id, created_at) VALUES ($1, $2, NOW())', [parentId, parentUserId]);
        }

        await db.query(
          `INSERT IGNORE INTO parent_students (id, parent_id, student_id, relationship, is_primary_contact)
           VALUES ($1, $2, $3, 'Parent', 1)`,
          [crypto.randomUUID(), parentId, student.id]
        );
      }
      updated++;
    }

    console.log(`Successfully updated parent contacts for ${updated} Section G students.`);
    process.exit(0);
  } catch (err) {
    console.error('Parent contact sync failed:', err);
    process.exit(1);
  }
}

run();
