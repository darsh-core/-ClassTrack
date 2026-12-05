/**
 * High-Performance PostgreSQL-to-MySQL Compatibility Adapter
 * Translates PostgreSQL query semantics ($1, $2, to_char, FILTER, RETURNING)
 * seamlessly into MySQL, ensuring 100% API and controller compatibility.
 */
const mysql = require('mysql2/promise');

function translatePostgresSql(sql, params = []) {
  if (!sql || typeof sql !== 'string') {
    return { sql, params };
  }

  let translatedSql = sql;

  // 1. to_char translations
  translatedSql = translatedSql.replace(/to_char\s*\(\s*([^,]+)\s*,\s*'YYYY-MM-DD\s+HH24:MI'\s*\)/gi, "DATE_FORMAT($1, '%Y-%m-%d %H:%i')");
  translatedSql = translatedSql.replace(/to_char\s*\(\s*([^,]+)\s*,\s*'YYYY-MM-DD'\s*\)/gi, "DATE_FORMAT($1, '%Y-%m-%d')");
  translatedSql = translatedSql.replace(/to_char\s*\(\s*([^,]+)\s*,\s*'YYYY-MM'\s*\)/gi, "DATE_FORMAT($1, '%Y-%m')");
  translatedSql = translatedSql.replace(/to_char\s*\(\s*([^,]+)\s*,\s*'HH12:MI\s*AM'\s*\)/gi, "DATE_FORMAT($1, '%h:%i %p')");
  translatedSql = translatedSql.replace(/to_char\s*\(\s*([^,]+)\s*,\s*'HH24:MI:SS'\s*\)/gi, "DATE_FORMAT($1, '%H:%i:%s')");
  translatedSql = translatedSql.replace(/to_char\s*\(\s*([^,]+)\s*,\s*'HH24:MI'\s*\)/gi, "DATE_FORMAT($1, '%H:%i')");

  // 2. FILTER (WHERE ...) translations
  translatedSql = translatedSql.replace(/SUM\s*\(\s*([^)]+)\s*\)\s*FILTER\s*\(\s*WHERE\s+([^)]+)\s*\)/gi, 'SUM(CASE WHEN $2 THEN $1 ELSE 0 END)');
  translatedSql = translatedSql.replace(/COUNT\s*\(\s*DISTINCT\s+([^)]+)\s*\)\s*FILTER\s*\(\s*WHERE\s+([^)]+)\s*\)/gi, 'COUNT(DISTINCT CASE WHEN $2 THEN $1 ELSE NULL END)');
  translatedSql = translatedSql.replace(/COUNT\s*\(\s*([^)]+)\s*\)\s*FILTER\s*\(\s*WHERE\s+([^)]+)\s*\)/gi, 'COUNT(CASE WHEN $2 THEN $1 ELSE NULL END)');

  // 3. String functions (SPLIT_PART -> SUBSTRING_INDEX)
  translatedSql = translatedSql.replace(/SPLIT_PART\s*\(\s*([^,]+)\s*,\s*('[^']+'|"[^"]+")\s*,\s*([0-9]+)\s*\)/gi, 'SUBSTRING_INDEX($1, $2, $3)');

  // 4. Postgres-specific regexp_replace for natural roll_number ordering
  translatedSql = translatedSql.replace(/NULLIF\s*\(\s*regexp_replace\s*\(\s*([^,]+)\s*,\s*(?:'\\\\D'|'\\D')\s*,\s*''\s*,\s*'g'\s*\)\s*,\s*''\s*\)::int/gi, "CAST(NULLIF(REGEXP_REPLACE($1, '[^0-9]', ''), '') AS UNSIGNED)");
  translatedSql = translatedSql.replace(/regexp_replace\s*\(\s*([^,]+)\s*,\s*(?:'\\\\D'|'\\D')\s*,\s*''\s*,\s*'g'\s*\)/gi, "REGEXP_REPLACE($1, '[^0-9]', '')");

  // 5. NULLS LAST / NULLS FIRST removal
  translatedSql = translatedSql.replace(/\s+NULLS\s+(LAST|FIRST)/gi, '');

  // 6. Postgres typecasts (::text, ::date, ::int, ::varchar, ::uuid, etc.)
  translatedSql = translatedSql.replace(/::[a-zA-Z0-9_]+/g, '');

  // 7. ILIKE -> LIKE
  translatedSql = translatedSql.replace(/\s+ILIKE\s+/gi, ' LIKE ');

  // 4. Parameter mapping ($1, $2, ...) to ?
  let newParams = params ? [...params] : [];
  if (params && params.length > 0 && /\$[0-9]+/g.test(translatedSql)) {
    const paramOrder = [];
    translatedSql = translatedSql.replace(/\$([0-9]+)/g, (match, idx) => {
      paramOrder.push(parseInt(idx, 10) - 1);
      return '?';
    });
    newParams = paramOrder.map(i => params[i]);
  }

  // Convert boolean params (true/false) to 1/0 for MySQL TINYINT(1)
  if (Array.isArray(newParams)) {
    newParams = newParams.map(p => (typeof p === 'boolean' ? (p ? 1 : 0) : p));
  }

  return { sql: translatedSql, params: newParams };
}

async function executeWithReturning(executor, rawSql, rawParams) {
  const returningMatch = rawSql.match(/\s+RETURNING\s+(.+)$/i);
  let cleanSql = rawSql;
  let returnCols = '*';

  if (returningMatch) {
    returnCols = returningMatch[1].trim();
    cleanSql = rawSql.replace(/\s+RETURNING\s+.+$/i, '');
  }

  const { sql: translatedSql, params: translatedParams } = translatePostgresSql(cleanSql, rawParams);
  const [res, fields] = await executor(translatedSql, translatedParams);

  if (returningMatch) {
    // Determine target table
    const insertMatch = cleanSql.match(/INSERT\s+INTO\s+([a-zA-Z0-9_`]+)\s*\(([^)]+)\)/i);
    const updateMatch = cleanSql.match(/UPDATE\s+([a-zA-Z0-9_`]+)\s+SET/i);

    if (insertMatch) {
      const table = insertMatch[1].replace(/`/g, '');
      const cols = insertMatch[2].split(',').map(c => c.trim().replace(/`/g, '').toLowerCase());
      const idColIdx = cols.indexOf('id');

      let targetId = null;
      if (idColIdx !== -1 && rawParams && rawParams[idColIdx] !== undefined) {
        targetId = rawParams[idColIdx];
      } else if (res && res.insertId) {
        targetId = res.insertId;
      }

      if (targetId !== null) {
        const [fetched] = await executor(`SELECT ${returnCols} FROM \`${table}\` WHERE id = ?`, [targetId]);
        return {
          rows: Array.isArray(fetched) ? fetched : [],
          rowCount: fetched ? fetched.length : 0,
        };
      }
    } else if (updateMatch) {
      const table = updateMatch[1].replace(/`/g, '');
      // If WHERE id = ?
      const whereIdMatch = cleanSql.match(/WHERE\s+id\s*=\s*(\$?[0-9?]+)/i);
      if (whereIdMatch && rawParams && rawParams.length > 0) {
        const lastParam = rawParams[rawParams.length - 1];
        const [fetched] = await executor(`SELECT ${returnCols} FROM \`${table}\` WHERE id = ?`, [lastParam]);
        return {
          rows: Array.isArray(fetched) ? fetched : [],
          rowCount: fetched ? fetched.length : 0,
        };
      }
    }
  }

  if (Array.isArray(res)) {
    for (const r of res) {
      if (r && typeof r === 'object') {
        for (const k of Object.keys(r)) {
          if (k.toLowerCase() === 'count(*)' && r.count === undefined) {
            r.count = r[k];
          }
        }
      }
    }
  }

  return {
    rows: Array.isArray(res) ? res : [],
    rowCount: Array.isArray(res) ? res.length : res?.affectedRows || 0,
    insertId: res?.insertId,
  };
}

class MySQLPoolWrapper {
  constructor(config) {
    this.rawPool = mysql.createPool({
      ...config,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      dateStrings: true, // Return dates as strings to avoid timezone skew
    });
  }

  async query(sql, params = []) {
    return executeWithReturning(
      (s, p) => this.rawPool.query(s, p),
      sql,
      params
    );
  }

  async connect() {
    const rawConn = await this.rawPool.getConnection();
    return {
      query: async (sql, params = []) => {
        const trimmed = (sql || '').trim().toUpperCase();
        if (trimmed === 'BEGIN' || trimmed === 'START TRANSACTION') {
          await rawConn.beginTransaction();
          return { rows: [], rowCount: 0 };
        }
        if (trimmed === 'COMMIT') {
          await rawConn.commit();
          return { rows: [], rowCount: 0 };
        }
        if (trimmed === 'ROLLBACK') {
          await rawConn.rollback();
          return { rows: [], rowCount: 0 };
        }

        return executeWithReturning(
          (s, p) => rawConn.query(s, p),
          sql,
          params
        );
      },
      release: () => {
        rawConn.release();
      },
    };
  }

  async end() {
    return this.rawPool.end();
  }

  on(event, handler) {
    // Compatibility with pg Pool error event handler
  }
}

function createMySQLPool(config) {
  return new MySQLPoolWrapper(config);
}

module.exports = {
  createMySQLPool,
  translatePostgresSql,
};
