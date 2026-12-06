const express = require('express');
const router = express.Router();
const { validateRegisterInput } = require('../middleware/validator');
const { addUser, loginUser, getUsers } = require('../controllers/userController');
const { authenticate, requireAdmin, bootstrapOrAdmin } = require('../middleware/auth');

router.post('/login', loginUser);
router.post('/add', bootstrapOrAdmin, validateRegisterInput, addUser);
router.get('/users', authenticate, requireAdmin, getUsers);

module.exports = router;