/**
 * Fee Controller
 * Manages fee structures, student invoices, invoice items, and payments with transactions.
 */

async function getFeeStructures(req, res, next) {
  try {
    const { academicYearId, classId } = req.query;

    let query = `
      SELECT fs.*, c.class_name, ay.name AS academic_year_name
      FROM fee_structures fs
      JOIN classes c ON fs.class_id = c.id
      JOIN academic_years ay ON fs.academic_year_id = ay.id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (academicYearId) {
      query += ` AND fs.academic_year_id = $${pIdx}`;
      params.push(academicYearId);
      pIdx++;
    }

    if (classId) {
      query += ` AND fs.class_id = $${pIdx}`;
      params.push(classId);
      pIdx++;
    }

    query += ` ORDER BY c.class_name, fs.fee_name`;

    const result = await req.db.query(query, params);
    res.json({ success: true, feeStructures: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createFeeStructure(req, res, next) {
  try {
    const { academicYearId, classId, feeName, amount, isMandatory = true } = req.body;

    if (!academicYearId || !classId || !feeName?.trim() || amount === undefined) {
      return res.status(400).json({
        success: false,
        message: 'academicYearId, classId, feeName, and amount are required.',
      });
    }

    const result = await req.db.query(
      `INSERT INTO fee_structures (academic_year_id, class_id, fee_name, amount, is_mandatory)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [academicYearId, classId, feeName.trim(), Number(amount), !!isMandatory]
    );

    res.status(201).json({ success: true, feeStructure: result.rows[0] });
  } catch (err) {
    next(err);
  }
}

async function getInvoices(req, res, next) {
  try {
    const { studentId, status, search } = req.query;

    let targetStudentId = studentId;
    let parentStudentIds = null;
    if (req.user.role === 'STUDENT') {
      targetStudentId = req.user.studentId;
      if (!targetStudentId) {
        const sRes = await req.db.query('SELECT id FROM students WHERE user_id = $1 LIMIT 1', [req.user.id]);
        targetStudentId = sRes.rows[0]?.id;
      }
    } else if (req.user.role === 'PARENT') {
      let pId = req.user.parentId;
      if (!pId) {
        const pRes = await req.db.query('SELECT id FROM parents WHERE user_id = $1 LIMIT 1', [req.user.id]);
        pId = pRes.rows[0]?.id;
      }
      if (!pId) {
        return res.json({ success: true, invoices: [] });
      }
      const psRes = await req.db.query('SELECT student_id FROM parent_students WHERE parent_id = $1', [pId]);
      parentStudentIds = psRes.rows.map(r => r.student_id);
      if (parentStudentIds.length === 0) {
        return res.json({ success: true, invoices: [] });
      }
      if (targetStudentId && !parentStudentIds.includes(targetStudentId)) {
        return res.status(403).json({ success: false, message: 'Access denied to student invoice.' });
      }
    }

    let query = `
      SELECT si.id, si.invoice_number, to_char(si.issue_date, 'YYYY-MM-DD') AS issue_date,
             to_char(si.due_date, 'YYYY-MM-DD') AS due_date, si.total_amount, si.status, si.created_at,
             st.id AS student_id, st.full_name AS student_name, st.admission_number,
             c.class_name, sec.section_name,
             COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'SUCCESS'), 0) AS amount_paid
      FROM student_invoices si
      JOIN students st ON si.student_id = st.id
      LEFT JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
      LEFT JOIN classes c ON se.class_id = c.id
      LEFT JOIN sections sec ON se.section_id = sec.id
      LEFT JOIN payments p ON si.id = p.invoice_id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (targetStudentId) {
      query += ` AND si.student_id = $${pIdx}`;
      params.push(targetStudentId);
      pIdx++;
    } else if (parentStudentIds) {
      query += ` AND si.student_id = ANY($${pIdx})`;
      params.push(parentStudentIds);
      pIdx++;
    }

    if (status) {
      query += ` AND si.status = $${pIdx}`;
      params.push(status);
      pIdx++;
    }

    if (search) {
      query += ` AND (st.full_name ILIKE $${pIdx} OR st.admission_number ILIKE $${pIdx} OR si.invoice_number ILIKE $${pIdx})`;
      params.push(`%${search.trim()}%`);
      pIdx++;
    }

    query += ` GROUP BY si.id, si.invoice_number, si.issue_date, si.due_date, si.total_amount, si.status, si.created_at,
                        st.id, st.full_name, st.admission_number, c.class_name, sec.section_name
               ORDER BY si.created_at DESC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, invoices: result.rows });
  } catch (err) {
    next(err);
  }
}

async function getInvoiceById(req, res, next) {
  try {
    const { id } = req.params;

    const invRes = await req.db.query(
      `SELECT si.*, st.full_name AS student_name, st.admission_number, st.address,
              c.class_name, sec.section_name
       FROM student_invoices si
       JOIN students st ON si.student_id = st.id
       LEFT JOIN student_enrollments se ON st.id = se.student_id AND se.status = 'ACTIVE'
       LEFT JOIN classes c ON se.class_id = c.id
       LEFT JOIN sections sec ON se.section_id = sec.id
       WHERE si.id = $1`,
      [id]
    );

    if (invRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    const itemsRes = await req.db.query(
      `SELECT ii.*, fs.fee_name
       FROM invoice_items ii
       LEFT JOIN fee_structures fs ON ii.fee_structure_id = fs.id
       WHERE ii.invoice_id = $1`,
      [id]
    );

    const paymentsRes = await req.db.query(
      `SELECT * FROM payments WHERE invoice_id = $1 ORDER BY paid_at DESC, created_at DESC`,
      [id]
    );

    res.json({
      success: true,
      invoice: {
        ...invRes.rows[0],
        items: itemsRes.rows,
        payments: paymentsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function createInvoice(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const { studentId, dueDate, items } = req.body;

    if (!studentId || !Array.isArray(items) || items.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ success: false, message: 'studentId and a non-empty items array are required.' });
    }

    // Generate unique invoice number: INV-<YEAR>-<RANDOM>
    const randomHex = Math.floor(100000 + Math.random() * 900000);
    const invoiceNumber = `INV-${new Date().getFullYear()}-${randomHex}`;

    let totalAmount = 0;
    for (const item of items) {
      totalAmount += Number(item.amount || 0);
    }

    const invRes = await client.query(
      `INSERT INTO student_invoices (student_id, invoice_number, issue_date, due_date, total_amount, status)
       VALUES ($1, $2, CURRENT_DATE, $3, $4, 'UNPAID')
       RETURNING *`,
      [studentId, invoiceNumber, dueDate || null, totalAmount]
    );
    const invoice = invRes.rows[0];

    for (const item of items) {
      await client.query(
        `INSERT INTO invoice_items (invoice_id, fee_structure_id, description, amount)
         VALUES ($1, $2, $3, $4)`,
        [invoice.id, item.feeStructureId || null, item.description || 'Fee Item', Number(item.amount)]
      );
    }

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Invoice created successfully.',
      invoice,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function recordPayment(req, res, next) {
  const client = await req.db.connect();
  try {
    await client.query('BEGIN');

    const { invoiceId, amount, paymentMethod, transactionReference } = req.body;

    if (!invoiceId || !amount || !paymentMethod) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'invoiceId, amount, and paymentMethod are required.',
      });
    }

    const invRes = await client.query('SELECT student_id, total_amount, status FROM student_invoices WHERE id = $1', [invoiceId]);
    if (invRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    if (req.user.role === 'STUDENT' && req.user.studentId && invRes.rows[0].student_id !== req.user.studentId) {
      await client.query('ROLLBACK');
      return res.status(403).json({ success: false, message: 'You can only make payments for your own invoices.' });
    }

    const totalAmount = Number(invRes.rows[0].total_amount);

    // Insert payment
    const paymentRes = await client.query(
      `INSERT INTO payments (invoice_id, amount, payment_method, transaction_reference, status, paid_at)
       VALUES ($1, $2, $3, $4, 'SUCCESS', NOW())
       RETURNING *`,
      [
        invoiceId,
        Number(amount),
        paymentMethod.toUpperCase(),
        transactionReference || `TXN-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      ]
    );

    // Calculate all successful payments for this invoice
    const sumRes = await client.query(
      `SELECT COALESCE(SUM(amount), 0) AS total_paid
       FROM payments
       WHERE invoice_id = $1 AND status = 'SUCCESS'`,
      [invoiceId]
    );
    const totalPaid = Number(sumRes.rows[0].total_paid);

    let newStatus = 'UNPAID';
    if (totalPaid >= totalAmount) {
      newStatus = 'PAID';
    } else if (totalPaid > 0) {
      newStatus = 'PARTIAL';
    }

    await client.query('UPDATE student_invoices SET status = $1 WHERE id = $2', [newStatus, invoiceId]);

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully.',
      payment: paymentRes.rows[0],
      invoiceStatus: newStatus,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function getFeeSummary(req, res, next) {
  try {
    const query = `
      SELECT
        COALESCE(SUM(si.total_amount), 0) AS total_invoiced,
        COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'SUCCESS'), 0) AS total_collected,
        COUNT(DISTINCT si.id) AS total_invoices,
        COUNT(DISTINCT si.id) FILTER (WHERE si.status = 'PAID') AS paid_invoices,
        COUNT(DISTINCT si.id) FILTER (WHERE si.status = 'PARTIAL') AS partial_invoices,
        COUNT(DISTINCT si.id) FILTER (WHERE si.status = 'UNPAID') AS unpaid_invoices
      FROM student_invoices si
      LEFT JOIN payments p ON si.id = p.invoice_id
    `;
    const result = await req.db.query(query);
    const row = result.rows[0];

    const invoiced = Number(row.total_invoiced);
    const collected = Number(row.total_collected);
    const outstanding = Math.max(0, invoiced - collected);

    res.json({
      success: true,
      summary: {
        totalInvoiced: invoiced,
        totalCollected: collected,
        outstandingBalance: outstanding,
        totalInvoices: parseInt(row.total_invoices, 10),
        paidInvoices: parseInt(row.paid_invoices, 10),
        partialInvoices: parseInt(row.partial_invoices, 10),
        unpaidInvoices: parseInt(row.unpaid_invoices, 10),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getFeeStructures,
  createFeeStructure,
  getInvoices,
  getInvoiceById,
  createInvoice,
  recordPayment,
  getFeeSummary,
};
