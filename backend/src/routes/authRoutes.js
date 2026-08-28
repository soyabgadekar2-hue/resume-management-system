const express = require('express');
const {
  register,
  login,
  logout,
  forgotPassword,
  verifyOtp,
  resetUserPassword,
  registerValidationRules,
  loginValidationRules
} = require('../controllers/authController');
const validate = require('../middleware/validationMiddleware');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', registerValidationRules, validate, register);
router.post('/login', loginValidationRules, validate, login);
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOtp);
router.post('/reset-password', resetUserPassword);
router.post('/logout', authMiddleware, logout);
module.exports = router;
