
const { Pool } = require('pg');
require('dotenv').config();

const mainPool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.MAIN_DB,
});

// Existing shared template database connection.
// This remains a template connection, not a separate database
// for each institute.
const templatePool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.TEMPLATE_DB,
});

mainPool.on('error', (err) => {
  console.error('Unexpected main database error:', err.message);
});

templatePool.on('error', (err) => {
  console.error('Unexpected template database error:', err.message);
});

module.exports = {
  mainPool,
  templatePool,
};
