const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema(
    {
        supplierName: { type: String, required: true, trim: true },
        companyName: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, trim: true },
        phone: { type: String, trim: true },
        address: { type: String },
        status: { type: String, enum: ['active', 'inactive'], default: 'active' },
        createdBy: { type: String, required: true, trim: true },
    },
    { timestamps: true }
);

const Supplier = mongoose.models.Supplier || mongoose.model('Supplier', supplierSchema);

module.exports = Supplier;