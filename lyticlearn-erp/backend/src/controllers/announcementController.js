/**
 * Announcements & Notifications Controller
 */

async function getAnnouncements(req, res, next) {
  try {
    const { targetType, sectionId } = req.query;

    let query = `
      SELECT a.*, u.full_name AS created_by_name,
             r.role_code AS creator_role_code, r.role_name AS creator_role_name,
             s.section_name, c.class_name
      FROM announcements a
      JOIN users u ON a.created_by = u.id
      LEFT JOIN user_roles ur ON u.id = ur.user_id
      LEFT JOIN roles r ON ur.role_id = r.id
      LEFT JOIN sections s ON a.section_id = s.id
      LEFT JOIN classes c ON s.class_id = c.id
      WHERE 1=1
    `;
    const params = [];
    let pIdx = 1;

    if (targetType) {
      query += ` AND a.target_type = $${pIdx}`;
      params.push(targetType);
      pIdx++;
    }

    if (sectionId) {
      query += ` AND (a.section_id = $${pIdx} OR a.target_type = 'ALL')`;
      params.push(sectionId);
      pIdx++;
    }

    query += ` ORDER BY a.created_at DESC`;

    const result = await req.db.query(query, params);
    res.json({ success: true, announcements: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createAnnouncement(req, res, next) {
  try {
    const { title, message, targetType = 'SCHOOL', sectionId } = req.body;

    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ success: false, message: 'Title and message are required.' });
    }

    const isSection = targetType?.toUpperCase() === 'SECTION' && !!sectionId;
    const finalTargetType = isSection ? 'SECTION' : 'SCHOOL';
    const finalSectionId = isSection ? sectionId : null;

    const result = await req.db.query(
      `INSERT INTO announcements (title, message, target_type, section_id, created_by, published_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING *`,
      [title.trim(), message.trim(), finalTargetType, finalSectionId, req.user.id]
    );

    res.status(201).json({
      success: true,
      message: 'Announcement published successfully.',
      announcement: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

async function getNotifications(req, res, next) {
  try {
    const query = `
      SELECT * FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 50
    `;
    const result = await req.db.query(query, [req.user.id]);
    res.json({ success: true, notifications: result.rows });
  } catch (err) {
    next(err);
  }
}

async function markNotificationAsRead(req, res, next) {
  try {
    const { id } = req.params;
    await req.db.query(
      `UPDATE notifications SET read_at = NOW() WHERE id = $1 AND user_id = $2`,
      [id, req.user.id]
    );
    res.json({ success: true, message: 'Notification marked as read.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAnnouncements,
  createAnnouncement,
  getNotifications,
  markNotificationAsRead,
};
