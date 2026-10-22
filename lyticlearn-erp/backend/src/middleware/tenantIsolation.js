const { getInstituteContext } = require('../services/instituteDatabaseService');

/**
 * Tenant Isolation Middleware
 * Resolves the school database pool for the authenticated user's institute
 * and prevents cross-tenant access.
 */
async function enforceTenantIsolation(req, res, next) {
  try {
    const userInstituteId = req.user?.instituteId || process.env.INSTITUTE_ID;

    if (!userInstituteId) {
      return res.status(400).json({
        success: false,
        message: 'No institute context available.',
      });
    }

    // Check if client supplied an institute ID in headers/body/params and ensure it matches
    const claimedInstituteId = req.headers['x-institute-id'] || req.body?.instituteId || req.params?.instituteId;
    if (claimedInstituteId && claimedInstituteId !== userInstituteId) {
      return res.status(403).json({
        success: false,
        message: 'Tenant violation: You cannot access or modify another institute\'s data.',
      });
    }

    // Resolve tenant database context
    const context = await getInstituteContext(userInstituteId);
    req.tenant = {
      institute: context.institute,
      mapping: context.mapping,
    };
    req.db = context.pool;

    next();
  } catch (err) {
    console.error('Tenant isolation failure:', err.message);
    const statusCode = err.statusCode || 500;
    return res.status(statusCode).json({
      success: false,
      message: 'Unable to resolve institute database connection.',
    });
  }
}

module.exports = { enforceTenantIsolation };
