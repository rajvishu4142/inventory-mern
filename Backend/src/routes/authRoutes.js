// backend/routes/authRoutes.js
const router = require('express').Router();
const { addUser } = require('../controllers/userController');
const { validateRegisterInput } = require('../middleware/validator');
const { bootstrapOrAdmin } = require('../middleware/auth');

router.post('/register', bootstrapOrAdmin, validateRegisterInput, addUser);

module.exports = router;