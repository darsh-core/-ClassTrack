const nodemailer = require('nodemailer');

function createMailTransporter() {
  const user = process.env.SMTP_USER || 'support@lytic.co.in';
  const pass = (process.env.SMTP_PASS || 'bme1mpsvsypgknm7').replace(/-/g, '');
  const port = Number(process.env.SMTP_PORT || 587);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
  });
}

async function sendPasswordResetOtp({ to, otp, fullName }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || 'support@lytic.co.in';
  const transporter = createMailTransporter();

  await transporter.sendMail({
    from: `"SKCT Classtrack" <${from}>`,
    to,
    subject: 'SKCT Classtrack — Password Reset Verification Code',
    text: `Hello ${fullName || 'User'},\n\nYour password reset verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\n— Lytic Technologies`,
    html: `<p>Hello <strong>${fullName || 'User'}</strong>,</p><p>Your password reset verification code is:</p><h2 style="letter-spacing:4px;color:#2563EB;">${otp}</h2><p>This code expires in 10 minutes.</p><p>— Lytic Technologies</p>`,
  });
}

module.exports = {
  sendPasswordResetOtp,
};
