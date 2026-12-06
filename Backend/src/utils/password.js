const bcrypt = require('bcryptjs');

const isPasswordHash = (value) => typeof value === 'string' && /^\$2[aby]\$\d{2}\$/.test(value);
const hashPassword = (password) => bcrypt.hash(password, 12);
const verifyPassword = (password, hash) => bcrypt.compare(password, hash);

module.exports = { hashPassword, verifyPassword, isPasswordHash };
