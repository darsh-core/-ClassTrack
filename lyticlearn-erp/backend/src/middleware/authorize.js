/**
 * Role-Based Access Control (RBAC) Middleware
 * Restricts route access to specified roles.
 * @param {string|string[]} roles - Single role or array of allowed roles
 */
function authorize(roles = []) {
  const allowed = Array.isArray(roles) ? roles : [roles];

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before authorization.',
      });
    }

    const userRole = req.user.role;
    const isAllowed =
      allowed.length === 0 ||
      allowed.includes(userRole) ||
      (userRole === 'HOD' &&
        (allowed.includes('PRINCIPAL') ||
         allowed.includes('SCHOOL_ADMIN') ||
         allowed.includes('TEACHER')));

    if (!isAllowed) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access requires one of [${allowed.join(', ')}]. Your role is ${userRole}.`,
      });
    }

    next();
  };
}

module.exports = { authorize };
