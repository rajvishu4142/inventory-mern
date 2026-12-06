// ==========================================
// 1. REUSABLE HELPER FUNCTIONS (Common Logic)
// ==========================================

const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return typeof email === 'string' && email.trim() !== '' && emailRegex.test(email.trim());
};

const isValidPhone = (phone) => {
    if (typeof phone !== 'string') return false;
    const normalized = phone.trim();
    if (!normalized) return false;
    // Accept: 9876543210, 0XXXXXXXXX, +919876543210, 919876543210
    return /^(?:\+?91|0)?[6-9]\d{9}$/.test(normalized);
};

// ==========================================
// 2. SPECIFIC MIDDLEWARES
// ==========================================

// Middleware for User Registration
const validateRegisterInput = (req, res, next) => {
    // 1. Sanitize Inputs (Trim spaces, prevent crashes if data is missing)
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : ''; // Password spaces allowed
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';

    // 2. Validations
    if (!name) {
        return res.status(400).json({ message: 'Name is required.' });
    }
    if (username.length < 3) {
        return res.status(400).json({ message: 'Username must be at least 3 characters.' });
    }
    if (password.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }
    if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'Invalid email format.' });
    }
    if (phone && !isValidPhone(phone)) {
        return res.status(400).json({ message: 'Invalid Phone Number.' });
    }

    // 3. Reassign Cleaned Values back to req.body
    req.body.name = name;
    req.body.username = username;
    req.body.password = password;
    req.body.email = email;
    if (phone) req.body.phone = phone;

    next();
};

// Middleware for Supplier Controller
const validateSupplierInput = (req, res, next) => {
    const supplierName = typeof req.body?.supplierName === 'string' ? req.body.supplierName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';

    if (!supplierName) {
        return res.status(400).json({ message: 'Supplier name is required.' });
    }
    if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'Invalid email format.' });
    }
    if (!phone || !isValidPhone(phone)) {
        return res.status(400).json({ message: 'Invalid Phone Number.' });
    }

    // Reassign cleaned data
    req.body.supplierName = supplierName;
    req.body.email = email;
    req.body.phone = phone;

    next();
};

// Middleware for Customer Controller
const validateCustomerInput = (req, res, next) => {
    const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';

    if (!customerName) {
        return res.status(400).json({ message: 'Customer name is required.' });
    }
    if (email && !isValidEmail(email)) {
        return res.status(400).json({ message: 'Invalid email format.' });
    }
    if (!phone || !isValidPhone(phone)) {
        return res.status(400).json({ message: 'Invalid Phone Number.' });
    }

    // Reassign cleaned data
    req.body.customerName = customerName;
    req.body.email = email || undefined;
    req.body.phone = phone;

    next();
};

// Export everything
module.exports = {
    validateRegisterInput,
    validateSupplierInput,
    validateCustomerInput
};