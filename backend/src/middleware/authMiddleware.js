const { AppError } = require('./errorMiddleware');
const { verifyToken } = require('../utils/jwt');
const db = require('../config/db');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError(401, 'Access token is missing or invalid.'));
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = verifyToken(token);

      const [rows] = await db.execute(
        'SELECT id, name, email, role FROM users WHERE id = ?',
        [decoded.userId]
      );

      if (!rows.length) {
        return next(new AppError(401, 'User no longer exists.'));
      }

      req.user = {
        id: rows[0].id,
        name: rows[0].name,
        email: rows[0].email,
        role: rows[0].role
      };

      next();
    } catch (tokenError) {
      return next(new AppError(401, 'Invalid or expired token.'));
    }
  } catch (error) {
    next(error);
  }
};

module.exports = authMiddleware;
