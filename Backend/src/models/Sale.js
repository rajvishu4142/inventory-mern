const mongoose = require('mongoose');

const saleItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true,
        },
        quantity: { type: Number, required: true, min: 1 },
        sellingPrice: { type: Number, required: true, min: 0 },
        subtotal: { type: Number, required: true, min: 0 },
    },
    { _id: false }
);

const saleSchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Customer',
            required: true,
        },
        invoiceNumber: { type: String, required: true, unique: true, trim: true },
        saleDate: { type: Date, required: true, default: Date.now },
        items: {
            type: [saleItemSchema],
            validate: [(items) => items.length > 0, 'At least one product is required.'],
        },
        totalAmount: { type: Number, required: true, min: 0 },
        paymentMethod: { type: String, enum: ['cash', 'upi', 'card'], default: 'cash', },
        createdBy: {
            type: String,
            trim: true,
        }
    },
    { timestamps: true }
);

const Sale = mongoose.models.Sale || mongoose.model('Sale', saleSchema);

module.exports = Sale;