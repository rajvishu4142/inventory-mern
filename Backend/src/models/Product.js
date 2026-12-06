const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
    {
        productname: { type: String, required: true, trim: true, unique: true, },
        sku: { type: String, trim: true, unique: true, sparse: true },
        category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
        supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
        purchaseprice: { type: Number, default: 0, min: [0, 'Purchase price cannot be negative'] }, // Added validation
        sellingprice: { type: Number, default: 0, min: [0, 'Selling price cannot be negative'] }, // Added validation
        margin: { type: Number, default: 20, min: [0, 'Margin percentage cannot be negative'] },
        quantity: { type: Number, default: 0, min: [0, 'Quantity cannot be negative'] }, // Added validation
        minstock: { type: Number, default: 5, min: [0, 'Minimum stock cannot be negative'] }, // Added validation
        unit: { type: String, default: 'pcs', trim: true },
        status: { type: String, enum: ['active', 'inactive'], default: 'active' },
        createdBy: { type: String, required: true, trim: true },
    },
    { timestamps: true }
);

const Product = mongoose.models.Product || mongoose.model('Product', productSchema);

module.exports = Product;