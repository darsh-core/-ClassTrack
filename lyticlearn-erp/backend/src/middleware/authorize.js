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

    if (allowed.length > 0 && !allowed.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access requires one of [${allowed.join(', ')}]. Your role is ${req.user.role}.`,
      });
    }

    next();
  };
}

module.exports = { authorize };
