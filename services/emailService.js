// services/emailService.js
const sgMail = require('@sendgrid/mail');
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const FROM = process.env.FROM_EMAIL;

const sendResetEmail = async ({ to, name, token }) => {
  const resetLink = `${process.env.CLIENT_URL}/reset-password?token=${token}`; // frontend will pick token from query
  const msg = {
    to,
    from: FROM,
    subject: 'Password reset request',
    html: `
      <p>Hi ${name || ''},</p>
      <p>You requested a password reset. Click the link below to reset your password (valid 1 hour).</p>
      <p><a href="${resetLink}">Reset Password</a></p>
      <p>If you didn't request this, ignore this email.</p>
    `
  };
  return sgMail.send(msg);
};

const sendSuccessEmail = async ({ to, name }) => {
  const msg = {
    to,
    from: FROM,
    subject: 'Your password has been changed',
    html: `<p>Hi ${name || ''},</p><p>Your password was changed successfully. If this wasn't you, contact support immediately.</p>`
  };
  return sgMail.send(msg);
};

module.exports = { sendResetEmail, sendSuccessEmail };
