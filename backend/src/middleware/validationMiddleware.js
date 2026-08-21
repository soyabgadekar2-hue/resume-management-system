const { validationResult } = require('express-validator');
const { AppError } = require('./errorMiddleware');

const validate = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const messages = errors.array().map((error) => error.msg);
    return next(new AppError(422, messages[0]));
  }

  next();
};

module.exports = validate;
