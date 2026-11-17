/**
 * Institute Database Resolution Service
 * Handles multi-tenant institute database resolution, validation, and pool retrieval.
 */

const { Pool } = require('pg');
const { mainPool, templatePool } = require('../config/database');

// Server-controlled database allowlist
const ALLOWED_DATABASES = new Set([
  process.env.TEMPLATE_DB || 'school_erp_template',
  'skct_database',
]);

// Controlled pool cache for per-institute pools
const poolCache = new Map();

/**
 * Validates that an institute exists and is active in the main database.
 * @param {string} instituteId - UUID of the institute
 * @returns {Promise<Object>} Institute record
 */
async function validateInstitute(instituteId) {
  if (!instituteId) {
    throw new Error('Institute ID is required.');
  }

  const query = `
    SELECT id, institute_code, institute_name, email, phone, status
    FROM institutes
    WHERE id = $1
  `;
  const result = await mainPool.query(query, [instituteId]);

  if (result.rows.length === 0) {
    const error = new Error('Institute not found in main database.');
    error.statusCode = 404;
    throw error;
  }

  const institute = result.rows[0];
  if (institute.status !== 'ACTIVE') {
    const error = new Error(`Institute ${institute.institute_code} is not active (status: ${institute.status}).`);
    error.statusCode = 403;
    throw error;
  }

  return institute;
}

/**
 * Retrieves and validates the database mapping for an institute.
 * @param {string} instituteId - UUID of the institute
 * @returns {Promise<Object>} Database registry entry
 */
async function getDatabaseMapping(instituteId) {
  const query = `
    SELECT id, institute_id, database_key, secret_reference, schema_version, status, institute_code
    FROM database_registry
    WHERE institute_id = $1
  `;
  const result = await mainPool.query(query, [instituteId]);

  if (result.rows.length === 0) {
    const error = new Error('No database registry mapping found for this institute.');
    error.statusCode = 404;
    throw error;
  }

  const mapping = result.rows[0];
  if (mapping.status !== 'READY') {
    const error = new Error(`Database mapping is not ready (status: ${mapping.status}).`);
    error.statusCode = 503;
    throw error;
  }

  return mapping;
}

/**
 * Resolves the PostgreSQL pool for a validated institute.
 * Never accepts database names directly from frontend requests.
 * @param {string} [instituteId] - Optional institute UUID, defaults to process.env.INSTITUTE_ID
 * @returns {Promise<{ pool: Pool, institute: Object, mapping: Object }>}
 */
async function getInstituteContext(instituteId = process.env.INSTITUTE_ID) {
  if (!instituteId) {
    throw new Error('INSTITUTE_ID is not configured on the server.');
  }

  const institute = await validateInstitute(instituteId);
  const mapping = await getDatabaseMapping(instituteId);

  // Validate database_key against server-controlled allowlist
  if (!ALLOWED_DATABASES.has(mapping.database_key)) {
    const error = new Error('The mapped database is not in the server database allowlist.');
    error.statusCode = 403;
    throw error;
  }

  // Milestone 1: If mapping matches TEMPLATE_DB, return templatePool
  if (mapping.database_key === process.env.TEMPLATE_DB) {
    // Verify template connection is reachable
    await templatePool.query('SELECT 1');
    return {
      pool: templatePool,
      institute,
      mapping,
    };
  }

  // Dynamic pool allocation with cache for provisioned independent school databases
  if (poolCache.has(mapping.database_key)) {
    const cachedPool = poolCache.get(mapping.database_key);
    await cachedPool.query('SELECT 1');
    return {
      pool: cachedPool,
      institute,
      mapping,
    };
  }

  // Create new pool for allowed dynamic database
  const newPool = new Pool({
    host: process.env.PGHOST,
    port: Number(process.env.PGPORT || 5432),
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: mapping.database_key,
  });

  newPool.on('error', (err) => {
    console.error(`Unexpected error on pool for database ${mapping.database_key}:`, err.message);
  });

  await newPool.query('SELECT 1');
  poolCache.set(mapping.database_key, newPool);

  return {
    pool: newPool,
    institute,
    mapping,
  };
}

/**
 * Returns just the PostgreSQL pool for the given institute.
 * @param {string} [instituteId]
 * @returns {Promise<Pool>}
 */
async function getSchoolPool(instituteId) {
  const context = await getInstituteContext(instituteId);
  return context.pool;
}

/**
 * Clean up all cached pools.
 */
async function closeAllPools() {
  const closePromises = [];
  for (const [key, pool] of poolCache.entries()) {
    closePromises.push(pool.end().catch((err) => console.error(`Error closing pool ${key}:`, err.message)));
  }
  await Promise.allSettled(closePromises);
  poolCache.clear();
}

/**
 * Resolves the PostgreSQL pool for an institute by its code (e.g. SKCT26, VIVIDARSH001).
 * @param {string} [instituteCode]
 * @returns {Promise<{ pool: Pool, institute: Object, mapping: Object }>}
 */
async function getInstituteContextByCode(instituteCode) {
  if (!instituteCode || !instituteCode.trim()) {
    return getInstituteContext(process.env.INSTITUTE_ID);
  }

  const query = `
    SELECT id, institute_code, institute_name, email, phone, status
    FROM institutes
    WHERE UPPER(institute_code) = UPPER($1)
  `;
  const result = await mainPool.query(query, [instituteCode.trim()]);

  if (result.rows.length === 0) {
    const error = new Error(`Institute with code '${instituteCode}' was not found.`);
    error.statusCode = 404;
    throw error;
  }

  const institute = result.rows[0];
  return getInstituteContext(institute.id);
}

module.exports = {
  validateInstitute,
  getDatabaseMapping,
  getInstituteContext,
  getInstituteContextByCode,
  getSchoolPool,
  closeAllPools,
  ALLOWED_DATABASES,
};
