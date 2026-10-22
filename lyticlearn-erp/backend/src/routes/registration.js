
const express = require('express');
const bcrypt = require('bcrypt');
const { mainPool } = require('../config/database');

const router = express.Router();

router.post('/register', async (req, res) => {
  const { schoolName, contactName, email, password, phone } =
    req.body || {};

  if (
    !schoolName?.trim() ||
    !contactName?.trim() ||
    !email?.trim() ||
    !password ||
    !phone?.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required.',
    });
  }

  if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 12 characters and no more than 72 UTF-8 bytes.',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({
      success: false,
      message: 'Enter a valid email address.',
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);

    const result = await mainPool.query(
      `INSERT INTO institute_registration_requests
        (institute_name, contact_name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, institute_name, contact_name, email, status, created_at`,
      [
        schoolName.trim(),
        contactName.trim(),
        normalizedEmail,
        phone.trim(),
        passwordHash,
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Registration submitted for company approval.',
      registration: result.rows[0],
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'A pending registration already exists for this email.',
      });
    }

    console.error('Registration error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to submit registration right now.',
    });
  }
});

module.exports = router;

