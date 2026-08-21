const db = require('../config/db');

const getAllUsersAdmin = async (req, res, next) => {
  try {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);
    const offset = (page - 1) * limit;

    const [users] = await db.execute(
      'SELECT id, name, email, role, created_at, updated_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [limit, offset]
    );

    const [countRows] = await db.execute('SELECT COUNT(*) AS total FROM users');

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page,
          limit,
          total: Number(countRows[0].total),
          pages: Math.ceil(Number(countRows[0].total) / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsersAdmin
};
