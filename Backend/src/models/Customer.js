const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
    {
        customerName: { type: String, required: true, trim: true },
        email: { type: String, trim: true, lowercase: true },
        phone: { type: String, trim: true },
        address: { type: String, trim: true },
        status: { type: String, enum: ['active', 'inactive'], default: 'active' },
        createdBy: {
            type: String,
            required: true,
            trim: true,
        }
    },
    { timestamps: true }
);

customerSchema.index({ email: 1 }, { unique: true, sparse: true });

const Customer = mongoose.models.Customer || mongoose.model('Customer', customerSchema);

module.exports = Customer;