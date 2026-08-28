const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT),
  auth: {
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASSWORD,
  },
});

const sendPasswordResetOtp = async ({ email, otp }) => {
  await transporter.sendMail({
    from: '"Resume Management System" <no-reply@resume-management.local>',
    to: email,
    subject: 'Password Reset OTP',
    text: `Your password reset OTP is ${otp}. This OTP will expire in 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Password Reset</h2>
        <p>Your password reset OTP is:</p>
        <h1>${otp}</h1>
        <p>This OTP will expire in <strong>10 minutes</strong>.</p>
        <p>If you did not request a password reset, you can ignore this email.</p>
      </div>
    `,
  });
};

module.exports = {
  sendPasswordResetOtp,
};