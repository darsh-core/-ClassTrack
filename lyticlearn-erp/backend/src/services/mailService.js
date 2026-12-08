const nodemailer = require('nodemailer');

function createMailTransporter() {
  const user = process.env.SMTP_USER || 'support@lytic.co.in';
  const pass = process.env.SMTP_PASS || 'bme1-mpsv-sypg-knm7';
  const port = Number(process.env.SMTP_PORT || 465);

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.hostinger.com',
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
    from: `"Lytic's AMS — Academic Management System" <${from}>`,
    to,
    subject: "Lytic's AMS — Password Reset Verification Code",
    text: `Hello ${fullName || 'User'},\n\nYour password reset verification code is: ${otp}\n\nThis code expires in 10 minutes.\n\n— Lytic Technologies`,
    html: `<p>Hello <strong>${fullName || 'User'}</strong>,</p><p>Your password reset verification code is:</p><h2 style="letter-spacing:4px;color:#2563EB;">${otp}</h2><p>This code expires in 10 minutes.</p><p>— Lytic Technologies</p>`,
  });
}

module.exports = {
  sendPasswordResetOtp,
};
