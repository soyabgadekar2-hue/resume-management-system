const express = require('express');
const { register, login, logout, registerValidationRules, loginValidationRules } = require('../controllers/authController');
const validate = require('../middleware/validationMiddleware');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', registerValidationRules, validate, register);
router.post('/login', loginValidationRules, validate, login);
router.post('/logout', authMiddleware, logout);

module.exports = router;
