const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'lyticlearn-erp-dev-jwt-secret-key-2026';

/**
 * Middleware to authenticate JWT token from Authorization header or cookie.
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query && req.query.token) {
    token = req.query.token;
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token required.',
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // Verify token contains required claims
    if (!decoded.id || !decoded.role || !decoded.instituteId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token structure.',
      });
    }

    req.user = {
      id: decoded.id,
      email: decoded.email,
      fullName: decoded.fullName,
      role: decoded.role,
      roleName: decoded.roleName,
      instituteId: decoded.instituteId,
      instituteCode: decoded.instituteCode,
      studentId: decoded.studentId || null,
      teacherId: decoded.teacherId || null,
      isClassTutor: decoded.isClassTutor || false,
      tutoredSectionId: decoded.tutoredSectionId || null,
      parentId: decoded.parentId || null,
      sectionId: decoded.sectionId || null,
      classId: decoded.classId || null,
    };

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Authentication token has expired. Please log in again.',
        expired: true,
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid or corrupted authentication token.',
    });
  }
}

module.exports = {
  authenticate,
  JWT_SECRET,
};
