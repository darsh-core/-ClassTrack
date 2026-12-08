const nodemailer = require('nodemailer');

/**
 * Creates a Nodemailer transporter using Gmail OAuth2 when configured,
 * falling back to standard SMTP credentials.
 */
function createMailTransporter() {
  const user = process.env.SMTP_USER || process.env.GMAIL_USER;
  const clientId = process.env.GMAIL_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GMAIL_OAUTH_CLIENT_SECRET;
  const refreshToken = process.env.GMAIL_OAUTH_REFRESH_TOKEN;

  if (user && clientId && clientSecret && refreshToken) {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user,
        clientId,
        clientSecret,
        refreshToken,
      },
    });
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendPasswordResetOtp({ to, otp, fullName }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || process.env.GMAIL_USER;
  if (!from) {
    throw new Error('SMTP_USER / GMAIL_USER is not configured in .env');
  }

  const transporter = createMailTransporter();
  await transporter.sendMail({
    from: `"SKCT Classtrack" <${from}>`,
    to,
    subject: 'SKCT Classtrack — Password Reset Code',
    text: `Hello ${fullName || 'User'},\n\nYour password reset verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\n— Lytic Technologies`,
    html: `<p>Hello <strong>${fullName || 'User'}</strong>,</p><p>Your password reset verification code is:</p><h2 style="letter-spacing:4px;color:#2563EB;">${otp}</h2><p>This code expires in 10 minutes.</p><p>— Lytic Technologies</p>`,
  });
}

module.exports = {
  sendPasswordResetOtp,
};
