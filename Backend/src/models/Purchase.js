const mongoose = require('mongoose');

const purchaseItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: true,
        },
        quantity: { type: Number, required: true, min: 1 },
        purchasePrice: { type: Number, required: true, min: 0 },
        subtotal: { type: Number, default: 0, min: 0 },
    },
    { _id: false }
);

const purchaseSchema = new mongoose.Schema(
    {
        supplier: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Supplier',
            required: true,
        },
        invoiceNumber: { type: String, required: true, trim: true },
        purchaseDate: { type: Date, required: true, default: Date.now },
        items: {
            type: [purchaseItemSchema],
            validate: [(v) => v.length > 0, 'At least one product is required'],
        },
        totalAmount: { type: Number, default: 0, min: 0 },
        paidAmount: { type: Number, default: 0, min: 0 },
        dueAmount: { type: Number, default: 0, min: 0 },
        paymentStatus: { type: String, enum: ['paid', 'partial', 'due'], default: 'due', },
        paymentMethod: { type: String, enum: ['cash', 'upi', 'card'], default: 'cash', },
        createdBy: {
            type: String,
            required: true,
            trim: true,
        },
        notes: { type: String, trim: true },
    },
    { timestamps: true }
);
// Ek hi supplier ka same invoice number do baar nahi aa sakta
purchaseSchema.index({ supplier: 1, invoiceNumber: 1 }, { unique: true });
const Purchase = mongoose.models.Purchase || mongoose.model('Purchase', purchaseSchema);

module.exports = Purchase;