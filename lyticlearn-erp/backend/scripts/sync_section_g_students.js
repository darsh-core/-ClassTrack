require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcrypt');
const { createMySQLPool } = require('../src/config/database');

const SECTION_G_STUDENTS = [
  ['SAI SATHYA SHREE A', '727824TUIT201', '727824tuit201@skct.edu.in', 'saisathyashree15@gmail.com', '9677319157', '2007-07-15', 'Female'],
  ['SAKKTHI SRI S', '727824TUIT202', '727824tuit202@skct.edu.in', 'sakkthisri941@gmail.com', '9994760880', '2006-11-09', 'Female'],
  ['SAKTHI SUNDARESAN S', '727824TUIT203', '727824tuit203@skct.edu.in', 'sakthisundaresans@gmail.com', '7598950895', '2007-02-17', 'Male'],
  ['SAKTHI SUNDHAR J', '727824TUIT204', '727824tuit204@skct.edu.in', 'sakthisundhar026@gmail.com', '8668098713', '2005-06-06', 'Male'],
  ['SAKTHIVEL B', '727824TUIT205', '727824tuit205@skct.edu.in', 'sakthivel2006bala@gmail.com', '6383241145', '2006-10-11', 'Male'],
  ['SANJAY B', '727824TUIT206', '727824tuit206@skct.edu.in', 'sanjaykmcb45@gmail.com', '8610513826', '2006-05-30', 'Male'],
  ['SANJEEVAN VG', '727824TUIT207', '727824tuit207@skct.edu.in', 'sanjeevanffsk@gmail.com', '9080755745', '2006-11-09', 'Male'],
  ['SANJITH S', '727824TUIT208', '727824tuit208@skct.edu.in', 'sanjith.skvv@gmail.com', '8438885714', '2007-05-14', 'Male'],
  ['SATHYA E', '727824TUIT209', '727824tuit209@skct.edu.in', 'sathyas9056@gmail.com', '9786376429', '2007-01-21', 'Female'],
  ['SATHYAJIT R', '727824TUIT210', '727824tuit210@skct.edu.in', 'sathyajit607@gmail.com', '7538826991', '2006-11-02', 'Male'],
  ['SELVAPRIYA K', '727824TUIT211', '727824tuit211@skct.edu.in', 'selvapriyakandhasamy@gmail.com', '9952450990', '2007-08-11', 'Female'],
  ['SELVASURYA GANESH', '727824TUIT212', '727824tuit212@skct.edu.in', 'selvasuryag88@gmail.com', '8667649748', '2006-11-12', 'Male'],
  ['SHAGIN DHARSHANTH', '727824TUIT213', '727824tuit213@skct.edu.in', 'shagindharshanthv@gmail.com', '9360372347', '2006-09-23', 'Male'],
  ['SHAGUL HAMEED M', '727824TUIT214', '727824tuit214@skct.edu.in', 'shagulhameed039@gmail.com', '9786090408', '2007-03-19', 'Male'],
  ['SHARAN V', '727824TUIT215', '727824tuit215@skct.edu.in', 'sharantpm96@gmail.com', '6369214240', '2007-01-22', 'Male'],
  ['SHARIF AHAMED S', '727824TUIT216', '727824tuit216@skct.edu.in', 'sharifsalim2506@gmail.com', '6380102610', '2007-02-25', 'Male'],
  ['SHIVA SHARMA VM', '727824TUIT217', '727824tuit217@skct.edu.in', 'vmshiva5@gmail.com', '7810076395', '2006-07-08', 'Male'],
  ['SHRIYA R', '727824TUIT218', '727824tuit218@skct.edu.in', 'shriyauni15@gmail.com', '9344021359', '2006-10-15', 'Female'],
  ['SIDDHARTH D', '727824TUIT219', '727824tuit219@skct.edu.in', 'siddharth71006@gmail.com', '9944562022', '2006-10-07', 'Male'],
  ['SINESHANA S J', '727824TUIT220', '727824tuit220@skct.edu.in', 'sineshana.jayakumar@gmail.com', '6382693522', '2006-10-07', 'Female'],
  ['SIVAKUMAR B', '727824TUIT221', '727824tuit221@skct.edu.in', 'sivakumar290307@gmail.com', '7708587882', '2007-03-29', 'Male'],
  ['SNEKITHAA SG', '727824TUIT222', '727824tuit222@skct.edu.in', 'snekithaas@gmail.com', '9597140322', '2006-12-25', 'Female'],
  ['SOWMIYA SREE.K.K', '727824TUIT223', '727824tuit223@skct.edu.in', 'sowmiyasreekk@gmail.com', '6385577638', '2006-11-24', 'Female'],
  ['Sree Meena M', '727824TUIT224', '727824tuit224@skct.edu.in', 'sreemeenam.143@gmail.com', '9488346930', '2007-05-08', 'Female'],
  ['SREE VISHAAL M', '727824TUIT225', '727824tuit225@skct.edu.in', 'sreevishaalk2104@gmail.com', '9080845009', '2006-04-21', 'Male'],
  ['SREENITHI A', '727824TUIT226', '727824tuit226@skct.edu.in', 'sreess1907@gmail.com', '936353722', '2007-05-07', 'Female'],
  ['SRI HARI K', '727824TUIT227', '727824tuit227@skct.edu.in', 'sriharik1707@gmail.com', '7200068717', '2007-03-17', 'Male'],
  ['SRINIDHI R', '727824TUIT228', '727824tuit228@skct.edu.in', 'srinidhiragu2007@gmail.com', '7373456256', '2007-04-12', 'Female'],
  ['SRINITHI S', '727824TUIT229', '727824tuit229@skct.edu.in', 'srinithisubburaj016@gmail.com', '9363275317', '2006-12-27', 'Female'],
  ['SRISANJAYKUMAR S', '727824TUIT230', '727824tuit230@skct.edu.in', 'srisanjaykumar.s3@gmail.com', '8925701167', '2007-08-03', 'Male'],
  ['SRIVARSHINI S', '727824TUIT231', '727824tuit231@skct.edu.in', 'srivarshininov2006@gmail.com', '9080325417', '2006-11-30', 'Female'],
  ['SRUTHI R', '727824TUIT232', '727824tuit232@skct.edu.in', 'sruthirajesh456@gmail.com', '7904881456', '2007-04-05', 'Female'],
  ['SUBBU VASANTH T', '727824TUIT234', '727824tuit234@skct.edu.in', 'subbuvasanth04@gmail.com', '6379631418', '2006-09-01', 'Male'],
  ['Subhiksha M', '727824TUIT235', '727824tuit235@skct.edu.in', 'subi1199543@gmail.com', '9843561313', '2006-12-29', 'Female'],
  ['SUDHAN B', '727824TUIT236', '727824tuit236@skct.edu.in', 'sudhanitech12@gmail.com', '8940616978', '2007-08-03', 'Male'],
  ['SUJAN S', '727824TUIT237', '727824tuit237@skct.edu.in', 'sujans9b@gmail.com', '9791620859', '2006-09-10', 'Male'],
  ['SURESH KUMAR C', '727824TUIT238', '727824tuit238@skct.edu.in', 'sureshkumar.s2.8106@gmail.com', '8072477617', '2006-10-08', 'Male'],
  ['SURYA M', '727824TUIT239', '727824tuit239@skct.edu.in', 'tamilsurya783@gmail.com', '6383134096', '2006-02-11', 'Male'],
  ['SUSHMITHA SHREE P', '727824TUIT240', '727824tuit240@skct.edu.in', 'sushmithashree4@gmail.com', '9600045329', '2007-02-28', 'Female'],
  ['TARUNIKA K', '727824TUIT241', '727824tuit241@skct.edu.in', 'tarunikaruppuchamy167@gmail.com', '6369909026', '2007-06-01', 'Female'],
  ['Thamaraiselvan E', '727824TUIT242', '727824tuit242@skct.edu.in', 'thamaraiselvan29112006@gmail.com', '8838537828', '2006-11-29', 'Male'],
  ['THARANEESH D R', '727824TUIT243', '727824tuit243@skct.edu.in', 'drtharaneesh25@gmail.com', '7406643264', '2006-09-25', 'Male'],
  ['Tharikasini M S', '727824TUIT244', '727824tuit244@skct.edu.in', 'tharikasiniselvaraj@gmail.com', '9442179907', '2006-06-10', 'Female'],
  ['THARSHINI L', '727824TUIT245', '727824tuit245@skct.edu.in', 'tharshini787@gmail.com', '9443793925', '2006-07-01', 'Female'],
  ['THILAGAVATHI R', '727824TUIT246', '727824tuit246@skct.edu.in', 'thilagavathi1028@gmail.com', '8825475492', '2007-02-10', 'Female'],
  ['THIRUVASAGAN T', '727824TUIT247', '727824tuit247@skct.edu.in', 'thiruvasagan2k7@gmail.com', '9629788774', '2007-01-31', 'Male'],
  ['VIJAYAMBIGAI D', '727824TUIT248', '727824tuit248@skct.edu.in', 'vijayambigai.it@gmail.com', '7604914310', '2006-12-23', 'Female'],
  ['VIJAYAPRADHA R', '727824TUIT249', '727824tuit249@skct.edu.in', 'vijayapratha7373@gmail.com', '9080615696', '2007-10-28', 'Female'],
  ['VIJEYENDHARAN V M', '727824TUIT250', '727824tuit250@skct.edu.in', 'vijeyendharanmuthu@gmail.com', '9361509998', '2006-12-11', 'Male'],
  ['VIKRAM M', '727824TUIT251', '727824tuit251@skct.edu.in', 'maranvicky65@gmail.com', '6381547247', '2005-12-14', 'Male'],
  ['VISHAL E', '727824TUIT252', '727824tuit252@skct.edu.in', 'vishalemman@gmail.com', '9944150380', '2006-04-10', 'Male'],
  ['VISHAL S', '727824TUIT253', '727824tuit253@skct.edu.in', 'vishalsiva11@gmail.com', '9360729781', '2006-11-05', 'Male'],
  ['VISHNU KUMAR M', '727824TUIT254', '727824tuit254@skct.edu.in', 'vishnukumar.mohandas@gmail.com', '8667611218', '2006-05-24', 'Male'],
  ['VISHNUKUMAR S', '727824TUIT255', '727824tuit255@skct.edu.in', 'vishnu.vkt.88@gmail.com', '7339394787', '2007-08-08', 'Male'],
  ['VISHVARUBAN S', '727824TUIT256', '727824tuit256@skct.edu.in', 'ruban05sabari@gmail.com', '8610162682', '2006-12-05', 'Male'],
  ['VISHWA B', '727824TUIT257', '727824tuit257@skct.edu.in', 'vishwa9360b@gmail.com', '9360025267', '2006-05-20', 'Male'],
  ['VIVIDHAN L', '727824TUIT258', '727824tuit258@skct.edu.in', 'vividhan2007@icloud.com', '9442211279', '2007-02-24', 'Male'],
  ['YADHAVASIVA V', '727824TUIT259', '727824tuit259@skct.edu.in', 'mailtoyadhav@gmail.com', '8903090431', '2006-08-05', 'Male'],
  ['YAZHINI M B', '727824TUIT260', '727824tuit260@skct.edu.in', 'mbyazhini710@gmail.com', '7708531130', '2006-10-07', 'Female'],
  ['YUVAN M', '727824TUIT261', '727824tuit261@skct.edu.in', 'yuvanmurali566@gmail.com', '8754377466', '2007-07-27', 'Male'],
  ['YUVANSRI V', '727824TUIT262', '727824tuit262@skct.edu.in', 'yuvanv0250@gmail.com', '9952340386', '2007-06-01', 'Female'],
  ['VARSHA R', '727824TUIT263', '727824tuit263@skct.edu.in', 'varshapranav06@gmail.com', '9952300650', '2007-07-11', 'Female'],
  ['SUDHARRSHAN AS', '727825TUIT801', '727825tuit801@skct.edu.in', 'dheeransudhan98@gmail.com', '9677924058', '2006-11-04', 'Male'],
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
    const secRes = await db.query(
      "SELECT id, class_id FROM sections WHERE section_name = 'Section G' LIMIT 1"
    );
    if (!secRes.rows.length) {
      throw new Error('Section G not found in skct_database');
    }
    const sectionId = secRes.rows[0].id;
    const classId = secRes.rows[0].class_id;

    const ayRes = await db.query("SELECT id FROM academic_years WHERE is_active = 1 LIMIT 1");
    const academicYearId = ayRes.rows[0]?.id;

    const roleRes = await db.query("SELECT id FROM roles WHERE role_code = 'STUDENT' LIMIT 1");
    const studentRoleId = roleRes.rows[0]?.id;

    const passwordHash = await bcrypt.hash('Admin@Lytic2026!', 12);

    let updatedCount = 0;
    for (let i = 0; i < SECTION_G_STUDENTS.length; i++) {
      const [fullName, regNo, collegeEmail, personalEmail, phone, dob, gender] = SECTION_G_STUDENTS[i];
      const rollNo = String(i + 1).padStart(2, '0');

      // 1. Upsert user
      let userId;
      const uRes = await db.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [collegeEmail]);
      if (uRes.rows.length > 0) {
        userId = uRes.rows[0].id;
        await db.query('UPDATE users SET full_name = $1, phone = $2 WHERE id = $3', [fullName, phone, userId]);
      } else {
        await db.query(
          `INSERT INTO users (full_name, email, password_hash, phone, status)
           VALUES ($1, $2, $3, $4, 'ACTIVE')`,
          [fullName, collegeEmail, passwordHash, phone]
        );
        const insertedU = await db.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [collegeEmail]);
        userId = insertedU.rows[0].id;
        if (studentRoleId) {
          await db.query(
            'INSERT IGNORE INTO user_roles (user_id, role_id) VALUES ($1, $2)',
            [userId, studentRoleId]
          );
        }
      }

      // 2. Upsert student
      let studentId;
      const sRes = await db.query('SELECT id FROM students WHERE admission_number = $1 LIMIT 1', [regNo]);
      if (sRes.rows.length > 0) {
        studentId = sRes.rows[0].id;
        await db.query(
          `UPDATE students SET full_name = $1, date_of_birth = $2, gender = $3, user_id = $4, emergency_contact = $5, status = 'ACTIVE'
           WHERE id = $6`,
          [fullName, dob, gender, userId, phone, studentId]
        );
      } else {
        await db.query(
          `INSERT INTO students (admission_number, full_name, date_of_birth, gender, user_id, emergency_contact, status)
           VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE')`,
          [regNo, fullName, dob, gender, userId, phone]
        );
        const insertedS = await db.query('SELECT id FROM students WHERE admission_number = $1 LIMIT 1', [regNo]);
        studentId = insertedS.rows[0].id;
      }

      // 3. Upsert enrollment into Section G
      const eRes = await db.query(
        'SELECT id FROM student_enrollments WHERE student_id = $1 AND section_id = $2 LIMIT 1',
        [studentId, sectionId]
      );
      if (eRes.rows.length > 0) {
        await db.query(
          "UPDATE student_enrollments SET roll_number = $1, status = 'ACTIVE' WHERE id = $2",
          [rollNo, eRes.rows[0].id]
        );
      } else {
        await db.query(
          `INSERT INTO student_enrollments (student_id, class_id, section_id, academic_year_id, roll_number, status)
           VALUES ($1, $2, $3, $4, $5, 'ACTIVE')`,
          [studentId, classId, sectionId, academicYearId, rollNo]
        );
      }
      updatedCount++;
    }

    console.log(`Successfully synced ${updatedCount} students into Section G.`);
    process.exit(0);
  } catch (err) {
    console.error('Sync failed:', err);
    process.exit(1);
  }
}

run();
