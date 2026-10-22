const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { getInstituteContext } = require('../services/instituteDatabaseService');
const { JWT_SECRET } = require('../middleware/authenticate');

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

    // Resolve tenant database and institute context
    const context = await getInstituteContext(process.env.INSTITUTE_ID);
    const { pool, institute } = context;

    // If client supplied instituteCode, verify it matches the resolved institute
    if (instituteCode && instituteCode.trim().toUpperCase() !== institute.institute_code.toUpperCase()) {
      return res.status(401).json({
        success: false,
        message: 'Invalid institute code.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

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

    if (user.role_code === 'TEACHER') {
      const tRes = await pool.query(
        'SELECT id, employee_number, department FROM teachers WHERE user_id = $1',
        [user.id]
      );
      if (tRes.rows.length > 0) {
        teacherProfile = tRes.rows[0];
      }
    } else if (user.role_code === 'PARENT') {
      const pRes = await pool.query(
        'SELECT id, relationship FROM parents WHERE user_id = $1',
        [user.id]
      );
      if (pRes.rows.length > 0) {
        parentProfile = pRes.rows[0];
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
      parentId: parentProfile ? parentProfile.id : null,
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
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
    if (user.role_code === 'TEACHER') {
      const tRes = await pool.query('SELECT * FROM teachers WHERE user_id = $1', [user.id]);
      if (tRes.rows.length > 0) extra.teacher = tRes.rows[0];
    } else if (user.role_code === 'PARENT') {
      const pRes = await pool.query('SELECT * FROM parents WHERE user_id = $1', [user.id]);
      if (pRes.rows.length > 0) {
        extra.parent = pRes.rows[0];
        // Fetch linked students
        const kidsRes = await pool.query(`
          SELECT s.*, ps.relationship, ps.is_primary_guardian
          FROM students s
          JOIN parent_students ps ON s.id = ps.student_id
          WHERE ps.parent_id = $1
        `, [extra.parent.id]);
        extra.children = kidsRes.rows;
      }
    }

    return res.json({
      success: true,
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

module.exports = {
  login,
  logout,
  me,
};
