const bcrypt = require('bcrypt');
const { randomUUID } = require('crypto');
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

module.exports = {
  registerUser,
  loginUser
};
