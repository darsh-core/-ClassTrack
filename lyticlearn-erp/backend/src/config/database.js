require('dotenv').config();
const { createMySQLPool } = require('./mysqlAdapter');

const mainPool = createMySQLPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'darsh0011',
  database: process.env.MAIN_DB || 'lyticlearn_erp_main',
});

const templatePool = createMySQLPool({
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'darsh0011',
  database: process.env.TEMPLATE_DB || 'school_erp_template',
});

module.exports = {
  mainPool,
  templatePool,
  createMySQLPool,
};
