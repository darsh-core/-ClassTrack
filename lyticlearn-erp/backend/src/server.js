
require('dotenv').config();

const app = require('./app');
const { mainPool, templatePool } = require('./config/database');

const PORT = Number(process.env.PORT || 5001);
const INSTITUTE_ID = process.env.INSTITUTE_ID;

async function startServer() {
  try {
    // 1. Check that the required configuration exists.
    if (!INSTITUTE_ID) {
      throw new Error('INSTITUTE_ID is missing from your .env file.');
    }

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(INSTITUTE_ID)) {
      throw new Error('INSTITUTE_ID must be a valid UUID.');
    }

    // 2. Check both PostgreSQL connections.
    await mainPool.query('SELECT 1');
    await templatePool.query('SELECT 1');

    // 3. Verify the institute exists and is active.
    const instituteResult = await mainPool.query(
      `SELECT id, institute_code, institute_name, status
       FROM institutes
       WHERE id = $1`,
      [INSTITUTE_ID]
    );

    if (instituteResult.rows.length === 0) {
      throw new Error('Institute ID was not found in the institutes table.');
    }

    const institute = instituteResult.rows[0];

    if (institute.status !== 'ACTIVE') {
      throw new Error(
        `Institute ${institute.institute_code} is not active.`
      );
    }

    // 4. Look up this institute's database mapping.
    const mappingResult = await mainPool.query(
      `SELECT database_key, schema_version, status
       FROM database_registry
       WHERE institute_id = $1`,
      [INSTITUTE_ID]
    );

    if (mappingResult.rows.length === 0) {
      throw new Error('No database mapping exists for this institute.');
    }

    const mapping = mappingResult.rows[0];

    if (mapping.status !== 'READY') {
      throw new Error('The institute database mapping is not READY.');
    }

    // 5. Allow configured template database and skct_database
    const allowedDatabases = new Set([
      process.env.TEMPLATE_DB || 'school_erp_template',
      'skct_database',
    ]);
    if (!allowedDatabases.has(mapping.database_key)) {
      throw new Error(
        `The mapped database '${mapping.database_key}' is not in the allowlist.`
      );
    }

    console.log('Institute verified successfully.');
    console.log(`Institute code: ${institute.institute_code}`);
    console.log(`Institute name: ${institute.institute_name}`);
    console.log(`Institute ID: ${institute.id}`);
    console.log(`Mapped database: ${mapping.database_key}`);

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`LyticLearn ERP API running on 0.0.0.0:${PORT}`);
      console.log('MySQL databases connected successfully.');
    });
  } catch (error) {
    console.error('Could not start the server:', error.message);

    await Promise.allSettled([
      mainPool.end(),
      templatePool.end(),
    ]);

    process.exitCode = 1;
  }
}

startServer();
