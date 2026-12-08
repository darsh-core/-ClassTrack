const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { getInstituteContext, getInstituteContextByCode } = require('../services/instituteDatabaseService');
const { JWT_SECRET } = require('../middleware/authenticate');
const { getAppConfig } = require('../config/appConfig');

/**
 * Handle user login
 */
async function login(req, res, next) {
  try {
    const { email, password, instituteCode } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    let targetCode = instituteCode;
    let normalizedEmail = email.trim().toLowerCase();

    // If student entered just register number e.g. 727824tuit001
    if (!normalizedEmail.includes('@') && (normalizedEmail.startsWith('727824') || normalizedEmail.startsWith('727825'))) {
      normalizedEmail = `${normalizedEmail}@skct.edu.in`;
    }

    // Auto-detect SKCT from email domain
    if (normalizedEmail.endsWith('@skct.edu.in')) {
      targetCode = 'SKCT26';
    }

    // Resolve tenant database and institute context dynamically
    const context = await getInstituteContextByCode(targetCode);
    const { pool, institute } = context;

    // Query user and primary assigned role
    const userQuery = `
      SELECT u.id, u.full_name, u.email, u.password_hash, u.phone, u.status,
             r.id AS role_id, r.role_code, r.role_name
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE LOWER(u.email) = $1
      LIMIT 1
    `;
    const userResult = await pool.query(userQuery, [normalizedEmail]);

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const user = userResult.rows[0];

    if (user.status !== 'ACTIVE') {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Contact school administration.',
      });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Update last_login_at
    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

    // Check additional entity mappings for specific roles
    let teacherProfile = null;
    let parentProfile = null;
    let studentProfile = null;
    let childrenList = [];

    if (user.role_code === 'TEACHER' || user.role_code === 'HOD') {
      const tRes = await pool.query(
        'SELECT id, employee_number, department FROM teachers WHERE user_id = $1',
        [user.id]
      );
      if (tRes.rows.length > 0) {
        teacherProfile = tRes.rows[0];
        // Check if teacher is a class tutor
        const tutorRes = await pool.query(`
          SELECT s.id AS section_id, s.section_name, c.id AS class_id, c.class_name
          FROM sections s
          JOIN classes c ON s.class_id = c.id
          WHERE s.class_teacher_id = $1 OR s.co_class_teacher_id = $1
          LIMIT 1
        `, [teacherProfile.id]);
        if (tutorRes.rows.length > 0) {
          teacherProfile.isClassTutor = true;
          teacherProfile.tutoredSection = tutorRes.rows[0];
          teacherProfile.tutoredSectionId = tutorRes.rows[0].section_id;
        } else {
          teacherProfile.isClassTutor = false;
          teacherProfile.tutoredSection = null;
          teacherProfile.tutoredSectionId = null;
        }
      }
    } else if (user.role_code === 'STUDENT') {
      const sRes = await pool.query(`
        SELECT s.*,
               se.id AS enrollment_id, se.roll_number,
               c.id AS class_id, c.class_name,
               sec.id AS section_id, sec.section_name,
               ay.id AS academic_year_id, ay.name AS academic_year_name,
               CASE
                 WHEN tu.full_name IS NOT NULL AND tu2.full_name IS NOT NULL THEN CONCAT(tu.full_name, ' & ', tu2.full_name)
                 ELSE COALESCE(tu.full_name, tu2.full_name)
               END AS class_teacher,
               tu.email AS class_teacher_email
        FROM students s
        LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
        LEFT JOIN classes c ON se.class_id = c.id
        LEFT JOIN sections sec ON se.section_id = sec.id
        LEFT JOIN academic_years ay ON se.academic_year_id = ay.id
        LEFT JOIN teachers t ON sec.class_teacher_id = t.id
        LEFT JOIN users tu ON t.user_id = tu.id
        LEFT JOIN teachers t2 ON sec.co_class_teacher_id = t2.id
        LEFT JOIN users tu2 ON t2.user_id = tu2.id
        WHERE s.user_id = $1 OR LOWER(s.admission_number) = LOWER(SPLIT_PART($2, '@', 1))
        LIMIT 1
      `, [user.id, user.email]);
      if (sRes.rows.length > 0) {
        studentProfile = sRes.rows[0];
      }
    } else if (user.role_code === 'PARENT') {
      const pRes = await pool.query(
        'SELECT id, relationship FROM parents WHERE user_id = $1',
        [user.id]
      );
      if (pRes.rows.length > 0) {
        parentProfile = pRes.rows[0];
        const kidsRes = await pool.query(`
          SELECT s.*, ps.relationship, ps.is_primary_guardian,
                 se.roll_number,
                 c.class_name,
                 sec.section_name,
                 ay.name AS academic_year,
                 CASE
                   WHEN tu.full_name IS NOT NULL AND tu2.full_name IS NOT NULL THEN CONCAT(tu.full_name, ' & ', tu2.full_name)
                   ELSE COALESCE(tu.full_name, tu2.full_name)
                 END AS class_teacher
          FROM students s
          JOIN parent_students ps ON s.id = ps.student_id
          LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
          LEFT JOIN classes c ON se.class_id = c.id
          LEFT JOIN sections sec ON se.section_id = sec.id
          LEFT JOIN academic_years ay ON se.academic_year_id = ay.id
          LEFT JOIN teachers t ON sec.class_teacher_id = t.id
          LEFT JOIN users tu ON t.user_id = tu.id
          LEFT JOIN teachers t2 ON sec.co_class_teacher_id = t2.id
          LEFT JOIN users tu2 ON t2.user_id = tu2.id
          WHERE ps.parent_id = $1
        `, [parentProfile.id]);
        childrenList = kidsRes.rows;
      }
    }

    const payload = {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role_code || 'GUEST',
      roleName: user.role_name || 'Guest',
      instituteId: institute.id,
      instituteCode: institute.institute_code,
      instituteName: institute.institute_name,
      teacherId: teacherProfile ? teacherProfile.id : null,
      isClassTutor: teacherProfile ? teacherProfile.isClassTutor : false,
      tutoredSectionId: teacherProfile ? teacherProfile.tutoredSectionId : null,
      parentId: parentProfile ? parentProfile.id : null,
      studentId: studentProfile ? studentProfile.id : null,
      sectionId: studentProfile ? studentProfile.section_id : null,
      classId: studentProfile ? studentProfile.class_id : null,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      appConfig: getAppConfig(),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        phone: user.phone,
        role: user.role_code,
        roleName: user.role_name,
        institute: {
          id: institute.id,
          code: institute.institute_code,
          name: institute.institute_name,
        },
        teacher: teacherProfile,
        parent: parentProfile,
        student: studentProfile,
        children: childrenList,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handle user logout
 */
async function logout(req, res) {
  return res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

/**
 * Get current authenticated user profile
 */
async function me(req, res, next) {
  try {
    const { id } = req.user;
    const context = await getInstituteContext(req.user.instituteId);
    const { pool, institute } = context;

    const query = `
      SELECT u.id, u.full_name, u.email, u.phone, u.status, u.created_at, u.last_login_at,
             r.role_code, r.role_name
      FROM users u
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      WHERE u.id = $1
    `;
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User profile not found.',
      });
    }

    const user = result.rows[0];

    // Extra role-specific information
    let extra = {};
    if (user.role_code === 'TEACHER' || user.role_code === 'HOD') {
      const tRes = await pool.query('SELECT * FROM teachers WHERE user_id = $1', [user.id]);
      if (tRes.rows.length > 0) {
        extra.teacher = tRes.rows[0];
        const tutorRes = await pool.query(`
          SELECT s.id AS section_id, s.section_name, c.id AS class_id, c.class_name
          FROM sections s
          JOIN classes c ON s.class_id = c.id
          WHERE s.class_teacher_id = $1 OR s.co_class_teacher_id = $1
          LIMIT 1
        `, [extra.teacher.id]);
        if (tutorRes.rows.length > 0) {
          extra.teacher.isClassTutor = true;
          extra.teacher.tutoredSection = tutorRes.rows[0];
          extra.teacher.tutoredSectionId = tutorRes.rows[0].section_id;
        } else {
          extra.teacher.isClassTutor = false;
          extra.teacher.tutoredSection = null;
          extra.teacher.tutoredSectionId = null;
        }
      }
    } else if (user.role_code === 'STUDENT') {
      const sRes = await pool.query(`
        SELECT s.*,
               se.id AS enrollment_id, se.roll_number,
               c.id AS class_id, c.class_name,
               sec.id AS section_id, sec.section_name,
               ay.id AS academic_year_id, ay.name AS academic_year_name,
               CASE
                 WHEN tu.full_name IS NOT NULL AND tu2.full_name IS NOT NULL THEN CONCAT(tu.full_name, ' & ', tu2.full_name)
                 ELSE COALESCE(tu.full_name, tu2.full_name)
               END AS class_teacher,
               tu.email AS class_teacher_email
        FROM students s
        LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
        LEFT JOIN classes c ON se.class_id = c.id
        LEFT JOIN sections sec ON se.section_id = sec.id
        LEFT JOIN academic_years ay ON se.academic_year_id = ay.id
        LEFT JOIN teachers t ON sec.class_teacher_id = t.id
        LEFT JOIN users tu ON t.user_id = tu.id
        LEFT JOIN teachers t2 ON sec.co_class_teacher_id = t2.id
        LEFT JOIN users tu2 ON t2.user_id = tu2.id
        WHERE s.user_id = $1 OR LOWER(s.admission_number) = LOWER(SPLIT_PART($2, '@', 1))
        LIMIT 1
      `, [user.id, user.email]);
      if (sRes.rows.length > 0) {
        extra.student = sRes.rows[0];
      }
    } else if (user.role_code === 'PARENT') {
      const pRes = await pool.query('SELECT * FROM parents WHERE user_id = $1', [user.id]);
      if (pRes.rows.length > 0) {
        extra.parent = pRes.rows[0];
        // Fetch linked students
        const kidsRes = await pool.query(`
          SELECT s.*, ps.relationship, ps.is_primary_guardian,
                 se.roll_number,
                 c.class_name,
                 sec.section_name,
                 ay.name AS academic_year,
                 CASE
                   WHEN tu.full_name IS NOT NULL AND tu2.full_name IS NOT NULL THEN CONCAT(tu.full_name, ' & ', tu2.full_name)
                   ELSE COALESCE(tu.full_name, tu2.full_name)
                 END AS class_teacher
          FROM students s
          JOIN parent_students ps ON s.id = ps.student_id
          LEFT JOIN student_enrollments se ON s.id = se.student_id AND se.status = 'ACTIVE'
          LEFT JOIN classes c ON se.class_id = c.id
          LEFT JOIN sections sec ON se.section_id = sec.id
          LEFT JOIN academic_years ay ON se.academic_year_id = ay.id
          LEFT JOIN teachers t ON sec.class_teacher_id = t.id
          LEFT JOIN users tu ON t.user_id = tu.id
          LEFT JOIN teachers t2 ON sec.co_class_teacher_id = t2.id
          LEFT JOIN users tu2 ON t2.user_id = tu2.id
          WHERE ps.parent_id = $1
        `, [extra.parent.id]);
        extra.children = kidsRes.rows;
      }
    }

    return res.json({
      success: true,
      appConfig: getAppConfig(),
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        phone: user.phone,
        status: user.status,
        role: user.role_code,
        roleName: user.role_name,
        institute: {
          id: institute.id,
          code: institute.institute_code,
          name: institute.institute_name,
        },
        ...extra,
      },
    });
  } catch (error) {
    next(error);
  }
}

const otpStore = new Map();

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email address is required.' });
    }
    const { sendPasswordResetOtp } = require('../services/mailService');
    const { createMySQLPool } = require('../config/database');
    const db = createMySQLPool({
      host: process.env.MYSQL_HOST || 'localhost',
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || 'darsh0011',
      database: process.env.INSTITUTE_DB || 'skct_database',
    });

    const userRes = await db.query(
      'SELECT id, full_name, email FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
      [email.trim()]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'No account found with this email address.' });
    }

    const user = userRes.rows[0];
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    otpStore.set(email.trim().toLowerCase(), {
      otp,
      userId: user.id,
      expiresAt: Date.now() + 10 * 60 * 1000,
    });

    await sendPasswordResetOtp({ to: user.email, otp, fullName: user.full_name });
    return res.json({ success: true, message: 'Verification code sent to your email.' });
  } catch (error) {
    next(error);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'Email, OTP, and new password are required.' });
    }
    const entry = otpStore.get(email.trim().toLowerCase());
    if (!entry || entry.otp !== String(otp).trim() || Date.now() > entry.expiresAt) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    const bcrypt = require('bcrypt');
    const hash = await bcrypt.hash(newPassword, 10);
    const { createMySQLPool } = require('../config/database');
    const db = createMySQLPool({
      host: process.env.MYSQL_HOST || 'localhost',
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || 'darsh0011',
      database: process.env.INSTITUTE_DB || 'skct_database',
    });

    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, entry.userId]);
    otpStore.delete(email.trim().toLowerCase());
    return res.json({ success: true, message: 'Password reset successfully. You can now sign in.' });
  } catch (error) {
    next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current password and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }

    const userId = req.user.id;
    const userRes = await req.db.query('SELECT id, password_hash FROM users WHERE id = $1', [userId]);
    if (!userRes.rows || userRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const bcrypt = require('bcrypt');
    const isMatch = await bcrypt.compare(currentPassword, userRes.rows[0].password_hash);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await req.db.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, userId]);

    return res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  login,
  logout,
  me,
  forgotPassword,
  resetPassword,
  changePassword,
};
