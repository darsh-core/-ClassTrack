require('dotenv').config();
const { randomUUID } = require('crypto');

const STUDENTS_IT_F = [
  ['JAYABHARATH V','727824TUIT101','727824TUIT101@skct.edu.in','Jayabharathvenkatesan10@gmail.com','6379367629'],
  ['JAYANTHI P','727824TUIT102','727824TUIT102@skct.edu.in','jayanthipalaninadhan@gmail.com','7603835892'],
  ['JEEVIKA S','727824TUIT103','727824TUIT103@skct.edu.in','jeevikas351@gmail.com','9486731280'],
  ['JOSPHIN PRICILLA J','727824TUIT104','727824TUIT104@skct.edu.in','josphinpricilla2007@gmail.com','9025205078'],
  ['KAMALRAJ R','727824TUIT105','727824TUIT105@skct.edu.in','kamalrajr232@gmail.com','9629230021'],
  ['KANISKA A G','727824TUIT106','727824TUIT106@skct.edu.in','gunakaniska6@gmail.com','9363731690'],
  ['KARAN S N','727824TUIT107','727824TUIT107@skct.edu.in','karanbabu1506@gmail.com','8015466813'],
  ['KARTHIKEYAN A','727824TUIT108','727824TUIT108@skct.edu.in','karthikeyan69002@gmail.com','9025185174'],
  ['KATHIRVEL S','727824TUIT109','727824TUIT109@skct.edu.in','kathirsvel9@gmail.com','6379368045'],
  ['KAVIN INEEYA S N','727824TUIT110','727824TUIT110@skct.edu.in','kavinineeyasn@gmail.com','9600819495'],
  ['KAVINESH A','727824TUIT111','727824TUIT111@skct.edu.in','arunkavinesh41@gmail.com','8807795346'],
  ['KAVIPRIYA K','727824TUIT112','727824TUIT112@skct.edu.in','kavipriyak2607@gmail.com','7695830176'],
  ['KAVIPRIYAN B','727824TUIT113','727824TUIT113@skct.edu.in','bkavi0407@gmail.com','9677220194'],
  ['KIRUPASHINI S','727824TUIT114','727824TUIT114@skct.edu.in','kirupashini07@gmail.com','7397615475'],
  ['KISHOREBALAN S','727824TUIT115','727824TUIT115@skct.edu.in','skishorebalan@gmail.com','6385522431'],
  ['KOKILAMITHRAN S','727824TUIT116','727824TUIT116@skct.edu.in','akilselvi06@gmail.com','7373041317'],
  ['KOWSHIK P S','727824TUIT117','727824TUIT117@skct.edu.in','kowshikps56@gmail.com','8248194827'],
  ['KRITHVIK ROHAN K','727824TUIT118','727824TUIT118@skct.edu.in','krithvikrohan30@gmail.com','8940757402'],
  ['LAKSHMI PRIYA R','727824TUIT119','727824TUIT119@skct.edu.in','lakshmiravin10@gmail.com','9003440832'],
  ['LAKSHYA VANI S','727824TUIT120','727824TUIT120@skct.edu.in','lakshyasenthil05@gmail.com','6374674425'],
  ['LIBIN S','727824TUIT121','727824TUIT121@skct.edu.in','s.libin.professional@gmail.com','9994136500'],
  ['MAHATHI Y A','727824TUIT123','727824TUIT123@skct.edu.in','mahathiyooka@gmail.com','9894107161'],
  ['MANU ANANDAN G','727824TUIT124','727824TUIT124@skct.edu.in','manuanandan686@gmail.com','9342770249'],
  ['MATHAN V','727824TUIT125','727824TUIT125@skct.edu.in','mathandhoni772006@gmail.com','6380170121'],
  ['MAYURA PRIYAN G','727824TUIT126','727824TUIT126@skct.edu.in','mayurapriyan21@gmail.com','9042663721'],
  ['MOHAMEDSABERALI O','727824TUIT127','727824TUIT127@skct.edu.in','gowsatholi@gmail.com','8973314861'],
  ['MOHAMMED ANISH N','727824TUIT128','727824TUIT128@skct.edu.in','anishanish24318@gmail.com','9047451102'],
  ['MOHAMMED ARFAN S','727824TUIT129','727824TUIT129@skct.edu.in','Harmonymodel7@gmail.com','7448700730'],
  ['MOHAN PRASATH S','727824TUIT131','727824TUIT131@skct.edu.in','prasanthmmohanp@gmail.com','8524039449'],
  ['MONISH G','727824TUIT132','727824TUIT132@skct.edu.in','monishranu03@gmail.com','8056715326'],
  ['MONISSHA M','727824TUIT133','727824TUIT133@skct.edu.in','m.monissha234@gmail.com','8870237838'],
  ['NANDHINI S','727824TUIT134','727824TUIT134@skct.edu.in','shreenandhini1357@gmail.com','9363060883'],
  ['NARENMOORTHY S','727824TUIT135','727824TUIT135@skct.edu.in','narenmoorthysaravanan@gmail.com','9489412559'],
  ['NATHISHA M','727824TUIT136','727824TUIT136@skct.edu.in','nathisha1551@gmail.com','9791921551'],
  ['NETHRA R','727824TUIT137','727824TUIT137@skct.edu.in','nethrarajagopal6@gmail.com','9698270405'],
  ['NISHANTH K S','727824TUIT138','727824TUIT138@skct.edu.in','nish270906@gmail.com','9043035088'],
  ['NITHIN R','727824TUIT139','727824TUIT139@skct.edu.in','nithinrajagopal1810@gmail.com','8072875046'],
  ['NIVASHINI S','727824TUIT140','727824TUIT140@skct.edu.in','nivashinis82@gmail.com','7904203207'],
  ['NIVEDITA V','727824TUIT141','727824TUIT141@skct.edu.in','niveditanive1310@gmail.com','9043377810'],
  ['PANDI SELVI P','727824TUIT142','727824TUIT142@skct.edu.in','pandiselvips817631@gmail.com','9345519698'],
  ['PONRISHIKUMAR R R','727824TUIT143','727824TUIT143@skct.edu.in','ponrishikumarrr@gmail.com','8056490273'],
  ['PRAKASH V','727824TUIT144','727824TUIT144@skct.edu.in','prakashseervi1503@gmail.com','7845865066'],
  ['PRASANNA P','727824TUIT145','727824TUIT145@skct.edu.in','prasannaa.20078@gmail.com','6379211063'],
  ['PRINCY G','727824TUIT146','727824TUIT146@skct.edu.in','princy9156@gmail.com','7708739156'],
  ['RAGHUL G','727824TUIT147','727824TUIT147@skct.edu.in','raghulg771@gmail.com','7418112219'],
  ['RAGUL G','727824TUIT148','727824TUIT148@skct.edu.in','ragulhari630@gmail.com','6381086885'],
  ['RAJ SURYA R','727824TUIT149','727824TUIT149@skct.edu.in','rajsurya9970@gmail.com','9629546597'],
  ['RAJARAM V','727824TUIT150','727824TUIT150@skct.edu.in','rajaram86105@gmail.com','8015364097'],
  ['RAJSHREE D','727824TUIT151','727824TUIT151@skct.edu.in','rajshree02116@gmail.com','6369706711'],
  ['REDHANI C','727824TUIT152','727824TUIT152@skct.edu.in','chelladurairedhani@gmail.com','9790027509'],
  ['RITHANYA S','727824TUIT153','727824TUIT153@skct.edu.in','rithanyasingaravelan24@gmail.com','9342571539'],
  ['RITHICK P','727824TUIT154','727824TUIT154@skct.edu.in','rithick0807@gmail.com','7358878040'],
  ['ROHINI Y','727824TUIT155','727824TUIT155@skct.edu.in','yogarohini51@gmail.com','9500130504'],
  ['RUTHIN A','727824TUIT156','727824TUIT156@skct.edu.in','ruthinaravinth00@gmail.com','9865241472'],
  ['RUTHRAGURUBARAN J','727824TUIT157','727824TUIT157@skct.edu.in','ruthra1645@gmail.com','9361177187'],
  ['SABARISH N K','727824TUIT158','727824TUIT158@skct.edu.in','sabarish05082006@gmail.com','8778524061'],
  ['SABARIVEL V','727824TUIT159','727824TUIT159@skct.edu.in','sabarivel761@gmail.com','6381070608'],
  ['SADHANA SHRI K','727824TUIT160','727824TUIT160@skct.edu.in','sadhanashri704@gmail.com','7603894503'],
  ['SAHANA N','727824TUIT161','727824TUIT161@skct.edu.in','sahananatarajan77@gmail.com','8015082006'],
];

async function run() {
  const { createMySQLPool } = require('../src/config/database');
  const db = createMySQLPool({
    host: process.env.MYSQL_HOST || 'localhost',
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'darsh0011',
    database: process.env.INSTITUTE_DB || 'skct_database',
  });

  const hash = '$2b$10$FqbXXbZdZVRbBmmhfA8vJOLUDAkfqnOOyKSp7GsylN/VfdQubQSOC';
  const secRes = await db.query("SELECT id, class_id FROM sections WHERE section_name LIKE '%F%' LIMIT 1");
  const sectionId = secRes.rows[0].id;
  const classId = secRes.rows[0].class_id;
  const ayRes = await db.query('SELECT id FROM academic_years LIMIT 1');
  const academicYearId = ayRes.rows[0].id;
  const roleRes = await db.query("SELECT id FROM roles WHERE role_code = 'STUDENT' OR role_name = 'STUDENT' LIMIT 1");
  const roleId = roleRes.rows[0]?.id;

  let added = 0;
  for (const [fullName, regNo, collegeEmail, personalEmail, phone] of STUDENTS_IT_F) {
    const uRes = await db.query('SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1', [collegeEmail]);
    let userId = uRes.rows[0]?.id;
    if (!userId) {
      userId = randomUUID();
      await db.query(
        "INSERT INTO users (id, full_name, email, phone, password_hash, status, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, 'ACTIVE', NOW(), NOW())",
        [userId, fullName, collegeEmail, phone, hash]
      );
    }
    if (roleId) {
      const ur = await db.query('SELECT 1 FROM user_roles WHERE user_id = $1 AND role_id = $2', [userId, roleId]);
      if (ur.rows.length === 0) {
        await db.query('INSERT INTO user_roles (user_id, role_id, assigned_at) VALUES ($1, $2, NOW())', [userId, roleId]);
      }
    }

    const sRes = await db.query('SELECT id FROM students WHERE admission_number = $1 LIMIT 1', [regNo]);
    let studentId = sRes.rows[0]?.id;
    if (!studentId) {
      studentId = randomUUID();
      await db.query(
        "INSERT INTO students (id, user_id, admission_number, first_name, email, phone, status, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', NOW(), NOW())",
        [studentId, userId, regNo, fullName, personalEmail, phone]
      );
    }

    const enRes = await db.query('SELECT id FROM student_enrollments WHERE student_id = $1 AND section_id = $2 LIMIT 1', [studentId, sectionId]);
    if (enRes.rows.length === 0) {
      await db.query(
        "INSERT INTO student_enrollments (id, student_id, class_id, section_id, academic_year_id, roll_number, status, created_at) VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', NOW())",
        [randomUUID(), studentId, classId, sectionId, academicYearId, regNo.slice(-3)]
      );
      added++;
    }
  }

  console.log(`Processed ${STUDENTS_IT_F.length} III IT F students (new enrollments: ${added}).`);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
