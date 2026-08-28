const bcrypt = require('bcrypt');
const { randomUUID, randomInt } = require('crypto');
const { sendPasswordResetOtp } = require('../utils/emailService');
const { signToken } = require('../utils/jwt');
const db = require('../config/db');
const { AppError } = require('../middleware/errorMiddleware');

const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db.execute('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing[0].length) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const userId = randomUUID();
  const hashedPassword = await bcrypt.hash(password, 10);

  await db.execute(
    'INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
    [userId, name.trim(), normalizedEmail, hashedPassword, 'user']
  );

  const [userRows] = await db.execute(
    'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
    [userId]
  );

  const user = userRows[0];
  const token = signToken({ userId: user.id, role: user.role });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at
    },
    token
  };
};

const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const [rows] = await db.execute(
    'SELECT id, name, email, password, role FROM users WHERE email = ?',
    [normalizedEmail]
  );

  if (!rows.length) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const user = rows[0];
  const isValidPassword = await bcrypt.compare(password, user.password);

  if (!isValidPassword) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const token = signToken({ userId: user.id, role: user.role });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    },
    token
  };
};

const requestPasswordReset = async ({ email }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const [rows] = await db.execute(
    'SELECT id, email FROM users WHERE email = ?',
    [normalizedEmail]
  );

  if (!rows.length) {
    return {
      message: 'If an account exists with this email, a reset OTP has been sent.',
    };
  }

  const user = rows[0];

  const otp = randomInt(100000, 1000000).toString();

  const otpHash = await bcrypt.hash(otp, 10);

  await db.execute(
    'DELETE FROM password_reset_otps WHERE user_id = ? AND used = FALSE',
    [user.id]
  );

  await db.execute(
    `INSERT INTO password_reset_otps
      (id, user_id, otp_hash, expires_at)
     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))`,
    [randomUUID(), user.id, otpHash]
  );

  await sendPasswordResetOtp({
    email: user.email,
    otp,
  });

  return {
    message: 'If an account exists with this email, a reset OTP has been sent.',
  };
};

const verifyPasswordResetOtp = async ({ email, otp }) => {
  const normalizedEmail = email.trim().toLowerCase();

  const [users] = await db.execute(
    'SELECT id FROM users WHERE email = ?',
    [normalizedEmail]
  );

  if (!users.length) {
    throw new AppError(400, 'Invalid or expired OTP.');
  }

  const user = users[0];

  const [otpRows] = await db.execute(
    `SELECT id, otp_hash, expires_at, attempts, used
     FROM password_reset_otps
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 1`,
    [user.id]
  );

  if (!otpRows.length) {
    throw new AppError(400, 'Invalid or expired OTP.');
  }

  const resetOtp = otpRows[0];

  if (resetOtp.used) {
    throw new AppError(400, 'This OTP has already been used.');
  }

  if (new Date(resetOtp.expires_at) < new Date()) {
    throw new AppError(400, 'OTP has expired.');
  }

  if (resetOtp.attempts >= 5) {
    throw new AppError(400, 'Too many incorrect OTP attempts.');
  }

  const isValidOtp = await bcrypt.compare(
    otp.toString(),
    resetOtp.otp_hash
  );

  if (!isValidOtp) {
    await db.execute(
      'UPDATE password_reset_otps SET attempts = attempts + 1 WHERE id = ?',
      [resetOtp.id]
    );

    throw new AppError(400, 'Invalid OTP.');
  }

  return {
    message: 'OTP verified successfully.',
    resetToken: resetOtp.id
  };
};
const resetPassword = async ({ resetToken, newPassword }) => {
  if (!resetToken || !newPassword) {
    throw new AppError(400, 'Reset token and new password are required.');
  }

  if (newPassword.length < 8) {
    throw new AppError(
      400,
      'Password must be at least 8 characters long.'
    );
  }

  const [rows] = await db.execute(
    `SELECT id, user_id, expires_at, used
     FROM password_reset_otps
     WHERE id = ?
     LIMIT 1`,
    [resetToken]
  );

  if (!rows.length) {
    throw new AppError(400, 'Invalid or expired reset token.');
  }

  const resetOtp = rows[0];

  if (resetOtp.used) {
    throw new AppError(400, 'This reset token has already been used.');
  }

  if (new Date(resetOtp.expires_at) < new Date()) {
    throw new AppError(400, 'Reset token has expired.');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await db.execute(
    'UPDATE users SET password = ? WHERE id = ?',
    [hashedPassword, resetOtp.user_id]
  );

  await db.execute(
    'UPDATE password_reset_otps SET used = TRUE WHERE id = ?',
    [resetToken]
  );

  return {
    message: 'Password reset successfully.',
  };
};

module.exports = {
  registerUser,
  loginUser,
  requestPasswordReset,
  verifyPasswordResetOtp,
  resetPassword
};