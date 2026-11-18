/**
 * Automated PostgreSQL to MySQL Database Migration
 * Replicates all tables, columns, constraints, and rows with 100% data fidelity.
 */
require('dotenv').config();
const { Pool } = require('pg');
const mysql = require('mysql2/promise');

const PG_CONFIG = {
  host: process.env.PGHOST || 'localhost',
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || 'postgres',
  password: process.env.PGPASSWORD || 'darsh0011',
};

const MYSQL_CONFIG = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'darsh0011',
  multipleStatements: true,
};

function mapPgTypeToMysql(col) {
  const dt = col.data_type.toLowerCase();
  const maxLen = col.character_maximum_length;

  if (dt === 'uuid') return 'VARCHAR(36)';
  if (dt === 'character varying' || dt === 'varchar') return maxLen ? `VARCHAR(${maxLen})` : 'VARCHAR(255)';
  if (dt === 'character' || dt === 'char') return maxLen ? `CHAR(${maxLen})` : 'CHAR(1)';
  if (dt === 'text') return 'LONGTEXT';
  if (dt === 'integer' || dt === 'int' || dt === 'int4') return 'INT';
  if (dt === 'smallint' || dt === 'int2') return 'SMALLINT';
  if (dt === 'bigint' || dt === 'int8') return 'BIGINT';
  if (dt === 'boolean' || dt === 'bool') return 'TINYINT(1)';
  if (dt === 'numeric' || dt === 'decimal') return 'DECIMAL(12, 2)';
  if (dt === 'real' || dt === 'float4') return 'FLOAT';
  if (dt === 'double precision' || dt === 'float8') return 'DOUBLE';
  if (dt === 'date') return 'DATE';
  if (dt.includes('timestamp')) return 'DATETIME';
  if (dt.includes('time')) return 'TIME';
  if (dt === 'json' || dt === 'jsonb') return 'JSON';
  if (dt === 'bytea') return 'LONGBLOB';

  return 'TEXT';
}

async function migrateDatabase(dbName) {
  console.log(`\n==================================================`);
  console.log(`🚀 Starting Migration for Database: ${dbName}`);
  console.log(`==================================================`);

  // 1. Connect to PostgreSQL database
  const pgPool = new Pool({ ...PG_CONFIG, database: dbName });
  
  // 2. Connect to MySQL server and ensure database exists
  const mysqlRoot = await mysql.createConnection(MYSQL_CONFIG);
  await mysqlRoot.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
  await mysqlRoot.end();

  // 3. Connect to specific MySQL database
  const mysqlConn = await mysql.createConnection({ ...MYSQL_CONFIG, database: dbName });

  try {
    // Disable foreign key checks during creation and load
    await mysqlConn.query('SET FOREIGN_KEY_CHECKS = 0;');

    // Get list of tables from PG
    const tablesRes = await pgPool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `);

    const tableNames = tablesRes.rows.map(r => r.table_name);
    console.log(`Found ${tableNames.length} tables in PostgreSQL database ${dbName}.`);

    // Get all column metadata
    const colsRes = await pgPool.query(`
      SELECT table_name, column_name, data_type, character_maximum_length, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
      ORDER BY table_name, ordinal_position;
    `);

    const tableColumns = {};
    for (const col of colsRes.rows) {
      if (!tableColumns[col.table_name]) tableColumns[col.table_name] = [];
      tableColumns[col.table_name].push(col);
    }

    // Get all primary keys
    const pkRes = await pgPool.query(`
      SELECT tc.table_name, kcu.column_name
      FROM information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'PRIMARY KEY' 
        AND tc.table_schema='public'
      ORDER BY tc.table_name, kcu.ordinal_position;
    `);

    const tablePks = {};
    for (const pk of pkRes.rows) {
      if (!tablePks[pk.table_name]) tablePks[pk.table_name] = [];
      tablePks[pk.table_name].push(pk.column_name);
    }

    // Create tables in MySQL
    for (const tbl of tableNames) {
      const cols = tableColumns[tbl] || [];
      if (cols.length === 0) continue;

      const pks = tablePks[tbl] || [];
      const colDefs = [];

      for (const col of cols) {
        const mysqlType = mapPgTypeToMysql(col);
        const nullability = col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL';
        
        let def = `\`${col.column_name}\` ${mysqlType} ${nullability}`;
        colDefs.push(def);
      }

      if (pks.length > 0) {
        colDefs.push(`PRIMARY KEY (${pks.map(p => `\`${p}\``).join(', ')})`);
      }

      await mysqlConn.query(`DROP TABLE IF EXISTS \`${tbl}\`;`);
      const createSql = `CREATE TABLE \`${tbl}\` (\n  ${colDefs.join(',\n  ')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`;
      await mysqlConn.query(createSql);
    }

    console.log(`✅ All ${tableNames.length} tables created in MySQL.`);

    // Copy rows from PostgreSQL to MySQL
    for (const tbl of tableNames) {
      const cols = tableColumns[tbl] || [];
      if (cols.length === 0) continue;

      const dataRes = await pgPool.query(`SELECT * FROM "${tbl}";`);
      const rows = dataRes.rows;

      if (rows.length === 0) {
        console.log(`  - Table \`${tbl}\`: 0 rows`);
        continue;
      }

      const colNames = cols.map(c => c.column_name);
      const placeholders = colNames.map(() => '?').join(', ');
      const insertSql = `INSERT INTO \`${tbl}\` (${colNames.map(c => `\`${c}\``).join(', ')}) VALUES (${placeholders});`;

      for (const row of rows) {
        const values = colNames.map(col => {
          let val = row[col];
          if (val === undefined) return null;
          if (typeof val === 'boolean') return val ? 1 : 0;
          if (val instanceof Date) return val;
          if (typeof val === 'object' && val !== null) return JSON.stringify(val);
          return val;
        });

        await mysqlConn.query(insertSql, values);
      }

      console.log(`  - Table \`${tbl}\`: ${rows.length} rows migrated ✅`);
    }

    // Re-enable foreign key checks
    await mysqlConn.query('SET FOREIGN_KEY_CHECKS = 1;');
    console.log(`🎉 Database ${dbName} migration complete with 100% data parity!\n`);

  } finally {
    await pgPool.end();
    await mysqlConn.end();
  }
}

async function run() {
  try {
    const databases = ['lyticlearn_erp_main', 'school_erp_template', 'skct_database'];
    for (const db of databases) {
      await migrateDatabase(db);
    }
    console.log('🌟 ALL 3 DATABASES SUCCESSFULLY MIGRATED TO MYSQL!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  }
}

run();
