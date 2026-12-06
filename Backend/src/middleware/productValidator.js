// Sabse upar ye line add karein kyunki humein ObjectId validate karna hai
const mongoose = require('mongoose');

// ==========================================
// Middleware for Product Controller
// ==========================================
const validateProductInput = (req, res, next) => {
    // 1. Sanitize and Extract Data
    const productname = typeof req.body?.productname === 'string' ? req.body.productname.trim() : '';
    const { category, supplier } = req.body;
    const margin = parseFloat(req.body?.margin);
    const minstock = req.body?.minstock === undefined ? 5 : Number.parseInt(req.body.minstock, 10);
    const unit = typeof req.body?.unit === 'string' && req.body.unit.trim() !== '' ? req.body.unit.trim() : 'pcs';
    const status = req.body?.status === 'inactive' ? 'inactive' : 'active';

    // 2. Validate Inputs
    if (!productname) {
        return res.status(400).json({ message: 'Product name is required.' });
    }
    if (!mongoose.isValidObjectId(category)) {
        return res.status(400).json({ message: 'A valid Category selection is required.' });
    }
    if (!mongoose.isValidObjectId(supplier)) {
        return res.status(400).json({ message: 'A valid Supplier selection is required.' });
    }
    if (isNaN(margin) || margin < 0) {
        return res.status(400).json({ message: 'Margin percentage cannot be negative.' });
    }
    if (!Number.isInteger(minstock) || minstock < 0) {
        return res.status(400).json({ message: 'Minimum stock must be zero or greater.' });
    }

    // Reassign only editable product fields; purchase price and quantity come from purchases.
    req.body.productname = productname;
    req.body.category = category;
    req.body.supplier = supplier;
    req.body.minstock = minstock;
    req.body.margin = margin;
    req.body.unit = unit;
    req.body.status = status;

    next();
};

module.exports = {
    validateProductInput
};