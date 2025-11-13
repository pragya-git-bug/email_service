// routes/auth.js
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { signup, login, forgotPassword, resetPassword } = require('../controllers/authController');

// /api/auth/signup
router.post('/signup',
  body('email').isEmail().withMessage('Provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password min 6 chars'),
  signup
);

// /api/auth/login
router.post('/login',
  body('email').isEmail(),
  body('password').exists(),
  login
);

// // forgot
// router.post('/forgot-password',
//   body('email').isEmail(),
//   forgotPassword
// );

// // reset
// router.post('/reset-password',
//   body('token').exists(),
//   body('password').isLength({ min: 6 }).withMessage('Password min 6 chars'),
//   resetPassword
// );

// Wrapper to catch async errors
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

router.post("/forgot-password", asyncHandler(forgotPassword));
router.post("/reset-password/:token", asyncHandler(resetPassword));

module.exports = router;
