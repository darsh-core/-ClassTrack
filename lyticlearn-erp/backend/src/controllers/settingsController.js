/**
 * Settings Controller
 * Manages school profile, contact information, and configuration settings.
 */

async function getSettings(req, res, next) {
  try {
    const result = await req.db.query('SELECT setting_key, setting_value, updated_at FROM school_settings');
    const settingsMap = {};
    result.rows.forEach(r => {
      settingsMap[r.setting_key] = r.setting_value;
    });

    res.json({ success: true, settings: settingsMap });
  } catch (err) {
    next(err);
  }
}

async function updateSetting(req, res, next) {
  try {
    const { key } = req.params;
    const { value } = req.body;

    if (!value) {
      return res.status(400).json({ success: false, message: 'Setting value is required.' });
    }

    const result = await req.db.query(
      `INSERT INTO school_settings (setting_key, setting_value, updated_by, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (setting_key)
       DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_by = EXCLUDED.updated_by, updated_at = NOW()
       RETURNING *`,
      [key, JSON.stringify(value), req.user.id]
    );

    res.json({
      success: true,
      message: 'Setting updated successfully.',
      setting: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSettings,
  updateSetting,
};
